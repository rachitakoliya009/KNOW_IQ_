import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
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
import {
  SHARE_CARD_THEMES,
  ShareCardTheme,
  copyImageBlobToClipboard,
  downloadBlobAsPng,
  renderKnowIqShareCardBlob,
} from '../utils/shareCardGenerator';

interface ShareAnywhereModalProps {
  payload: SharePayload | null;
  language?: AppLanguage;
  onClose: () => void;
}

const CHANNEL_STYLE: Record<ShareChannelId, { className: string; icon: React.ReactNode }> = {
  whatsapp: {
    icon: <MessageCircle className="w-4 h-4" />,
    className: 'bg-[#25D366] hover:bg-[#1FB858] text-white',
  },
  telegram: {
    icon: <Send className="w-4 h-4" />,
    className: 'bg-[#0088CC] hover:bg-[#0077B3] text-white',
  },
  x: {
    icon: <span className="text-sm font-black leading-none">𝕏</span>,
    className: 'bg-slate-900 hover:bg-black text-white dark:bg-slate-800 dark:hover:bg-slate-700',
  },
  facebook: {
    icon: <span className="text-sm font-black leading-none">f</span>,
    className: 'bg-[#1877F2] hover:bg-[#166FE5] text-white',
  },
  linkedin: {
    icon: <span className="text-xs font-black leading-none">in</span>,
    className: 'bg-[#0A66C2] hover:bg-[#0958A8] text-white',
  },
  reddit: {
    icon: <span className="text-xs font-black leading-none">r/</span>,
    className: 'bg-[#FF4500] hover:bg-[#E03D00] text-white',
  },
  sms: {
    icon: <MessageSquare className="w-4 h-4" />,
    className: 'bg-teal-600 hover:bg-teal-700 text-white',
  },
  email: {
    icon: <Mail className="w-4 h-4" />,
    className: 'bg-indigo-600 hover:bg-indigo-700 text-white',
  },
};

