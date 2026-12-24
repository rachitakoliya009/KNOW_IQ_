import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Share2,
  X,
} from 'lucide-react';
import { AppLanguage, AvatarRecipe } from '../types/knowiq';
import { getCopyDeck } from '../data/i18n';
import { getUiStrings } from '../data/uiStrings';
import { getMindRank } from '../engine/gamification';
import { SharePayload, buildInviteUrl, buildShareChannels } from '../utils/shareLoop';
import {
  KnowIqShareCardData,
  SHARE_CARD_THEMES,
  ShareCardTheme,
  buildViralChallengeMessage,
  buildViralScorecardMessage,
  copyImageBlobToClipboard,
  downloadBlobAsPng,
  renderKnowIqShareCardBlob,
} from '../utils/shareCardGenerator';
import { useUnifiedShare } from '../hooks/useUnifiedShare';
import { ShareAnywhereModal } from './ShareAnywhereModal';
import { resolveAvatarShareUrl } from './AvatarRenderer';

export const ShareStoryModal: React.FC<{
  nickname: string;
  avatarRecipe: AvatarRecipe;
  xp: number;
  streakDays: number;
  chapterTitle: string;
  inviteCode: string;
  accuracyPct?: number;
  bestCombo?: number;
  starsEarned?: number;
  sessionTimeLabel?: string;
  headline?: string;
  iqIndex?: number;
  knowledgeLevel?: number;
  tasksCompleted?: number;
  leagueName?: string;
  calibrationLabel?: string;
  topSkill?: string;
  percentileLabel?: string;
  language?: AppLanguage;
  isChildSafe?: boolean;
  onClose: () => void;
}> = ({
  nickname,
  avatarRecipe,
  xp,
  streakDays,
  chapterTitle,
  inviteCode,
  accuracyPct,
  bestCombo,
  starsEarned,
  sessionTimeLabel,
  headline,
  iqIndex,
  knowledgeLevel,
  tasksCompleted,
  leagueName,
  calibrationLabel,
  topSkill,
  percentileLabel,
  language = 'en',
  isChildSafe = false,
  onClose,
}) => {
  const copy = getCopyDeck(language);
  const ui = getUiStrings(language);
  const mindRank = getMindRank(xp);
  const [selectedTheme, setSelectedTheme] = useState<ShareCardTheme>('obsidian');
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const { shareDrawerPayload, share, copy: copySharedText, closeShareDrawer } = useUnifiedShare(2600);
  const appUrl = inviteCode && !isChildSafe ? buildInviteUrl(inviteCode) : 'https://knowiq.app';
  const hasCompletedTasks = tasksCompleted !== undefined && tasksCompleted > 0;
  const isChallengeMode = accuracyPct !== undefined;

  const shareText = useMemo(
    () =>
      isChallengeMode
        ? buildViralChallengeMessage({
            scorePct: accuracyPct,
            inviteCode: isChildSafe ? undefined : inviteCode,
            taskTitle: headline,
          })
        : buildViralScorecardMessage({
            nickname,
            iqIndex,
            knowledgeLevel,
            tasksCompleted,
            topSkill,
            percentileLabel,
            xp,
            streakDays,
            leagueName,
            inviteCode: isChildSafe ? undefined : inviteCode,
            isChildSafe,
          }),
    [
      isChallengeMode,
      accuracyPct,
      isChildSafe,
      inviteCode,
      headline,
      nickname,
      iqIndex,
      knowledgeLevel,
      tasksCompleted,
      topSkill,
      percentileLabel,
      xp,
      streakDays,
      leagueName,
    ]
  );

  const stat1Val =
    accuracyPct !== undefined
      ? `${accuracyPct}%`
      : knowledgeLevel !== undefined
        ? `${knowledgeLevel}`
        : `${streakDays}d`;
  const stat1Label =
    accuracyPct !== undefined
      ? copy.accuracyLabel
      : knowledgeLevel !== undefined
        ? copy.knowledgeLabel
        : copy.streakLabel;
  const stat2Val =
    bestCombo !== undefined
      ? `${bestCombo}x`
      : hasCompletedTasks
        ? `${tasksCompleted}`
        : `${streakDays}d`;
  const stat2Label =
    bestCombo !== undefined
      ? 'Combo'
      : hasCompletedTasks
        ? copy.tasksLabel
        : copy.streakLabel;
  const stat3Val = sessionTimeLabel ?? `${xp}`;
  const stat3Label = sessionTimeLabel ? 'Time' : copy.xpLabel;

  const cardData: KnowIqShareCardData = useMemo(
    () => ({
      mode: isChallengeMode ? 'challenge' : 'scorecard',
      theme: selectedTheme,
      nickname,
      avatarUrl: resolveAvatarShareUrl(avatarRecipe),
      subtitle: `${mindRank.title} · ${headline ?? leagueName ?? chapterTitle}`,
      badgeText: isChallengeMode ? 'Brain Challenge' : 'Brain Scorecard',
      heroLabel: isChallengeMode
        ? 'Task Score'
        : iqIndex !== undefined
          ? 'Skill Index'
          : 'Total XP',
      heroValue: isChallengeMode
        ? `${accuracyPct}%`
        : iqIndex !== undefined
          ? `${iqIndex}`
          : `${xp} XP`,
      heroSubtext: !isChallengeMode ? calibrationLabel : undefined,
      scorePct: accuracyPct,
      starsEarned: isChallengeMode ? starsEarned : undefined,
      highlightLeft: topSkill
        ? `Strongest: ${topSkill}`
        : headline
          ? headline
          : chapterTitle,
      highlightRight: percentileLabel || (isChallengeMode ? 'Beat my score!' : leagueName),
      stats: [
        { value: stat1Val, label: stat1Label },
        { value: stat2Val, label: stat2Label },
        { value: stat3Val, label: stat3Label },
      ],
      streakDays,
      inviteCode: isChildSafe ? undefined : inviteCode,
      shareUrl: isChildSafe ? undefined : appUrl,
      ctaText: isChallengeMode
        ? 'BEAT MY SCORE · +15 WELCOME SPARKS'
        : 'JOIN FREE · +15 WELCOME SPARKS',
      isChildSafe,
    }),
    [
      isChallengeMode,
      selectedTheme,
      nickname,
      avatarRecipe,
      mindRank.title,
      headline,
      leagueName,
      chapterTitle,
      iqIndex,
      accuracyPct,
      xp,
      calibrationLabel,
      starsEarned,
      topSkill,
      percentileLabel,
      stat1Val,
      stat1Label,
      stat2Val,
      stat2Label,
      stat3Val,
      stat3Label,
      streakDays,
      isChildSafe,
      inviteCode,
      appUrl,
    ]
  );

  // Live-render the actual 1080×1350 PNG card so preview matches the shared file pixel-for-pixel
  useEffect(() => {
    let active = true;
    void renderKnowIqShareCardBlob(cardData).then((blob) => {
      if (active && blob) setPreviewBlob(blob);
    });
    return () => {
      active = false;
    };
  }, [cardData]);

  useEffect(() => {
    if (!previewBlob) {
      setPreviewUrl(null);
      return;
    }
    const objUrl = URL.createObjectURL(previewBlob);
    setPreviewUrl(objUrl);
    return () => {
      URL.revokeObjectURL(objUrl);
    };
  }, [previewBlob]);

  const showNotice = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 2600);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const sharePayload: SharePayload = {
    title: isChallengeMode ? 'KnowIQ Challenge' : 'KnowIQ Scorecard',
    text: shareText,
    url: isChildSafe ? undefined : appUrl,
    inviteCode: isChildSafe ? undefined : inviteCode,
    dialogTitle: copy.myScorecard,
    isChildSafe,
    cardData,
  };
  const socialChannels = buildShareChannels(sharePayload, true);

  const safeFileBase = nickname.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'explorer';
  const imageFilename = `knowiq-${isChallengeMode ? 'challenge' : 'scorecard'}-${safeFileBase}.png`;

  const getOrRenderBlob = async () => {
    if (previewBlob) return previewBlob;
    return renderKnowIqShareCardBlob(cardData);
  };

  const copySummary = (platformName?: string) => {
    void copySharedText(isChildSafe ? shareText : `${shareText} ${appUrl}`);
    showNotice(platformName ? `${copy.copiedLabel} (${platformName})` : copy.copiedLabel);
  };

  const handleDownloadPng = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const blob = await getOrRenderBlob();
      if (!blob) {
        showNotice('Could not generate image');
        return;
      }
      downloadBlobAsPng(blob, imageFilename);
      showNotice(ui.pngSavedNotice);
    } finally {
      setExporting(false);
    }
  };

  const handleCopyImage = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const blob = await getOrRenderBlob();
      if (!blob) {
        showNotice('Could not generate image');
        return;
      }
      const copied = await copyImageBlobToClipboard(blob);
      if (copied) {
        showNotice('Card image copied! Paste into WhatsApp, Discord, or Email.');
      } else {
        downloadBlobAsPng(blob, imageFilename);
        showNotice(ui.pngSavedNotice);
      }
    } finally {
      setExporting(false);
    }
  };

  const handleNativeShare = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const blob = await getOrRenderBlob();
      const files = blob
        ? [new File([blob], imageFilename, { type: 'image/png' })]
        : undefined;
      const result = await share(
        {
          ...sharePayload,
          files,
          imageBlob: blob ?? undefined,
          imageFilename,
          cardData,
        },
        { childSafeCopyValue: shareText }
      );
      if (result === 'native' || result === 'web') {
        showNotice(ui.sharedScorecardNotice);
      }
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="kq-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={copy.myScorecard}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="kq-modal-panel w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-5 shadow-2xl space-y-3.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-display font-bold text-[var(--kq-text)]">
              {copy.myScorecard}
            </h2>
            {!isChildSafe && (
              <p className="text-[11px] text-[var(--kq-muted)]">
                Includes live QR code & app download details
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)] cursor-pointer"
            aria-label={copy.closeLabel}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pixel-exact live preview of the exported 1080×1350 PNG collector card */}
        <div className="mx-auto w-full max-w-[300px] aspect-[4/5] rounded-2xl overflow-hidden border border-[var(--kq-border)] shadow-xl bg-[#0B0D12] flex items-center justify-center">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="KnowIQ shareable card preview"
              className="w-full h-full object-cover"
            />
          ) : (
            <p className="text-xs font-semibold text-white/70">Rendering your card…</p>
          )}
        </div>

        {/* 3 Collector Edition Style Switcher */}
        <div className="flex items-center justify-center gap-1.5">
          {SHARE_CARD_THEMES.map((t) => {
            const active = selectedTheme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTheme(t.id)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
                  active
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

        {/* Primary Export Actions: Direct Share Card, Save PNG, Copy Image */}
        {isChildSafe ? (
          <div className="space-y-2.5">
            <button
              disabled={exporting}
              onClick={() => void handleDownloadPng()}
              className="w-full min-h-[44px] px-4 rounded-2xl bg-[#6D3DF5] hover:bg-[#5E2FE0] disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" /> {ui.saveOfflinePngBtn}
            </button>
            <p className="text-[11px] text-[var(--kq-muted)] text-center leading-relaxed">
              {ui.safeModeShareNote}
            </p>
          </div>
        ) : (
          <>
            <button
              disabled={exporting}
              onClick={() => void handleNativeShare()}
              className="kq-btn-primary w-full min-h-[46px] px-4 text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Share2 className="w-4 h-4" /> {ui.shareImageBtn}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                disabled={exporting}
                onClick={() => void handleDownloadPng()}
                className="min-h-[42px] px-3 rounded-xl bg-[var(--kq-surface-tint)] hover:bg-[var(--kq-accent-soft)] disabled:opacity-50 text-[var(--kq-text)] border border-[var(--kq-border)] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-[var(--kq-accent-ink)]" /> {ui.savePngBtn}
              </button>
              <button
                disabled={exporting}
                onClick={() => void handleCopyImage()}
                className="min-h-[42px] px-3 rounded-xl bg-[var(--kq-surface-tint)] hover:bg-[var(--kq-accent-soft)] disabled:opacity-50 text-[var(--kq-text)] border border-[var(--kq-border)] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <ImageIcon className="w-4 h-4 text-[var(--kq-accent-ink)]" /> Copy Image
              </button>
            </div>

            {statusNotice && (
              <p className="text-xs font-bold text-teal-600 dark:text-teal-400 text-center">
                {statusNotice}
              </p>
            )}

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <p className="text-xs font-bold text-[var(--kq-muted)]">{ui.shareLinkTextLabel}</p>
              <button
                onClick={() => copySummary()}
                className="px-3 py-1.5 rounded-lg bg-[var(--kq-surface-tint)] text-xs font-bold text-[var(--kq-text)] flex items-center gap-1 cursor-pointer"
              >
                {statusNotice ? (
                  <Check className="w-3.5 h-3.5 text-teal-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copy.copyLabel}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {socialChannels.map((ch) => (
                <a
                  key={ch.id}
                  href={ch.href}
                  target={ch.isExternal ? '_blank' : undefined}
                  rel={ch.isExternal ? 'noopener noreferrer' : undefined}
                  onClick={() => copySummary(ch.label)}
                  className="min-h-[38px] px-3 py-2 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] hover:border-[var(--kq-accent)] text-xs font-bold text-[var(--kq-text)] flex items-center justify-between transition-colors"
                >
                  <span className="truncate">{ch.label}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[var(--kq-muted)] shrink-0" />
                </a>
              ))}
            </div>
          </>
        )}

        {isChildSafe && statusNotice && (
          <p className="text-xs font-bold text-teal-600 dark:text-teal-400 text-center">
            {statusNotice}
          </p>
        )}

        <button
          onClick={onClose}
          className="w-full min-h-[40px] rounded-xl text-xs sm:text-sm font-bold text-[var(--kq-accent-ink)] hover:bg-[var(--kq-surface-tint)] cursor-pointer"
        >
          {copy.closeLabel}
        </button>
      </div>
      <ShareAnywhereModal
        payload={shareDrawerPayload}
        language={language}
        onClose={closeShareDrawer}
      />
    </div>
  );
};
