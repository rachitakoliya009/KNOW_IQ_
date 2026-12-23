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
import { ModalLoadingShell, SmoothImage } from '../components/LoadingTransitions';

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
  const [showcaseCat, setShowcaseCat] = useState<'Male' | 'Female' | 'Other'>('Male');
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

  const textScale: TextComfortScale = profile.textScale ?? 'standard';
  const soundEnabled = profile.soundEnabled ?? true;
  const voiceGuideEnabled = Boolean(profile.voiceGuideEnabled);
  const reducedMotion = profile.reducedMotion ?? false;
  const highContrast = profile.highContrast ?? false;

  const openProfileEditor = () => {
    setDraftName(profile.nickname);
    setDraftAge(String(profile.age));
    if (isChildSafe) {
      setGatedAction({ kind: 'EDIT_PROFILE' });
    } else {
      setEditingProfile(true);
    }
  };

  const handleSaveProfile = () => {
    const cleanName = draftName.trim().slice(0, 24) || 'Explorer';
    const parsedAge = Math.max(3, Math.min(99, parseInt(draftAge, 10) || profile.age));
    onUpdateProfile({
      nickname: cleanName,
      age: parsedAge,
      ageMode: ageToAgeMode(parsedAge),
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
      <section className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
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
                size={68}
                roundedSquare
                xp={streak.xp}
                showLevelBadge
              />
            </button>
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-display font-bold text-[var(--kq-text)] truncate">
                  {profile.nickname}
                </h1>
                <span className="text-xs font-bold text-[#6D3DF5] dark:text-violet-300 tabular-nums">
                  Lv.{level} · {getMindRank(streak.xp).title}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[var(--kq-muted)]">
                <World3DMedallion worldNumber={currentWorldNumber} size={22} />
                <span className="truncate">
                  {flag} {profile.country} · {chapterTitle}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <button
              onClick={openProfileEditor}
              className="min-h-[40px] px-3 rounded-xl border border-[var(--kq-border)] hover:border-[#6D3DF5] text-xs font-bold text-[var(--kq-text)] flex items-center gap-1.5"
            >
              <Pencil className="w-3.5 h-3.5" /> Profile
            </button>
            <button
              onClick={() => {
                setAvatarStudioCategory(showcaseCat);
                setShowAvatarStudio(true);
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white border-b-[3px] border-[#5223C9] active:translate-y-[1px] active:border-b font-bold text-xs flex items-center gap-1.5"
            >
              <UserPen className="w-3.5 h-3.5" /> {copy.editAvatar}
            </button>
          </div>
        </div>

        {/* Next Mind Rank Progress Strip */}
        {(() => {
          const rank = getMindRank(streak.xp);
          return (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="text-[var(--kq-text)]">
                  Rank {rank.tier} · {rank.title}
                </span>
                <span className="text-[var(--kq-muted)] tabular-nums">
                  {rank.xpToNext > 0 ? `${rank.xpToNext} XP to next rank` : 'Max Rank ✨'}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#6D3DF5] transition-all duration-300"
                  style={{ width: `${Math.max(6, rank.progressPct)}%` }}
                />
              </div>
            </div>
          );
        })()}

        {editingProfile && (
          <div className="kq-panel-fade pt-4 border-t border-[var(--kq-border)] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[var(--kq-muted)] mb-1">
                  Nickname
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] text-sm font-semibold text-[var(--kq-text)]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--kq-muted)] mb-1">
                  Age (3–99)
                </label>
                <input
                  type="number"
                  min={3}
                  max={99}
                  value={draftAge}
                  onChange={(e) => setDraftAge(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] text-sm font-semibold text-[var(--kq-text)] tabular-nums"
                />
              </div>
            </div>
            <p className="text-[11px] text-[var(--kq-muted)]">
              Safe Mode turns on automatically under 13 🛡️
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={handleSaveProfile}
                className="min-h-[40px] px-4 rounded-xl bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white border-b-[3px] border-[#5223C9] active:translate-y-[1px] active:border-b text-xs font-bold"
              >
                Save Changes
              </button>
              <button
                onClick={() => setEditingProfile(false)}
                className="min-h-[40px] px-4 rounded-xl border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-muted)]"
              >
                {copy.cancelLabel}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 4 Visual Quick Stats (Streak, XP, Hearts, Hints) */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] flex items-center gap-3 shadow-xs">
          <Stat3DIcon kind="streak" size={44} />
          <div className="min-w-0">
            <p className="text-base font-display font-bold text-[var(--kq-text)] tabular-nums leading-tight">
              {streak.currentStreak}d
            </p>
            <p className="text-[11px] font-bold text-[var(--kq-muted)] truncate">
              {copy.streakLabel}
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] flex items-center gap-3 shadow-xs">
          <Stat3DIcon kind="xp" size={44} />
          <div className="min-w-0">
            <p className="text-base font-display font-bold text-[#6D3DF5] dark:text-violet-300 tabular-nums leading-tight truncate">
              {streak.xp.toLocaleString()}
            </p>
            <p className="text-[11px] font-bold text-[var(--kq-muted)] truncate">
              Total {copy.xpLabel}
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] flex items-center gap-3 shadow-xs">
          <Stat3DIcon kind="hearts" size={44} />
          <div className="min-w-0">
            <p className="text-base font-display font-bold text-rose-500 tabular-nums leading-tight">
              {unlimitedHeartsActive ? '∞' : resources.heartsRemaining}
            </p>
            <p className="text-[11px] font-bold text-[var(--kq-muted)] truncate">
              Hearts
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] flex items-center gap-3 shadow-xs">
          <Stat3DIcon kind="hints" size={44} />
          <div className="min-w-0">
            <p className="text-base font-display font-bold text-[#FFB020] tabular-nums leading-tight">
              {unlimitedHintsActive ? '∞' : resources.hintsRemaining}
            </p>
            <p className="text-[11px] font-bold text-[var(--kq-muted)] truncate">
              {copy.hintLabel}
            </p>
          </div>
        </div>
      </section>

      {/* Interactive 1-Tap Character Showcase Strip (no numbers displayed) */}
      <section className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 sm:gap-5 border-b border-transparent">
            {([
              { id: 'Male', label: '👨 Men' },
              { id: 'Female', label: '👩 Women' },
              { id: 'Other', label: '✨ Originals' },
            ] as const).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setShowcaseCat(cat.id)}
                className={`relative pb-1.5 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  showcaseCat === cat.id
                    ? 'text-[var(--kq-text)]'
                    : 'text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                }`}
              >
                {cat.label}
                {showcaseCat === cat.id && (
                  <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#6D3DF5]" />
                )}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setAvatarStudioCategory(showcaseCat);
              setShowAvatarStudio(true);
            }}
            className="text-xs font-bold text-[#6D3DF5] dark:text-violet-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse all →
          </button>
        </div>

        <div className="flex items-center gap-2.5 overflow-x-auto pb-1.5 snap-x">
          {AVATAR_3D_PRESETS.filter((p) => p.genderHint === showcaseCat).map((preset) => {
            const selected =
              profile.avatarRecipe.portraitMode !== 'custom_photo' &&
              (profile.avatarRecipe.portraitPresetId ?? 'man_pilot') === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  onUpdateProfile({
                    avatarRecipe: {
                      ...profile.avatarRecipe,
                      portraitMode: '3d_preset',
                      portraitPresetId: preset.id,
                    },
                  })
                }
                className={`group snap-start shrink-0 w-[70px] flex flex-col items-center gap-1 p-1 rounded-2xl border-2 transition-all duration-200 cursor-pointer hover:-translate-y-0.5 ${
                  selected
                    ? 'border-[#6D3DF5] bg-[#6D3DF5]/10 scale-[1.03] shadow-sm shadow-[#6D3DF5]/20'
                    : 'border-transparent hover:border-[#6D3DF5]/35'
                }`}
              >
                <div className="relative w-13 h-13 rounded-xl overflow-hidden bg-[var(--kq-surface-tint)]">
                  <SmoothImage
                    src={preset.src}
                    alt={preset.label}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {selected && (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#6D3DF5] text-white flex items-center justify-center shadow ring-1 ring-white">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-semibold text-[var(--kq-text)] truncate w-full text-center">
                  {preset.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* World Trophies Shelf */}
      <section className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[var(--kq-text)]">
              World Trophies
            </h2>
            <p className="text-xs text-[var(--kq-muted)]">
              Tap unlocked medallions to inspect closely
            </p>
          </div>
          <span className="text-xs font-bold text-[#6D3DF5] dark:text-violet-300 tabular-nums">
            {safeUnlockedWorlds}/{WORLD_ARTIFACTS.length}
            {unlockedTrophyCount !== undefined && totalTrophyCount !== undefined
              ? ` · ${unlockedTrophyCount}/${totalTrophyCount} badges`
              : ''}
          </span>
        </div>

        <div className="flex items-stretch gap-3 overflow-x-auto pb-1.5 snap-x">
          {WORLD_ARTIFACTS.map((artifact) => {
            const unlocked = artifact.worldNumber <= safeUnlockedWorlds;
            return (
              <button
                key={artifact.worldId}
                type="button"
                disabled={!unlocked}
                onClick={() => setActiveArtifact(artifact)}
                className={`snap-start shrink-0 w-[104px] p-3 rounded-2xl border flex flex-col items-center text-center gap-1.5 ${
                  unlocked
                    ? 'kq-card-interactive bg-[var(--kq-bg)] border-[var(--kq-border)] hover:border-[var(--kq-accent)] cursor-pointer'
                    : 'bg-[var(--kq-bg)]/50 border-[var(--kq-border)] opacity-55 cursor-not-allowed'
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

      {/* Cloud Sync & Offline App Card */}
      <section className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            {cloudUserEmail ? (
              <Cloud className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
            ) : (
              <CloudOff className="w-5 h-5 text-[#6D3DF5] dark:text-violet-300 mt-0.5 shrink-0" />
            )}
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[var(--kq-text)]">
                {cloudUserEmail ? ui.cloudSyncActiveTitle : ui.cloudSyncTitle}
              </h2>
              <p className="text-xs text-[var(--kq-muted)] truncate">
                {cloudUserEmail
                  ? `${cloudUserEmail} · ${
                      cloudSyncStatus === 'syncing'
                        ? 'Saving...'
                        : cloudSyncStatus === 'error'
                          ? 'Saved locally'
                          : 'Up to date'
                    }`
                  : 'Sync streaks, ranks, and live duels.'}
              </p>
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
              className="min-h-[40px] px-3.5 rounded-xl border border-[var(--kq-border)] hover:border-rose-400 text-xs font-bold text-[var(--kq-text)] flex items-center justify-center gap-1.5 shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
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
              className="min-h-[40px] px-4 rounded-xl bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white border-b-[3px] border-[#5223C9] active:translate-y-[1px] active:border-b text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
            >
              <LogIn className="w-3.5 h-3.5 text-violet-300" />
              {authBusy ? 'Signing in...' : 'Sign in with Google'}
            </button>
          )}
        </div>
      </section>

      {/* Comfort & Accessibility Controls */}
      <section className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#6D3DF5] dark:text-violet-300" />
          <h2 className="text-sm font-bold text-[var(--kq-text)]">Comfort &amp; Accessibility</h2>
        </div>

        {/* Display Theme */}
        <div>
          <p className="text-xs font-bold text-[var(--kq-muted)] mb-2">{copy.appearanceMode}</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onToggleTheme('LIGHT')}
              className={`min-h-[42px] px-3 rounded-xl border-2 font-bold text-xs flex items-center justify-center gap-2 transition-colors ${
                themeMode === 'LIGHT'
                  ? 'border-[#6D3DF5] bg-[#6D3DF5]/10 text-[var(--kq-text)]'
                  : 'border-[var(--kq-border)] text-[var(--kq-muted)]'
              }`}
            >
              <Sun className="w-4 h-4" /> {copy.whiteMode}
            </button>
            <button
              onClick={() => onToggleTheme('DARK')}
              className={`min-h-[42px] px-3 rounded-xl border-2 font-bold text-xs flex items-center justify-center gap-2 transition-colors ${
                themeMode === 'DARK'
                  ? 'border-[#6D3DF5] bg-[#6D3DF5]/15 text-[var(--kq-text)]'
                  : 'border-[var(--kq-border)] text-[var(--kq-muted)]'
              }`}
            >
              <Moon className="w-4 h-4" /> {copy.darkMode}
            </button>
          </div>
        </div>

        {/* Text Size — Visual A/A/A preview for all ages */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-bold text-[var(--kq-muted)] flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5 text-[#6D3DF5] dark:text-violet-300" /> Text Size
            </p>
            <span className="text-[11px] text-[var(--kq-muted)]">
              {textScale === 'compact' ? 'Small' : textScale === 'comfortable' ? 'Large' : 'Normal'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'compact', label: 'Small', sampleClass: 'text-xs' },
                { id: 'standard', label: 'Normal', sampleClass: 'text-sm' },
                { id: 'comfortable', label: 'Large', sampleClass: 'text-base' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => onUpdateProfile({ textScale: opt.id })}
                className={`min-h-[48px] rounded-xl border-2 text-xs font-bold flex flex-col items-center justify-center leading-tight transition-colors cursor-pointer ${
                  textScale === opt.id
                    ? 'border-[#6D3DF5] bg-[#6D3DF5]/12 text-[#6D3DF5] dark:text-violet-300'
                    : 'border-[var(--kq-border)] bg-[var(--kq-bg)] text-[var(--kq-muted)]'
                }`}
              >
                <span className={`font-display font-bold ${opt.sampleClass}`} aria-hidden="true">
                  A
                </span>
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Read Aloud, Sound, Calm Motion, Stronger Lines */}
        <div className="space-y-2.5 pt-1">
          <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Volume2 className="w-4 h-4 text-[#6D3DF5] dark:text-violet-300 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--kq-text)]">Read Aloud Automatically</p>
                <p className="text-[11px] text-[var(--kq-muted)] truncate">
                  Hear every question spoken for you
                </p>
              </div>
            </div>
            <button
              onClick={() => onUpdateProfile({ voiceGuideEnabled: !voiceGuideEnabled })}
              aria-pressed={voiceGuideEnabled}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold transition-colors shrink-0 cursor-pointer ${
                voiceGuideEnabled
                  ? 'bg-[#6D3DF5] text-white'
                  : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)]'
              }`}
            >
              {voiceGuideEnabled ? copy.onLabel : copy.offLabel}
            </button>
          </div>

          <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#6D3DF5] dark:text-violet-300 shrink-0" />
              ) : (
                <VolumeX className="w-4 h-4 text-[var(--kq-muted)] shrink-0" />
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--kq-text)]">Sound &amp; Touch</p>
                <p className="text-[11px] text-[var(--kq-muted)] truncate">Button chimes &amp; soft taps</p>
              </div>
            </div>
            <button
              onClick={() => onUpdateProfile({ soundEnabled: !soundEnabled })}
              aria-pressed={soundEnabled}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold transition-colors shrink-0 cursor-pointer ${
                soundEnabled
                  ? 'bg-[#6D3DF5] text-white'
                  : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)]'
              }`}
            >
              {soundEnabled ? copy.onLabel : copy.offLabel}
            </button>
          </div>

          <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Sparkles className="w-4 h-4 text-[#6D3DF5] dark:text-violet-300 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--kq-text)]">Calm Screen</p>
                <p className="text-[11px] text-[var(--kq-muted)] truncate">
                  Less movement &amp; softer effects
                </p>
              </div>
            </div>
            <button
              onClick={() => onUpdateProfile({ reducedMotion: !reducedMotion })}
              aria-pressed={reducedMotion}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold transition-colors shrink-0 cursor-pointer ${
                reducedMotion
                  ? 'bg-[#6D3DF5] text-white'
                  : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)]'
              }`}
            >
              {reducedMotion ? copy.onLabel : copy.offLabel}
            </button>
          </div>

          <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Contrast className="w-4 h-4 text-[#6D3DF5] dark:text-violet-300 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--kq-text)]">Strong Contrast</p>
                <p className="text-[11px] text-[var(--kq-muted)] truncate">
                  Darker lines, easier to see
                </p>
              </div>
            </div>
            <button
              onClick={() => onUpdateProfile({ highContrast: !highContrast })}
              aria-pressed={highContrast}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold transition-colors shrink-0 cursor-pointer ${
                highContrast
                  ? 'bg-[#6D3DF5] text-white'
                  : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)]'
              }`}
            >
              {highContrast ? copy.onLabel : copy.offLabel}
            </button>
          </div>
        </div>
      </section>

      {/* Learning & Language Preferences */}
      <section className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 space-y-4">
        <div>
          <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--kq-muted)] mb-2">
            <Globe2 className="w-3.5 h-3.5 text-[#6D3DF5] dark:text-violet-300" /> {copy.languageLabel}
          </label>
          <select
            value={profile.language}
            onChange={(e) => onUpdateProfile({ language: e.target.value as AppLanguage })}
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] text-sm font-bold text-[var(--kq-text)]"
          >
            {VIDEO_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[var(--kq-text)]">Secondary English</p>
            <p className="text-[11px] text-[var(--kq-muted)]">
              Show a short, simple English line under non-English puzzles
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateProfile({
                showSecondaryEnglish: !(profile.showSecondaryEnglish ?? true),
              })
            }
            aria-pressed={profile.showSecondaryEnglish ?? true}
            className={`min-h-[38px] px-4 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors ${
              profile.showSecondaryEnglish ?? true
                ? 'bg-[#6D3DF5] text-white'
                : 'bg-[var(--kq-bg)] border border-[var(--kq-border)] text-[var(--kq-muted)]'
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
                className={`min-h-[40px] rounded-xl border-2 text-xs font-bold transition-colors ${
                  profile.dailyGoalMinutes === goal.mins
                    ? 'border-[#6D3DF5] bg-[#6D3DF5]/15 text-[#6D3DF5] dark:text-violet-300'
                    : 'border-[var(--kq-border)] bg-[var(--kq-bg)] text-[var(--kq-muted)]'
                }`}
              >
                {goal.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Bell className="w-4 h-4 text-[#6D3DF5] dark:text-violet-300 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--kq-text)]">{copy.dailyStreakReminders}</p>
                <p className="text-[11px] text-[var(--kq-muted)] truncate">{copy.openingChallengePrompt}</p>
              </div>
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
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold transition-colors shrink-0 ${
                profile.streakRemindersEnabled
                  ? 'bg-[#6D3DF5] text-white'
                  : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)]'
              }`}
            >
              {profile.streakRemindersEnabled ? copy.onLabel : copy.offLabel}
            </button>
          </div>

          {profile.streakRemindersEnabled && (
            <div className="space-y-2.5 pt-1 border-t border-[var(--kq-border)]/70">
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
                        className={`min-h-[34px] rounded-xl border text-[11px] font-bold transition-colors ${
                          selected
                            ? 'border-[#6D3DF5] bg-[#6D3DF5]/15 text-[#6D3DF5] dark:text-violet-300'
                            : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-muted)]'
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
                        res === 'granted' ? 'Alerts enabled!' : 'Alerts blocked in browser settings.'
                      );
                    }}
                    className="min-h-[34px] px-3 rounded-xl border border-[#6D3DF5]/35 bg-[#6D3DF5]/10 text-[11px] font-bold text-[#6D3DF5] dark:text-violet-300"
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
                      setReminderNotice('Test reminder sent!');
                    } else if (res === 'denied') {
                      setNotifPerm('denied');
                      setReminderNotice('Enable alerts in browser settings to receive pop-ups.');
                    } else {
                      setReminderNotice('In-app evening reminders are active on this device.');
                    }
                  }}
                  className="min-h-[34px] px-3 rounded-xl border border-[var(--kq-border)] bg-[var(--kq-surface)] text-[11px] font-bold text-[var(--kq-text)]"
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
        <div className="space-y-2.5">
          <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Smartphone className="w-4 h-4 text-[#6D3DF5] dark:text-violet-300 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--kq-text)]">Home-Screen Widget</p>
                <p className="text-[11px] text-[var(--kq-muted)] truncate">
                  {streak.widgetPinned ? 'Pinned to home screen' : '1-tap streak tracker'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowWidgetGuide((v) => !v)}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold transition-colors shrink-0 ${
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
      <section className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 space-y-4">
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
                {isChildSafe ? 'Safe Explorer Mode (Under 13)' : 'Family & Privacy Controls'}
              </h2>
              <p className="text-xs text-[var(--kq-muted)]">
                {isChildSafe
                  ? 'Zero ads · Social links locked behind Parent Gate.'
                  : `${ageSpec.label} (${ageSpec.rangeLabel})${
                      cloudUserEmail || profile.email
                        ? ` · ${cloudUserEmail || profile.email}`
                        : ' · 18+ Default'
                    }`}
              </p>
            </div>
          </div>
        </div>

        {/* Play Store Ad Privacy Preferences & Live Ad Format Preview (13+ only; Under-13 always sees zero ads) */}
        {!isChildSafe && onChangeAdConsent && (() => {
          const adCfg = getAdConfig();
          return (
            <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--kq-text)]">Ad Privacy &amp; Boosts</p>
                  <p className="text-[11px] text-[var(--kq-muted)]">
                    {rewardedAdsRemaining}/{adCfg.rewardedMaxPerDay} free boosts left today
                    {adCfg.isTestMode ? ' · Test Preview' : ' · Live'}
                  </p>
                </div>
                {(onPreviewRewardedAd || onPreviewInterstitialAd) && (
                  <button
                    type="button"
                    onClick={() => setShowAdPreview((v) => !v)}
                    className="min-h-[30px] px-2.5 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] text-[11px] font-bold text-[var(--kq-accent-ink)] flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{showAdPreview ? 'Hide' : 'Preview Ads'}</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onChangeAdConsent('personalized')}
                  aria-pressed={adConsent === 'personalized'}
                  className={`min-h-[38px] px-3 rounded-xl border-2 text-xs font-bold transition-colors ${
                    adConsent === 'personalized'
                      ? 'border-[#6D3DF5] bg-[#6D3DF5]/12 text-[#6D3DF5] dark:text-violet-300'
                      : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-muted)]'
                  }`}
                >
                  Personalized Ads
                </button>
                <button
                  type="button"
                  onClick={() => onChangeAdConsent('non_personalized')}
                  aria-pressed={adConsent === 'non_personalized'}
                  className={`min-h-[38px] px-3 rounded-xl border-2 text-xs font-bold transition-colors ${
                    adConsent === 'non_personalized'
                      ? 'border-[#6D3DF5] bg-[#6D3DF5]/12 text-[#6D3DF5] dark:text-violet-300'
                      : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-muted)]'
                  }`}
                >
                  Non-Personalized
                </button>
              </div>

              {showAdPreview && (
                <div className="kq-panel-fade pt-2.5 border-t border-[var(--kq-border)] space-y-2.5">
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
                        className="min-h-[38px] px-2.5 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] text-[var(--kq-text)] hover:bg-[var(--kq-surface-tint)] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>3s Interstitial</span>
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--kq-muted)] tabular-nums">
                    Daily caps · Rewarded: {adCfg.rewardedMaxPerDay}/day · Interstitial: {adCfg.interstitialMaxPerDay}/day · App Open: {adCfg.appOpenMaxPerDay}/day
                  </p>
                  <NativeFeedAdCard placement="me_feed" isChildSafe={isChildSafe} />
                </div>
              )}
            </div>
          );
        })()}

        {/* Invite code is strictly hidden for Under-13 learners */}
        {!isChildSafe && (
          <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-2.5">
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
                  {ui.tapToShareLabel} ·{' '}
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
          className="w-full min-h-[42px] px-3.5 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] hover:border-[var(--kq-accent)]/50 text-xs font-bold text-[var(--kq-text)] flex items-center justify-between transition-colors cursor-pointer"
        >
          <span>Data Backup, Policies &amp; Reset</span>
          <span className="text-[var(--kq-muted)]">{showAdvancedPrivacy ? 'Hide' : 'Manage'}</span>
        </button>

        {showAdvancedPrivacy && (
        <div className="kq-panel-fade space-y-3">
        <div className="pt-3 border-t border-[var(--kq-border)] space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {onExportBackup && (
              <button
                onClick={() => {
                  onExportBackup();
                  setBackupNotice({ ok: true, text: 'Downloaded your KnowIQ progress backup (JSON).' });
                }}
                className="min-h-[40px] px-3.5 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] hover:border-[#6D3DF5] text-xs font-bold text-[var(--kq-text)] flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-[#6D3DF5] dark:text-violet-300" /> Export My Data (JSON)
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
                        text: 'Backup file exceeds the 2 MB size limit.',
                      });
                      return;
                    }
                    const reader = new FileReader();
                    reader.onerror = () => {
                      setBackupNotice({ ok: false, text: 'Could not read the selected backup file.' });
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
                  className="min-h-[40px] px-3.5 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] hover:border-[#6D3DF5] text-xs font-bold text-[var(--kq-text)] flex items-center gap-1.5"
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
          <div className="pt-3 border-t border-[var(--kq-border)] flex flex-wrap items-center gap-2">
            <button
              onClick={() => onOpenInfoPage('science')}
              className="min-h-[36px] px-3 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] hover:border-[#6D3DF5] text-xs font-bold text-[var(--kq-text)] flex items-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#6D3DF5] dark:text-violet-300" /> Science &amp; Methodology
            </button>
            <button
              onClick={() => onOpenInfoPage('privacy')}
              className="min-h-[36px] px-3 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] hover:border-[#6D3DF5] text-xs font-bold text-[var(--kq-text)]"
            >
              Privacy &amp; Child Safety
            </button>
            <button
              onClick={() => onOpenInfoPage('terms')}
              className="min-h-[36px] px-3 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] hover:border-[#6D3DF5] text-xs font-bold text-[var(--kq-text)]"
            >
              Terms &amp; Disclaimer
            </button>
          </div>
        )}

        <div className="pt-3 border-t border-[var(--kq-border)] flex flex-wrap items-center justify-between gap-2">
          {!confirmReset ? (
            <button
              onClick={handleRequestReset}
              className="min-h-[40px] px-4 rounded-xl border border-red-400/50 text-red-600 dark:text-red-400 text-xs font-bold flex items-center gap-2"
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
                className="min-h-[40px] px-4 rounded-xl bg-red-600 text-white text-xs font-bold"
              >
                {copy.confirmReset}
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] px-4 rounded-xl border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-text)]"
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