export const ShareAnywhereModal: React.FC<ShareAnywhereModalProps> = ({
  payload,
  language = 'en',
  onClose,
}) => {
  const [copiedTarget, setCopiedTarget] = useState<'code' | 'link' | 'image' | 'saved' | null>(null);
  const [imageNote, setImageNote] = useState<string | null>(null);
  const [activeTheme, setActiveTheme] = useState<ShareCardTheme>('obsidian');
  const [activeBlob, setActiveBlob] = useState<Blob | null>(null);
  const [renderingTheme, setRenderingTheme] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const ui = getUiStrings(language);

  useEffect(() => {
    setActiveTheme(payload?.cardData?.theme ?? 'obsidian');
    setActiveBlob(payload?.imageBlob ?? null);
  }, [payload]);

  useEffect(() => {
    if (!activeBlob) {
      setPreviewUrl(null);
      return;
    }
    const objUrl = URL.createObjectURL(activeBlob);
    setPreviewUrl(objUrl);
    return () => {
      URL.revokeObjectURL(objUrl);
    };
  }, [activeBlob]);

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
  const channels = buildShareChannels(payload, true);
  const filename = payload.imageFilename || 'knowiq-card.png';

  const handleSelectTheme = async (theme: ShareCardTheme) => {
    if (!payload.cardData || theme === activeTheme || renderingTheme) return;
    setActiveTheme(theme);
    setRenderingTheme(true);
    try {
      const nextBlob = await renderKnowIqShareCardBlob({ ...payload.cardData, theme });
      if (nextBlob) setActiveBlob(nextBlob);
    } finally {
      setRenderingTheme(false);
    }
  };

  const flashTarget = (target: 'code' | 'link' | 'image' | 'saved', note?: string) => {
    setCopiedTarget(target);
    if (note) setImageNote(note);
    window.setTimeout(() => {
      setCopiedTarget((curr) => (curr === target ? null : curr));
      if (note) setImageNote((curr) => (curr === note ? null : curr));
    }, 2200);
  };

  const handleCopy = async (kind: 'code' | 'link', value: string) => {
    await copyTextSafely(value);
    flashTarget(kind);
  };

  const handleCopyImage = async () => {
    if (!activeBlob) return;
    const ok = await copyImageBlobToClipboard(activeBlob);
    if (ok) {
      flashTarget('image', 'Card image copied — paste right into WhatsApp, Discord, or Email.');
    } else {
      downloadBlobAsPng(activeBlob, filename);
      flashTarget('saved', 'Saved card PNG so you can attach it anywhere.');
    }
  };

  const handleDownloadPng = () => {
    if (!activeBlob) return;
    downloadBlobAsPng(activeBlob, filename);
    flashTarget('saved', ui.pngSavedNotice);
  };

  const handleShareNative = () => {
    const files = activeBlob
      ? [new File([activeBlob], filename, { type: 'image/png' })]
      : undefined;
    void triggerThreeTierShare({ ...payload, isChildSafe: false, files });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ui.shareAnywhereTitle}
      className="kq-modal-backdrop fixed inset-0 z-[9994] flex items-end sm:items-center justify-center bg-slate-950/70 p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="kq-modal-panel w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] shadow-2xl p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3.5">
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
                {isChildSafe ? ui.safeModeShareNote : 'QR code & app download info included'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ui.dismissLabel}
            className="w-9 h-9 rounded-full bg-[var(--kq-surface-tint)] text-[var(--kq-muted)] hover:text-[var(--kq-text)] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live generated PNG card preview + collector theme switcher */}
        {previewUrl && activeBlob && (
          <div className="space-y-2.5">
            <div className="relative mx-auto w-full max-w-[290px] aspect-[4/5] rounded-2xl overflow-hidden border border-[var(--kq-border)] shadow-xl bg-[#0B0D12]">
              <img
                src={previewUrl}
                alt="KnowIQ share card preview"
                className={`w-full h-full object-cover transition-opacity duration-150 ${
                  renderingTheme ? 'opacity-60' : 'opacity-100'
                }`}
              />
            </div>

            {payload.cardData && (
              <div className="flex items-center justify-center gap-1.5">
                {SHARE_CARD_THEMES.map((t) => {
                  const selected = activeTheme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={renderingTheme}
                      onClick={() => void handleSelectTheme(t.id)}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer border ${
                        selected
                          ? 'bg-[var(--kq-text)] text-[var(--kq-surface)] border-[var(--kq-text)]'
                          : 'bg-[var(--kq-surface-tint)] text-[var(--kq-text)] border-[var(--kq-border)] hover:border-[var(--kq-accent)]'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-black/20 shrink-0"
                        style={{ backgroundColor: t.swatch }}
                        aria-hidden="true"
                      />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownloadPng}
                className="min-h-[42px] px-3 rounded-xl bg-[var(--kq-accent)] hover:opacity-95 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-opacity cursor-pointer"
              >
                {copiedTarget === 'saved' ? (
                  <>
                    <Check className="w-4 h-4" />
                    Saved
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    {ui.savePngBtn}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => void handleCopyImage()}
                className="min-h-[42px] px-3 rounded-xl bg-[var(--kq-surface-tint)] hover:bg-[var(--kq-accent-soft)] text-[var(--kq-text)] border border-[var(--kq-border)] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                {copiedTarget === 'image' ? (
                  <>
                    <Check className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <ImageIcon className="w-4 h-4 text-[var(--kq-accent-ink)]" />
                    Copy Image
                  </>
                )}
              </button>
            </div>

            {imageNote && (
              <p className="text-[11px] font-semibold text-teal-600 dark:text-teal-400 text-center">
                {imageNote}
              </p>
            )}
          </div>
        )}

        {/* Included app download message preview */}
        {!isChildSafe && (
          <div className="p-3 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[var(--kq-muted)]">
                Message sent with your card
              </span>
              {cleanCode && (
                <button
                  type="button"
                  onClick={() => void handleCopy('code', cleanCode)}
                  className="text-[11px] font-bold text-[var(--kq-accent-ink)] inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedTarget === 'code' ? (
                    <>
                      <Check className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                      {cleanCode}
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Code {cleanCode}
                    </>
                  )}
                </button>
              )}
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--kq-text)] whitespace-pre-line line-clamp-4">
              {fullMessage}
            </p>
          </div>
        )}

        {/* All 8 social channels grid (hidden in Under-13 Child Safe Mode) */}
        {channels.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold text-[var(--kq-muted)] text-center">
              Share directly on any app
            </p>
            <div className="grid grid-cols-4 gap-2">
              {channels.map((ch) => {
                const style = CHANNEL_STYLE[ch.id];
                return (
                  <a
                    key={ch.id}
                    href={ch.href}
                    target={ch.isExternal ? '_blank' : undefined}
                    rel={ch.isExternal ? 'noopener noreferrer' : undefined}
                    className={`min-h-[58px] rounded-2xl p-2 flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-transform active:scale-[0.97] ${style.className}`}
                  >
                    {style.icon}
                    <span className="truncate max-w-full">{ch.label}</span>
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {/* Primary copy / native share actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleCopy('link', fullMessage)}
            className="min-h-[42px] px-3 rounded-xl bg-[var(--kq-surface-tint)] hover:bg-[var(--kq-accent-soft)] text-[var(--kq-text)] border border-[var(--kq-border)] text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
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
              onClick={handleShareNative}
              className="kq-btn-primary min-h-[42px] px-3 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              {activeBlob ? 'Share Image' : ui.moreAppsBtn}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
