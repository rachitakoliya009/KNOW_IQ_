import React, { Suspense, lazy, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  Check,
  Cloud,
  CloudOff,
  Contrast,
  Copy,
  Download,
  Eye,
  Globe2,
  LogIn,
  LogOut,
  Moon,
  Pencil,
  PlayCircle,
  RotateCcw,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  Type,
  Upload,
  UserPen,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AGE_MODES,
  AppLanguage,
  AppThemeMode,
  AvatarRecipe,
  InviteRewardState,
  ResourceTimerState,
  StreakState,
  TextComfortScale,
  UserProfile,
  ageToAgeMode,
  effectiveAgeMode,
} from '../types/knowiq';
import { VIDEO_LANGUAGES, getCountryFlag } from '../data/localesAndCountries';
import { buildInviteSharePayload } from '../utils/shareLoop';
import { useUnifiedShare } from '../hooks/useUnifiedShare';
import { ShareAnywhereModal } from '../components/ShareAnywhereModal';
import { MAX_BACKUP_JSON_BYTES } from '../utils/stateSanitizer';
import { getCopyDeck } from '../data/i18n';
import { getUiStrings } from '../data/uiStrings';
import { getMindRank } from '../engine/gamification';
import { getAdConfig } from '../ads/adConfig';
import { NativeFeedAdCard } from '../components/NativeFeedAdCard';
import { WORLD_ARTIFACTS, WorldArtifactSpec } from '../three/realWorldCatalog';
import { Stat3DIcon, World3DMedallion } from '../components/RealWorld3DBadge';
import { AVATAR_3D_PRESETS, AvatarBuilderModal, AvatarPortrait } from '../components/AvatarRenderer';
import { HomeWidgetSetupSteps, KnowIQWidgetPreview } from '../components/HomeWidgetGuide';
import { ParentGateModal } from '../components/ParentGateModal';
import { AppErrorBoundary } from '../components/AppErrorBoundary';
import { ModalLoadingShell } from '../components/LoadingTransitions';

const Artifact3DModal = lazy(() =>
  import('../components/Artifact3DModal').then((m) => ({ default: m.Artifact3DModal }))
);
import { InfoPageId } from '../hooks/useAppRouter';
import { AdConsentPreference } from '../ads/adManager';
import {
  REMINDER_HOUR_OPTIONS,
  getWebNotificationPermission,
  normalizeReminderHour,
  requestStreakNotificationPermission,
} from '../utils/notifications';

type PendingGatedAction =
  | { kind: 'EDIT_PROFILE' }
  | { kind: 'RESET_PROGRESS' }
  | null;

