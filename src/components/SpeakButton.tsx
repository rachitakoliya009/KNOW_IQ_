import React, { useEffect, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { AppLanguage } from '../types/knowiq';
import { speakText, stopSpeaking } from '../utils/speech';

/**
 * Friendly, high-contrast "Listen" button that reads any prompt, instruction,
 * hint, or explanation aloud in the learner's language using offline device speech.
 */
export const SpeakButton: React.FC<{
  text: string;
  language: AppLanguage;
  label?: string;
  stopLabel?: string;
  size?: 'sm' | 'md';
  variant?: 'soft' | 'outline' | 'ghost';
  className?: string;
  ariaLabel?: string;
}> = ({
  text,
  language,
  label = 'Listen',
  stopLabel = 'Stop',
  size = 'sm',
  variant = 'soft',
  className = '',
  ariaLabel,
}) => {
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (speaking) stopSpeaking();
    };
  }, [speaking]);

  useEffect(() => {
    setSpeaking(false);
  }, [text]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const started = speakText(text, language, {
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    });
    if (started) setSpeaking(true);
  };

  const sizeClass =
    size === 'md'
      ? 'min-h-[42px] px-3.5 text-xs sm:text-sm gap-2'
      : 'min-h-[36px] px-2.5 text-xs gap-1.5';

  const variantClass = speaking
    ? 'bg-[var(--kq-accent)] text-white border border-[var(--kq-accent)]'
    : variant === 'outline'
      ? 'bg-[var(--kq-surface)] text-[var(--kq-text)] border border-[var(--kq-border)] hover:border-[var(--kq-accent)]/50 hover:bg-[var(--kq-surface-tint)]'
      : variant === 'ghost'
        ? 'bg-transparent text-[var(--kq-accent-ink)] hover:bg-[var(--kq-accent-soft)] border border-transparent'
        : 'bg-[var(--kq-accent-soft)] text-[var(--kq-accent-ink)] border border-[var(--kq-accent)]/25 hover:border-[var(--kq-accent)]/50';

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={speaking}
      aria-label={ariaLabel ?? (speaking ? `${stopLabel} reading aloud` : `${label} aloud`)}
      className={`inline-flex items-center justify-center rounded-xl font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer active:scale-[0.97] ${sizeClass} ${variantClass} ${className}`}
    >
      {speaking ? (
        <Square className={size === 'md' ? 'w-3.5 h-3.5 fill-current' : 'w-3 h-3 fill-current'} />
      ) : (
        <Volume2
          className={size === 'md' ? 'w-4 h-4 shrink-0' : 'w-3.5 h-3.5 shrink-0'}
          strokeWidth={2.25}
        />
      )}
      <span>{speaking ? stopLabel : label}</span>
    </button>
  );
};
