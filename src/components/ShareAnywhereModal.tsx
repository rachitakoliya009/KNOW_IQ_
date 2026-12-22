import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Link2,
  Mail,
  MessageCircle,
  MessageSquare,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { AppLanguage } from '../types/knowiq';
import { getUiStrings } from '../data/uiStrings';
import { copyTextSafely } from '../utils/clipboard';
import {
  ShareChannelId,
  SharePayload,
  buildShareChannels,
  canUseNativeOrWebShare,
  triggerThreeTierShare,
} from '../utils/shareLoop';

interface ShareAnywhereModalProps {
  payload: SharePayload | null;
  language?: AppLanguage;
  onClose: () => void;
}

const CHANNEL_STYLE: Record<ShareChannelId, { className: string; icon: React.ReactNode }> = {
  whatsapp: {
    icon: <MessageCircle className="w-5 h-5" />,
    className: 'bg-[#25D366] hover:bg-[#1FB858] text-white',
  },
  telegram: {
    icon: <Send className="w-5 h-5" />,
    className: 'bg-[#0088CC] hover:bg-[#0077B3] text-white',
  },
  x: {
    icon: <span className="text-base font-black leading-none">𝕏</span>,
    className: 'bg-slate-900 hover:bg-black text-white dark:bg-slate-800 dark:hover:bg-slate-700',
  },
  facebook: {
    icon: <span className="text-base font-black leading-none">f</span>,
    className: 'bg-[#1877F2] hover:bg-[#166FE5] text-white',
  },
  sms: {
    icon: <MessageSquare className="w-5 h-5" />,
    className: 'bg-teal-600 hover:bg-teal-700 text-white',
  },
  email: {
    icon: <Mail className="w-5 h-5" />,
    className: 'bg-indigo-600 hover:bg-indigo-700 text-white',
  },
  linkedin: {
    icon: <span className="text-sm font-black leading-none">in</span>,
    className: 'bg-[#0A66C2] hover:bg-[#0958A8] text-white',
  },
  reddit: {
    icon: <span className="text-sm font-black leading-none">r/</span>,
    className: 'bg-[#FF4500] hover:bg-[#E03D00] text-white',
  },
};

export const ShareAnywhereModal: React.FC<ShareAnywhereModalProps> = ({
  payload,
  language = 'en',
  onClose,
}) => {
  const [copiedTarget, setCopiedTarget] = useState<'code' | 'link' | null>(null);
  const ui = getUiStrings(language);

  useEffect(() => {
    if (!payload) return;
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
  }, [payload, onClose]);

  if (!payload) return null;

  const isChildSafe = Boolean(payload.isChildSafe);
  const fullMessage = payload.url ? `${payload.text} ${payload.url}` : payload.text;
  const cleanCode = (payload.inviteCode ?? '').trim().toUpperCase();
  const showSystemButton = canUseNativeOrWebShare(isChildSafe);
  const channels = buildShareChannels(payload, false);

  const handleCopy = async (kind: 'code' | 'link', value: string) => {
    await copyTextSafely(value);
    setCopiedTarget(kind);
    window.setTimeout(() => setCopiedTarget(null), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ui.shareAnywhereTitle}
      className="kq-modal-backdrop fixed inset-0 z-[9994] flex items-end sm:items-center justify-center bg-slate-950/65 p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="kq-modal-panel w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] shadow-2xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[var(--kq-accent-soft)] text-[var(--kq-accent-ink)] flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-display font-bold text-[var(--kq-text)] truncate">
                {payload.dialogTitle || ui.shareAnywhereTitle}
              </h2>
              <p className="text-[11px] text-[var(--kq-muted)] truncate">
                {isChildSafe ? ui.safeModeShareNote : ui.shareInviteSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ui.dismissLabel}
            className="w-9 h-9 rounded-full bg-[var(--kq-surface-tint)] text-[var(--kq-muted)] hover:text-[var(--kq-text)] flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Invite code pill */}
        {cleanCode && (
          <button
            type="button"
            onClick={() => void handleCopy('code', cleanCode)}
            className="w-full p-3 rounded-2xl bg-[var(--kq-bg)] border border-dashed border-[var(--kq-accent)]/40 hover:border-[var(--kq-accent)] flex items-center justify-between gap-3 transition-colors cursor-pointer"
          >
            <div className="text-left min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--kq-muted)]">
                {ui.referralCodeLabel}
              </p>
              <p className="text-lg font-display font-bold tracking-[0.18em] text-[var(--kq-accent-ink)] tabular-nums">
                {cleanCode}
              </p>
            </div>
            <span className="min-h-[34px] px-3 rounded-xl bg-[var(--kq-accent-soft)] text-[var(--kq-accent-ink)] text-xs font-bold inline-flex items-center gap-1.5 shrink-0">
              {copiedTarget === 'code' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  {ui.copiedLabel}
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  {ui.copyCodeBtn}
                </>
              )}
            </span>
          </button>
        )}

        {/* Social channels grid (hidden in Under-13 Child Safe Mode) */}
        {channels.length > 0 && (
          <div className="grid grid-cols-3 gap-2.5">
            {channels.map((ch) => {
              const style = CHANNEL_STYLE[ch.id];
              return (
                <a
                  key={ch.id}
                  href={ch.href}
                  target={ch.isExternal ? '_blank' : undefined}
                  rel={ch.isExternal ? 'noopener noreferrer' : undefined}
                  className={`min-h-[68px] rounded-2xl p-2.5 flex flex-col items-center justify-center gap-1.5 text-xs font-bold transition-transform active:scale-[0.97] ${style.className}`}
                >
                  {style.icon}
                  <span className="truncate max-w-full">{ch.label}</span>
                </a>
              );
            })}
          </div>
        )}

        {/* Primary copy / native share actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleCopy('link', fullMessage)}
            className="min-h-[44px] px-4 rounded-xl bg-[var(--kq-surface-tint)] hover:bg-[var(--kq-accent-soft)] text-[var(--kq-text)] border border-[var(--kq-border)] text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {copiedTarget === 'link' ? (
              <>
                <Check className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                {ui.copiedLabel}
              </>
            ) : (
              <>
                <Link2 className="w-4 h-4 text-[var(--kq-accent-ink)]" />
                {ui.copyFullMessageBtn}
              </>
            )}
          </button>

          {showSystemButton && (
            <button
              type="button"
              onClick={() => {
                void triggerThreeTierShare({ ...payload, isChildSafe: false });
              }}
              className="kq-btn-primary min-h-[44px] px-4 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              {ui.moreAppsBtn}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
