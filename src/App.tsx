import React, { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  Activity,
  BookOpen,
  Check,
  Cloud,
  Compass,
  Copy,
  Home,
  Heart,
  LogIn,
  Menu,
  Moon,
  Sun,
  TrendingUp,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import nav3dPlayImg from './assets/images/nav_3d_play.png';
import nav3dPracticeImg from './assets/images/nav_3d_practice.png';
import nav3dScoreImg from './assets/images/nav_3d_score.png';
import nav3dFriendsImg from './assets/images/nav_3d_friends.png';
import nav3dProfileImg from './assets/images/nav_3d_profile.png';
import {
  AGE_MODES,
  ActiveSessionConfig,
  AreaProgress,
  BlueprintChapter,
  BlueprintTask,
  COGNITIVE_AREAS,
  CognitiveAreaId,
  CompetitionRoom,
  QuestionItem,
  effectiveAgeMode,
} from './types/knowiq';
import { getCopyDeck, isRtlLanguage } from './data/i18n';
import { getCountryFlag } from './data/localesAndCountries';
import {
  buildAssessmentQuestions,
  buildDailyWorkoutQuestions,
  buildMistakeReviewQuestions,
  buildSessionQuestions,
  createFreshSessionSeed,
} from './engine/seedBank';
import { buildWeeklyLeagueCohort } from './engine/syntheticCommunity';
import {
  buildDailyMindOpener,
  buildGlobalDailyPuzzle,
  getLocalDateKey,
} from './engine/dailyPuzzle';
import { computeCalibratedIqTelemetry, updateAreaElo } from './engine/eloEngine';
import { evaluateTrophies } from './engine/gamification';
import { currentEpochDay, updateReviewEntry } from './engine/revisionScheduler';
import { CHAPTERS } from './engine/worldCatalog';
import {
  isChapterCompleted,
  isChapterUnlocked,
  isUnitCompleted,
  isUnitUnlocked,
} from './engine/progression';
import { playFeedbackSound } from './utils/feedbackAudio';
import { copyTextSafely } from './utils/clipboard';
import {
  MAX_BACKUP_JSON_BYTES,
  generateShortInviteCode,
  isValidDuelRoomCode,
  isValidInviteCode,
  sanitizePersistedState,
} from './utils/stateSanitizer';
import { AvatarPortrait } from './components/AvatarRenderer';
import { KnowIQBrandMark } from './components/KnowIQBrandMark';
import { WorldThemeBackdrop } from './components/WorldThemeBackdrop';
import { ActiveTransitionState, pickRandomUnitTransition } from './utils/transitionTypes';
import { OfflineIndicator } from './components/PWAInstallButton';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { ModalLoadingShell, ScreenTransitionSkeleton } from './components/LoadingTransitions';
import { StreakFlame } from './components/StreakFlame';
import {
  StreakMilestoneSpec,
  findNewlyCrossedMilestone,
  loadCelebratedMilestones,
  saveCelebratedMilestone,
} from './engine/streakMilestones';
import {
  COMEBACK_SPARK_BONUS,
  getDaysSinceLastPlay,
  getWebNotificationPermission,
  loadComebackClaimedDate,
  loadLastReminderSentDate,
  normalizeReminderHour,
  saveComebackClaimedDate,
  saveLastReminderSentDate,
  sendStreakReminderNotification,
  shouldShowComebackBonus,
  shouldShowEveningReminderBanner,
  syncDailyStreakNotificationSchedule,
} from './utils/notifications';
import { getAdConfig } from './ads/adConfig';
import {
  AdConsentPreference,
  AdDisplayRequest,
  RewardedPlacementId,
  canShowAppOpenAd,
  canShowPostSessionInterstitial,
  canWatchRewardedAd,
  getRemainingRewardedAdsToday,
  hideAdaptiveBannerIfNative,
  initializeNativeAdMobIfPresent,
  loadAdConsent,
  loadAdLedger,
  recordAppOpenAdShown,
  recordCompletedSessionForAds,
  recordRewardedAdWatch,
  runNativeAppOpenAd,
  runNativeOrWebInterstitialAd,
  runNativeOrWebRewardedAd,
  saveAdConsent,
  showAdaptiveBannerIfNative,
} from './ads/adManager';
import { AppTabId, InfoPageId, tabToPath, useAppRouter } from './hooks/useAppRouter';
import { CloudChallengeRoom, PersistedAppState, getIsoWeekKey } from './cloud/cloudTypes';
import {
  OnboardingCalibrationPayload,
  applyStarterCalibration,
} from './utils/onboardingCalibration';
import { formatCountdown } from './utils/formatCountdown';
import { build3DMindLabQuestions } from './engine/object3dGenerators';
import type { SessionCompletionPayload } from './screens/SessionScreen';
import { QuoAccessoryId, setGlobalQuoAccessory } from './components/QuoMascot';
import { WorldMapScreen } from './screens/WorldMapScreen';
import { GrowingUpCelebrationData, GrowingUpOverlay } from './components/GrowingUpOverlay';

const PracticeScreen = lazy(() =>
  import('./screens/PracticeScreen').then((m) => ({ default: m.PracticeScreen }))
);

const CloudDuelLobbyModal = lazy(() =>
  import('./components/CloudDuelLobbyModal').then((m) => ({ default: m.CloudDuelLobbyModal }))
);
const OnboardingFlow = lazy(() =>
  import('./screens/OnboardingFlow').then((m) => ({ default: m.OnboardingFlow }))
);
const SessionScreen = lazy(() =>
  import('./screens/SessionScreen').then((m) => ({ default: m.SessionScreen }))
);
const TransitionOverlay = lazy(() =>
  import('./components/TransitionOverlay').then((m) => ({ default: m.TransitionOverlay }))
);
const AdOverlayModal = lazy(() =>
  import('./components/AdOverlayModal').then((m) => ({ default: m.AdOverlayModal }))
);
const ComebackBonusModal = lazy(() =>
  import('./components/ComebackBonusModal').then((m) => ({ default: m.ComebackBonusModal }))
);
const StreakMilestoneModal = lazy(() =>
  import('./components/StreakMilestoneModal').then((m) => ({ default: m.StreakMilestoneModal }))
);
const GrowthScreen = lazy(() =>
  import('./screens/GrowthScreen').then((m) => ({ default: m.GrowthScreen }))
);
const FriendsScreen = lazy(() =>
  import('./screens/FriendsScreen').then((m) => ({ default: m.FriendsScreen }))
);
const MeScreen = lazy(() =>
  import('./screens/MeScreen').then((m) => ({ default: m.MeScreen }))
);
const InfoPages = lazy(() =>
  import('./screens/InfoPages').then((m) => ({ default: m.InfoPages }))
);

function settleWeeklyLeagueIfRolledOver(state: PersistedAppState): PersistedAppState {
  const currentWeekKey = getIsoWeekKey();
  const prevTier = Math.max(1, Math.min(9, Math.round(state.gameProgress.leagueTier ?? 1)));
  const prevWeekKey = state.gameProgress.leagueWeekKey;

  if (!prevWeekKey) {
    return {
      ...state,
      gameProgress: {
        ...state.gameProgress,
        leagueTier: prevTier,
        leagueWeekKey: currentWeekKey,
      },
    };
  }
  if (prevWeekKey === currentWeekKey) return state;

  // Sum previous week's XP (days 7..13 ago or fallback to recent 7-day activity)
  let priorWeekXp = 0;
  for (let i = 1; i <= 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    priorWeekXp += state.streak.dailyXpHistory?.[getLocalDateKey(d)] ?? 0;
  }

  const endOfPrevWeekMs = Date.now() - 1000;
  const rows = buildWeeklyLeagueCohort({
    tier: prevTier,
    weekKey: prevWeekKey,
    nowMs: endOfPrevWeekMs,
    selfEntry: {
      nickname: state.profile.nickname || 'You',
      country: state.profile.country,
      avatar: state.profile.avatarRecipe,
      weeklyXp: priorWeekXp,
      streakDays: state.streak.currentStreak,
      iqIndex: 100,
      knowledgeLevel: 1,
      tasksCompleted: Object.keys(state.gameProgress.taskRecords).length,
      topSkill: 'Logic',
      activeWorldTitle: CHAPTERS[0].spec.title,
      isLivePlayer: false,
    },
    cohortSize: 12,
  });

  const selfIdx = rows.findIndex((r) => r.isSelf);
  const rank = selfIdx >= 0 ? selfIdx + 1 : 12;
  let status: 'promoted' | 'stayed' | 'demoted' = 'stayed';
  let toTier = prevTier;
  if (rank <= 3 && priorWeekXp > 0) {
    if (prevTier < 9) {
      status = 'promoted';
      toTier = prevTier + 1;
    } else {
      status = 'promoted';
      toTier = 9;
    }
  } else if (prevTier > 1 && rank >= 10) {
    status = 'demoted';
    toTier = prevTier - 1;
  }

  return {
    ...state,
    gameProgress: {
      ...state.gameProgress,
      leagueTier: toTier,
      leagueWeekKey: currentWeekKey,
      lastLeagueOutcome: {
        weekKey: prevWeekKey,
        fromTier: prevTier,
        toTier,
        rank,
        weeklyXp: priorWeekXp,
        status,
      },
    },
  };
}

const STORAGE_KEY = 'knowiq_web_state_v2';
const HINT_REFILL_MS = 6 * 3600 * 1000; // 6-hour refill cycle for 3 hints
const HEART_REFILL_MS = 5 * 3600 * 1000; // 5-hour refill cycle for 5 hearts
const ONE_DAY_MS = 24 * 3600 * 1000;
const THREE_DAYS_MS = 3 * 24 * 3600 * 1000;
const ONE_WEEK_MS = 7 * 24 * 3600 * 1000;
const FIFTEEN_MIN_MS = 15 * 60 * 1000;

function generatePersonalInviteCode(): string {
  return generateShortInviteCode();
}

function createInitialAreaProgress(): Record<CognitiveAreaId, AreaProgress> {
  const rec = {} as Record<CognitiveAreaId, AreaProgress>;
  for (const area of COGNITIVE_AREAS) {
    rec[area.id] = {
      area: area.id,
      rating: 840,
      totalAttempts: 0,
      recentResults: [],
      historyRatings: [840],
      starterLevel: 1,
    };
  }
  return rec;
}

function createInitialState(): PersistedAppState {
  const todayKey = getLocalDateKey(new Date());
  return {
    profile: {
      nickname: 'Explorer',
      gender: 'Male',
      age: 18,
      country: 'India',
      email: '',
      ageMode: 'adult',
      language: 'en',
      avatarRecipe: {
        baseId: 'M-A-01',
        skinToneId: 'tone_06',
        faceShape: 'oval',
        eyeShape: 'round',
        eyeColorId: 'brown',
        hairStyle: 'short_crop',
        hairColorId: 'dark_brown',
        outfitTop: 'tee',
        outfitColorId: 'violet',
        accessory: 'glasses_round',
        petType: 'none',
        petColorId: 'cream',
        backgroundId: 'gradient_violet',
        frameId: 'lime_ring',
        portraitMode: '3d_preset',
        portraitPresetId: 'male_scholar',
      },
      dailyGoalMinutes: 5,
      streakRemindersEnabled: true,
      reminderHour: 19,
      onboardingComplete: false,
      starterCheckComplete: false,
      inviteCode: generatePersonalInviteCode(),
      referredByCode: '',
      challengeWins: 0,
      challengePlayed: 0,
      soundEnabled: true,
      voiceGuideEnabled: false,
      textScale: 'standard',
      reducedMotion: false,
      highContrast: false,
    },
    themeMode: 'LIGHT',
    streak: {
      currentStreak: 0,
      longestStreak: 0,
      completedEpochDays: [],
      completedDateKeys: [],
      lastActiveDateKey: todayKey,
      xp: 0,
      dailyXpHistory: {},
      dailyActivityHistory: {},
      gamesPlayed: 0,
      todayTasksCompleted: 0,
      todayAccuracySum: 0,
      todayAccuracyCount: 0,
      widgetPinned: false,
    },
    gameProgress: {
      currentChapterId: CHAPTERS[0].spec.id,
      currentUnitIndex: 0,
      sparks: 10,
      streakFreezes: 0,
      doubleXpUntilMs: null,
      taskRecords: {},
      restoredPages: [],
      leagueTier: 1,
      leagueWeekKey: getIsoWeekKey(),
      lastLeagueOutcome: null,
    },
    resources: {
      hintsRemaining: 3,
      hintRefillAtMs: null,
      heartsRemaining: 5,
      heartRefillAtMs: null,
    },
    inviteRewards: {
      invitedFriendsTimestamps: [],
      unlimitedHintsUntilMs: null,
      unlimitedHeartsUntilMs: null,
    },
    areaProgress: createInitialAreaProgress(),
    reviewEntries: {},
  };
}

function loadState(): PersistedAppState {
  const base = createInitialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw || raw.length > MAX_BACKUP_JSON_BYTES) return base;
    const parsed: unknown = JSON.parse(raw);
    const sanitized = sanitizePersistedState(parsed, base);
    const todayKey = getLocalDateKey(new Date());
    const mergedStreak = { ...sanitized.streak };
    if (mergedStreak.lastActiveDateKey && mergedStreak.lastActiveDateKey !== todayKey) {
      mergedStreak.todayTasksCompleted = 0;
      mergedStreak.todayAccuracySum = 0;
      mergedStreak.todayAccuracyCount = 0;
      mergedStreak.lastActiveDateKey = todayKey;
    } else if (!mergedStreak.lastActiveDateKey) {
      mergedStreak.lastActiveDateKey = todayKey;
    }
    return settleWeeklyLeagueIfRolledOver({
      ...sanitized,
      streak: mergedStreak,
    });
  } catch {
    return base;
  }
}

