import React, { useEffect, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { AppLanguage } from '../types/knowiq';
import { speakText, stopSpeaking } from '../utils/speech';

/**
 * Compact icon-only speaker button that reads the active task prompt, hint,
 * or feedback aloud in the learner's language using offline device speech.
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
  label = 'Read aloud',
  stopLabel = 'Stop reading',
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
      ? 'w-11 h-11 min-w-[44px] min-h-[44px]'
      : 'w-9 h-9 min-w-[36px] min-h-[36px]';

  const variantClass = speaking
    ? 'bg-[var(--kq-accent)] text-white border border-[var(--kq-accent)]'
    : variant === 'outline'
      ? 'bg-[var(--kq-surface)] text-[var(--kq-text)] border border-[var(--kq-border)] hover:border-[var(--kq-accent)]/50 hover:bg-[var(--kq-surface-tint)]'
      : variant === 'ghost'
        ? 'bg-transparent text-[var(--kq-accent-ink)] hover:bg-[var(--kq-accent-soft)] border border-transparent'
        : 'bg-[var(--kq-accent-soft)] text-[var(--kq-accent-ink)] border border-[var(--kq-accent)]/25 hover:border-[var(--kq-accent)]/50';

  const accessibleLabel = ariaLabel ?? (speaking ? stopLabel : label);

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={speaking}
      aria-label={accessibleLabel}
      title={accessibleLabel}
      className={`inline-flex items-center justify-center rounded-xl shrink-0 transition-colors cursor-pointer active:scale-[0.97] ${sizeClass} ${variantClass} ${className}`}
    >
      {speaking ? (
        <Square className={size === 'md' ? 'w-3.5 h-3.5 fill-current' : 'w-3 h-3 fill-current'} aria-hidden="true" />
      ) : (
        <Volume2
          className={size === 'md' ? 'w-4 h-4 shrink-0' : 'w-4 h-4 shrink-0'}
          strokeWidth={2.25}
          aria-hidden="true"
        />
      )}
    </button>
  );
};
