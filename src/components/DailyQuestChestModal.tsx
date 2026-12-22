import React, { useEffect, useState } from 'react';
import { Check, PlayCircle, Sparkles, X, Zap } from 'lucide-react';
import { playFeedbackSound } from '../utils/feedbackAudio';

export interface DailyChestReward {
  sparks: number;
  doubleXpMinutes: number;
}

export const DailyQuestChestModal: React.FC<{
  reward: DailyChestReward;
  soundEnabled: boolean;
  isChildSafe?: boolean;
  rewardedAdsRemaining?: number;
  onWatchAdDoubleBonus?: () => Promise<boolean | void> | void;
  onClaim: () => void;
  onClose: () => void;
}> = ({
  reward,
  soundEnabled,
  isChildSafe = false,
  rewardedAdsRemaining = 0,
  onWatchAdDoubleBonus,
  onClaim,
  onClose,
}) => {
  const [taps, setTaps] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const [adBusy, setAdBusy] = useState(false);
  const [adBonusClaimed, setAdBonusClaimed] = useState(false);
  const opened = taps >= 3;
  const canShowBonusAd =
    opened &&
    !isChildSafe &&
    Boolean(onWatchAdDoubleBonus) &&
    rewardedAdsRemaining > 0 &&
    !adBonusClaimed;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleTapChest = () => {
    if (opened) return;
    const next = taps + 1;
    setTaps(next);
    setShakeKey((k) => k + 1);
    if (next >= 3) {
      playFeedbackSound('chest', soundEnabled);
    } else {
      playFeedbackSound('unlock', soundEnabled, next);
    }
  };

  return (
    <div
      className="kq-modal-backdrop fixed inset-0 z-50 bg-black/55  flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Daily Quest Mystery Chest"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="kq-modal-panel w-full max-w-sm rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 sm:p-6 shadow-2xl text-center space-y-4 relative">
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)]"
          aria-label="Close chest"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1 pt-1">
          <p className="text-xs font-bold text-[#6D3DF5] dark:text-violet-300">
            Daily Quest Complete
          </p>
          <h2 className="text-lg font-display font-bold text-[var(--kq-text)]">
            {opened ? 'Mystery Chest Opened!' : 'Tap to Crack the Chest'}
          </h2>
          <p className="text-xs text-[var(--kq-muted)]">
            {opened
              ? 'All 3 daily missions cleared — enjoy your mind-power boost.'
              : `${3 - taps} more ${3 - taps === 1 ? 'tap' : 'taps'} to unlock today’s reward`}
          </p>
        </div>

        {/* Interactive Tactile SVG Treasure Chest */}
        <div className="py-2 flex justify-center">
          <button
            type="button"
            onClick={handleTapChest}
            disabled={opened}
            key={shakeKey}
            aria-label={opened ? 'Chest opened' : 'Tap chest to open'}
            className={`relative w-32 h-32 rounded-2xl flex items-center justify-center transition-transform focus-visible:outline-2 ${
              opened
                ? 'bg-[#6D3DF5]/20 border-2 border-violet-400'
                : 'bg-[#6D3DF5]/10 border-2 border-[#6D3DF5]/35 hover:scale-105 active:scale-95 animate-kq-chest-wobble cursor-pointer'
            }`}
          >
            <svg viewBox="0 0 120 120" className="w-24 h-24">
              {/* Glow aura */}
              {(taps >= 2 || opened) && (
                <circle
                  cx="60"
                  cy="58"
                  r="46"
                  fill={opened ? '#8B5CF6' : '#6D3DF5'}
                  opacity={opened ? 0.28 : 0.16}
                />
              )}
              {/* Chest base */}
              <rect
                x="22"
                y="54"
                width="76"
                height="44"
                rx="8"
                fill="#6D3DF5"
                stroke="#111318"
                strokeWidth="3"
              />
              {/* Gold vertical straps */}
              <rect x="34" y="54" width="8" height="44" fill="#FFB020" />
              <rect x="78" y="54" width="8" height="44" fill="#FFB020" />
              {/* Chest lid */}
              <g
                transform={opened ? 'translate(0, -14) rotate(-14 60 54)' : 'translate(0, 0)'}
                style={{ transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)' }}
              >
                <path
                  d="M 20 54 Q 20 30 60 30 Q 100 30 100 54 Z"
                  fill="#6D3DF5"
                  stroke="#111318"
                  strokeWidth="3"
                />
                <rect x="34" y="34" width="8" height="20" fill="#FFB020" />
                <rect x="78" y="34" width="8" height="20" fill="#FFB020" />
              </g>
              {/* Lock clasp */}
              <rect
                x="52"
                y="49"
                width="16"
                height="16"
                rx="4"
                fill={opened ? '#8B5CF6' : '#FFB020'}
                stroke="#111318"
                strokeWidth="2.5"
              />
              {opened && (
                <>
                  <circle cx="44" cy="24" r="4" fill="#8B5CF6" />
                  <circle cx="76" cy="22" r="5" fill="#FFB020" />
                  <circle cx="60" cy="16" r="3.5" fill="#6D3DF5" />
                </>
              )}
            </svg>
          </button>
        </div>

        {/* Tap progress pips */}
        {!opened ? (
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3].map((step) => (
                <span
                  key={step}
                  className={`h-2 w-8 rounded-full transition-colors ${
                    taps >= step ? 'bg-[#6D3DF5] dark:bg-violet-400' : 'bg-[var(--kq-surface-tint)]'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={handleTapChest}
              className="w-full min-h-[44px] rounded-2xl bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white border-b-[3px] border-[#5223C9] active:translate-y-[1px] active:border-b font-bold text-sm transition-colors"
            >
              Tap Chest ({taps}/3)
            </button>
          </div>
        ) : (
          <div className="kq-feedback-enter space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] text-center">
                <p className="text-base font-display font-bold text-[#6D3DF5] dark:text-violet-300 tabular-nums flex items-center justify-center gap-1">
                  <Sparkles className="w-4 h-4 text-[#FFB020]" />+{reward.sparks}
                </p>
                <p className="text-[11px] font-semibold text-[var(--kq-muted)]">Sparks</p>
              </div>
              <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] text-center">
                <p className="text-base font-display font-bold text-emerald-600 dark:text-emerald-400 tabular-nums flex items-center justify-center gap-1">
                  <Zap className="w-4 h-4 fill-current" />
                  {reward.doubleXpMinutes}m 2× XP
                </p>
                <p className="text-[11px] font-semibold text-[var(--kq-muted)]">Active Boost</p>
              </div>
            </div>
            {canShowBonusAd && (
              <button
                type="button"
                disabled={adBusy}
                onClick={async () => {
                  if (!onWatchAdDoubleBonus) return;
                  setAdBusy(true);
                  try {
                    const res = await onWatchAdDoubleBonus();
                    if (res !== false) {
                      setAdBonusClaimed(true);
                    }
                  } finally {
                    setAdBusy(false);
                  }
                }}
                className="w-full min-h-[42px] rounded-2xl bg-[var(--kq-surface-tint)] hover:bg-[var(--kq-accent-soft)] text-[var(--kq-accent-ink)] border border-[var(--kq-border)] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <PlayCircle className="w-4 h-4 shrink-0" />
                <span>Watch 5s Ad · +10 Bonus Sparks</span>
              </button>
            )}
            {adBonusClaimed && (
              <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1">
                <Check className="w-3.5 h-3.5 stroke-[3]" /> +10 Bonus Sparks added!
              </p>
            )}
            <button
              type="button"
              onClick={onClaim}
              className="w-full min-h-[44px] rounded-2xl bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white border-b-[3px] border-[#5223C9] active:translate-y-[1px] active:border-b font-bold text-sm transition-colors"
            >
              Collect Rewards
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
