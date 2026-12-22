import React, { useEffect } from 'react';
import { Award, Check, Copy, ExternalLink, Share2, Shield, Sparkles, X } from 'lucide-react';
import { AppLanguage } from '../types/knowiq';
import { getUiStrings } from '../data/uiStrings';
import { StreakMilestoneSpec, buildMilestoneShareText } from '../engine/streakMilestones';
import { buildInviteUrl, buildWhatsAppShareUrl } from '../utils/shareLoop';
import { useUnifiedShare } from '../hooks/useUnifiedShare';
import { ShareAnywhereModal } from './ShareAnywhereModal';
import { StreakFlame } from './StreakFlame';

export const StreakMilestoneModal: React.FC<{
  milestone: StreakMilestoneSpec;
  freezeGranted: boolean;
  inviteCode: string;
  skillIndex?: number;
  language?: AppLanguage;
  isChildSafe?: boolean;
  onClose: () => void;
}> = ({
  milestone,
  freezeGranted,
  inviteCode,
  skillIndex,
  language = 'en',
  isChildSafe = false,
  onClose,
}) => {
  const ui = getUiStrings(language);
  const { shareDrawerPayload, feedback, share, copy, closeShareDrawer } = useUnifiedShare(2200);
  const copied = feedback === 'copied';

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

  const shareText = buildMilestoneShareText(milestone, inviteCode, skillIndex);
  const inviteUrl = buildInviteUrl(inviteCode);
  const whatsappUrl = buildWhatsAppShareUrl(`${shareText} ${inviteUrl}`);

  const handleShare = () =>
    share({
      title: `${milestone.days}-Day KnowIQ Streak`,
      text: shareText,
      url: inviteUrl,
      inviteCode,
      dialogTitle: ui.shareYourStreakTitle,
      isChildSafe,
    });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ui.streakMilestoneLabel.replace('{N}', String(milestone.days))}
      className="kq-modal-backdrop fixed inset-0 z-[9992] flex items-center justify-center bg-slate-950/65 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="kq-modal-panel relative w-full max-w-sm rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] shadow-2xl p-6 text-center space-y-4 overflow-hidden">
        {/* Soft celebratory ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-56 h-36 rounded-full opacity-25 blur-2xl"
          style={{ backgroundColor: milestone.accentHex }}
        />

        <button
          type="button"
          onClick={onClose}
          aria-label={ui.dismissLabel}
          className="absolute top-3.5 right-3.5 z-10 w-8 h-8 rounded-full bg-[var(--kq-surface-tint)] text-[var(--kq-muted)] flex items-center justify-center hover:text-[var(--kq-text)]"
        >
          <X className="w-4 h-4" />
        </button>

        <div
          className="relative mx-auto w-20 h-20 rounded-2xl flex items-center justify-center border-2 shadow-lg"
          style={{
            borderColor: `${milestone.accentHex}66`,
            background: `radial-gradient(circle at 35% 30%, #FFFFFF, ${milestone.accentHex}28)`,
          }}
        >
          <StreakFlame days={milestone.days} size={42} lit />
        </div>

        <div className="relative space-y-1.5">
          <p
            className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider"
            style={{ color: milestone.accentHex }}
          >
            <Award className="w-3.5 h-3.5" />
            {ui.streakMilestoneLabel.replace('{N}', String(milestone.days))}
          </p>
          <h2 className="text-2xl font-display font-bold text-[var(--kq-text)]">{milestone.title}</h2>
          <p className="text-xs sm:text-sm text-[var(--kq-muted)] leading-relaxed">
            {milestone.subtitle}
          </p>
        </div>

        <div className={`relative grid gap-2.5 ${freezeGranted ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <div className="rounded-2xl bg-amber-500/10 border border-amber-500/25 p-3 flex flex-col items-center gap-1">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <p className="text-base font-display font-bold text-[var(--kq-text)]">
              +{milestone.rewardSparks} Sparks
            </p>
            <p className="text-[11px] font-medium text-[var(--kq-muted)]">{ui.milestoneBonusLabel}</p>
          </div>
          {freezeGranted && (
            <div className="rounded-2xl bg-sky-500/10 border border-sky-500/25 p-3 flex flex-col items-center gap-1">
              <Shield className="w-5 h-5 text-sky-500" />
              <p className="text-base font-display font-bold text-[var(--kq-text)]">+1 Freeze</p>
              <p className="text-[11px] font-medium text-[var(--kq-muted)]">{ui.streakShieldLabel}</p>
            </div>
          )}
        </div>

        <div className="relative space-y-2 pt-1">
          {isChildSafe ? (
            <button
              type="button"
              onClick={() => void copy(`${shareText} ${inviteUrl}`)}
              className="kq-btn-secondary w-full min-h-[42px] px-4 text-xs font-bold flex items-center justify-center gap-2"
            >
              {copied ? <Check className="w-4 h-4 text-teal-600 dark:text-teal-400" /> : <Copy className="w-4 h-4" />}
              {copied ? ui.copiedLabel : ui.copyMyMilestoneBtn}
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleShare()}
                className="kq-btn-secondary min-h-[42px] px-3 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                {copied ? <Check className="w-4 h-4 text-teal-600 dark:text-teal-400" /> : <Share2 className="w-4 h-4" />}
                {copied ? ui.copiedLabel : ui.shareBtn}
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-3 rounded-xl bg-teal-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-teal-700 transition-colors"
              >
                {ui.whatsappBtn}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="kq-btn-primary w-full min-h-[48px] px-4 text-sm font-bold"
          >
            {ui.keepGoingBtn}
          </button>
        </div>
      </div>
      <ShareAnywhereModal
        payload={shareDrawerPayload}
        language={language}
        onClose={closeShareDrawer}
      />
    </div>
  );
};
