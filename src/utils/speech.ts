import { AppLanguage } from '../types/knowiq';

/**
 * BCP-47 locale tags for all 15 supported KnowIQ languages so the device's
 * built-in text-to-speech voice reads text in the learner's own language.
 */
export const SPEECH_LOCALE_BY_LANGUAGE: Record<AppLanguage, string> = {
  en: 'en-US',
  zh: 'zh-CN',
  hi: 'hi-IN',
  es: 'es-ES',
  ar: 'ar-SA',
  fr: 'fr-FR',
  bn: 'bn-IN',
  pt: 'pt-BR',
  id: 'id-ID',
  ur: 'ur-PK',
  mr: 'mr-IN',
  te: 'te-IN',
  ta: 'ta-IN',
  gu: 'gu-IN',
  kn: 'kn-IN',
};

const EMOJI_AND_SYMBOLS_REGEX =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu;

/** Strip decorative emojis and collapse separators so speech sounds natural. */
export function sanitizeForSpeech(raw: string): string {
  return raw
    .replace(EMOJI_AND_SYMBOLS_REGEX, ' ')
    .replace(/[·|]/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  );
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech synthesis cancellation quirks
  }
}

export function speakText(
  rawText: string,
  language: AppLanguage,
  options?: {
    rate?: number;
    onStart?: () => void;
    onEnd?: () => void;
  }
): boolean {
  if (!isSpeechSupported()) return false;
  const clean = sanitizeForSpeech(rawText);
  if (!clean) return false;

  try {
    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(clean);
    const targetLocale = SPEECH_LOCALE_BY_LANGUAGE[language] ?? 'en-US';
    utterance.lang = targetLocale;
    // Slightly gentler pace makes every word easy for all ages & low-literacy learners
    utterance.rate = options?.rate ?? 0.92;
    utterance.pitch = 1.0;

    // Pick a matching installed voice when available
    const voices = window.speechSynthesis.getVoices?.() ?? [];
    if (voices.length > 0) {
      const exact = voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase());
      const prefix = targetLocale.split('-')[0].toLowerCase();
      const partial = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
      if (exact ?? partial) utterance.voice = exact ?? partial ?? null;
    }

    utterance.onstart = () => options?.onStart?.();
    utterance.onend = () => options?.onEnd?.();
    utterance.onerror = () => options?.onEnd?.();

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    options?.onEnd?.();
    return false;
  }
}