export const MeScreen: React.FC<{
  profile: UserProfile;
  themeMode: AppThemeMode;
  streak: StreakState;
  resources: ResourceTimerState;
  inviteRewards: InviteRewardState;
  unlimitedHintsActive: boolean;
  unlimitedHeartsActive: boolean;
  chapterTitle: string;
  currentWorldNumber?: number;
  unlockedWorldCount?: number;
  unlockedTrophyCount?: number;
  totalTrophyCount?: number;
  cloudUserEmail?: string | null;
  cloudSyncStatus?: 'guest' | 'syncing' | 'synced' | 'error';
  onSignInGoogle?: () => Promise<void>;
  onSignOutGoogle?: () => Promise<void>;
  onExportBackup?: () => void;
  onImportBackup?: (rawJson: string) => { ok: boolean; message: string };
  onOpenInfoPage?: (page: InfoPageId) => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onTogglePinWidget?: () => void;
  onToggleTheme: (mode: AppThemeMode) => void;
  onResetAll: () => void;
  adConsent?: AdConsentPreference;
  onChangeAdConsent?: (pref: AdConsentPreference) => void;
  rewardedAdsRemaining?: number;
  onPreviewRewardedAd?: () => void;
  onPreviewInterstitialAd?: () => void;
  onSendTestReminder?: () => Promise<'sent' | 'denied' | 'unsupported'>;
}> = ({
  profile,
  themeMode,
  streak,
  resources,
  inviteRewards,
  unlimitedHintsActive,
  unlimitedHeartsActive,
  chapterTitle,
  currentWorldNumber = 1,
  unlockedWorldCount = 1,
  unlockedTrophyCount,
  totalTrophyCount,
  cloudUserEmail,
  cloudSyncStatus = 'guest',
  onSignInGoogle,
  onSignOutGoogle,
  onExportBackup,
  onImportBackup,
  onOpenInfoPage,
  onUpdateProfile,
  onTogglePinWidget,
  onToggleTheme,
  onResetAll,
  adConsent = 'personalized',
  onChangeAdConsent,
  rewardedAdsRemaining = 5,
  onPreviewRewardedAd,
  onPreviewInterstitialAd,
  onSendTestReminder,
}) => {
  const [showAdPreview, setShowAdPreview] = useState(false);
  const [showAdvancedPrivacy, setShowAdvancedPrivacy] = useState(false);
  const [reminderNotice, setReminderNotice] = useState<string | null>(null);
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    getWebNotificationPermission()
  );
  const [showAvatarStudio, setShowAvatarStudio] = useState(false);
  const [avatarStudioCategory, setAvatarStudioCategory] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [showWidgetGuide, setShowWidgetGuide] = useState(false);
  const [activeArtifact, setActiveArtifact] = useState<WorldArtifactSpec | null>(null);
  const {
    shareDrawerPayload,
    copiedKey,
    share: triggerUnifiedShare,
    copy: copyUnified,
    closeShareDrawer,
  } = useUnifiedShare(1800);
  const copiedCode = copiedKey === 'me-code';
  const [confirmReset, setConfirmReset] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(profile.nickname);
  const [draftAge, setDraftAge] = useState(String(profile.age));
  const [draftEmail, setDraftEmail] = useState(profile.email ?? '');
  const [draftPhone, setDraftPhone] = useState(profile.phone ?? '');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [gatedAction, setGatedAction] = useState<PendingGatedAction>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const safeUnlockedWorlds = Math.max(1, Math.min(WORLD_ARTIFACTS.length, unlockedWorldCount));

  const copy = getCopyDeck(profile.language);
  const ui = getUiStrings(profile.language);
  const level = Math.floor(streak.xp / 60) + 1;
  const flag = getCountryFlag(profile.country);
  const effMode = effectiveAgeMode(profile.ageMode);
  const ageSpec = AGE_MODES[effMode];
  const isChildSafe = ageSpec.isUnder13;

  const textScale: TextComfortScale =
    profile.textScale === 'comfortable' ? 'comfortable' : 'standard';
  const soundEnabled = profile.soundEnabled ?? true;
  const voiceGuideEnabled = Boolean(profile.voiceGuideEnabled);
  const reducedMotion = profile.reducedMotion ?? false;
  const highContrast = profile.highContrast ?? false;

  const openProfileEditor = () => {
    setDraftName(profile.nickname);
    setDraftAge(String(profile.age));
    setDraftEmail(profile.email ?? cloudUserEmail ?? '');
    setDraftPhone(profile.phone ?? '');
    setProfileError(null);
    if (isChildSafe) {
      setGatedAction({ kind: 'EDIT_PROFILE' });
    } else {
      setEditingProfile(true);
    }
  };

  const handleSaveProfile = () => {
    const cleanName = draftName.trim().slice(0, 24) || 'Explorer';
    const parsedAge = Math.max(3, Math.min(99, parseInt(draftAge, 10) || profile.age));
    const cleanEmail = draftEmail.trim().slice(0, 120);
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setProfileError('Please enter a valid email address or leave it blank.');
      return;
    }
    const cleanPhone = draftPhone.replace(/[^\d+\-() ]/g, '').trim().slice(0, 20);
    setProfileError(null);
    onUpdateProfile({
      nickname: cleanName,
      age: parsedAge,
      ageMode: ageToAgeMode(parsedAge),
      email: cleanEmail || undefined,
      phone: cleanPhone || undefined,
    });
    setEditingProfile(false);
  };

  const handleRequestReset = () => {
    if (isChildSafe) {
      setGatedAction({ kind: 'RESET_PROGRESS' });
    } else {
      setConfirmReset(true);
    }
  };

  return (
    <div className="max-w-[var(--phi-measure-focus)] mx-auto space-y-6">
      {activeArtifact && (
        <AppErrorBoundary
          compact
          sectionName="Relic Inspector"
          resetKey={activeArtifact.worldId}
          onFallbackAction={() => setActiveArtifact(null)}
          fallbackActionLabel="Close"
        >
          <Suspense
            fallback={
              <ModalLoadingShell
                kind="artifact"
                title={activeArtifact.name}
                onClose={() => setActiveArtifact(null)}
              />
            }
          >
            <Artifact3DModal artifact={activeArtifact} onClose={() => setActiveArtifact(null)} />
          </Suspense>
        </AppErrorBoundary>
      )}
      {showAvatarStudio && (
        <AvatarBuilderModal
          initialRecipe={profile.avatarRecipe}
          xp={streak.xp}
          initialCategory={avatarStudioCategory}
          onClose={() => setShowAvatarStudio(false)}
          onSave={(recipe: AvatarRecipe) => {
            onUpdateProfile({ avatarRecipe: recipe });
            setShowAvatarStudio(false);
          }}
        />
      )}

      {gatedAction && (
        <ParentGateModal
          actionLabel={
            gatedAction.kind === 'EDIT_PROFILE'
              ? 'edit learner age & profile'
              : 'reset learning progress'
          }
          onCancel={() => setGatedAction(null)}
          onSuccess={() => {
            const action = gatedAction;
            setGatedAction(null);
            if (action.kind === 'EDIT_PROFILE') {
              setEditingProfile(true);
            } else if (action.kind === 'RESET_PROGRESS') {
              setConfirmReset(true);
            }
          }}
        />
      )}

      {/* Profile Hero Card */}
      <section className="kq-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                const cur = AVATAR_3D_PRESETS.find(
                  (p) => p.id === (profile.avatarRecipe.portraitPresetId ?? 'male_scholar')
                );
                setAvatarStudioCategory(cur?.genderHint ?? 'Male');
                setShowAvatarStudio(true);
              }}
              className="relative group shrink-0 cursor-pointer rounded-2xl focus:outline-none focus:ring-2 focus:ring-[var(--kq-accent)]"
              aria-label="Change avatar"
            >
              <AvatarPortrait
                recipe={profile.avatarRecipe}
                size={64}
                roundedSquare
                xp={streak.xp}
                showLevelBadge
              />
            </button>
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-lg font-display font-bold text-[var(--kq-text)] truncate">
                  {profile.nickname}
                </h1>
                <span className="text-xs font-bold text-[#6D3DF5] dark:text-violet-300 tabular-nums shrink-0">
                  Lv.{level}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-[var(--kq-muted)] min-w-0">
                <World3DMedallion worldNumber={currentWorldNumber} size={20} />
                <span className="truncate">
                  {flag} {chapterTitle}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <button
              onClick={openProfileEditor}
              className="min-h-[38px] px-3.5 rounded-full bg-[var(--kq-surface-tint)]/75 hover:bg-[var(--kq-surface-tint)] text-xs font-bold text-[var(--kq-text)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" /> Edit
            </button>
            <button
              onClick={() => {
                const cur = AVATAR_3D_PRESETS.find(
                  (p) => p.id === (profile.avatarRecipe.portraitPresetId ?? 'male_scholar')
                );
                setAvatarStudioCategory(cur?.genderHint ?? 'Male');
                setShowAvatarStudio(true);
              }}
              className="min-h-[38px] px-3.5 rounded-full bg-gradient-to-r from-[#6D3DF5] to-[#7C4DFF] hover:brightness-105 text-white active:scale-[0.97] font-bold text-xs inline-flex items-center gap-1.5 transition-all cursor-pointer shadow-[0_6px_16px_-6px_rgba(109,61,245,0.65)]"
            >
              <UserPen className="w-3.5 h-3.5" aria-hidden="true" /> {copy.editAvatar}
            </button>
          </div>
        </div>

        {/* Next Mind Rank Progress Strip — minimal */}
        {(() => {
          const rank = getMindRank(streak.xp);
          return (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="text-[var(--kq-text)]">{rank.title}</span>
                <span className="text-[var(--kq-muted)] tabular-nums">
                  {rank.xpToNext > 0 ? `+${rank.xpToNext} XP` : 'Max'}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#7C4DFF] to-[#14B8A6] transition-all duration-300"
                  style={{ width: `${Math.max(6, rank.progressPct)}%` }}
                />
              </div>
            </div>
          );
        })()}

        {editingProfile && (
          <div className="kq-panel-fade pt-4 border-t border-[var(--kq-border)]/35 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-[var(--kq-muted)] mb-1">
                  Name
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--kq-surface-tint)]/55 text-sm font-semibold text-[var(--kq-text)] focus:outline-none focus:ring-2 focus:ring-[#6D3DF5]/35"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[var(--kq-muted)] mb-1">
                  Age
                </label>
                <input
                  type="number"
                  min={3}
                  max={99}
                  value={draftAge}
                  onChange={(e) => setDraftAge(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--kq-surface-tint)]/55 text-sm font-semibold text-[var(--kq-text)] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#6D3DF5]/35"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[var(--kq-muted)] mb-1">
                  Email
                </label>
                <input
                  type="email"
                  inputMode="email"
                  maxLength={120}
                  placeholder="you@example.com"
                  value={draftEmail}
                  onChange={(e) => setDraftEmail(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--kq-surface-tint)]/55 text-sm font-semibold text-[var(--kq-text)] focus:outline-none focus:ring-2 focus:ring-[#6D3DF5]/35"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[var(--kq-muted)] mb-1">
                  Phone
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  maxLength={20}
                  placeholder="+91 98765 43210"
                  value={draftPhone}
                  onChange={(e) => setDraftPhone(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--kq-surface-tint)]/55 text-sm font-semibold text-[var(--kq-text)] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#6D3DF5]/35"
                />
              </div>
            </div>
            {profileError && (
              <p className="text-xs font-semibold text-rose-500" role="alert">
                {profileError}
              </p>
            )}
            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={handleSaveProfile}
                className="min-h-[40px] px-4 rounded-full bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white active:scale-[0.98] text-xs font-bold shadow-sm transition-all cursor-pointer"
              >
                Save
              </button>
              <button
                onClick={() => setEditingProfile(false)}
                className="min-h-[40px] px-4 rounded-full bg-[var(--kq-surface-tint)]/75 hover:bg-[var(--kq-surface-tint)] text-xs font-bold text-[var(--kq-muted)] transition-colors cursor-pointer"
              >
                {copy.cancelLabel}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Unified Quick Stats Strip (Streak, XP, Hearts, Hints) — single card, zero box clutter */}
      <section className="kq-card grid grid-cols-2 sm:grid-cols-4 overflow-hidden">
        <div className="p-4 flex items-center gap-3 border-r border-b sm:border-b-0 border-[var(--kq-border)]/35">
          <Stat3DIcon kind="streak" size={38} />
          <div className="min-w-0">
            <p className="text-base font-display font-bold text-[var(--kq-text)] tabular-nums leading-tight">
              {streak.currentStreak}d
            </p>
            <p className="text-[11px] font-semibold text-[var(--kq-muted)] truncate">
              {copy.streakLabel}
            </p>
          </div>
        </div>

        <div className="p-4 flex items-center gap-3 border-b sm:border-b-0 sm:border-r border-[var(--kq-border)]/35">
          <Stat3DIcon kind="xp" size={38} />
          <div className="min-w-0">
            <p className="text-base font-display font-bold text-[#6D3DF5] dark:text-violet-300 tabular-nums leading-tight truncate">
              {streak.xp.toLocaleString()}
            </p>
            <p className="text-[11px] font-semibold text-[var(--kq-muted)] truncate">
              Total {copy.xpLabel}
            </p>
          </div>
        </div>

        <div className="p-4 flex items-center gap-3 border-r border-[var(--kq-border)]/35">
          <Stat3DIcon kind="hearts" size={38} />
          <div className="min-w-0">
            <p className="text-base font-display font-bold text-rose-500 tabular-nums leading-tight">
              {unlimitedHeartsActive ? '∞' : resources.heartsRemaining}
            </p>
            <p className="text-[11px] font-semibold text-[var(--kq-muted)] truncate">
              Hearts
            </p>
          </div>
        </div>

        <div className="p-4 flex items-center gap-3">
          <Stat3DIcon kind="hints" size={38} />
          <div className="min-w-0">
            <p className="text-base font-display font-bold text-[#FFB020] tabular-nums leading-tight">
              {unlimitedHintsActive ? '∞' : resources.hintsRemaining}
            </p>
            <p className="text-[11px] font-semibold text-[var(--kq-muted)] truncate">
              {copy.hintLabel}
            </p>
          </div>
        </div>
      </section>

      {/* World Trophies Shelf — zero filler copy */}
      <section className="kq-card p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-display font-bold text-[var(--kq-text)]">
            World Trophies
          </h2>
          <span className="text-xs font-bold text-[#6D3DF5] dark:text-violet-300 tabular-nums">
            {safeUnlockedWorlds}/{WORLD_ARTIFACTS.length}
          </span>
        </div>

        <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1 snap-x kq-no-scrollbar">
          {WORLD_ARTIFACTS.map((artifact) => {
            const unlocked = artifact.worldNumber <= safeUnlockedWorlds;
            return (
              <button
                key={artifact.worldId}
                type="button"
                disabled={!unlocked}
                onClick={() => setActiveArtifact(artifact)}
                style={
                  unlocked
                    ? {
                        backgroundImage: `radial-gradient(ellipse at 50% 20%, ${artifact.accentHex}22 0%, transparent 72%)`,
                      }
                    : undefined
                }
                className={`snap-start shrink-0 w-[98px] p-3 rounded-2xl flex flex-col items-center text-center gap-1.5 transition-all ${
                  unlocked
                    ? 'bg-[var(--kq-surface-tint)]/50 hover:bg-[var(--kq-surface-tint)]/80 active:scale-[0.96] cursor-pointer'
                    : 'bg-[var(--kq-surface-tint)]/25 opacity-45 cursor-not-allowed'
                }`}
              >
                <World3DMedallion
                  worldNumber={artifact.worldNumber}
                  size={44}
                  locked={!unlocked}
                />
                <p className="text-[11px] font-bold text-[var(--kq-text)] leading-tight line-clamp-1 w-full">
                  {artifact.name.split(' ').slice(0, 2).join(' ')}
                </p>
                <span
                  className="text-[11px] font-bold tabular-nums"
                  style={{ color: unlocked ? artifact.accentHex : 'var(--kq-muted)' }}
                >
                  {unlocked ? `W${artifact.worldNumber} · Inspect ↻` : `W${artifact.worldNumber}`}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Cloud Sync Card — ultra-minimal single row */}
      <section className="kq-card px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {cloudUserEmail ? (
              <span className="w-9 h-9 rounded-xl bg-teal-500/12 text-teal-600 dark:text-teal-300 flex items-center justify-center shrink-0">
                <Cloud className="w-4 h-4" aria-hidden="true" />
              </span>
            ) : (
              <span className="w-9 h-9 rounded-xl bg-[#6D3DF5]/12 text-[#6D3DF5] dark:text-violet-300 flex items-center justify-center shrink-0">
                <CloudOff className="w-4 h-4" aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[var(--kq-text)] truncate flex items-center gap-1.5">
                <span>{cloudUserEmail ? ui.cloudSyncActiveTitle : ui.cloudSyncTitle}</span>
                {cloudUserEmail && (
                  <span
                    aria-hidden="true"
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      cloudSyncStatus === 'syncing'
                        ? 'bg-amber-400 animate-pulse'
                        : cloudSyncStatus === 'error'
                          ? 'bg-rose-400'
                          : 'bg-teal-400'
                    }`}
                  />
                )}
              </h2>
              {cloudUserEmail && (
                <p className="text-[11px] text-[var(--kq-muted)] truncate">{cloudUserEmail}</p>
              )}
            </div>
          </div>

          {cloudUserEmail ? (
            <button
              disabled={authBusy}
              onClick={async () => {
                if (!onSignOutGoogle) return;
                setAuthBusy(true);
                try {
                  await onSignOutGoogle();
                } finally {
                  setAuthBusy(false);
                }
              }}
              className="min-h-[38px] px-3.5 rounded-full bg-[var(--kq-surface-tint)]/75 hover:bg-rose-500/12 hover:text-rose-600 dark:hover:text-rose-300 text-xs font-bold text-[var(--kq-text)] inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" /> Sign Out
            </button>
          ) : (
            <button
              disabled={authBusy}
              onClick={async () => {
                if (!onSignInGoogle) return;
                setAuthBusy(true);
                try {
                  await onSignInGoogle();
                } finally {
                  setAuthBusy(false);
                }
              }}
              className="min-h-[38px] px-4 rounded-full bg-gradient-to-r from-[#6D3DF5] to-[#7C4DFF] hover:brightness-105 text-white active:scale-[0.97] text-xs font-bold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50 transition-all shadow-[0_6px_16px_-6px_rgba(109,61,245,0.65)] cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              {authBusy ? '…' : 'Sign in'}
            </button>
          )}
        </div>
      </section>

      {/* Comfort — zero redundant labels, sleek iOS-style switches */}
      <section className="kq-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#6D3DF5] dark:text-violet-300" aria-hidden="true" />
          <h2 className="text-sm font-display font-bold text-[var(--kq-text)]">Comfort</h2>
        </div>

        {/* Display Theme — icons + 1-word labels speak for themselves */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => onToggleTheme('LIGHT')}
            aria-pressed={themeMode === 'LIGHT'}
            className={`min-h-[42px] px-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98] ${
              themeMode === 'LIGHT'
                ? 'bg-[#6D3DF5] text-white shadow-[0_6px_16px_-6px_rgba(109,61,245,0.6)]'
                : 'bg-[var(--kq-surface-tint)]/55 text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
            }`}
          >
            <Sun className="w-4 h-4" aria-hidden="true" /> {copy.whiteMode}
          </button>
          <button
            onClick={() => onToggleTheme('DARK')}
            aria-pressed={themeMode === 'DARK'}
            className={`min-h-[42px] px-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98] ${
              themeMode === 'DARK'
                ? 'bg-[#6D3DF5] text-white shadow-[0_6px_16px_-6px_rgba(109,61,245,0.6)]'
                : 'bg-[var(--kq-surface-tint)]/55 text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
            }`}
          >
            <Moon className="w-4 h-4" aria-hidden="true" /> {copy.darkMode}
          </button>
        </div>

        {/* Text Size */}
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { id: 'standard', label: 'Normal', sampleClass: 'text-xs' },
              { id: 'comfortable', label: 'Large', sampleClass: 'text-base' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              onClick={() => onUpdateProfile({ textScale: opt.id })}
              aria-pressed={textScale === opt.id}
              className={`min-h-[42px] rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98] ${
                textScale === opt.id
                  ? 'bg-[#6D3DF5]/14 text-[#6D3DF5] dark:text-violet-300'
                  : 'bg-[var(--kq-surface-tint)]/55 text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
              }`}
            >
              <span className={`font-display font-bold leading-none ${opt.sampleClass}`} aria-hidden="true">
                A
              </span>
              <span>{opt.label}</span>
            </button>
          ))}
        </div>

        {/* Clean Toggle Rows — sleek switches, zero On/Off text clutter */}
        <div className="space-y-1 pt-1">
          {(
            [
              {
                key: 'voice',
                label: 'Read Aloud',
                value: voiceGuideEnabled,
                onToggle: () => onUpdateProfile({ voiceGuideEnabled: !voiceGuideEnabled }),
                Icon: Volume2,
              },
              {
                key: 'sound',
                label: 'Sound',
                value: soundEnabled,
                onToggle: () => onUpdateProfile({ soundEnabled: !soundEnabled }),
                Icon: soundEnabled ? Volume2 : VolumeX,
              },
              {
                key: 'motion',
                label: 'Calm Motion',
                value: reducedMotion,
                onToggle: () => onUpdateProfile({ reducedMotion: !reducedMotion }),
                Icon: Sparkles,
              },
              {
                key: 'contrast',
                label: 'Contrast',
                value: highContrast,
                onToggle: () => onUpdateProfile({ highContrast: !highContrast }),
                Icon: Contrast,
              },
            ] as const
          ).map(({ key, label, value, onToggle, Icon }) => (
            <div
              key={key}
              className="py-2.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    value ? 'text-[#6D3DF5] dark:text-violet-300' : 'text-[var(--kq-muted)]'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-[13px] font-semibold text-[var(--kq-text)] truncate">
                  {label}
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={value}
                aria-label={label}
                onClick={onToggle}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                  value ? 'bg-[#6D3DF5]' : 'bg-[var(--kq-surface-tint)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    value ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Learning & Language Preferences */}
      <section className="kq-card p-5 space-y-4">
        <div>
          <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--kq-muted)] mb-2">
            <Globe2 className="w-3.5 h-3.5 text-[#6D3DF5] dark:text-violet-300" /> {copy.languageLabel}
          </label>
          <select
            value={profile.language}
            onChange={(e) => onUpdateProfile({ language: e.target.value as AppLanguage })}
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-[var(--kq-surface-tint)]/55 text-sm font-bold text-[var(--kq-text)] focus:outline-none focus:ring-2 focus:ring-[#6D3DF5]/35"
          >
            {VIDEO_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <p className="text-xs font-bold text-[var(--kq-text)] truncate">EN Hint Line</p>
          <button
            type="button"
            onClick={() =>
              onUpdateProfile({
                showSecondaryEnglish: !(profile.showSecondaryEnglish ?? true),
              })
            }
            aria-pressed={profile.showSecondaryEnglish ?? true}
            className={`min-h-[36px] px-4 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors ${
              profile.showSecondaryEnglish ?? true
                ? 'bg-[#6D3DF5] text-white'
                : 'bg-[var(--kq-surface-tint)]/75 text-[var(--kq-muted)]'
            }`}
          >
            {profile.showSecondaryEnglish ?? true ? copy.onLabel : copy.offLabel}
          </button>
        </div>

        <div>
          <p className="text-xs font-bold text-[var(--kq-muted)] mb-2">{copy.dailyPracticeGoal}</p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { mins: 2, label: '2 min' },
              { mins: 5, label: '5 min' },
              { mins: 15, label: '15 min' },
            ].map((goal) => (
              <button
                key={goal.mins}
                onClick={() => onUpdateProfile({ dailyGoalMinutes: goal.mins })}
                className={`min-h-[40px] rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  profile.dailyGoalMinutes === goal.mins
                    ? 'bg-[#6D3DF5]/14 text-[#6D3DF5] dark:text-violet-300'
                    : 'bg-[var(--kq-surface-tint)]/55 text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                }`}
              >
                {goal.label}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-[var(--kq-border)]/45 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Bell className="w-4 h-4 text-[#6D3DF5] dark:text-violet-300 shrink-0" />
              <p className="text-xs font-bold text-[var(--kq-text)] truncate">{copy.dailyStreakReminders}</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                const nextEnabled = !profile.streakRemindersEnabled;
                onUpdateProfile({ streakRemindersEnabled: nextEnabled });
                setReminderNotice(null);
                if (nextEnabled && notifPerm === 'default') {
                  const res = await requestStreakNotificationPermission();
                  setNotifPerm(res);
                }
              }}
              aria-pressed={profile.streakRemindersEnabled}
              className={`min-h-[36px] px-4 rounded-xl text-xs font-bold transition-colors shrink-0 cursor-pointer ${
                profile.streakRemindersEnabled
                  ? 'bg-[#6D3DF5] text-white'
                  : 'bg-[var(--kq-surface-tint)]/75 text-[var(--kq-muted)]'
              }`}
            >
              {profile.streakRemindersEnabled ? copy.onLabel : copy.offLabel}
            </button>
          </div>

          {profile.streakRemindersEnabled && (
            <div className="space-y-2.5 pt-2">
              <div>
                <p className="text-[11px] font-semibold text-[var(--kq-muted)] mb-1.5">Reminder Time</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {REMINDER_HOUR_OPTIONS.map((opt) => {
                    const selected = normalizeReminderHour(profile.reminderHour) === opt.hour;
                    return (
                      <button
                        key={opt.hour}
                        type="button"
                        onClick={() => {
                          onUpdateProfile({ reminderHour: opt.hour });
                          setReminderNotice(`Saved for ${opt.label}`);
                        }}
                        aria-pressed={selected}
                        className={`min-h-[34px] rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#6D3DF5]/15 text-[#6D3DF5] dark:text-violet-300'
                            : 'bg-[var(--kq-surface-tint)]/55 text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {notifPerm === 'default' && (
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await requestStreakNotificationPermission();
                      setNotifPerm(res);
                      setReminderNotice(
                        res === 'granted' ? '🔔 Alerts on' : '🔕 Alerts blocked'
                      );
                    }}
                    className="min-h-[34px] px-3 rounded-xl bg-[#6D3DF5]/12 text-[11px] font-bold text-[#6D3DF5] dark:text-violet-300 cursor-pointer"
                  >
                    Allow Alerts
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    if (!onSendTestReminder) return;
                    const res = await onSendTestReminder();
                    if (res === 'sent') {
                      setNotifPerm('granted');
                      setReminderNotice('🔔 Sent!');
                    } else if (res === 'denied') {
                      setNotifPerm('denied');
                      setReminderNotice('🔕 Allow in settings');
                    } else {
                      setReminderNotice('🔔 Reminders active');
                    }
                  }}
                  className="min-h-[34px] px-3 rounded-xl bg-[var(--kq-surface-tint)]/75 hover:bg-[var(--kq-surface-tint)] text-[11px] font-bold text-[var(--kq-text)] cursor-pointer transition-colors"
                >
                  Test Reminder
                </button>
                {reminderNotice && (
                  <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    {reminderNotice}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Home-Screen Progress Widget */}
        <div className="pt-3 border-t border-[var(--kq-border)]/45 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Smartphone className="w-4 h-4 text-[#6D3DF5] dark:text-violet-300 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--kq-text)]">Widget</p>
                {streak.widgetPinned && (
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400">✓ Pinned</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowWidgetGuide((v) => !v)}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold transition-colors shrink-0 cursor-pointer ${
                streak.widgetPinned
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-[#6D3DF5] text-white'
              }`}
            >
              {showWidgetGuide ? 'Hide' : streak.widgetPinned ? 'Guide' : 'Set Up'}
            </button>
          </div>

          {showWidgetGuide && (
            <div className="space-y-2.5">
              <KnowIQWidgetPreview
                streakDays={Math.max(1, streak.currentStreak)}
                dailyGoalMinutes={profile.dailyGoalMinutes}
                tasksCompletedToday={streak.todayTasksCompleted}
                pinned={streak.widgetPinned}
              />
              <HomeWidgetSetupSteps
                pinned={streak.widgetPinned}
                onConfirmPinned={
                  onTogglePinWidget
                    ? () => {
                        if (!streak.widgetPinned) onTogglePinWidget();
                      }
                    : undefined
                }
              />
            </div>
          )}
        </div>
      </section>

      {/* Safety, Parent Controls & Account */}
      <section className="kq-card p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck
              className={`w-5 h-5 shrink-0 ${
                isChildSafe
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-[#6D3DF5] dark:text-violet-300'
              }`}
            />
            <div>
              <h2 className="text-sm font-bold text-[var(--kq-text)]">
                {isChildSafe ? 'Safe Mode (<13)' : 'Privacy'}
              </h2>
              <p className="text-xs text-[var(--kq-muted)]">
                {isChildSafe ? 'No ads · Private' : ageSpec.label}
              </p>
            </div>
          </div>
        </div>

        {/* Clean native feed ad unit directly on Me tab (13+ only; zero ads for Under-13) */}
        <NativeFeedAdCard placement="me_feed" isChildSafe={isChildSafe} />

        {/* Boost status & optional ad format preview (13+ only) */}
        {!isChildSafe && (() => {
          const adCfg = getAdConfig();
          return (
            <div className="pt-3 border-t border-[var(--kq-border)]/45 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--kq-text)]">Boosts</p>
                  <p className="text-[11px] text-[var(--kq-muted)] tabular-nums">
                    {rewardedAdsRemaining}/{adCfg.rewardedMaxPerDay}
                    {adCfg.isTestMode ? ' · Test' : ''}
                  </p>
                </div>
                {(onPreviewRewardedAd || onPreviewInterstitialAd) && (
                  <button
                    type="button"
                    onClick={() => setShowAdPreview((v) => !v)}
                    className="min-h-[32px] px-3 rounded-xl bg-[var(--kq-surface-tint)]/75 hover:bg-[var(--kq-surface-tint)] text-[11px] font-bold text-[var(--kq-accent-ink)] flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{showAdPreview ? 'Hide' : 'Preview Ads'}</span>
                  </button>
                )}
              </div>

              {showAdPreview && (
                <div className="kq-panel-fade pt-2.5 border-t border-[var(--kq-border)]/45 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    {onPreviewRewardedAd && (
                      <button
                        type="button"
                        onClick={onPreviewRewardedAd}
                        className="min-h-[38px] px-2.5 rounded-xl bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>5s Rewarded</span>
                      </button>
                    )}
                    {onPreviewInterstitialAd && (
                      <button
                        type="button"
                        onClick={onPreviewInterstitialAd}
                        className="min-h-[38px] px-2.5 rounded-xl bg-[var(--kq-surface-tint)]/75 text-[var(--kq-text)] hover:bg-[var(--kq-surface-tint)] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>3s Interstitial</span>
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--kq-muted)] tabular-nums">
                    Daily caps · Rewarded: {adCfg.rewardedMaxPerDay}/day · Interstitial: {adCfg.interstitialMaxPerDay}/day · App Open: {adCfg.appOpenMaxPerDay}/day
                  </p>
                </div>
              )}
            </div>
          );
        })()}

        {/* Invite code is strictly hidden for Under-13 learners */}
        {!isChildSafe && (
          <div className="pt-3 border-t border-[var(--kq-border)]/45 flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => {
                void triggerUnifiedShare(
                  buildInviteSharePayload({
                    lang: profile.language,
                    inviteCode: profile.inviteCode,
                    isChildSafe,
                    dialogTitle: ui.shareLinkBtn,
                  }),
                  { childSafeCopyValue: profile.inviteCode, key: 'me-share' }
                );
              }}
              aria-label={`Share invite code ${profile.inviteCode}`}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left rounded-xl p-1 -m-1 hover:bg-[#6D3DF5]/8 transition-colors cursor-pointer"
            >
              <span className="w-8 h-8 rounded-xl bg-[#6D3DF5]/12 text-[#6D3DF5] dark:text-violet-300 flex items-center justify-center shrink-0">
                <Share2 className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--kq-text)] truncate">
                  {copy.inviteCodeLabel}: {profile.inviteCode}
                </p>
                <p className="text-[11px] text-[var(--kq-muted)] truncate">
                  {ui.invitedCountLabel.replace(
                    '{N}',
                    String(inviteRewards.invitedFriendsTimestamps.length)
                  )}
                  {unlimitedHeartsActive || unlimitedHintsActive ? ` · ${copy.activeLabel}` : ''}
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => void copyUnified(profile.inviteCode, 'me-code')}
              className="min-h-[36px] px-3 rounded-xl bg-[#6D3DF5] text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCode ? copy.copiedLabel : copy.copyLabel}
            </button>
          </div>
        )}

        {/* Collapsible Data Backup, Policies & Reset */}
        <button
          type="button"
          onClick={() => setShowAdvancedPrivacy((v) => !v)}
          aria-expanded={showAdvancedPrivacy}
          className="w-full min-h-[42px] px-3.5 rounded-xl bg-[var(--kq-surface-tint)]/55 hover:bg-[var(--kq-surface-tint)] text-xs font-bold text-[var(--kq-text)] flex items-center justify-between transition-colors cursor-pointer"
        >
          <span>Backup &amp; Privacy</span>
          <span className="text-[var(--kq-muted)]">{showAdvancedPrivacy ? 'Hide' : 'Manage'}</span>
        </button>

        {showAdvancedPrivacy && (
        <div className="kq-panel-fade space-y-3">
        <div className="pt-3 border-t border-[var(--kq-border)]/45 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {onExportBackup && (
              <button
                onClick={() => {
                  onExportBackup();
                  setBackupNotice({ ok: true, text: '✅ Backup saved' });
                }}
                className="min-h-[40px] px-3.5 rounded-xl bg-[var(--kq-surface-tint)]/65 hover:bg-[var(--kq-surface-tint)] text-xs font-bold text-[var(--kq-text)] flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#6D3DF5] dark:text-violet-300" /> Export JSON
              </button>
            )}

            {onImportBackup && (
              <>
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    if (file.size > MAX_BACKUP_JSON_BYTES) {
                      setBackupNotice({
                        ok: false,
                        text: '⚠️ Max 2 MB',
                      });
                      return;
                    }
                    const reader = new FileReader();
                    reader.onerror = () => {
                      setBackupNotice({ ok: false, text: '⚠️ File unreadable' });
                    };
                    reader.onload = () => {
                      const result = onImportBackup(String(reader.result ?? ''));
                      setBackupNotice({ ok: result.ok, text: result.message });
                    };
                    reader.readAsText(file);
                  }}
                />
                <button
                  onClick={() => importInputRef.current?.click()}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[var(--kq-surface-tint)]/65 hover:bg-[var(--kq-surface-tint)] text-xs font-bold text-[var(--kq-text)] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[#6D3DF5] dark:text-violet-300" /> Restore Backup
                </button>
              </>
            )}
          </div>
          {backupNotice && (
            <p
              className={`text-xs font-semibold ${
                backupNotice.ok
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-500'
              }`}
            >
              {backupNotice.text}
            </p>
          )}
        </div>

        {/* Methodology, Privacy & Terms */}
        {onOpenInfoPage && (
          <div className="pt-3 border-t border-[var(--kq-border)]/45 flex flex-wrap items-center gap-2">
            <button
              onClick={() => onOpenInfoPage('science')}
              className="min-h-[36px] px-3 rounded-xl bg-[var(--kq-surface-tint)]/65 hover:bg-[var(--kq-surface-tint)] text-xs font-bold text-[var(--kq-text)] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#6D3DF5] dark:text-violet-300" /> Science &amp; Methodology
            </button>
            <button
              onClick={() => onOpenInfoPage('privacy')}
              className="min-h-[36px] px-3 rounded-xl bg-[var(--kq-surface-tint)]/65 hover:bg-[var(--kq-surface-tint)] text-xs font-bold text-[var(--kq-text)] transition-colors cursor-pointer"
            >
              Privacy &amp; Child Safety
            </button>
            <button
              onClick={() => onOpenInfoPage('terms')}
              className="min-h-[36px] px-3 rounded-xl bg-[var(--kq-surface-tint)]/65 hover:bg-[var(--kq-surface-tint)] text-xs font-bold text-[var(--kq-text)] transition-colors cursor-pointer"
            >
              Terms &amp; Disclaimer
            </button>
          </div>
        )}

        <div className="pt-3 border-t border-[var(--kq-border)]/45 flex flex-wrap items-center justify-between gap-2">
          {!confirmReset ? (
            <button
              onClick={handleRequestReset}
              className="min-h-[40px] px-4 rounded-xl bg-rose-500/10 hover:bg-rose-500/18 text-red-600 dark:text-red-400 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> {copy.resetProgress}
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                }}
                className="min-h-[40px] px-4 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer"
              >
                {copy.confirmReset}
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] px-4 rounded-xl bg-[var(--kq-surface-tint)]/75 text-xs font-bold text-[var(--kq-text)] cursor-pointer"
              >
                {copy.cancelLabel}
              </button>
            </div>
          )}

          <p className="text-[11px] text-[var(--kq-muted)]">{copy.disclaimer}</p>
        </div>
        </div>
        )}
      </section>
      <ShareAnywhereModal
        payload={shareDrawerPayload}
        language={profile.language}
        onClose={closeShareDrawer}
      />
    </div>
  );
};
