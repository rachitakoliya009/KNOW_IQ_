import React, { useEffect } from 'react';
import { Gift, Shield, Sparkles, X } from 'lucide-react';
import { StreakFlame } from './StreakFlame';
import { COMEBACK_SPARK_BONUS } from '../utils/notifications';

export const ComebackBonusModal: React.FC<{
  daysAway: number;
  currentStreak: number;
  canGrantFreeze: boolean;
  onClaim: (startNow: boolean) => void;
  onClose: () => void;
}> = ({ daysAway, currentStreak, canGrantFreeze, onClaim, onClose }) => {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const awayLabel =
    daysAway >= 7
      ? `Welcome back after ${daysAway} days!`
      : daysAway === 2
        ? 'Welcome back!'
        : `Welcome back after ${daysAway} days!`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome back bonus"
      className="kq-modal-backdrop fixed inset-0 z-[9990] flex items-center justify-center bg-slate-950/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="kq-modal-panel relative w-full max-w-sm rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] shadow-2xl p-6 text-center space-y-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close welcome back bonus"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-[var(--kq-surface-tint)] text-[var(--kq-muted)] flex items-center justify-center hover:text-[var(--kq-text)]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mx-auto w-16 h-16 rounded-2xl bg-amber-500/12 border border-amber-500/25 flex items-center justify-center">
          <StreakFlame days={Math.max(1, currentStreak)} size={34} lit />
        </div>

        <div className="space-y-1.5">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
            <Gift className="w-3.5 h-3.5" />
            Comeback Gift
          </p>
          <h2 className="text-xl font-display font-bold text-[var(--kq-text)]">{awayLabel}</h2>
          <p className="text-xs sm:text-sm text-[var(--kq-muted)] leading-relaxed">
            No stress at all — your spot is saved. Grab this bonus gift and jump straight back into your next task.
          </p>
        </div>

        <div className={`grid gap-2.5 ${canGrantFreeze ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <div className="rounded-2xl bg-amber-500/10 border border-amber-500/25 p-3 flex flex-col items-center gap-1">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <p className="text-base font-display font-bold text-[var(--kq-text)]">
              +{COMEBACK_SPARK_BONUS} Sparks
            </p>
            <p className="text-[11px] font-medium text-[var(--kq-muted)]">Instant boost</p>
          </div>
          {canGrantFreeze && (
            <div className="rounded-2xl bg-sky-500/10 border border-sky-500/25 p-3 flex flex-col items-center gap-1">
              <Shield className="w-5 h-5 text-sky-500" />
              <p className="text-base font-display font-bold text-[var(--kq-text)]">+1 Freeze</p>
              <p className="text-[11px] font-medium text-[var(--kq-muted)]">Streak shield</p>
            </div>
          )}
        </div>

        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={() => onClaim(true)}
            className="kq-btn-primary w-full min-h-[48px] px-4 text-sm font-bold flex items-center justify-center gap-2"
          >
            Claim &amp; Start
          </button>
          <button
            type="button"
            onClick={() => onClaim(false)}
            className="kq-btn-secondary w-full min-h-[40px] px-4 text-xs font-semibold"
          >
            Claim &amp; View Home
          </button>
        </div>
      </div>
    </div>
  );
};