export default function App() {
  const { route, navigate } = useAppRouter();
  const [appState, setAppState] = useState<PersistedAppState>(loadState);
  const [activeSession, setActiveSession] = useState<ActiveSessionConfig | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copiedDrawerCode, setCopiedDrawerCode] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());
  const [activeTransition, setActiveTransition] = useState<ActiveTransitionState | null>(null);
  const [previewTarget, setPreviewTarget] = useState<{ chapterId: string; unitIndex: number } | null>(null);
  const [cloudUser, setCloudUser] = useState<FirebaseUser | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'guest' | 'syncing' | 'synced' | 'error'>('guest');
  const [activeCloudDuelCode, setActiveCloudDuelCode] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [trophyToast, setTrophyToast] = useState<{ titles: string[]; bonusSparks: number } | null>(null);
  const [adLedger, setAdLedger] = useState(() => loadAdLedger());
  const [adConsent, setAdConsent] = useState<AdConsentPreference>(() => loadAdConsent());
  const [activeAdOverlay, setActiveAdOverlay] = useState<{
    request: AdDisplayRequest;
    resolve: (earned: boolean) => void;
  } | null>(null);
  const [comebackDaysAway, setComebackDaysAway] = useState<number | null>(null);
  const [eveningReminderDismissed, setEveningReminderDismissed] = useState(false);
  const [activeStreakMilestone, setActiveStreakMilestone] = useState<{
    milestone: StreakMilestoneSpec;
    freezeGranted: boolean;
  } | null>(null);
  const [growingUpData, setGrowingUpData] = useState<GrowingUpCelebrationData | null>(null);
  const [focusNextStageSignal, setFocusNextStageSignal] = useState(0);
  const postCelebrationQueueRef = useRef<{
    trophy?: { titles: string[]; bonusSparks: number };
    notice?: string;
    milestone?: { milestone: StreakMilestoneSpec; freezeGranted: boolean };
    pendingInterstitial?: boolean;
  }>({});

  const cloudHydratedUidRef = useRef<string | null>(null);
  const lastSyncedFingerprintRef = useRef<string>('');
  const autoOpenedDailyRef = useRef<boolean>(false);

  const activeTab: AppTabId = route.tab;
  const TAB_ORDER: AppTabId[] = ['home', 'practice', 'growth', 'friends', 'me'];
  const activeTabIndex = Math.max(0, TAB_ORDER.indexOf(activeTab));
  const prevTabRef = useRef<AppTabId>(activeTab);
  const desktopNavBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [desktopIndicator, setDesktopIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });
  const [tabSlideClass, setTabSlideClass] = useState<'kq-page-enter-right' | 'kq-page-enter-left'>(
    'kq-page-enter-right'
  );

  useEffect(() => {
    const prevIdx = TAB_ORDER.indexOf(prevTabRef.current);
    const nextIdx = TAB_ORDER.indexOf(activeTab);
    if (prevIdx !== nextIdx) {
      setTabSlideClass(nextIdx >= prevIdx ? 'kq-page-enter-right' : 'kq-page-enter-left');
      prevTabRef.current = activeTab;
      if (typeof window !== 'undefined' && window.scrollY > 80) {
        window.scrollTo({ top: 0, behavior: appState.profile.reducedMotion ? 'auto' : 'smooth' });
      }
    }
  }, [activeTab, appState.profile.reducedMotion]);

  useLayoutEffect(() => {
    const updateIndicator = () => {
      const btn = desktopNavBtnRefs.current[activeTab];
      if (!btn) return;
      setDesktopIndicator({
        left: btn.offsetLeft,
        width: btn.offsetWidth,
        ready: true,
      });
    };
    updateIndicator();
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [activeTab, appState.profile.language]);

  const setActiveTab = useCallback(
    (tab: AppTabId) => {
      if (tab !== activeTab && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          if (appState.profile.soundEnabled !== false) navigator.vibrate(6);
        } catch {
          // Ignore haptics errors on unsupported browsers
        }
      }
      navigate(tabToPath(tab));
    },
    [activeTab, appState.profile.soundEnabled, navigate]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    } catch {
      // Ignore storage quota errors
    }
  }, [appState]);

  // Sync /duel/:code deep link into live Cloud Duel modal (only for valid room codes)
  useEffect(() => {
    if (route.duelCode && isValidDuelRoomCode(route.duelCode)) {
      setActiveCloudDuelCode(route.duelCode.trim().toUpperCase());
    }
  }, [route.duelCode]);

  // Close slide-out drawer with Escape key
  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  // Check once per day if a returning learner earned a Comeback Bonus (missed 1+ full day)
  useEffect(() => {
    if (!appState.profile.onboardingComplete || activeSession) return;
    const eligible = shouldShowComebackBonus({
      lastActiveDateKey: appState.streak.lastActiveDateKey,
      todayTasksCompleted: appState.streak.todayTasksCompleted,
      totalGamesPlayed: appState.streak.gamesPlayed,
      claimedDateKey: loadComebackClaimedDate(),
    });
    if (eligible) {
      const days = getDaysSinceLastPlay(appState.streak.lastActiveDateKey) ?? 2;
      setComebackDaysAway(days);
    }
  }, [
    appState.profile.onboardingComplete,
    appState.streak.lastActiveDateKey,
    appState.streak.todayTasksCompleted,
    appState.streak.gamesPlayed,
    activeSession,
  ]);

  // Sync repeating daily streak reminder schedule on Capacitor native APK & send gentle Web Notification once/day
  useEffect(() => {
    if (!appState.profile.onboardingComplete) return;
    const enabled = appState.profile.streakRemindersEnabled;
    const hour = normalizeReminderHour(appState.profile.reminderHour);
    void syncDailyStreakNotificationSchedule(enabled, hour, appState.streak.currentStreak);

    if (!enabled || appState.streak.todayTasksCompleted > 0) return;

    const maybeSendWebReminder = () => {
      const now = new Date();
      const todayKey = getLocalDateKey(now);
      if (loadLastReminderSentDate() === todayKey) return;
      if (now.getHours() < hour) return;
      if (getWebNotificationPermission() !== 'granted') return;
      saveLastReminderSentDate(todayKey);
      void sendStreakReminderNotification(appState.streak.currentStreak);
    };

    maybeSendWebReminder();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') maybeSendWebReminder();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [
    appState.profile.onboardingComplete,
    appState.profile.streakRemindersEnabled,
    appState.profile.reminderHour,
    appState.streak.currentStreak,
    appState.streak.todayTasksCompleted,
  ]);

  // Defer Firebase Auth hydration until after initial render so firebase-vendor stays off the critical path
  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | null = null;
    const bootTimer = window.setTimeout(() => {
      void import('./firebase')
        .then(({ subscribeToAuth }) => {
          if (!active) return;
          unsubscribe = subscribeToAuth((user) => {
            if (!active) return;
            setCloudUser(user);
            if (!user) {
              cloudHydratedUidRef.current = null;
              lastSyncedFingerprintRef.current = '';
              setCloudSyncStatus('guest');
              return;
            }

            if (cloudHydratedUidRef.current === user.uid) return;
            cloudHydratedUidRef.current = user.uid;
            setCloudSyncStatus('syncing');

            // Associate verified email with profile; keep 18+ Adult default if age mode was unset
            if (user.email) {
              const cleanEmail = user.email.trim().toLowerCase().slice(0, 160);
              setAppState((prev) => ({
                ...prev,
                profile: {
                  ...prev.profile,
                  email: cleanEmail,
                  ageMode: prev.profile.ageMode === 'unknown' ? 'adult' : prev.profile.ageMode,
                  age:
                    prev.profile.ageMode === 'unknown'
                      ? Math.max(18, prev.profile.age || 18)
                      : prev.profile.age,
                },
              }));
            }

            void (async () => {
              try {
                const { loadUserCloudProgress, mergeLocalAndCloudState } = await import(
                  './cloud/knowiqCloud'
                );
                const remote = await loadUserCloudProgress(user.uid);
                if (remote) {
                  setAppState((prev) => mergeLocalAndCloudState(prev, remote));
                }
                setCloudSyncStatus('synced');
              } catch {
                setCloudSyncStatus('error');
              }
            })();
          });
        })
        .catch(() => {
          // Offline or Firebase unavailable; remain seamlessly in local guest mode
        });
    }, 800);

    return () => {
      active = false;
      window.clearTimeout(bootTimer);
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Debounced cloud sync whenever authenticated state changes (skips redundant writes)
  useEffect(() => {
    if (!cloudUser || !cloudUser.emailVerified) return;
    if (cloudHydratedUidRef.current !== cloudUser.uid) return;

    const fingerprint = JSON.stringify({
      xp: appState.streak.xp,
      streak: appState.streak.currentStreak,
      sparks: appState.gameProgress.sparks,
      ch: appState.gameProgress.currentChapterId,
      u: appState.gameProgress.currentUnitIndex,
      tasks: Object.keys(appState.gameProgress.taskRecords).length,
      nick: appState.profile.nickname,
      age: appState.profile.age,
      lang: appState.profile.language,
      theme: appState.themeMode,
      games: appState.streak.gamesPlayed,
      daily: Object.keys(appState.streak.dailyPuzzleHistory ?? {}).length,
      quests: Object.values(appState.gameProgress.claimedDailyQuests ?? {}).reduce(
        (sum, arr) => sum + arr.length,
        0
      ),
      chests: (appState.gameProgress.claimedDailyChestDates ?? []).length,
      coop: (appState.gameProgress.claimedCoopWeeks ?? []).length,
      badges: (appState.gameProgress.unlockedBadgeIds ?? []).length,
      bosses: appState.gameProgress.bossesDefeated ?? 0,
      avatarMode: appState.profile.avatarRecipe.portraitMode ?? '3d_preset',
      avatarPreset: appState.profile.avatarRecipe.portraitPresetId ?? '',
    });

    if (fingerprint === lastSyncedFingerprintRef.current) return;

    const timer = setTimeout(() => {
      lastSyncedFingerprintRef.current = fingerprint;
      setCloudSyncStatus('syncing');
      void (async () => {
        try {
          const { saveUserCloudProgress, syncLeagueStanding } = await import('./cloud/knowiqCloud');
          await saveUserCloudProgress(cloudUser, appState);
          let wkXp = 0;
          for (let i = 0; i < 7; i++) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            wkXp += appState.streak.dailyXpHistory?.[getLocalDateKey(d)] ?? 0;
          }
          const telemetry = computeCalibratedIqTelemetry(
            appState.areaProgress,
            appState.streak.completedEpochDays.length
          );
          await syncLeagueStanding(
            cloudUser,
            appState,
            wkXp,
            telemetry.skillIndex,
            appState.gameProgress.leagueTier ?? 1
          );
          setCloudSyncStatus('synced');
        } catch {
          setCloudSyncStatus('error');
        }
      })();
    }, 2000);

    return () => clearTimeout(timer);
  }, [cloudUser, appState]);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthNotice(null);
    try {
      const { signInWithGoogle } = await import('./firebase');
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthNotice('Google sign-in could not complete. Please allow popups and try again.');
      }
    }
  }, []);

  const handleGoogleSignOut = useCallback(async () => {
    const { signOutUser } = await import('./firebase');
    await signOutUser();
    setAuthNotice(null);
  }, []);

  const handleExportBackup = useCallback(() => {
    const payload = {
      app: 'KnowIQ',
      version: 1,
      exportedAt: new Date().toISOString(),
      state: appState,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `knowiq-backup-${getLocalDateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [appState]);

  const handleImportBackup = useCallback((rawJson: string): { ok: boolean; message: string } => {
    if (!rawJson || rawJson.length > MAX_BACKUP_JSON_BYTES) {
      return { ok: false, message: '⚠️ Max 2 MB' };
    }
    try {
      const parsed: unknown = JSON.parse(rawJson);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false, message: '⚠️ Invalid file' };
      }
      const root = parsed as Record<string, unknown>;
      const candidate =
        root.state && typeof root.state === 'object' && !Array.isArray(root.state)
          ? (root.state as Record<string, unknown>)
          : root;
      if (
        !candidate.profile ||
        typeof candidate.profile !== 'object' ||
        !candidate.streak ||
        typeof candidate.streak !== 'object' ||
        !candidate.areaProgress ||
        typeof candidate.areaProgress !== 'object'
      ) {
        return { ok: false, message: '⚠️ Invalid file' };
      }
      const base = createInitialState();
      const sanitized = sanitizePersistedState(candidate, base);
      setAppState(sanitized);
      return { ok: true, message: '✅ Restored!' };
    } catch {
      return { ok: false, message: '⚠️ Invalid JSON' };
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (appState.themeMode === 'DARK') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [appState.themeMode]);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = appState.profile.language;
    root.dir = isRtlLanguage(appState.profile.language) ? 'rtl' : 'ltr';
  }, [appState.profile.language]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.textScale =
      appState.profile.textScale === 'comfortable' ? 'comfortable' : 'standard';
    if (appState.profile.reducedMotion) {
      root.dataset.reducedMotion = 'true';
    } else {
      delete root.dataset.reducedMotion;
    }
    if (appState.profile.highContrast) {
      root.dataset.highContrast = 'true';
    } else {
      delete root.dataset.highContrast;
    }
  }, [
    appState.profile.textScale,
    appState.profile.reducedMotion,
    appState.profile.highContrast,
  ]);

  useEffect(() => {
    const id = setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      setAppState((prev) => {
        const { hintsRemaining, hintRefillAtMs, heartsRemaining, heartRefillAtMs } = prev.resources;
        const shouldRefillHints =
          hintsRemaining < 3 && hintRefillAtMs !== null && now >= hintRefillAtMs;
        const shouldRefillHearts =
          heartsRemaining < 5 && heartRefillAtMs !== null && now >= heartRefillAtMs;

        if (!shouldRefillHints && !shouldRefillHearts) return prev;
        return {
          ...prev,
          resources: {
            hintsRemaining: shouldRefillHints ? 3 : hintsRemaining,
            hintRefillAtMs: shouldRefillHints ? null : hintRefillAtMs,
            heartsRemaining: shouldRefillHearts ? 5 : heartsRemaining,
            heartRefillAtMs: shouldRefillHearts ? null : heartRefillAtMs,
          },
        };
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const effAge = effectiveAgeMode(appState.profile.ageMode);
  const isChildSafe = AGE_MODES[effAge].isUnder13;
  const reducedMotion = Boolean(appState.profile.reducedMotion);
  const copy = getCopyDeck(appState.profile.language);

  const unlimitedHintsActive =
    appState.inviteRewards.unlimitedHintsUntilMs !== null &&
    nowMs < appState.inviteRewards.unlimitedHintsUntilMs;
  const unlimitedHeartsActive =
    appState.inviteRewards.unlimitedHeartsUntilMs !== null &&
    nowMs < appState.inviteRewards.unlimitedHeartsUntilMs;
  const doubleXpActive =
    appState.gameProgress.doubleXpUntilMs !== null &&
    nowMs < appState.gameProgress.doubleXpUntilMs;

  const viewedChapterId = previewTarget?.chapterId ?? appState.gameProgress.currentChapterId;
  const currentChapter =
    CHAPTERS.find((c) => c.spec.id === viewedChapterId) ?? CHAPTERS[0];
  const chapterBg =
    appState.themeMode === 'DARK'
      ? currentChapter.spec.gradientBgDark
      : currentChapter.spec.gradientBgLight;

  const handleFinishTransition = useCallback(() => {
    setActiveTransition(null);
  }, []);

  const triggerChapterOrUnitTransition = (
    targetChapterId: string,
    targetUnitIndex: number
  ) => {
    const curChapter =
      CHAPTERS.find((c) => c.spec.id === viewedChapterId) ?? CHAPTERS[0];
    const curUnitIdx = Math.max(
      0,
      Math.min(
        curChapter.units.length - 1,
        previewTarget?.unitIndex ?? appState.gameProgress.currentUnitIndex
      )
    );
    const curUnit = curChapter.units[curUnitIdx] ?? curChapter.units[0];

    const destChapterIndex = CHAPTERS.findIndex((c) => c.spec.id === targetChapterId);
    const destChapter = CHAPTERS[destChapterIndex] ?? CHAPTERS[0];
    const safeDestUnitIdx = Math.max(0, Math.min(destChapter.units.length - 1, targetUnitIndex));
    const destUnit = destChapter.units[safeDestUnitIdx] ?? destChapter.units[0];

    // Strict sequential progression: locked worlds/units open in Showcase Preview mode
    // (full transition plays so learners can look around, while real progress & tasks stay locked).
    const allowedChapter =
      destChapterIndex <= 0 ||
      isChapterUnlocked(destChapterIndex, CHAPTERS, appState.gameProgress.taskRecords);
    const allowedUnit =
      allowedChapter &&
      isUnitUnlocked(destChapterIndex, safeDestUnitIdx, CHAPTERS, appState.gameProgress.taskRecords);

    const commit = () => {
      if (!allowedUnit) {
        setPreviewTarget({ chapterId: targetChapterId, unitIndex: safeDestUnitIdx });
        return;
      }
      setPreviewTarget(null);
      setAppState((prev) => ({
        ...prev,
        gameProgress: {
          ...prev.gameProgress,
          currentChapterId: targetChapterId,
          currentUnitIndex: safeDestUnitIdx,
        },
      }));
    };

    const uid = `tr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    if (targetChapterId !== curChapter.spec.id) {
      setActiveTransition({
        id: uid,
        kind: 'CHAPTER_CLOUD_WIPE',
        fromTitle: curChapter.spec.title,
        toTitle: destChapter.spec.title,
        planetName: destChapter.spec.planetName,
        toEmoji: destChapter.spec.guideEmoji,
        worldNumber: destChapter.spec.number,
        pathTheme: destChapter.spec.pathTheme,
        direction: destChapter.spec.number >= curChapter.spec.number ? 'forward' : 'backward',
        accentColorHex: destChapter.spec.accentColorHex,
        onCommit: commit,
      });
    } else if (safeDestUnitIdx !== curUnitIdx) {
      setActiveTransition({
        id: uid,
        kind: 'UNIT_AVATAR_JUMP',
        fromUnitLabel: `Unit ${curUnit.indexInChapter + 1}: ${curUnit.title}`,
        fromEmoji: curUnit.emoji,
        toUnitLabel: `Unit ${destUnit.indexInChapter + 1}: ${destUnit.title}`,
        toEmoji: destUnit.emoji,
        worldNumber: destChapter.spec.number,
        pathTheme: destChapter.spec.pathTheme,
        unitVariant: pickRandomUnitTransition(),
        accentColorHex: destChapter.spec.accentColorHex,
        onCommit: commit,
      });
    } else {
      commit();
    }
  };

  const handleApplyInviteCode = (rawCode: string) => {
    if (appState.profile.onboardingComplete) return;
    const code = rawCode.trim().toUpperCase();
    if (!isValidInviteCode(code)) return;
    if (code === appState.profile.inviteCode.toUpperCase()) return;

    setAppState((prev) => {
      if (prev.profile.onboardingComplete || prev.gameProgress.claimedReferralBonus) return prev;
      return {
        ...prev,
        profile: {
          ...prev.profile,
          referredByCode: code,
        },
      };
    });
  };

  const handleSimulateFriendJoin = () => {
    const now = Date.now();
    setAppState((prev) => {
      const nextTimestamps = [...prev.inviteRewards.invitedFriendsTimestamps, now];
      const oneWeekAgo = now - ONE_WEEK_MS;
      const weeklyCount = nextTimestamps.filter((t) => t >= oneWeekAgo).length;

      let nextHintsUntil = prev.inviteRewards.unlimitedHintsUntilMs;
      let nextHeartsUntil = prev.inviteRewards.unlimitedHeartsUntilMs;

      if (nextTimestamps.length >= 1) {
        nextHintsUntil = Math.max(nextHintsUntil ?? 0, now + ONE_DAY_MS);
      }
      if (weeklyCount >= 5) {
        nextHintsUntil = Math.max(nextHintsUntil ?? 0, now + THREE_DAYS_MS);
        nextHeartsUntil = Math.max(nextHeartsUntil ?? 0, now + THREE_DAYS_MS);
      }

      return {
        ...prev,
        inviteRewards: {
          invitedFriendsTimestamps: nextTimestamps,
          unlimitedHintsUntilMs: nextHintsUntil,
          unlimitedHeartsUntilMs: nextHeartsUntil,
        },
      };
    });
  };

  const handleConsumeHint = (): boolean => {
    if (unlimitedHintsActive) return true;
    if (appState.resources.hintsRemaining <= 0) return false;
    const now = Date.now();
    setAppState((prev) => {
      if (prev.resources.hintsRemaining <= 0) return prev;
      return {
        ...prev,
        resources: {
          ...prev.resources,
          hintsRemaining: prev.resources.hintsRemaining - 1,
          hintRefillAtMs: prev.resources.hintRefillAtMs ?? now + HINT_REFILL_MS,
        },
      };
    });
    return true;
  };

  const handleConsumeHeart = () => {
    if (unlimitedHeartsActive) return;
    const now = Date.now();
    setAppState((prev) => {
      if (prev.resources.heartsRemaining <= 0) return prev;
      return {
        ...prev,
        resources: {
          ...prev.resources,
          heartsRemaining: prev.resources.heartsRemaining - 1,
          heartRefillAtMs: prev.resources.heartRefillAtMs ?? now + HEART_REFILL_MS,
        },
      };
    });
  };

  const launchSession = (params: {
    mode: ActiveSessionConfig['mode'];
    title: string;
    count: number;
    focusArea?: CognitiveAreaId;
    difficulty?: number;
    isDailySpecial?: boolean;
    taskId?: string;
    taskType?: BlueprintTask['type'];
    worldId?: string;
    worldTitle?: string;
    unitTitle?: string;
    taskTip?: string;
    competitionRoom?: CompetitionRoom;
  }) => {
    const seed = createFreshSessionSeed();
    const activeDays = Math.max(
      appState.streak.completedDateKeys?.length ?? 0,
      appState.streak.currentStreak,
      appState.streak.gamesPlayed > 0 ? 1 : 0
    );
    const { questions, beatLabels } = buildSessionQuestions({
      count: params.count,
      seed,
      ageMode: effAge,
      language: appState.profile.language,
      focusArea: params.focusArea,
      difficulty: params.difficulty,
      areaProgress: appState.areaProgress,
      worldId: params.worldId,
      worldTitle: params.worldTitle,
      unitTitle: params.unitTitle,
      taskType: params.taskType,
      activeDays,
    });
    setActiveSession({
      mode: params.mode,
      title: params.title,
      questions,
      beatLabels,
      isDailySpecial: params.isDailySpecial,
      taskId: params.taskId,
      taskType: params.taskType,
      worldId: params.worldId,
      worldTitle: params.worldTitle,
      unitTitle: params.unitTitle,
      taskTip: params.taskTip,
      competitionRoom: params.competitionRoom,
    });
  };

  const handleBuyPowerUp = (item: 'double_xp' | 'streak_freeze' | 'heart_refill') => {
    const now = Date.now();
    setAppState((prev) => {
      if (item === 'double_xp') {
        if (prev.gameProgress.sparks < 15) return prev;
        return {
          ...prev,
          gameProgress: {
            ...prev.gameProgress,
            sparks: prev.gameProgress.sparks - 15,
            doubleXpUntilMs: Math.max(prev.gameProgress.doubleXpUntilMs ?? 0, now) + FIFTEEN_MIN_MS,
          },
        };
      }
      if (item === 'streak_freeze') {
        if (prev.gameProgress.sparks < 20 || prev.gameProgress.streakFreezes >= 2) return prev;
        return {
          ...prev,
          gameProgress: {
            ...prev.gameProgress,
            sparks: prev.gameProgress.sparks - 20,
            streakFreezes: prev.gameProgress.streakFreezes + 1,
          },
        };
      }
      if (prev.gameProgress.sparks < 10 || prev.resources.heartsRemaining >= 5) return prev;
      const nextHearts = Math.min(5, prev.resources.heartsRemaining + 1);
      return {
        ...prev,
        gameProgress: {
          ...prev.gameProgress,
          sparks: prev.gameProgress.sparks - 10,
        },
        resources: {
          ...prev.resources,
          heartsRemaining: nextHearts,
          heartRefillAtMs: nextHearts >= 5 ? null : prev.resources.heartRefillAtMs,
        },
      };
    });
  };

  const triggerTrophyToast = useCallback(
    (titles: string[], bonusSparks: number) => {
      if (titles.length === 0) return;
      playFeedbackSound('unlock', appState.profile.soundEnabled ?? true, 3);
      setTrophyToast({ titles, bonusSparks });
      window.setTimeout(() => {
        setTrophyToast((cur) => (cur?.titles[0] === titles[0] ? null : cur));
      }, 5500);
    },
    [appState.profile.soundEnabled]
  );

  const handleClaimDailyQuest = useCallback(
    (questId: string, rewardSparks: number) => {
      const todayKey = getLocalDateKey(new Date());
      playFeedbackSound('unlock', appState.profile.soundEnabled ?? true, 2);
      setAppState((prev) => {
        const existing = prev.gameProgress.claimedDailyQuests?.[todayKey] ?? [];
        if (existing.includes(questId)) return prev;
        return {
          ...prev,
          gameProgress: {
            ...prev.gameProgress,
            sparks: prev.gameProgress.sparks + rewardSparks,
            claimedDailyQuests: {
              ...(prev.gameProgress.claimedDailyQuests ?? {}),
              [todayKey]: [...existing, questId],
            },
          },
        };
      });
    },
    [appState.profile.soundEnabled]
  );

  const handleClaimDailyChest = useCallback(
    (sparks: number, doubleXpMinutes: number) => {
      const todayKey = getLocalDateKey(new Date());
      const now = Date.now();
      let unlockedNames: string[] = [];
      let trophySparks = 0;

      setAppState((prev) => {
        const openedDates = prev.gameProgress.claimedDailyChestDates ?? [];
        if (openedDates.includes(todayKey)) return prev;
        const nextGameProgress = {
          ...prev.gameProgress,
          sparks: prev.gameProgress.sparks + sparks,
          doubleXpUntilMs:
            Math.max(prev.gameProgress.doubleXpUntilMs ?? 0, now) + doubleXpMinutes * 60 * 1000,
          claimedDailyChestDates: [...openedDates, todayKey],
        };
        const prevBadgeSet = new Set(prev.gameProgress.unlockedBadgeIds ?? []);
        const evaluated = evaluateTrophies(prev.streak, nextGameProgress, prev.areaProgress);
        const newlyUnlocked = evaluated.filter((t) => t.unlocked && !prevBadgeSet.has(t.id));
        if (newlyUnlocked.length > 0) {
          unlockedNames = newlyUnlocked.map((t) => t.title);
          trophySparks = newlyUnlocked.reduce((s, t) => s + t.rewardSparks, 0);
          nextGameProgress.sparks += trophySparks;
          nextGameProgress.unlockedBadgeIds = [
            ...Array.from(prevBadgeSet),
            ...newlyUnlocked.map((t) => t.id),
          ];
        }
        return {
          ...prev,
          gameProgress: nextGameProgress,
        };
      });

      if (unlockedNames.length > 0) {
        setTimeout(() => triggerTrophyToast(unlockedNames, trophySparks), 120);
      }
    },
    [triggerTrophyToast]
  );

  const handleClaimWeeklyCoop = useCallback(
    (weekKey: string, sparks: number, doubleXpMinutes: number) => {
      const now = Date.now();
      playFeedbackSound('chest', appState.profile.soundEnabled ?? true, 1);
      setAppState((prev) => {
        const claimed = prev.gameProgress.claimedCoopWeeks ?? [];
        if (claimed.includes(weekKey)) return prev;
        return {
          ...prev,
          gameProgress: {
            ...prev.gameProgress,
            sparks: prev.gameProgress.sparks + sparks,
            doubleXpUntilMs:
              Math.max(prev.gameProgress.doubleXpUntilMs ?? 0, now) + doubleXpMinutes * 60 * 1000,
            claimedCoopWeeks: [...claimed, weekKey],
          },
        };
      });
      setAuthNotice(`Weekly Co-Op complete! +${sparks} Sparks & ${doubleXpMinutes}m 2× XP Boost activated.`);
    },
    [appState.profile.soundEnabled]
  );

  useEffect(() => {
    const incoming = route.inviteCode;
    if (!incoming || isChildSafe) return;
    // Referral codes apply only on first-time app startup before onboarding finishes
    if (
      !appState.profile.onboardingComplete &&
      incoming !== appState.profile.inviteCode &&
      !appState.gameProgress.claimedReferralBonus &&
      !appState.profile.referredByCode
    ) {
      setAppState((prev) => {
        if (prev.profile.onboardingComplete || prev.profile.referredByCode) return prev;
        return {
          ...prev,
          profile: {
            ...prev.profile,
            referredByCode: incoming,
          },
        };
      });
    }
    navigate('/', true);
  }, [
    route.inviteCode,
    isChildSafe,
    appState.profile.onboardingComplete,
    appState.profile.inviteCode,
    appState.profile.referredByCode,
    appState.gameProgress.claimedReferralBonus,
    navigate,
  ]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const launchMistakeReview = () => {
    const today = currentEpochDay();
    const seed = createFreshSessionSeed();
    const { questions, beatLabels } = buildMistakeReviewQuestions({
      count: 5,
      seed,
      ageMode: effAge,
      language: appState.profile.language,
      reviewEntries: appState.reviewEntries,
      areaProgress: appState.areaProgress,
      todayEpochDay: today,
    });
    setActiveSession({
      mode: 'MISTAKE_REVIEW',
      title: 'Mistake Tune-Up',
      questions,
      beatLabels,
      worldTitle: currentChapter.spec.title,
      taskTip: 'Targets patterns you missed earlier with fresh variants to lock them in.',
    });
  };

  const handleCompleteSession = (
    payload: SessionCompletionPayload,
    opts?: { skipInterstitial?: boolean }
  ) => {
    const today = currentEpochDay();
    const todayKey = getLocalDateKey(new Date());
    const now = Date.now();
    const cloudRoomCode = payload.config.cloudDuelRoomCode;
    const isDailyTwistSession = payload.config.title.startsWith('Daily Twist');
    const prevSkillScore = computeCalibratedIqTelemetry(
      appState.areaProgress,
      appState.streak.completedEpochDays.length
    ).skillIndex;
    const prevCompletedCount = appState.streak.completedEpochDays.length;
    const prevStreakVal = appState.streak.currentStreak;
    const prevTotalGames = appState.streak.gamesPlayed;
    let computedNewSkillScore = prevSkillScore;
    let computedNewStreak = prevStreakVal;
    let computedNewXp = appState.streak.xp + payload.xpEarned;
    let computedNextStageLabel = currentChapter.spec.title;
    let queuedTrophy: { titles: string[]; bonusSparks: number } | undefined;
    let queuedNotice: string | undefined;
    let queuedMilestone: { milestone: StreakMilestoneSpec; freezeGranted: boolean } | undefined;
    const celebratedMilestones = loadCelebratedMilestones();
    setAppState((prev) => {
      const nextAreas = { ...prev.areaProgress };
      const nextReview = { ...prev.reviewEntries };

      for (const out of payload.outcomes) {
        const area = out.item.area;
        const cur = nextAreas[area];
        const nextRating = updateAreaElo(
          cur.rating,
          cur.totalAttempts,
          out.item.itemRating,
          out.correct,
          out.item.options.length,
          area,
          out.timeTakenMs
        );
        nextAreas[area] = {
          ...cur,
          rating: nextRating,
          totalAttempts: cur.totalAttempts + 1,
          recentResults: [...cur.recentResults.slice(-19), out.correct],
          historyRatings: [...cur.historyRatings, nextRating],
        };

        nextReview[out.item.variantGroup] = updateReviewEntry(
          nextReview[out.item.variantGroup],
          out.item.variantGroup,
          area,
          out.correct,
          out.hintsUsed > 0,
          today
        );
      }

      const nextRecords = { ...prev.gameProgress.taskRecords };
      const nextRestored = new Set(prev.gameProgress.restoredPages);
      const totalQ = Math.max(1, payload.config.questions.length);
      const accPct = Math.round((payload.correctCount / totalQ) * 100);

      if (payload.config.taskId) {
        const old = nextRecords[payload.config.taskId];
        const prevBestTime = old?.bestTimeMs;
        const nextBestTime =
          accPct >= 60 && payload.elapsedMs > 0
            ? prevBestTime
              ? Math.min(prevBestTime, payload.elapsedMs)
              : payload.elapsedMs
            : prevBestTime;
        nextRecords[payload.config.taskId] = {
          taskId: payload.config.taskId,
          stars: Math.max(old?.stars ?? 0, payload.starsEarned),
          bestAccuracyPct: Math.max(old?.bestAccuracyPct ?? 0, accPct),
          playCount: (old?.playCount ?? 0) + 1,
          ...(typeof nextBestTime === 'number' && Number.isFinite(nextBestTime) && nextBestTime > 0
            ? { bestTimeMs: nextBestTime }
            : {}),
        };
        if (payload.config.taskType === 'GUARDIAN' && payload.config.worldId) {
          nextRestored.add(payload.config.worldId);
        }
      }

      // Sequential auto-advance to next unlocked unit or next chapter theme
      let nextChapterId = prev.gameProgress.currentChapterId;
      let nextUnitIndex = prev.gameProgress.currentUnitIndex;
      const curChIdx = Math.max(
        0,
        CHAPTERS.findIndex((c) => c.spec.id === nextChapterId)
      );
      const curCh = CHAPTERS[curChIdx];
      if (curCh) {
        const curUnit = curCh.units[nextUnitIndex];
        if (
          curUnit &&
          isUnitCompleted(curUnit, nextRecords) &&
          nextUnitIndex < curCh.units.length - 1
        ) {
          nextUnitIndex += 1;
        }
        if (isChapterCompleted(curCh, nextRecords) && curChIdx < CHAPTERS.length - 1) {
          nextChapterId = CHAPTERS[curChIdx + 1].spec.id;
          nextUnitIndex = 0;
        }
      }

      const completedDays = prev.streak.completedEpochDays.includes(today)
        ? prev.streak.completedEpochDays
        : [...prev.streak.completedEpochDays, today];

      const prevDateKeys = prev.streak.completedDateKeys ?? [];
      const completedDateKeys = prevDateKeys.includes(todayKey)
        ? prevDateKeys
        : [...prevDateKeys, todayKey];

      const lastDay =
        prev.streak.completedEpochDays.length > 0
          ? prev.streak.completedEpochDays[prev.streak.completedEpochDays.length - 1]
          : today;
      const missedDays = today - lastDay;
      let nextFreezes = prev.gameProgress.streakFreezes;
      let nextStreak = prev.streak.currentStreak;
      if (prev.streak.completedEpochDays.length === 0) {
        nextStreak = 1;
      } else if (!prev.streak.completedEpochDays.includes(today)) {
        if (missedDays <= 1) {
          nextStreak = prev.streak.currentStreak + 1;
        } else if (missedDays === 2 && nextFreezes > 0) {
          nextFreezes -= 1;
          nextStreak = prev.streak.currentStreak + 1;
          queuedNotice = `Streak Freeze saved your ${nextStreak}-day streak!`;
        } else if (missedDays > 1) {
          nextStreak = 1;
        }
      }

      const isComp = payload.config.mode === 'COMPETITION';
      const prevDailyXp = prev.streak.dailyXpHistory?.[todayKey] ?? 0;
      const prevDayActivity = prev.streak.dailyActivityHistory?.[todayKey] ?? {
        xp: prevDailyXp,
        tasks: prev.streak.lastActiveDateKey === todayKey ? prev.streak.todayTasksCompleted : 0,
        accuracySum: prev.streak.lastActiveDateKey === todayKey ? prev.streak.todayAccuracySum : 0,
        accuracyCount: prev.streak.lastActiveDateKey === todayKey ? prev.streak.todayAccuracyCount : 0,
      };
      const nextDoubleUntil = payload.unlockedDoubleXp
        ? Math.max(prev.gameProgress.doubleXpUntilMs ?? 0, now) + FIFTEEN_MIN_MS
        : prev.gameProgress.doubleXpUntilMs;

      // Resolve next glowing stage label for the Growing-Up card
      const destChapter = CHAPTERS.find((c) => c.spec.id === nextChapterId) ?? CHAPTERS[0];
      const destUnit = destChapter.units[nextUnitIndex] ?? destChapter.units[0];
      const nextTaskObj = destUnit.tasks.find((t) => !nextRecords[t.id]);
      computedNextStageLabel = nextTaskObj
        ? nextTaskObj.skin
        : `${destChapter.spec.title} · Unit ${nextUnitIndex + 1}`;

      const nextStreakState = {
        ...prev.streak,
        currentStreak: nextStreak,
        longestStreak: Math.max(prev.streak.longestStreak, nextStreak),
        completedEpochDays: completedDays,
        completedDateKeys,
        lastActiveDateKey: todayKey,
        xp: prev.streak.xp + payload.xpEarned,
        dailyXpHistory: {
          ...(prev.streak.dailyXpHistory ?? {}),
          [todayKey]: prevDailyXp + payload.xpEarned,
        },
        dailyActivityHistory: {
          ...(prev.streak.dailyActivityHistory ?? {}),
          [todayKey]: {
            xp: prevDayActivity.xp + payload.xpEarned,
            tasks: prevDayActivity.tasks + 1,
            accuracySum: prevDayActivity.accuracySum + accPct,
            accuracyCount: prevDayActivity.accuracyCount + 1,
          },
        },
        dailySpecialCompletedDate: payload.config.isDailySpecial
          ? todayKey
          : prev.streak.dailySpecialCompletedDate,
        dailyMindOpenerCompletedDate: isDailyTwistSession
          ? todayKey
          : prev.streak.dailyMindOpenerCompletedDate,
        dailyPuzzleHistory:
          payload.config.dailyPuzzleNumber !== undefined
            ? {
                ...(prev.streak.dailyPuzzleHistory ?? {}),
                [todayKey]: {
                  dateKey: todayKey,
                  puzzleNumber: payload.config.dailyPuzzleNumber,
                  results: payload.outcomes.map((o) =>
                    o.correct ? (o.hintsUsed > 0 ? 'hinted' : 'clean') : 'missed'
                  ),
                  correctCount: payload.correctCount,
                  elapsedMs: payload.elapsedMs,
                },
              }
            : prev.streak.dailyPuzzleHistory,
        gamesPlayed: prev.streak.gamesPlayed + 1,
        todayTasksCompleted: prev.streak.todayTasksCompleted + 1,
        todayAccuracySum: prev.streak.todayAccuracySum + accPct,
        todayAccuracyCount: prev.streak.todayAccuracyCount + 1,
      };

      const isPerfect = payload.correctCount === totalQ && totalQ >= 3;
      const nextGameProgress = {
        ...prev.gameProgress,
        currentChapterId: nextChapterId,
        currentUnitIndex: nextUnitIndex,
        sparks: prev.gameProgress.sparks + payload.sparksEarned,
        streakFreezes: nextFreezes,
        doubleXpUntilMs: nextDoubleUntil,
        taskRecords: nextRecords,
        restoredPages: Array.from(nextRestored),
        bestComboEver: Math.max(prev.gameProgress.bestComboEver ?? 0, payload.bestCombo),
        totalPerfectRounds: (prev.gameProgress.totalPerfectRounds ?? 0) + (isPerfect ? 1 : 0),
        bossesDefeated: (prev.gameProgress.bossesDefeated ?? 0) + (payload.bossDefeated ? 1 : 0),
      };

      computedNewSkillScore = computeCalibratedIqTelemetry(
        nextAreas,
        completedDays.length
      ).skillIndex;
      computedNewStreak = nextStreak;
      computedNewXp = nextStreakState.xp;

      const prevBadgeSet = new Set(prev.gameProgress.unlockedBadgeIds ?? []);
      const evalTrophies = evaluateTrophies(nextStreakState, nextGameProgress, nextAreas);
      const newlyEarned = evalTrophies.filter((t) => t.unlocked && !prevBadgeSet.has(t.id));
      if (newlyEarned.length > 0) {
        const bonusSparks = newlyEarned.reduce((sum, t) => sum + t.rewardSparks, 0);
        nextGameProgress.sparks += bonusSparks;
        nextGameProgress.unlockedBadgeIds = [
          ...Array.from(prevBadgeSet),
          ...newlyEarned.map((t) => t.id),
        ];
        queuedTrophy = { titles: newlyEarned.map((t) => t.title), bonusSparks };
      }

      const crossedMilestone = findNewlyCrossedMilestone(
        prev.streak.currentStreak,
        nextStreak,
        celebratedMilestones
      );
      if (crossedMilestone) {
        nextGameProgress.sparks += crossedMilestone.rewardSparks;
        let freezeGranted = false;
        if (crossedMilestone.grantsFreeze && nextGameProgress.streakFreezes < 2) {
          nextGameProgress.streakFreezes += 1;
          freezeGranted = true;
        }
        saveCelebratedMilestone(crossedMilestone.days);
        queuedMilestone = { milestone: crossedMilestone, freezeGranted };
      }

      return {
        ...prev,
        profile: {
          ...prev.profile,
          challengePlayed: prev.profile.challengePlayed + (isComp ? 1 : 0),
          challengeWins: prev.profile.challengeWins + (isComp && payload.wonCompetition ? 1 : 0),
        },
        areaProgress: nextAreas,
        reviewEntries: nextReview,
        streak: nextStreakState,
        gameProgress: nextGameProgress,
      };
    });
    setActiveSession(null);

    const shouldSkipInterstitial =
      opts?.skipInterstitial || payload.config.mode === 'STARTER' || Boolean(cloudRoomCode);
    const totalQFinal = Math.max(1, payload.config.questions.length);
    const accuracyFinal = Math.round((payload.correctCount / totalQFinal) * 100);

    if (!cloudRoomCode && !opts?.skipInterstitial) {
      postCelebrationQueueRef.current = {
        trophy: queuedTrophy,
        notice: queuedNotice,
        milestone: queuedMilestone,
        pendingInterstitial: !shouldSkipInterstitial,
      };
      setGrowingUpData({
        id: `grow_${now}`,
        xpEarned: payload.xpEarned,
        newXp: computedNewXp,
        prevSkillScore,
        newSkillScore: computedNewSkillScore,
        streakDays: Math.max(computedNewStreak, prevCompletedCount === 0 ? 1 : prevStreakVal),
        streakExtended: computedNewStreak > prevStreakVal,
        accuracyPct: accuracyFinal,
        nextStageLabel: computedNextStageLabel,
        isStarterRound: payload.config.mode === 'STARTER',
      });
      if (appState.profile.soundEnabled !== false) {
        playFeedbackSound('celebrate', true);
      }
      // Record session count for ad pacing without popping interstitial over the celebration
      if (shouldSkipInterstitial) {
        setAdLedger(recordCompletedSessionForAds(false));
      }
    } else if (!shouldSkipInterstitial && prevTotalGames >= 0) {
      setAdLedger(recordCompletedSessionForAds(false));
    }

    // If this session was a Live Cloud Seeded Duel, publish score and reopen live scoreboard
    if (cloudRoomCode && cloudUser) {
      const duelScore =
        payload.correctCount * 1000 + Math.max(0, 500 - Math.floor(payload.elapsedMs / 300));
      void (async () => {
        try {
          const { submitCloudDuelResult } = await import('./cloud/knowiqCloud');
          await submitCloudDuelResult({
            roomCode: cloudRoomCode,
            uid: cloudUser.uid,
            score: duelScore,
            correctCount: payload.correctCount,
            elapsedMs: payload.elapsedMs,
          });
        } catch {
          // Non-blocking; room modal shows live state
        } finally {
          setActiveCloudDuelCode(cloudRoomCode);
        }
      })();
    }
  };

  const handleChangeAdConsent = useCallback((pref: AdConsentPreference) => {
    saveAdConsent(pref);
    setAdConsent(pref);
  }, []);

  useEffect(() => {
    void initializeNativeAdMobIfPresent(isChildSafe, adConsent);
  }, [isChildSafe, adConsent]);

  // Native Play Store Adaptive Banner: strictly hidden during active sessions, onboarding, or Under-13
  useEffect(() => {
    if (!appState.profile.onboardingComplete || activeSession || isChildSafe) {
      void hideAdaptiveBannerIfNative();
      return;
    }
    void showAdaptiveBannerIfNative(isChildSafe, adConsent);
  }, [appState.profile.onboardingComplete, activeSession, isChildSafe, adConsent]);

  // Native Play Store App Open resume ad (4-hour cooldown, max 2/day, never Day-1 or Under-13)
  useEffect(() => {
    if (!appState.profile.onboardingComplete || isChildSafe) return;
    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible' || activeSession) return;
      const latest = loadAdLedger();
      if (
        !canShowAppOpenAd(
          { isChildSafe, totalSessionsCompleted: appState.streak.gamesPlayed },
          latest
        )
      ) {
        return;
      }
      void (async () => {
        const res = await runNativeAppOpenAd(isChildSafe, adConsent);
        if (res === 'shown') {
          setAdLedger(recordAppOpenAdShown());
        }
      })();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [appState.profile.onboardingComplete, appState.streak.gamesPlayed, activeSession, isChildSafe, adConsent]);

  const rewardedAdsRemaining = isChildSafe ? 0 : getRemainingRewardedAdsToday(adLedger);

  const requestRewardedAd = useCallback(
    async (
      placement: RewardedPlacementId,
      rewardLabel: string,
      rewardDetail: string
    ): Promise<boolean> => {
      const latestLedger = loadAdLedger();
      if (!canWatchRewardedAd({ isChildSafe }, latestLedger)) return false;

      const outcome = await runNativeOrWebRewardedAd(placement, isChildSafe, adConsent);
      if (outcome === 'rewarded') {
        setAdLedger(recordRewardedAdWatch());
        return true;
      }
      if (outcome === 'dismissed') return false;

      const cfg = getAdConfig();
      const earned = await new Promise<boolean>((resolve) => {
        setActiveAdOverlay({
          request: {
            kind: 'rewarded',
            placement,
            rewardLabel,
            rewardDetail,
            unitId: cfg.admobRewardedUnitId,
            isTestMode: cfg.isTestMode,
          },
          resolve,
        });
      });
      if (earned) {
        setAdLedger(recordRewardedAdWatch());
      }
      return earned;
    },
    [isChildSafe, adConsent]
  );

  const handleWatchAdForHeart = useCallback(async (): Promise<boolean> => {
    const earned = await requestRewardedAd(
      'session_out_of_hearts',
      '+1 Heart',
      '❤️ +1 Heart'
    );
    if (!earned) return false;
    playFeedbackSound('unlock', appState.profile.soundEnabled ?? true, 1);
    setAppState((prev) => {
      const nextHearts = Math.min(5, prev.resources.heartsRemaining + 1);
      return {
        ...prev,
        resources: {
          ...prev.resources,
          heartsRemaining: nextHearts,
          heartRefillAtMs: nextHearts >= 5 ? null : prev.resources.heartRefillAtMs,
        },
      };
    });
    return true;
  }, [requestRewardedAd, appState.profile.soundEnabled]);

  const handleWatchAdForHint = useCallback(async (): Promise<boolean> => {
    const earned = await requestRewardedAd(
      'session_free_hint',
      '+1 Free Hint',
      '💡 Free guided hint'
    );
    if (!earned) return false;
    playFeedbackSound('unlock', appState.profile.soundEnabled ?? true, 1);
    return true;
  }, [requestRewardedAd, appState.profile.soundEnabled]);

  const handleWatchAdForSparks = useCallback(async (): Promise<boolean> => {
    const earned = await requestRewardedAd(
      'home_free_sparks',
      '+10 Sparks',
      '✨ +10 free Sparks'
    );
    if (!earned) return false;
    playFeedbackSound('unlock', appState.profile.soundEnabled ?? true, 1);
    setAppState((prev) => ({
      ...prev,
      gameProgress: {
        ...prev.gameProgress,
        sparks: prev.gameProgress.sparks + 10,
      },
    }));
    return true;
  }, [requestRewardedAd, appState.profile.soundEnabled]);

  const handleWatchAdForStreakFreeze = useCallback(async (): Promise<boolean> => {
    const earned = await requestRewardedAd(
      'home_streak_freeze',
      '+1 Streak Freeze',
      '🧊 Protect streak'
    );
    if (!earned) return false;
    playFeedbackSound('unlock', appState.profile.soundEnabled ?? true, 1);
    setAppState((prev) => ({
      ...prev,
      gameProgress: {
        ...prev.gameProgress,
        streakFreezes: Math.min(2, prev.gameProgress.streakFreezes + 1),
      },
    }));
    return true;
  }, [requestRewardedAd, appState.profile.soundEnabled]);

  const handleWatchAdDoubleSession = useCallback(async (): Promise<boolean> => {
    const earned = await requestRewardedAd(
      'session_double_rewards',
      '2× Sparks & +50% XP',
      '⚡ Double rewards'
    );
    if (earned) {
      playFeedbackSound('celebrate', appState.profile.soundEnabled ?? true, 1);
    }
    return earned;
  }, [requestRewardedAd, appState.profile.soundEnabled]);

  const iqTelemetry = computeCalibratedIqTelemetry(
    appState.areaProgress,
    appState.streak.completedEpochDays.length
  );
  const iqIndex = iqTelemetry.skillIndex;
  const knowledgeLevel = iqTelemetry.knowledgeLevel;
  const calibrationLabel = `${iqTelemetry.masteryBand} · ${iqTelemetry.calibrationSummary}`;
  const tasksCompleted = Object.values(appState.gameProgress.taskRecords).filter(
    (r) => r.playCount > 0
  ).length;

  const handleRetryMissed = (
    missedItems: QuestionItem[],
    completedPayload: SessionCompletionPayload
  ) => {
    handleCompleteSession(completedPayload, { skipInterstitial: true });
    if (missedItems.length === 0) return;
    const stamp = Date.now();
    const retryQuestions = missedItems.map((q, idx) => ({
      ...q,
      id: `${q.id}_retry_${stamp}_${idx}`,
    }));
    setActiveSession({
      mode: 'MISTAKE_REVIEW',
      title: 'Quick Retry',
      questions: retryQuestions,
      beatLabels: retryQuestions.map((_, idx) => `Retry ${idx + 1}`),
      worldId: completedPayload.config.worldId,
      worldTitle: completedPayload.config.worldTitle ?? currentChapter.spec.title,
      taskTip: 'Second chance! Apply the pattern you just saw to lock it into memory.',
    });
  };

  const launchDailySpecial = useCallback(() => {
    const daily = buildGlobalDailyPuzzle(getLocalDateKey(), appState.profile.language, {
      areaProgress: appState.areaProgress,
      ageMode: effAge,
      mixSeed: createFreshSessionSeed(),
    });
    setActiveSession({
      mode: 'DAILY',
      isDailySpecial: true,
      dailyPuzzleNumber: daily.puzzleNumber,
      title: `KnowIQ Daily #${daily.puzzleNumber}`,
      questions: daily.questions,
      beatLabels: daily.beatLabels,
      taskType: 'MYSTERY',
      worldId: currentChapter.spec.id,
      worldTitle: `KnowIQ Daily #${daily.puzzleNumber}`,
      taskTip: `Calibrated to your skill level (Tier ${daily.adaptiveLevel}/5).`,
    });
  }, [appState.profile.language, appState.areaProgress, effAge, currentChapter.spec.id]);

  const launchDailyMindOpener = useCallback(() => {
    const todayKey = getLocalDateKey();
    const dailyMo = buildDailyMindOpener(todayKey, appState.profile.language, {
      areaProgress: appState.areaProgress,
      ageMode: effAge,
      mixSeed: createFreshSessionSeed(),
    });
    setActiveSession({
      mode: 'QUICK',
      title: `Daily Twist #${dailyMo.puzzleNumber}`,
      questions: [dailyMo.question],
      beatLabels: ['Aha!'],
      taskType: 'MYSTERY',
      worldId: dailyMo.worldId,
      worldTitle: `Daily Mind-Opener · Tier ${dailyMo.adaptiveLevel}/5`,
    });
  }, [appState.profile.language, appState.areaProgress, effAge]);

  // Deep-link /daily -> launch today's Global Daily Puzzle automatically for onboarded users
  useEffect(() => {
    if (route.openDaily && appState.profile.onboardingComplete && !activeSession && !autoOpenedDailyRef.current) {
      autoOpenedDailyRef.current = true;
      launchDailySpecial();
      navigate('/', true);
    }
  }, [route.openDaily, appState.profile.onboardingComplete, activeSession, launchDailySpecial, navigate]);

  const handleCreateCloudDuel = useCallback(
    async (questionCount: 5 | 8 | 10) => {
      if (!cloudUser) return;
      const { createCloudDuelRoom } = await import('./cloud/knowiqCloud');
      const room = await createCloudDuelRoom({
        user: cloudUser,
        hostName: appState.profile.nickname,
        worldId: currentChapter.spec.id,
        questionCount,
      });
      setActiveCloudDuelCode(room.roomCode);
      navigate(`/duel/${room.roomCode}`);
    },
    [cloudUser, appState.profile.nickname, currentChapter.spec.id, navigate]
  );

  const handleJoinCloudDuel = useCallback(
    async (roomCode: string) => {
      if (!cloudUser) return;
      const { joinCloudDuelRoom } = await import('./cloud/knowiqCloud');
      await joinCloudDuelRoom(roomCode, cloudUser, appState.profile.nickname);
    },
    [cloudUser, appState.profile.nickname]
  );

  const handleStartSeededCloudMatch = useCallback(
    (room: CloudChallengeRoom) => {
      const { questions, beatLabels } = buildSessionQuestions({
        count: room.questionCount,
        seed: room.seed,
        ageMode: effAge,
        language: appState.profile.language,
        areaProgress: appState.areaProgress,
        deterministic: true,
      });
      setActiveCloudDuelCode(null);
      setActiveSession({
        mode: 'COMPETITION',
        title: `Live Duel ${room.roomCode}`,
        questions,
        beatLabels,
        worldId: room.worldId,
        worldTitle: `Live Seeded Duel · ${room.roomCode}`,
        taskTip: '⚔️ Same seed · Speed wins',
        cloudDuelRoomCode: room.roomCode,
        cloudDuelSeed: room.seed,
      });
    },
    [effAge, appState.profile.language, appState.areaProgress]
  );

  setGlobalQuoAccessory(appState.gameProgress.quoAccessoryId);

  const launch3DMindLab = () => {
    const seed = createFreshSessionSeed();
    const avgRating =
      (appState.areaProgress.visual_spatial?.rating ?? 840) * 0.5 +
      (appState.areaProgress.short_term?.rating ?? 840) * 0.5;
    const baseDiff = avgRating >= 1100 ? 3 : avgRating >= 940 ? 2 : 1;
    const questions = build3DMindLabQuestions(seed, baseDiff, appState.profile.language);
    setActiveSession({
      mode: 'QUICK',
      title: 'Spatial Explorer Lab',
      questions,
      beatLabels: ['Cube Builder', 'Remember Objects', 'Shadow Match', 'Build Mission', 'Memory Path'],
      taskId: 'lab_3d_objects',
      worldId: currentChapter.spec.id,
      worldTitle: 'Spatial Explorer Lab',
      taskTip: '🔄 Drag to rotate',
    });
  };

  const launchStandardizedAssessment = () => {
    const seed = createFreshSessionSeed();
    const avgRating =
      Object.values(appState.areaProgress).reduce((s, a) => s + (a?.rating ?? 840), 0) /
      Math.max(1, Object.keys(appState.areaProgress).length);
    const baseDiff = avgRating >= 1120 ? 3 : avgRating >= 940 ? 2 : 1;
    const { questions, beatLabels } = buildAssessmentQuestions({
      seed,
      language: appState.profile.language,
      difficulty: baseDiff,
    });
    setActiveSession({
      mode: 'ASSESSMENT',
      isAssessmentMode: true,
      title: '12-Domain Assessment',
      questions,
      beatLabels,
      worldTitle: 'Standard Check',
      taskTip: '⏱ 12 skill domains',
    });
  };

  // Identify learner's weakest cognitive area for Today's 3-Min Personalized Workout
  const weakestAreaSpec = COGNITIVE_AREAS.reduce((lowest, area) => {
    const lowestRating = appState.areaProgress[lowest.id]?.rating ?? 840;
    const curRating = appState.areaProgress[area.id]?.rating ?? 840;
    return curRating < lowestRating ? area : lowest;
  }, COGNITIVE_AREAS[0]);

  const dailyWorkoutDoneToday =
    (appState.streak.dailyXpHistory?.[getLocalDateKey(new Date())] ?? 0) >= 35;

  const launchDailyWorkout = () => {
    const seed = createFreshSessionSeed();
    const activeDays = Math.max(
      appState.streak.completedDateKeys?.length ?? 0,
      appState.streak.currentStreak,
      appState.streak.gamesPlayed > 0 ? 1 : 0
    );
    const { questions, beatLabels } = buildDailyWorkoutQuestions({
      seed,
      ageMode: effAge,
      language: appState.profile.language,
      areaProgress: appState.areaProgress,
      weakestArea: weakestAreaSpec.id,
      worldId: currentChapter.spec.id,
      activeDays,
    });
    setActiveSession({
      mode: 'DAILY',
      title: '3-Min Workout',
      questions,
      beatLabels,
      worldId: currentChapter.spec.id,
      worldTitle: `${weakestAreaSpec.title} Boost`,
      taskTip: `⚡ 6 quick games`,
    });
  };

  const handleClaimComebackBonus = (startNow: boolean) => {
    const todayKey = getLocalDateKey(new Date());
    saveComebackClaimedDate(todayKey);
    setComebackDaysAway(null);
    setAppState((prev) => ({
      ...prev,
      gameProgress: {
        ...prev.gameProgress,
        sparks: prev.gameProgress.sparks + COMEBACK_SPARK_BONUS,
        streakFreezes: Math.min(2, prev.gameProgress.streakFreezes + 1),
      },
    }));
    if (appState.profile.soundEnabled !== false) {
      playFeedbackSound('celebrate', true);
    }
    if (startNow) {
      setPreviewTarget(null);
      launchDailyWorkout();
    }
  };

  const showEveningReminder =
    !eveningReminderDismissed &&
    shouldShowEveningReminderBanner({
      enabled: appState.profile.streakRemindersEnabled,
      reminderHour: appState.profile.reminderHour,
      todayTasksCompleted: appState.streak.todayTasksCompleted,
    });

  const handleSelectQuoAccessory = (accessoryId: QuoAccessoryId, costSparks: number) => {
    setAppState((prev) => {
      const unlocked = new Set(prev.gameProgress.unlockedQuoAccessories ?? []);
      const alreadyOwned = costSparks === 0 || unlocked.has(accessoryId);
      if (alreadyOwned) {
        return {
          ...prev,
          gameProgress: {
            ...prev.gameProgress,
            quoAccessoryId: accessoryId,
          },
        };
      }
      if (prev.gameProgress.sparks < costSparks) return prev;
      unlocked.add(accessoryId);
      return {
        ...prev,
        gameProgress: {
          ...prev.gameProgress,
          sparks: prev.gameProgress.sparks - costSparks,
          quoAccessoryId: accessoryId,
          unlockedQuoAccessories: Array.from(unlocked),
        },
      };
    });
  };

  if (activeSession) {
    const sessionKey = `${activeSession.mode}_${activeSession.title}_${activeSession.questions
      .map((q) => q.id)
      .join('|')}`;
    const ghostBestTimeMs = activeSession.taskId
      ? appState.gameProgress.taskRecords[activeSession.taskId]?.bestTimeMs
      : undefined;
    return (
      <div className="kq-page-enter-up">
        <AppErrorBoundary
          sectionName="Game Session"
          resetKey={sessionKey}
          onFallbackAction={() => setActiveSession(null)}
          fallbackActionLabel="Back to Map"
        >
          <Suspense
            fallback={<ScreenTransitionSkeleton variant="generic" label="Loading session" />}
          >
            <SessionScreen
              key={sessionKey}
              config={activeSession}
              language={appState.profile.language}
              nickname={appState.profile.nickname}
              avatarRecipe={appState.profile.avatarRecipe}
              streakDays={appState.streak.currentStreak}
              inviteCode={appState.profile.inviteCode}
              iqIndex={iqIndex}
              knowledgeLevel={knowledgeLevel}
              tasksCompleted={tasksCompleted}
              calibrationLabel={calibrationLabel}
              topSkill={iqTelemetry.topSkillTitle}
              percentileLabel={iqTelemetry.topPercentileLabel}
              soundEnabled={appState.profile.soundEnabled ?? true}
              onToggleSound={() =>
                setAppState((prev) => ({
                  ...prev,
                  profile: {
                    ...prev.profile,
                    soundEnabled: !(prev.profile.soundEnabled ?? true),
                  },
                }))
              }
              voiceGuideEnabled={Boolean(appState.profile.voiceGuideEnabled)}
              onToggleVoiceGuide={() =>
                setAppState((prev) => ({
                  ...prev,
                  profile: {
                    ...prev.profile,
                    voiceGuideEnabled: !Boolean(prev.profile.voiceGuideEnabled),
                  },
                }))
              }
              showSecondaryEnglish={appState.profile.showSecondaryEnglish ?? true}
              isChildSafe={isChildSafe}
              reducedMotion={reducedMotion}
              resources={appState.resources}
              unlimitedHintsActive={unlimitedHintsActive}
              unlimitedHeartsActive={unlimitedHeartsActive}
              doubleXpActive={doubleXpActive}
              rewardedAdsRemaining={rewardedAdsRemaining}
              ghostBestTimeMs={ghostBestTimeMs}
              onConsumeHint={handleConsumeHint}
              onConsumeHeart={handleConsumeHeart}
              onWatchAdForHeart={handleWatchAdForHeart}
              onWatchAdForHint={handleWatchAdForHint}
              onWatchAdDoubleRewards={handleWatchAdDoubleSession}
              onFinish={handleCompleteSession}
              onRetryMissed={handleRetryMissed}
              onExit={() => setActiveSession(null)}
              ageMode={appState.profile.ageMode}
              seenMechanicDemos={appState.profile.seenMechanicDemos ?? []}
              timedPracticeEnabled={appState.profile.timedPracticeEnabled}
              onMarkMechanicSeen={(key) =>
                setAppState((prev) => {
                  const existing = prev.profile.seenMechanicDemos ?? [];
                  if (existing.includes(key)) return prev;
                  return {
                    ...prev,
                    profile: {
                      ...prev.profile,
                      seenMechanicDemos: [...existing, key],
                    },
                  };
                })
              }
              onToggleTimedPractice={(enabled) =>
                setAppState((prev) => ({
                  ...prev,
                  profile: {
                    ...prev.profile,
                    timedPracticeEnabled: enabled,
                  },
                }))
              }
            />
          </Suspense>
        </AppErrorBoundary>
        {activeAdOverlay && (
          <Suspense
            fallback={
              <ModalLoadingShell
                kind="duel"
                title="Preparing Reward"
              />
            }
          >
            <AdOverlayModal
              request={activeAdOverlay.request}
              onComplete={(earned) => {
                const pending = activeAdOverlay;
                setActiveAdOverlay(null);
                pending?.resolve(earned);
              }}
            />
          </Suspense>
        )}
      </div>
    );
  }

  const handleOnboardingComplete = (calibration?: OnboardingCalibrationPayload) => {
    if (calibration && calibration.outcomes.length > 0) {
      setAppState((prev) => {
        const todayEpoch = currentEpochDay();
        const todayKey = getLocalDateKey(new Date());
        const nextAreas = applyStarterCalibration(prev.areaProgress, calibration.outcomes);

        const nextReview = { ...prev.reviewEntries };
        for (const outcome of calibration.outcomes) {
          const vg = outcome.item.variantGroup || outcome.item.id;
          nextReview[vg] = updateReviewEntry(
            nextReview[vg],
            vg,
            outcome.item.area,
            outcome.correct,
            false,
            todayEpoch
          );
        }

        const correctCount = calibration.outcomes.filter((o) => o.correct).length;
        const accPct = Math.round((correctCount / Math.max(1, calibration.outcomes.length)) * 100);
        const completedDays = prev.streak.completedEpochDays.includes(todayEpoch)
          ? prev.streak.completedEpochDays
          : [...prev.streak.completedEpochDays, todayEpoch];
        const prevDateKeys = prev.streak.completedDateKeys ?? [];
        const completedDateKeys = prevDateKeys.includes(todayKey)
          ? prevDateKeys
          : [...prevDateKeys, todayKey];

        const prevDailyXp = prev.streak.dailyXpHistory?.[todayKey] ?? 0;
        const prevDayActivity = prev.streak.dailyActivityHistory?.[todayKey] ?? {
          xp: prevDailyXp,
          tasks: 0,
          accuracySum: 0,
          accuracyCount: 0,
        };
        const nextStreak = Math.max(1, prev.streak.currentStreak);

        return {
          ...prev,
          areaProgress: nextAreas,
          reviewEntries: nextReview,
          streak: {
            ...prev.streak,
            currentStreak: nextStreak,
            longestStreak: Math.max(prev.streak.longestStreak, nextStreak),
            completedEpochDays: completedDays,
            completedDateKeys,
            lastActiveDateKey: todayKey,
            xp: prev.streak.xp + calibration.xpEarned,
            dailyXpHistory: {
              ...(prev.streak.dailyXpHistory ?? {}),
              [todayKey]: prevDailyXp + calibration.xpEarned,
            },
            dailyActivityHistory: {
              ...(prev.streak.dailyActivityHistory ?? {}),
              [todayKey]: {
                xp: prevDayActivity.xp + calibration.xpEarned,
                tasks: prevDayActivity.tasks + 1,
                accuracySum: prevDayActivity.accuracySum + accPct,
                accuracyCount: prevDayActivity.accuracyCount + 1,
              },
            },
            gamesPlayed: prev.streak.gamesPlayed + 1,
            todayTasksCompleted: prev.streak.todayTasksCompleted + 1,
            todayAccuracySum: prev.streak.todayAccuracySum + accPct,
            todayAccuracyCount: prev.streak.todayAccuracyCount + 1,
            widgetPinned: calibration.widgetPinned ?? prev.streak.widgetPinned,
          },
          gameProgress: {
            ...prev.gameProgress,
            sparks:
              prev.gameProgress.sparks +
              calibration.sparksEarned +
              (prev.profile.referredByCode && !prev.gameProgress.claimedReferralBonus ? 15 : 0),
            claimedReferralBonus:
              prev.gameProgress.claimedReferralBonus || Boolean(prev.profile.referredByCode),
          },
        };
      });
    } else {
      setAppState((prev) => {
        const grantReferral =
          Boolean(prev.profile.referredByCode) && !prev.gameProgress.claimedReferralBonus;
        const teaserXp = calibration?.xpEarned ?? 0;
        const teaserSparks = calibration?.sparksEarned ?? 0;
        if (
          !grantReferral &&
          calibration?.widgetPinned === undefined &&
          teaserXp <= 0 &&
          teaserSparks <= 0
        ) {
          return prev;
        }
        const todayKey = getLocalDateKey(new Date());
        const prevDailyXp = prev.streak.dailyXpHistory?.[todayKey] ?? 0;
        return {
          ...prev,
          streak: {
            ...prev.streak,
            xp: prev.streak.xp + teaserXp,
            dailyXpHistory:
              teaserXp > 0
                ? {
                    ...(prev.streak.dailyXpHistory ?? {}),
                    [todayKey]: prevDailyXp + teaserXp,
                  }
                : prev.streak.dailyXpHistory,
            widgetPinned:
              calibration?.widgetPinned !== undefined
                ? Boolean(calibration.widgetPinned)
                : prev.streak.widgetPinned,
          },
          gameProgress: {
            ...prev.gameProgress,
            sparks: prev.gameProgress.sparks + teaserSparks + (grantReferral ? 15 : 0),
            claimedReferralBonus: prev.gameProgress.claimedReferralBonus || grantReferral,
          },
        };
      });
    }
    setActiveTab('home');
    // For new users who didn't complete starter calibration inside onboarding,
    // jump straight into a crisp 60-second (3-question) Starter Round first.
    if (!calibration || calibration.outcomes.length === 0) {
      const { questions, beatLabels } = buildSessionQuestions({
        count: 3,
        seed: createFreshSessionSeed(),
        ageMode: effAge,
        language: appState.profile.language,
        areaProgress: appState.areaProgress,
      });
      setActiveSession({
        mode: 'STARTER',
        title: 'Quick Start',
        questions,
        beatLabels,
        worldId: currentChapter.spec.id,
        worldTitle: currentChapter.spec.title,
        taskTip: '3 quick puzzles to begin.',
      });
    }
  };

  // Allow public /science, /privacy, /terms info pages even before onboarding completes
  if (route.infoPage) {
    return (
      <div className="relative min-h-[100dvh] bg-[var(--kq-bg)] text-[var(--kq-text)] transition-colors duration-500">
        <WorldThemeBackdrop
          pathTheme={currentChapter.spec.pathTheme}
          accentColorHex={currentChapter.spec.accentColorHex}
          themeMode={appState.themeMode}
          gradientBg={chapterBg}
        />
        <OfflineIndicator />
        <main className="kq-page-enter-up relative z-10 max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-8">
          <Suspense
            fallback={<ScreenTransitionSkeleton variant="info" label="Opening page" />}
          >
            <InfoPages
              page={route.infoPage}
              onBack={() => navigate('/')}
              onSwitchPage={(p: InfoPageId) => navigate(`/${p}`)}
            />
          </Suspense>
        </main>
      </div>
    );
  }

  if (!appState.profile.onboardingComplete) {
    return (
      <Suspense fallback={<ScreenTransitionSkeleton variant="generic" label="Loading KnowIQ" />}>
        <OnboardingFlow
          profile={appState.profile}
          onUpdateProfile={(patch) =>
            setAppState((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }))
          }
          onApplyInviteCode={handleApplyInviteCode}
          onComplete={handleOnboardingComplete}
        />
      </Suspense>
    );
  }

  const navItems: { id: AppTabId; label: string; iconSrc: string; icon: React.ReactNode }[] = [
    {
      id: 'home',
      label: appState.profile.language === 'en' ? 'Play' : copy.navHome,
      iconSrc: nav3dPlayImg,
      icon: (
        <img
          src={nav3dPlayImg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="w-6 h-6 object-contain shrink-0"
        />
      ),
    },
    {
      id: 'practice',
      label: 'Practice',
      iconSrc: nav3dPracticeImg,
      icon: (
        <img
          src={nav3dPracticeImg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="w-6 h-6 object-contain shrink-0"
        />
      ),
    },
    {
      id: 'growth',
      label: appState.profile.language === 'en' ? 'Score' : copy.navGrowth,
      iconSrc: nav3dScoreImg,
      icon: (
        <img
          src={nav3dScoreImg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="w-6 h-6 object-contain shrink-0"
        />
      ),
    },
    {
      id: 'friends',
      label: copy.navFriends,
      iconSrc: nav3dFriendsImg,
      icon: (
        <img
          src={nav3dFriendsImg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="w-6 h-6 object-contain shrink-0"
        />
      ),
    },
    {
      id: 'me',
      label: copy.navMe,
      iconSrc: nav3dProfileImg,
      icon: (
        <img
          src={nav3dProfileImg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="w-6 h-6 object-contain shrink-0"
        />
      ),
    },
  ];

  const level = Math.floor(appState.streak.xp / 60) + 1;
  const flag = getCountryFlag(appState.profile.country);
  const todayEp = currentEpochDay();
  const dueReviewCount = Object.values(appState.reviewEntries).filter(
    (r) => r.missesLast14Days > 0 || r.nextReviewEpochDay <= todayEp
  ).length;

  let weeklyXp = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const k = getLocalDateKey(d);
    weeklyXp += appState.streak.dailyXpHistory?.[k] ?? 0;
  }

  const highestPlayedWorld = CHAPTERS.reduce((maxW, ch) => {
    const hasPlayed = ch.units.some((u) =>
      u.tasks.some((t) => Boolean(appState.gameProgress.taskRecords[t.id]))
    );
    return hasPlayed ? Math.max(maxW, ch.spec.number) : maxW;
  }, 1);
  const unlockedWorldCount = Math.max(currentChapter.spec.number, highestPlayedWorld);

  return (
    <div
      className="relative min-h-[100dvh] bg-[var(--kq-bg)] text-[var(--kq-text)] kq-safe-x pb-[calc(4.75rem+var(--kq-safe-bottom))] lg:pb-8 transition-colors duration-500"
      style={
        {
          '--kq-world-accent': currentChapter.spec.accentColorHex,
        } as React.CSSProperties
      }
    >
      <WorldThemeBackdrop
        pathTheme={currentChapter.spec.pathTheme}
        accentColorHex={currentChapter.spec.accentColorHex}
        themeMode={appState.themeMode}
        gradientBg={chapterBg}
      />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#5C11ED] focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
      >
        Skip to main content
      </a>
      <OfflineIndicator />

      {activeCloudDuelCode && !isChildSafe && (
        <AppErrorBoundary
          compact
          sectionName="Duel Lobby"
          resetKey={activeCloudDuelCode}
          onFallbackAction={() => setActiveCloudDuelCode(null)}
          fallbackActionLabel="Close"
        >
          <Suspense
            fallback={
              <ModalLoadingShell
                kind="duel"
                title={`Duel ${activeCloudDuelCode}`}
                onClose={() => {
                  setActiveCloudDuelCode(null);
                  if (route.duelCode) navigate('/friends', true);
                }}
              />
            }
          >
            <CloudDuelLobbyModal
              roomCode={activeCloudDuelCode}
              currentUid={cloudUser?.uid ?? null}
              onStartSeededMatch={handleStartSeededCloudMatch}
              onJoinAsGuest={handleJoinCloudDuel}
              onSignIn={handleGoogleSignIn}
              onClose={() => {
                setActiveCloudDuelCode(null);
                if (route.duelCode) {
                  navigate('/friends', true);
                }
              }}
            />
          </Suspense>
        </AppErrorBoundary>
      )}
      {/* Slide-out Left Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="kq-drawer-backdrop fixed inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="kq-drawer-panel kq-safe-drawer relative z-10 w-72 sm:w-80 max-w-[85vw] h-full bg-[var(--kq-surface)] border-r border-[var(--kq-border)] pr-5 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2.5 font-display font-bold text-lg text-[var(--kq-text)] tracking-tight">
                  <KnowIQBrandMark size={28} />
                  KnowIQ
                </span>
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)]"
                  aria-label="Close drawer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center gap-3">
                <AvatarPortrait
                  recipe={appState.profile.avatarRecipe}
                  size={48}
                  roundedSquare
                  xp={appState.streak.xp}
                  showLevelBadge
                />
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-[var(--kq-text)] truncate">
                    {appState.profile.nickname}
                  </p>
                  <p className="text-xs text-[var(--kq-muted)] truncate">
                    {flag} {appState.profile.country} · Lv.{level}
                  </p>
                  <p className="text-xs font-medium text-[var(--kq-accent-ink)] truncate">
                    Ch.{currentChapter.spec.number} {currentChapter.spec.title}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-px rounded-xl overflow-hidden bg-[var(--kq-border)] border border-[var(--kq-border)] text-xs">
                <div className="p-3 bg-[var(--kq-surface)]">
                  <p className="text-base font-bold tabular-nums text-teal-700 dark:text-teal-300 flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4" aria-hidden="true" />
                    <span>{iqIndex}</span>
                  </p>
                  <p className="text-[11px] font-medium text-[var(--kq-muted)] mt-0.5">Skill Score</p>
                </div>
                <div className="p-3 bg-[var(--kq-surface)]">
                  <p className="text-base font-bold tabular-nums text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                    <span aria-hidden="true">🔥</span>
                    <span>{appState.streak.currentStreak}d</span>
                  </p>
                  <p className="text-[11px] font-medium text-[var(--kq-muted)] mt-0.5">{copy.streakLabel}</p>
                </div>
                <div className="p-3 bg-[var(--kq-surface)]">
                  <p className="text-base font-bold tabular-nums text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                    <span aria-hidden="true">❤️</span>
                    <span>{unlimitedHeartsActive ? '∞' : appState.resources.heartsRemaining}</span>
                  </p>
                  <p className="text-[11px] font-medium text-[var(--kq-muted)] mt-0.5">Hearts</p>
                </div>
                <div className="p-3 bg-[var(--kq-surface)]">
                  <p className="text-base font-bold tabular-nums text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
                    <span aria-hidden="true">💡</span>
                    <span>{unlimitedHintsActive ? '∞' : appState.resources.hintsRemaining}</span>
                  </p>
                  <p className="text-[11px] font-medium text-[var(--kq-muted)] mt-0.5">
                    Hints {unlimitedHintsActive
                      ? `(${copy.activeLabel})`
                      : appState.resources.hintsRemaining < 3
                        ? formatCountdown(appState.resources.hintRefillAtMs, nowMs)
                        : 'full'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="px-3 py-2 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-2">
                  <span className="font-medium text-[var(--kq-muted)] flex items-center gap-1.5">
                    <span aria-hidden="true">✨</span>
                    <span>Sparks</span>
                  </span>
                  <span className="font-bold tabular-nums text-[var(--kq-text)]">
                    {appState.gameProgress.sparks.toLocaleString()}
                  </span>
                </div>
                <div className="px-3 py-2 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-2">
                  <span className="font-medium text-[var(--kq-muted)] flex items-center gap-1.5">
                    <span aria-hidden="true">🛡️</span>
                    <span>Freezes</span>
                  </span>
                  <span className="font-bold tabular-nums text-[var(--kq-text)]">
                    {appState.gameProgress.streakFreezes}/2
                  </span>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-xs font-medium text-[var(--kq-muted)]">{copy.displayTheme}</p>
                <div className="grid grid-cols-2 p-1 rounded-xl bg-[var(--kq-surface-tint)] gap-1">
                  <button
                    onClick={() => setAppState((p) => ({ ...p, themeMode: 'LIGHT' }))}
                    className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      appState.themeMode === 'LIGHT'
                        ? 'bg-[var(--kq-surface)] text-[var(--kq-text)] border border-[var(--kq-border)]'
                        : 'text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" /> {copy.whiteMode}
                  </button>
                  <button
                    onClick={() => setAppState((p) => ({ ...p, themeMode: 'DARK' }))}
                    className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      appState.themeMode === 'DARK'
                        ? 'bg-[var(--kq-surface)] text-[var(--kq-text)] border border-[var(--kq-border)]'
                        : 'text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" /> {copy.darkMode}
                  </button>
                </div>
              </div>

              {!isChildSafe ? (
                <div className="py-2.5 px-3 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-[var(--kq-muted)]">{copy.inviteCodeLabel}</p>
                    <p className="text-sm font-semibold tabular-nums">{appState.profile.inviteCode}</p>
                  </div>
                  <button
                    onClick={() => {
                      void copyTextSafely(appState.profile.inviteCode);
                      setCopiedDrawerCode(true);
                      setTimeout(() => setCopiedDrawerCode(false), 1500);
                    }}
                    className="kq-btn-secondary px-3 py-1.5 text-xs flex items-center gap-1 min-h-[40px]"
                  >
                    {copiedDrawerCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedDrawerCode ? copy.copiedLabel : copy.copyLabel}
                  </button>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  Safe Explorer Mode · Social links hidden for learners under 13.
                </div>
              )}

              <div className="space-y-2">
                {cloudUser ? (
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                    <Cloud className="w-4 h-4 shrink-0" />
                    <span className="truncate">{cloudUser.email || 'Cloud Synced'}</span>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setDrawerOpen(false);
                      void handleGoogleSignIn();
                    }}
                    className="kq-btn-primary w-full min-h-[42px] px-3 text-xs flex items-center justify-center gap-1.5"
                  >
                    <LogIn className="w-3.5 h-3.5" /> Sign in to Sync Progress
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-3 pt-1 text-xs font-medium text-[var(--kq-muted)]">
                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    navigate('/science');
                  }}
                  className="hover:text-[var(--kq-accent-ink)] flex items-center gap-1"
                >
                  <BookOpen className="w-3.5 h-3.5" /> Science
                </button>
                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    navigate('/privacy');
                  }}
                  className="hover:text-[var(--kq-accent-ink)]"
                >
                  Privacy
                </button>
                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    navigate('/terms');
                  }}
                  className="hover:text-[var(--kq-accent-ink)]"
                >
                  Terms
                </button>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-[var(--kq-border)] space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setDrawerOpen(false);
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center gap-2.5 transition-colors ${
                    activeTab === item.id
                      ? 'bg-[var(--kq-accent-soft)] text-[var(--kq-accent-ink)]'
                      : 'text-[var(--kq-text)] hover:bg-[var(--kq-surface-tint)]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* Clean 3-Zone Editorial Top Header — whisper-light frosted glass */}
      <header className="sticky top-0 z-30 kq-safe-top border-b border-[var(--kq-border)]/45 bg-[var(--kq-bg)]/82 backdrop-blur-xl transition-colors">
        <div className="max-w-[var(--phi-shell-max)] mx-auto px-3 sm:px-6 h-[54px] md:h-[58px] flex items-center justify-between gap-2 sm:gap-6">
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              onClick={() => setDrawerOpen(true)}
              className="min-h-[42px] min-w-[42px] md:min-h-[40px] md:min-w-[40px] rounded-full flex items-center justify-center text-[var(--kq-muted)] hover:text-[var(--kq-text)] hover:bg-[var(--kq-surface-tint)]/80 transition-colors cursor-pointer shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab('home')}
              className="group flex items-center gap-2 text-base sm:text-[18px] font-display font-bold tracking-tight text-[var(--kq-text)] whitespace-nowrap cursor-pointer shrink-0"
            >
              <KnowIQBrandMark size={28} className="group-hover:scale-105 transition-transform" />
              <span>KnowIQ</span>
            </button>
          </div>

          <nav className="relative hidden lg:flex items-center gap-8" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    desktopNavBtnRefs.current[item.id] = el;
                  }}
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative text-[13.5px] font-semibold whitespace-nowrap shrink-0 h-[58px] flex items-center transition-colors duration-200 active:scale-[0.96] cursor-pointer ${
                    active
                      ? 'text-[var(--kq-text)]'
                      : 'text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                  }`}
                >
                  <span key={`dtlbl-${item.id}-${active ? 'on' : 'off'}`} className={active ? 'kq-tab-label-settle' : ''}>
                    {item.label}
                  </span>
                  {!desktopIndicator.ready && active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 inset-x-0 h-[2px] rounded-t-full bg-[var(--kq-accent)]"
                    />
                  )}
                </button>
              );
            })}
            <span
              aria-hidden="true"
              className="kq-tab-glide pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-t-full bg-[var(--kq-accent)]"
              style={{
                opacity: desktopIndicator.ready ? 1 : 0,
                width: `${desktopIndicator.width}px`,
                transform: `translate3d(${desktopIndicator.left}px, 0, 0)`,
              }}
            />
          </nav>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-[13px] font-semibold tabular-nums">
              <span className="flex items-center gap-1 text-[var(--kq-text)]" title="Streak">
                <StreakFlame
                  days={appState.streak.currentStreak}
                  size={16}
                  lit={appState.streak.todayTasksCompleted > 0 || appState.streak.currentStreak > 0}
                />
                {appState.streak.currentStreak}d
              </span>
              <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400" aria-label={unlimitedHeartsActive ? 'Unlimited hearts' : `${appState.resources.heartsRemaining} of 5 hearts`}>
                <Heart className="w-[15px] h-[15px] fill-current shrink-0" aria-hidden="true" />
                <span>{unlimitedHeartsActive ? '∞' : appState.resources.heartsRemaining}</span>
              </span>
              <span className="hidden sm:flex items-center gap-1 text-teal-700 dark:text-teal-300" title="Skill Score">
                <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                {iqIndex}
              </span>
            </div>

            <button
              onClick={() => setActiveTab('me')}
              className="w-10 h-10 rounded-full flex items-center justify-center hover:opacity-90 active:scale-[0.95] transition-all cursor-pointer shrink-0 p-0 border-0 outline-none bg-transparent"
              aria-label="Open profile"
            >
              <AvatarPortrait
                recipe={appState.profile.avatarRecipe}
                size={40}
                roundedSquare={false}
                xp={appState.streak.xp}
              />
            </button>
          </div>
        </div>
      </header>

      {activeTransition && (
        <Suspense
          fallback={
            <div
              aria-hidden="true"
              className="fixed inset-0 z-50 pointer-events-none bg-[var(--kq-bg)]/45 backdrop-blur-[2px]"
            />
          }
        >
          <TransitionOverlay
            transition={activeTransition}
            avatarRecipe={appState.profile.avatarRecipe}
            xp={appState.streak.xp}
            onFinish={handleFinishTransition}
          />
        </Suspense>
      )}

      <main id="main-content" className="relative z-10 max-w-[var(--phi-shell-max)] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
        {trophyToast && (
          <div
            role="status"
            aria-live="polite"
            className="kq-toast-enter mb-4 px-4 py-3 rounded-xl bg-[#111318] text-white border border-violet-400/35 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Trophy className="w-4 h-4 text-violet-300 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-violet-300">
                  Trophy Unlocked (+{trophyToast.bonusSparks} Sparks)
                </p>
                <p className="text-xs text-white/90 truncate">
                  {trophyToast.titles.join(' · ')}
                </p>
              </div>
            </div>
            <button
              onClick={() => setTrophyToast(null)}
              className="text-white/70 hover:text-white shrink-0"
              aria-label="Dismiss trophy notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {authNotice && (
          <div
            role="status"
            aria-live="polite"
            className="kq-toast-enter mb-4 px-4 py-2.5 rounded-2xl bg-amber-500/12 border border-amber-500/30 text-xs font-semibold text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2"
          >
            <span>{authNotice}</span>
            <button onClick={() => setAuthNotice(null)} aria-label="Dismiss notice">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div key={activeTab} className={tabSlideClass}>
        {activeTab === 'home' && (
          <AppErrorBoundary sectionName="Home Map" resetKey="home">
            <WorldMapScreen
              nickname={appState.profile.nickname}
              language={appState.profile.language}
              themeMode={appState.themeMode}
              streak={appState.streak}
              gameProgress={appState.gameProgress}
              previewTarget={previewTarget}
              resources={appState.resources}
              unlimitedHintsActive={unlimitedHintsActive}
              unlimitedHeartsActive={unlimitedHeartsActive}
              doubleXpActive={doubleXpActive}
              dueReviewCount={dueReviewCount}
              skillIndex={iqIndex}
              soundEnabled={appState.profile.soundEnabled ?? true}
              isChildSafe={isChildSafe}
              rewardedAdsRemaining={rewardedAdsRemaining}
              weakestAreaTitle={weakestAreaSpec.title}
              dailyWorkoutDoneToday={dailyWorkoutDoneToday}
              focusNextStageSignal={focusNextStageSignal}
              showEveningReminder={showEveningReminder}
              onDismissEveningReminder={() => setEveningReminderDismissed(true)}
              onStartDailyWorkout={launchDailyWorkout}
              onWatchAdForSparks={handleWatchAdForSparks}
              onWatchAdForHeart={handleWatchAdForHeart}
              onWatchAdForStreakFreeze={handleWatchAdForStreakFreeze}
              onSelectChapterUnit={(chapterId, unitIndex) =>
                triggerChapterOrUnitTransition(chapterId, unitIndex)
              }
              onExitPreview={() =>
                triggerChapterOrUnitTransition(
                  appState.gameProgress.currentChapterId,
                  appState.gameProgress.currentUnitIndex
                )
              }
              onStartTask={(chapter: BlueprintChapter, task: BlueprintTask, unitTitle: string) => {
                setPreviewTarget(null);
                launchSession({
                  mode: 'WORLD_TASK',
                  title: task.skin,
                  count: task.questionCount13Plus,
                  focusArea: task.focusArea,
                  difficulty: task.baseDifficulty,
                  taskId: task.id,
                  taskType: task.type,
                  worldId: chapter.spec.id,
                  worldTitle: chapter.spec.title,
                  unitTitle,
                  taskTip: `Fun Fact (${chapter.spec.title}): ${task.funFactText}`,
                });
              }}
              onStartDailyChallenge={() =>
                launchSession({
                  mode: 'DAILY',
                  title: 'Daily Orbit Boost',
                  count: 5,
                  worldId: currentChapter.spec.id,
                  worldTitle: currentChapter.spec.title,
                  taskTip: '⚡ Fast = Bonus XP',
                })
              }
              onStartDailySpecial={launchDailySpecial}
              onStartDailyMindOpener={launchDailyMindOpener}
              onStart3DMindLab={launch3DMindLab}
              onStartAssessment={launchStandardizedAssessment}
              onStartMistakeReview={launchMistakeReview}
              onBuyPowerUp={handleBuyPowerUp}
              onSelectQuoAccessory={handleSelectQuoAccessory}
              onClaimDailyQuest={handleClaimDailyQuest}
              onClaimDailyChest={handleClaimDailyChest}
              onTogglePinWidget={() =>
                setAppState((prev) => ({
                  ...prev,
                  streak: { ...prev.streak, widgetPinned: !prev.streak.widgetPinned },
                }))
              }
            />
          </AppErrorBoundary>
        )}

        <Suspense
          fallback={
            <ScreenTransitionSkeleton
              variant={
                activeTab === 'growth'
                  ? 'growth'
                  : activeTab === 'friends'
                    ? 'friends'
                    : activeTab === 'me'
                      ? 'me'
                      : 'generic'
              }
              label={
                activeTab === 'growth'
                  ? 'Opening Growth'
                  : activeTab === 'friends'
                    ? 'Opening Friends'
                    : activeTab === 'me'
                      ? 'Opening Profile'
                      : 'Preparing view'
              }
            />
          }
        >
          {activeTab === 'practice' && (
            <AppErrorBoundary
              sectionName="Practice Lab"
              resetKey="practice"
              onFallbackAction={() => setActiveTab('home')}
              fallbackActionLabel="Back to Home"
            >
              <PracticeScreen
                language={appState.profile.language}
                streak={appState.streak}
                skillIndex={iqIndex}
                dueReviewCount={dueReviewCount}
                isChildSafe={isChildSafe}
                onStartDailySpecial={launchDailySpecial}
                onStartDailyMindOpener={launchDailyMindOpener}
                onStartMistakeReview={launchMistakeReview}
                onStart3DMindLab={launch3DMindLab}
                onStartAssessment={launchStandardizedAssessment}
                onStartDailyChallenge={() =>
                  launchSession({
                    mode: 'DAILY',
                    title: 'Daily Speed Blitz',
                    count: 5,
                    worldId: currentChapter.spec.id,
                    worldTitle: currentChapter.spec.title,
                    taskTip: '⚡ Fast = Bonus XP',
                  })
                }
                onDrillArea={(area, title) =>
                  launchSession({
                    mode: 'QUICK',
                    title: `${title} Drill`,
                    count: 5,
                    focusArea: area,
                    worldTitle: currentChapter.spec.title,
                    taskTip: `🎯 5-puzzle ${title}`,
                  })
                }
              />
            </AppErrorBoundary>
          )}

          {activeTab === 'growth' && (
            <AppErrorBoundary
              sectionName="Growth Analytics"
              resetKey="growth"
              onFallbackAction={() => setActiveTab('home')}
              fallbackActionLabel="Back to Home"
            >
              <GrowthScreen
                language={appState.profile.language}
                nickname={appState.profile.nickname}
                avatarRecipe={appState.profile.avatarRecipe}
                inviteCode={appState.profile.inviteCode}
                chapterTitle={currentChapter.spec.title}
                tasksCompleted={tasksCompleted}
                streak={appState.streak}
                gameProgress={appState.gameProgress}
                areaProgress={appState.areaProgress}
                dueReviewCount={dueReviewCount}
                isChildSafe={isChildSafe}
                onOpenMonthlyCheck={() =>
                  launchSession({
                    mode: 'STARTER',
                    title: '13-Skill Monthly Check',
                    count: 13,
                    worldTitle: currentChapter.spec.title,
                  })
                }
                onStartMistakeReview={launchMistakeReview}
                onDrillArea={(area, title) =>
                  launchSession({
                    mode: 'QUICK',
                    title: `${title} Drill`,
                    count: 5,
                    focusArea: area,
                    worldTitle: currentChapter.spec.title,
                    taskTip: `🎯 5-puzzle ${title}`,
                  })
                }
              />
            </AppErrorBoundary>
          )}

          {activeTab === 'friends' && (
            <AppErrorBoundary
              sectionName="Friends & Leagues"
              resetKey="friends"
              onFallbackAction={() => setActiveTab('home')}
              fallbackActionLabel="Back to Home"
            >
              <FriendsScreen
                profile={appState.profile}
                weeklyXp={weeklyXp}
                totalXp={appState.streak.xp}
                streakDays={appState.streak.currentStreak}
                leagueTier={appState.gameProgress.leagueTier ?? 1}
                lastLeagueOutcome={appState.gameProgress.lastLeagueOutcome ?? null}
                onDismissLeagueOutcome={() =>
                  setAppState((prev) => ({
                    ...prev,
                    gameProgress: { ...prev.gameProgress, lastLeagueOutcome: null },
                  }))
                }
                iqIndex={iqIndex}
                knowledgeLevel={knowledgeLevel}
                tasksCompleted={tasksCompleted}
                calibrationLabel={calibrationLabel}
                topSkill={iqTelemetry.topSkillTitle}
                percentileLabel={iqTelemetry.topPercentileLabel}
                chapterTitle={currentChapter.spec.title}
                inviteRewards={appState.inviteRewards}
                unlimitedHintsActive={unlimitedHintsActive}
                unlimitedHeartsActive={unlimitedHeartsActive}
                cloudUid={cloudUser?.uid ?? null}
                claimedCoopWeeks={appState.gameProgress.claimedCoopWeeks ?? []}
                onClaimWeeklyCoop={handleClaimWeeklyCoop}
                onSignInGoogle={handleGoogleSignIn}
                onCreateCloudDuel={handleCreateCloudDuel}
                onOpenCloudDuel={(code) => {
                  setActiveCloudDuelCode(code);
                  navigate(`/duel/${code}`);
                }}
                onSimulateFriendJoin={handleSimulateFriendJoin}
                onStartCompetition={(room) =>
                  launchSession({
                    mode: 'COMPETITION',
                    title: room.title,
                    count: room.questionCount,
                    worldTitle: currentChapter.spec.title,
                    competitionRoom: room,
                  })
                }
                onReturnHome={() => setActiveTab('home')}
              />
            </AppErrorBoundary>
          )}

          {activeTab === 'me' && (() => {
            const allTrophies = evaluateTrophies(
              appState.streak,
              appState.gameProgress,
              appState.areaProgress
            );
            return (
              <AppErrorBoundary
                sectionName="Profile & Settings"
                resetKey="me"
                onFallbackAction={() => setActiveTab('home')}
                fallbackActionLabel="Back to Home"
              >
                <MeScreen
                  profile={appState.profile}
                  themeMode={appState.themeMode}
                  streak={appState.streak}
                  resources={appState.resources}
                  inviteRewards={appState.inviteRewards}
                  unlimitedHintsActive={unlimitedHintsActive}
                  unlimitedHeartsActive={unlimitedHeartsActive}
                  chapterTitle={currentChapter.spec.title}
                  currentWorldNumber={currentChapter.spec.number}
                  unlockedWorldCount={unlockedWorldCount}
                  unlockedTrophyCount={allTrophies.filter((t) => t.unlocked).length}
                  totalTrophyCount={allTrophies.length}
                  cloudUserEmail={cloudUser?.email ?? null}
                  cloudSyncStatus={cloudSyncStatus}
                  onSignInGoogle={handleGoogleSignIn}
                  onSignOutGoogle={handleGoogleSignOut}
                  onExportBackup={handleExportBackup}
                  onImportBackup={handleImportBackup}
                  onOpenInfoPage={(page) => navigate(`/${page}`)}
                  onUpdateProfile={(patch) =>
                    setAppState((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }))
                  }
                  onTogglePinWidget={() =>
                    setAppState((prev) => ({
                      ...prev,
                      streak: { ...prev.streak, widgetPinned: !prev.streak.widgetPinned },
                    }))
                  }
                  onToggleTheme={(mode) => setAppState((prev) => ({ ...prev, themeMode: mode }))}
                  adConsent={adConsent}
                  onChangeAdConsent={handleChangeAdConsent}
                  rewardedAdsRemaining={rewardedAdsRemaining}
                  onPreviewRewardedAd={() => {
                    const cfg = getAdConfig();
                    setActiveAdOverlay({
                      request: {
                        kind: 'rewarded',
                        placement: 'preview_rewarded',
                        rewardLabel: '+10 Sparks (Preview)',
                        rewardDetail:
                          'Preview of the 5-second Rewarded Video overlay shown after daily wins, boosts, and extra hints.',
                        unitId: cfg.admobRewardedUnitId,
                        isTestMode: cfg.isTestMode,
                      },
                      resolve: () => undefined,
                    });
                  }}
                  onPreviewInterstitialAd={() => {
                    const cfg = getAdConfig();
                    setActiveAdOverlay({
                      request: {
                        kind: 'interstitial',
                        placement: 'preview_interstitial',
                        unitId: cfg.admobInterstitialUnitId,
                        isTestMode: cfg.isTestMode,
                      },
                      resolve: () => undefined,
                    });
                  }}
                  onSendTestReminder={() =>
                    sendStreakReminderNotification(
                      appState.streak.currentStreak,
                      'Test reminder worked! We will gently nudge you at your chosen time.'
                    )
                  }
                  onResetAll={() => {
                    localStorage.removeItem(STORAGE_KEY);
                    setAppState(createInitialState());
                    setActiveTab('home');
                  }}
                />
              </AppErrorBoundary>
            );
          })()}
        </Suspense>
        </div>
      </main>

      {/* Mobile Bottom 5-Tab Bar with safe-area bottom inset, gliding indicator & spring icon pop */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 kq-safe-bottom bg-[var(--kq-bg)]/88 backdrop-blur-xl border-t border-[var(--kq-border)]/55 overflow-hidden"
      >
        <div className="relative h-[56px] grid grid-cols-5 items-center">
        {/* Soft luminous light highlight halo gliding smoothly behind the active 3D icon */}
        <div
          aria-hidden="true"
          className="kq-tab-glide pointer-events-none absolute inset-y-0 left-0 w-1/5 flex items-center justify-center"
          style={{
            transform: `translate3d(${activeTabIndex * 100}%, 0, 0)`,
          }}
        >
          <span className="w-[54px] h-[44px] rounded-full bg-[radial-gradient(circle,rgba(139,115,255,0.28)_0%,rgba(196,181,253,0.16)_46%,transparent_76%)] dark:bg-[radial-gradient(circle,rgba(196,181,253,0.32)_0%,rgba(139,115,255,0.14)_50%,transparent_78%)]" />
          <span className="absolute top-0 inset-x-6 h-[2px] rounded-b-full bg-violet-400/80 dark:bg-violet-300/75" />
        </div>

        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              aria-current={active ? 'page' : undefined}
              aria-label={item.label}
              title={item.label}
              className="relative z-10 h-full flex items-center justify-center transition-transform duration-200 active:scale-[0.88] cursor-pointer"
            >
              <span
                key={`mico-${item.id}-${active ? 'on' : 'off'}`}
                className={`relative w-[38px] h-[38px] flex items-center justify-center select-none transition-all duration-200 ${
                  active
                    ? 'kq-tab-icon-pop scale-[1.16] -translate-y-[2px] opacity-100 brightness-[1.06] drop-shadow-[0_6px_12px_rgba(91,60,245,0.32)]'
                    : 'opacity-70 scale-[0.92] saturate-[0.85] hover:opacity-95 hover:scale-[1.02]'
                }`}
              >
                <img
                  src={item.iconSrc}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain pointer-events-none"
                />
              </span>
            </button>
          );
        })}
        </div>
      </nav>

      {activeAdOverlay && (
        <Suspense
          fallback={<ModalLoadingShell kind="duel" title="Preparing Reward" />}
        >
          <AdOverlayModal
            request={activeAdOverlay.request}
            onComplete={(earned) => {
              const pending = activeAdOverlay;
              setActiveAdOverlay(null);
              pending?.resolve(earned);
            }}
          />
        </Suspense>
      )}

      {growingUpData && (
        <GrowingUpOverlay
          data={growingUpData}
          onComplete={() => {
            setGrowingUpData(null);
            setActiveTab('home');
            setFocusNextStageSignal((n) => n + 1);
            const q = postCelebrationQueueRef.current;
            postCelebrationQueueRef.current = {};
            if (q.trophy) {
              triggerTrophyToast(q.trophy.titles, q.trophy.bonusSparks);
            } else if (q.notice) {
              setAuthNotice(q.notice);
            }
            if (q.milestone) {
              window.setTimeout(() => {
                setActiveStreakMilestone(q.milestone!);
              }, 350);
            } else if (q.pendingInterstitial) {
              const latestLedger = loadAdLedger();
              const canInterstitial = canShowPostSessionInterstitial(
                {
                  isChildSafe,
                  totalSessionsCompleted: appState.streak.gamesPlayed,
                },
                latestLedger
              );
              if (canInterstitial) {
                void (async () => {
                  const outcome = await runNativeOrWebInterstitialAd('post_session', isChildSafe, adConsent);
                  if (outcome === 'shown') {
                    setAdLedger(recordCompletedSessionForAds(true));
                  } else if (outcome === 'fallback_ui') {
                    const cfg = getAdConfig();
                    setActiveAdOverlay({
                      request: {
                        kind: 'interstitial',
                        placement: 'post_session',
                        unitId: cfg.admobInterstitialUnitId,
                        isTestMode: cfg.isTestMode,
                      },
                      resolve: () => {
                        setAdLedger(recordCompletedSessionForAds(true));
                      },
                    });
                  } else {
                    setAdLedger(recordCompletedSessionForAds(false));
                  }
                })();
              } else {
                setAdLedger(recordCompletedSessionForAds(false));
              }
            }
          }}
        />
      )}

      {comebackDaysAway !== null && !activeSession && !growingUpData && !activeAdOverlay && !activeStreakMilestone && (
        <Suspense
          fallback={<ModalLoadingShell kind="duel" title="Welcome Back" />}
        >
          <ComebackBonusModal
            daysAway={comebackDaysAway}
            currentStreak={appState.streak.currentStreak}
            canGrantFreeze={appState.gameProgress.streakFreezes < 2}
            onClaim={handleClaimComebackBonus}
            onClose={() => {
              saveComebackClaimedDate(getLocalDateKey(new Date()));
              setComebackDaysAway(null);
            }}
          />
        </Suspense>
      )}

      {activeStreakMilestone && !activeSession && !growingUpData && !activeAdOverlay && !activeTransition && (
        <Suspense
          fallback={<ModalLoadingShell kind="duel" title="Streak Milestone" />}
        >
          <StreakMilestoneModal
            milestone={activeStreakMilestone.milestone}
            freezeGranted={activeStreakMilestone.freezeGranted}
            inviteCode={appState.profile.inviteCode}
            skillIndex={iqIndex}
            language={appState.profile.language}
            isChildSafe={isChildSafe}
            onClose={() => setActiveStreakMilestone(null)}
          />
        </Suspense>
      )}
    </div>
  );
}
