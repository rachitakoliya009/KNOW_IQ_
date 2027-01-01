import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  AGE_MODES,
  AppLanguage,
  AreaProgress,
  COGNITIVE_AREAS,
  CognitiveAreaId,
  DEFAULT_ADULT_AGE,
  effectiveAgeMode,
  resolveDefaultAgeProfile,
} from '../types/knowiq';
import { CHAPTERS, WORLD_SPECS } from './worldCatalog';
import { SPEECH_LOCALE_BY_LANGUAGE, sanitizeForSpeech } from '../utils/speech';
import { SpeakButton } from '../components/SpeakButton';
import { generateForArea } from './generators';
import {
  HINDI_ITEMS,
  KIDS_ITEMS,
  WRITTEN_ITEMS,
  buildAssessmentQuestions,
  buildDailyWorkoutQuestions,
  buildSessionQuestions,
  createFreshSessionSeed,
  fitMcqOptionCount,
  generateCultureFairNonVerbalItem,
  resolveActiveDayDifficultyCap,
  resolveTargetMcqOptionCount,
} from './seedBank';
import { WORLD_PUZZLE_THEMES } from './themePuzzles';
import {
  buildDailyMindOpener,
  buildGlobalDailyPuzzle,
  resolveDailyIntelligenceLevel,
} from './dailyPuzzle';
import { build3DMindLabQuestions } from './object3dGenerators';
import {
  createUnpredictableSeed,
  generateChimpTest,
  generateCubeNet,
  generateDigitSpan,
  generateDominoSequence,
  generateFeatureMatch,
  generateNumberMatrix,
  generatePureIqTwist,
  generateSymbolAlgebra,
} from './iqGenerators';
import {
  generateCorsiSpan,
  generateFlankerArrows,
  generateGearTrain,
  generateGoNoGo,
  generatePaperFold,
  generateSpatialAddition,
  generateSwitchCode,
  generateTowerOfLondon,
  generateTrailMaking,
  generateVisualNBack,
  generateWaterLevel,
} from './iqExtraGenerators';
import {
  ALL_MINDVERSE_GAMES,
  MINDVERSE_WORLDS,
  getMindverseWorld,
  getWorldMasteryLevel,
} from './mindverseCatalog';
import {
  generateRuleSwitchQuestion,
  generateSentenceBuildQuestion,
  generateStroopSprintQuestion,
} from './mindverseGenerators';
import {
  SYNTHETIC_COMMUNITY_POOL,
  buildWeeklyLeagueCohort,
  computeCohortSkillBenchmark,
  computeSessionCommunityBenchmark,
  getActiveFriendCircle,
  getDailyCommunityPulse,
  getInstantDuelPeers,
  getLiveCommunityFeedItem,
  getOnlineThinkersCount,
  getWeeklyCoopPartner,
  getWorldExplorerCount,
} from './syntheticCommunity';
import { REAL_WORLD_OBJECTS, WORLD_ARTIFACTS } from '../three/realWorldObjects';
import {
  FriendsScreen,
  KNOWIQ_LEAGUES,
  getLeagueByTier,
  getLeagueForWeeklyXp,
  getLeagueZone,
  getWeeklyLeagueCountdown,
} from '../screens/FriendsScreen';
import { WorldMapScreen } from '../screens/WorldMapScreen';
import { GrowthScreen } from '../screens/GrowthScreen';
import { MeScreen } from '../screens/MeScreen';
import { SessionScreen } from '../screens/SessionScreen';
import { OnboardingFlow } from '../screens/OnboardingFlow';
import { League3DShield, Stat3DIcon, Unit3DBadge, Unit3DTag, World3DMedallion } from '../components/RealWorld3DBadge';
import { ComebackBonusModal } from '../components/ComebackBonusModal';
import { StreakMilestoneModal } from '../components/StreakMilestoneModal';
import {
  STREAK_MILESTONES,
  buildMilestoneShareText,
  findNewlyCrossedMilestone,
  getNextStreakMilestone,
} from './streakMilestones';
import { getUiStrings } from '../data/uiStrings';
import { resolveQuestionDisplayCopy, simplifyEnglishPhrase } from '../data/simpleEnglish';
import {
  buildChallengeShareText,
  buildEmailShareUrl,
  buildFacebookShareUrl,
  buildInviteShareText,
  buildInviteUrl,
  buildSmsShareUrl,
  buildTelegramShareUrl,
  buildWhatsAppShareUrl,
  buildXShareUrl,
  triggerThreeTierShare,
} from '../utils/shareLoop';
import { ShareAnywhereModal } from '../components/ShareAnywhereModal';
import {
  REMINDER_HOUR_OPTIONS,
  getDaysSinceLastPlay,
  shouldShowComebackBonus,
  shouldShowEveningReminderBanner,
} from '../utils/notifications';
import { WorldThemeBackdrop } from '../components/WorldThemeBackdrop';
import {
  TransitionOverlay,
  UNIT_TRANSITION_VARIANTS,
  pickRandomUnitTransition,
} from '../components/TransitionOverlay';
import { DailyQuestChestModal } from '../components/DailyQuestChestModal';
import { ParentGateModal } from '../components/ParentGateModal';
import { Artifact3DModal } from '../components/Artifact3DModal';
import { AppErrorBoundary } from '../components/AppErrorBoundary';
import {
  DuelConnectingState,
  ModalLoadingShell,
  ScreenTransitionSkeleton,
  SpatialStudioLoader,
} from '../components/LoadingTransitions';
import { StreakFlame } from '../components/StreakFlame';
import { WORLD_ENVIRONMENTS } from '../components/worldEnvironments';
import { resolveTaskIcon } from '../components/TaskNodeVisual';
import { AVATAR_3D_PRESETS, AvatarBuilderModal, BRANDED_3D_FRAMES } from '../components/AvatarRenderer';
import {
  generateShortInviteCode,
  isSafeAvatarDataUrl,
  isValidDuelRoomCode,
  isValidInviteCode,
  sanitizeOptionalEmail,
  sanitizePersistedState,
  stripPrototypePollution,
} from '../utils/stateSanitizer';
import { parseAppPathname } from '../hooks/useAppRouter';
import { buildMindCoachInsight } from './gamification';
import { mergeLocalAndCloudState, PersistedAppState } from '../cloud/knowiqCloud';
import { isChapterCompleted, isUnitCompleted } from './progression';
import { getAdConfig, GOOGLE_TEST_ADMOB_IDS } from '../ads/adConfig';
import {
  areAdsAllowed,
  canShowAppOpenAd,
  canShowPostSessionInterstitial,
  canWatchRewardedAd,
  createEmptyAdLedger,
  getRemainingRewardedAdsToday,
} from '../ads/adManager';

function makeBaseState(): PersistedAppState {
  const areaProgress = {} as Record<CognitiveAreaId, AreaProgress>;
  for (const area of COGNITIVE_AREAS) {
    areaProgress[area.id] = {
      area: area.id,
      rating: 840,
      totalAttempts: 0,
      recentResults: [],
      historyRatings: [840],
      starterLevel: 1,
    };
  }
  return {
    profile: {
      nickname: 'Explorer',
      gender: 'Male',
      age: 24,
      country: 'India',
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
      onboardingComplete: true,
      starterCheckComplete: true,
      inviteCode: 'KNOW-1234',
      referredByCode: '',
      challengeWins: 0,
      challengePlayed: 0,
      soundEnabled: true,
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
      lastActiveDateKey: '2026-06-15',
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
      claimedDailyQuests: {},
      claimedDailyChestDates: [],
      claimedCoopWeeks: [],
      unlockedBadgeIds: [],
      bestComboEver: 0,
      totalPerfectRounds: 0,
      bossesDefeated: 0,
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
    areaProgress,
    reviewEntries: {},
  };
}

describe('QA Stress Tests — All 13 Cognitive Areas, 12 Worlds & Multi-Language Generation', () => {
  const sampleLanguages: AppLanguage[] = ['en', 'hi', 'gu', 'es', 'ar'];

  it('generates valid puzzles across all 13 cognitive areas x 5 difficulties x 5 languages without NaN or broken bounds', () => {
    for (const area of COGNITIVE_AREAS) {
      for (let difficulty = 1; difficulty <= 5; difficulty++) {
        for (const lang of sampleLanguages) {
          for (let offset = 0; offset < 3; offset++) {
            const seed = 1000 + difficulty * 97 + offset * 31;
            const q = generateForArea(area.id, seed, difficulty, lang);
            if (!q) continue; // Some areas use curated seed bank rather than procedural generator
            expect(q.stem.trim().length).toBeGreaterThan(0);
            expect(q.stem).not.toContain('NaN');
            expect(q.stem).not.toContain('undefined');
            expect(q.hints.length).toBeGreaterThan(0);
            expect(q.explanationSteps.length).toBeGreaterThan(0);
            expect(Number.isFinite(q.itemRating)).toBe(true);

            if (q.options.length > 0 && q.correctIndex >= 0) {
              expect(q.options.length).toBeGreaterThanOrEqual(4);
              expect(q.correctIndex).toBeLessThan(q.options.length);
              for (const opt of q.options) {
                expect(opt).not.toContain('NaN');
                expect(opt).not.toContain('undefined');
              }
            }
          }
        }
      }
    }
  });

  it('builds complete playable sessions for every chapter and task across all 12 worlds', () => {
    const base = makeBaseState();
    for (const chapter of CHAPTERS) {
      expect(chapter.units.length).toBeGreaterThanOrEqual(2);
      expect(resolveTaskIcon(chapter.guardianTask)).toBeTruthy();

      for (const unit of chapter.units) {
        expect(unit.tasks.length).toBeGreaterThanOrEqual(4);
        for (const task of unit.tasks) {
          expect(task.id.length).toBeGreaterThan(0);
          expect(task.skin.trim().length).toBeGreaterThan(0);
          expect(resolveTaskIcon(task)).toBeTruthy();
        }
      }

      const firstTask = chapter.units[0].tasks[0];
      const session = buildSessionQuestions({
        count: firstTask.questionCount13Plus,
        seed: 4242 + chapter.spec.number,
        ageMode: 'adult',
        language: 'en',
        focusArea: firstTask.focusArea,
        areaProgress: base.areaProgress,
      });
      expect(session.questions.length).toBe(firstTask.questionCount13Plus);
      expect(session.beatLabels.length).toBe(firstTask.questionCount13Plus);
      for (const q of session.questions) {
        expect(q.id.length).toBeGreaterThan(0);
        expect(q.stem.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('evaluates unit and chapter completion progression accurately', () => {
    const ch = CHAPTERS[0];
    const records: PersistedAppState['gameProgress']['taskRecords'] = {};
    expect(isUnitCompleted(ch.units[0], records)).toBe(false);
    expect(isChapterCompleted(ch, records)).toBe(false);

    for (const t of ch.units[0].tasks) {
      records[t.id] = { taskId: t.id, stars: 3, bestAccuracyPct: 100, playCount: 1 };
    }
    expect(isUnitCompleted(ch.units[0], records)).toBe(true);
    expect(isChapterCompleted(ch, records)).toBe(false);

    for (const u of ch.units) {
      for (const t of u.tasks) {
        records[t.id] = { taskId: t.id, stars: 2, bestAccuracyPct: 80, playCount: 1 };
      }
    }
    records[ch.guardianTask.id] = {
      taskId: ch.guardianTask.id,
      stars: 3,
      bestAccuracyPct: 100,
      playCount: 1,
    };
    expect(isChapterCompleted(ch, records)).toBe(true);
  });
});

describe('Security PoC Verification — State Sanitizer, Avatar URL Guard & Duel Room Validation', () => {
  it('blocks SVG data URLs, javascript URIs, remote URLs, and oversized payloads in avatar photos', () => {
    const validPng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    expect(isSafeAvatarDataUrl(validPng)).toBe(true);
    expect(isSafeAvatarDataUrl('data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+')).toBe(false);
    expect(isSafeAvatarDataUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeAvatarDataUrl('https://evil.example/tracker.png')).toBe(false);
    expect(isSafeAvatarDataUrl(`data:image/jpeg;base64,${'A'.repeat(600_000)}`)).toBe(false);
  });

  it('rejects path traversal and malformed characters in duel room codes', () => {
    expect(isValidDuelRoomCode('DUEL-4821')).toBe(true);
    expect(isValidDuelRoomCode('duel_ab12')).toBe(true);
    expect(isValidDuelRoomCode('../users/victim')).toBe(false);
    expect(isValidDuelRoomCode('DUEL/1234')).toBe(false);
    expect(isValidDuelRoomCode('AB')).toBe(false);
    expect(isValidDuelRoomCode('DUEL @@@')).toBe(false);
  });

  it('strips prototype pollution keys and clamps corrupted backup JSON payloads', () => {
    const hostileJson =
      '{"__proto__":{"polluted":true},"constructor":{"prototype":{"hacked":true}},"profile":{"nickname":"  <script>x</script>  ","age":999,"language":"invalid_lang","avatarRecipe":{"portraitMode":"custom_photo","customPhotoDataUrl":"data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="}},"streak":{"xp":-500,"currentStreak":9999999},"gameProgress":{"sparks":999999999,"currentChapterId":"nonexistent_ch"},"resources":{"heartsRemaining":99,"hintsRemaining":-4}}';
    const parsed: unknown = JSON.parse(hostileJson);
    const cleaned = stripPrototypePollution(parsed) as Record<string, unknown>;
    expect(Object.prototype.hasOwnProperty.call(cleaned, '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(cleaned, 'constructor')).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(({} as Record<string, unknown>).hacked).toBeUndefined();

    const base = makeBaseState();
    const sanitized = sanitizePersistedState(parsed, base);
    expect(sanitized.profile.age).toBe(99);
    expect(sanitized.profile.language).toBe('en');
    expect(sanitized.profile.avatarRecipe.customPhotoDataUrl).toBeUndefined();
    expect(sanitized.profile.avatarRecipe.portraitMode).toBe('3d_preset');
    expect(sanitized.streak.xp).toBe(0);
    expect(sanitized.streak.currentStreak).toBe(50000);
    expect(sanitized.gameProgress.sparks).toBe(1000000);
    expect(sanitized.gameProgress.currentChapterId).toBe(CHAPTERS[0].spec.id);
    expect(sanitized.resources.heartsRemaining).toBe(5);
    expect(sanitized.resources.hintsRemaining).toBe(0);
  });

  it('merges local and cloud progress monotonically without losing XP, badges, chests, or custom photo', () => {
    const local = makeBaseState();
    local.streak.xp = 420;
    local.gameProgress.sparks = 85;
    local.gameProgress.unlockedBadgeIds = ['first_spark', 'combo_ignition'];
    local.gameProgress.claimedDailyChestDates = ['2026-06-15'];
    local.gameProgress.claimedCoopWeeks = ['2026-W25'];
    local.profile.avatarRecipe.portraitMode = 'custom_photo';
    local.profile.avatarRecipe.customPhotoDataUrl =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

    const remote = makeBaseState();
    remote.streak.xp = 310;
    remote.gameProgress.sparks = 110;
    remote.gameProgress.unlockedBadgeIds = ['first_spark', 'boss_slayer'];
    remote.gameProgress.claimedDailyChestDates = ['2026-06-14'];
    remote.gameProgress.claimedCoopWeeks = ['2026-W24'];

    const merged = mergeLocalAndCloudState(local, {
      themeMode: remote.themeMode,
      profileData: remote.profile,
      streakData: remote.streak,
      gameProgressData: remote.gameProgress,
      areaProgressData: remote.areaProgress,
      reviewEntriesData: remote.reviewEntries,
    });
    expect(merged.streak.xp).toBe(420);
    expect(merged.gameProgress.sparks).toBe(110);
    expect(merged.gameProgress.unlockedBadgeIds).toEqual(
      expect.arrayContaining(['first_spark', 'combo_ignition', 'boss_slayer'])
    );
    expect(merged.gameProgress.claimedDailyChestDates).toEqual(
      expect.arrayContaining(['2026-06-14', '2026-06-15'])
    );
    expect(merged.gameProgress.claimedCoopWeeks).toEqual(
      expect.arrayContaining(['2026-W24', '2026-W25'])
    );
    expect(merged.profile.avatarRecipe.customPhotoDataUrl).toBe(
      local.profile.avatarRecipe.customPhotoDataUrl
    );
  });

  it('generates and parses short alphanumeric referral codes and keeps Mind Coach concise', () => {
    for (let i = 0; i < 20; i++) {
      const code = generateShortInviteCode();
      expect(code).toMatch(/^[A-Z]{2}[2-9]{2}[A-Z]{2}$/);
      expect(isValidInviteCode(code)).toBe(true);
      expect(parseAppPathname(`/invite/${code}`).inviteCode).toBe(code);
      expect(parseAppPathname('/', `?ref=${code.toLowerCase()}`).inviteCode).toBe(code);
    }

    expect(isValidInviteCode('AB47CD')).toBe(true);
    expect(isValidInviteCode('KNOW-1234')).toBe(true);
    expect(isValidInviteCode('bad code!')).toBe(false);

    const base = makeBaseState();
    const reviewCoach = buildMindCoachInsight(base.areaProgress, base.streak, 5);
    expect(reviewCoach.mode).toBe('mistake_review');
    expect(reviewCoach.headline.length).toBeLessThan(80);

    base.streak.gamesPlayed = 2;
    const expandCoach = buildMindCoachInsight(base.areaProgress, base.streak, 0);
    expect(expandCoach.mode).toBe('drill');
    expect(expandCoach.headline.length).toBeLessThan(80);
  });
});

describe('Play Store Advertising Policy — COPPA Gate, Frequency Caps & Rewarded Quotas', () => {
  it('defaults to official Google AdMob test unit IDs across all 5 Play Store formats', () => {
    const cfg = getAdConfig();
    expect(cfg.enabled).toBe(true);
    expect(cfg.isTestMode).toBe(true);
    expect(cfg.admobRewardedUnitId).toBe(GOOGLE_TEST_ADMOB_IDS.rewarded);
    expect(cfg.admobInterstitialUnitId).toBe(GOOGLE_TEST_ADMOB_IDS.interstitial);
    expect(cfg.admobNativeUnitId).toBe(GOOGLE_TEST_ADMOB_IDS.nativeAdvanced);
    expect(cfg.admobAppOpenUnitId).toBe(GOOGLE_TEST_ADMOB_IDS.appOpen);
    expect(cfg.admobBannerUnitId).toBe(GOOGLE_TEST_ADMOB_IDS.adaptiveBanner);
  });

  it('defaults users without email or explicit child age to 18+ Adult while keeping explicit Under-13 safe', () => {
    expect(AGE_MODES.unknown.isAdult).toBe(true);
    expect(AGE_MODES.unknown.isUnder13).toBe(false);
    expect(effectiveAgeMode('unknown')).toBe('adult');

    const guestDefault = resolveDefaultAgeProfile();
    expect(guestDefault.age).toBe(DEFAULT_ADULT_AGE);
    expect(guestDefault.ageMode).toBe('adult');
    expect(guestDefault.hasEmail).toBe(false);

    const emailDefault = resolveDefaultAgeProfile('player@example.com');
    expect(emailDefault.age).toBe(18);
    expect(emailDefault.ageMode).toBe('adult');
    expect(emailDefault.hasEmail).toBe(true);

    const explicitChild = resolveDefaultAgeProfile('', 10);
    expect(explicitChild.age).toBe(10);
    expect(explicitChild.ageMode).toBe('explorer');

    expect(sanitizeOptionalEmail('  USER@Example.COM ')).toBe('user@example.com');
    expect(sanitizeOptionalEmail('not-an-email')).toBe('');
  });

  it('enforces App Open 4-hour cooldown, 2/day cap, Day-1 protection, and COPPA gate', () => {
    const cfg = getAdConfig();
    const baseTime = 1_700_000_000_000;
    const ledger = createEmptyAdLedger('2026-06-15');

    expect(
      canShowAppOpenAd({ isChildSafe: true, totalSessionsCompleted: 10, nowMs: baseTime }, ledger, cfg)
    ).toBe(false);

    expect(
      canShowAppOpenAd({ isChildSafe: false, totalSessionsCompleted: 1, nowMs: baseTime }, ledger, cfg)
    ).toBe(false);

    expect(
      canShowAppOpenAd({ isChildSafe: false, totalSessionsCompleted: 3, nowMs: baseTime }, ledger, cfg)
    ).toBe(true);

    // Blocked within 4 hours
    expect(
      canShowAppOpenAd(
        { isChildSafe: false, totalSessionsCompleted: 5, nowMs: baseTime + 60 * 60 * 1000 },
        { ...ledger, appOpenCount: 1, lastAppOpenAtMs: baseTime },
        cfg
      )
    ).toBe(false);

    // Allowed after 4 hours
    expect(
      canShowAppOpenAd(
        {
          isChildSafe: false,
          totalSessionsCompleted: 5,
          nowMs: baseTime + cfg.appOpenCooldownMs + 1_000,
        },
        { ...ledger, appOpenCount: 1, lastAppOpenAtMs: baseTime },
        cfg
      )
    ).toBe(true);

    // Blocked at 2/day cap
    expect(
      canShowAppOpenAd(
        {
          isChildSafe: false,
          totalSessionsCompleted: 10,
          nowMs: baseTime + cfg.appOpenCooldownMs * 3,
        },
        { ...ledger, appOpenCount: cfg.appOpenMaxPerDay, lastAppOpenAtMs: baseTime },
        cfg
      )
    ).toBe(false);
  });

  it('strictly blocks all ads for Under-13 Safe Explorer Mode (COPPA) and ad-free states', () => {
    const cfg = getAdConfig();
    const ledger = createEmptyAdLedger('2026-06-15');
    ledger.sessionsSinceInterstitial = 3;

    expect(areAdsAllowed({ isChildSafe: true }, cfg)).toBe(false);
    expect(areAdsAllowed({ isChildSafe: false, adFree: true }, cfg)).toBe(false);
    expect(areAdsAllowed({ isChildSafe: false }, cfg)).toBe(true);

    expect(canWatchRewardedAd({ isChildSafe: true }, ledger, cfg)).toBe(false);
    expect(
      canShowPostSessionInterstitial(
        { isChildSafe: true, totalSessionsCompleted: 10, nowMs: 1_000_000 },
        ledger,
        cfg
      )
    ).toBe(false);
  });

  it('enforces Day-1 protection, session interval, cooldown, and daily cap on post-session interstitials', () => {
    const cfg = getAdConfig();
    const baseTime = 1_700_000_000_000;
    const freshLedger = createEmptyAdLedger('2026-06-15');

    // Day-1 protection: never show before minimum completed sessions (2)
    expect(
      canShowPostSessionInterstitial(
        { isChildSafe: false, totalSessionsCompleted: 1, nowMs: baseTime },
        { ...freshLedger, sessionsSinceInterstitial: 5 },
        cfg
      )
    ).toBe(false);

    // Session interval: 1st session since last interstitial is skipped (interval = 2)
    expect(
      canShowPostSessionInterstitial(
        { isChildSafe: false, totalSessionsCompleted: 4, nowMs: baseTime },
        { ...freshLedger, sessionsSinceInterstitial: 0 },
        cfg
      )
    ).toBe(false);

    // 2nd session since last interstitial is eligible
    expect(
      canShowPostSessionInterstitial(
        { isChildSafe: false, totalSessionsCompleted: 4, nowMs: baseTime },
        { ...freshLedger, sessionsSinceInterstitial: 1 },
        cfg
      )
    ).toBe(true);

    // Cooldown: blocked within 3 minutes of previous interstitial
    expect(
      canShowPostSessionInterstitial(
        { isChildSafe: false, totalSessionsCompleted: 6, nowMs: baseTime + 60_000 },
        {
          ...freshLedger,
          interstitialCount: 1,
          lastInterstitialAtMs: baseTime,
          sessionsSinceInterstitial: 2,
        },
        cfg
      )
    ).toBe(false);

    // Eligible once cooldown has elapsed
    expect(
      canShowPostSessionInterstitial(
        {
          isChildSafe: false,
          totalSessionsCompleted: 6,
          nowMs: baseTime + cfg.interstitialCooldownMs + 1_000,
        },
        {
          ...freshLedger,
          interstitialCount: 1,
          lastInterstitialAtMs: baseTime,
          sessionsSinceInterstitial: 1,
        },
        cfg
      )
    ).toBe(true);

    // Daily cap: blocked once 6 interstitials have been shown today
    expect(
      canShowPostSessionInterstitial(
        {
          isChildSafe: false,
          totalSessionsCompleted: 20,
          nowMs: baseTime + cfg.interstitialCooldownMs * 10,
        },
        {
          ...freshLedger,
          interstitialCount: cfg.interstitialMaxPerDay,
          lastInterstitialAtMs: baseTime,
          sessionsSinceInterstitial: 3,
        },
        cfg
      )
    ).toBe(false);
  });

  it('enforces the 5-per-day rewarded video quota cleanly', () => {
    const cfg = getAdConfig();
    const ledger = createEmptyAdLedger('2026-06-15');

    expect(getRemainingRewardedAdsToday(ledger, cfg)).toBe(5);
    expect(canWatchRewardedAd({ isChildSafe: false }, ledger, cfg)).toBe(true);

    const fourWatched = { ...ledger, rewardedCount: 4 };
    expect(getRemainingRewardedAdsToday(fourWatched, cfg)).toBe(1);
    expect(canWatchRewardedAd({ isChildSafe: false }, fourWatched, cfg)).toBe(true);

    const maxWatched = { ...ledger, rewardedCount: 5 };
    expect(getRemainingRewardedAdsToday(maxWatched, cfg)).toBe(0);
    expect(canWatchRewardedAd({ isChildSafe: false }, maxWatched, cfg)).toBe(false);
  });

  it('provides exactly 20 Men, 20 Women, and 20 Originals high-quality 3D portrait avatars (60 total) with valid media', () => {
    const men = AVATAR_3D_PRESETS.filter((p) => p.genderHint === 'Male');
    const women = AVATAR_3D_PRESETS.filter((p) => p.genderHint === 'Female');
    const other = AVATAR_3D_PRESETS.filter((p) => p.genderHint === 'Other');

    expect(men).toHaveLength(20);
    expect(women).toHaveLength(20);
    expect(other).toHaveLength(20);
    expect(AVATAR_3D_PRESETS).toHaveLength(60);

    const uniqueIds = new Set(AVATAR_3D_PRESETS.map((p) => p.id));
    expect(uniqueIds.size).toBe(60);

    const uniqueSrcs = new Set(AVATAR_3D_PRESETS.map((p) => p.src));
    expect(uniqueSrcs.size).toBe(60);

    for (const preset of AVATAR_3D_PRESETS) {
      const diskPath = path.resolve(process.cwd(), preset.src.replace(/^\//, ''));
      expect(fs.existsSync(diskPath)).toBe(true);
    }
  });
});

describe('QA Verification — 12-World 3D Artifact Alignment, 9-League Weekly Arena & Minimal Copy', () => {
  it('aligns all 12 WORLD_ARTIFACTS 1-to-1 with WORLD_SPECS (IDs, numbers, titles, accents, concise copy)', () => {
    expect(WORLD_ARTIFACTS).toHaveLength(12);
    expect(WORLD_SPECS).toHaveLength(12);

    for (let i = 0; i < 12; i++) {
      const world = WORLD_SPECS[i];
      const artifact = WORLD_ARTIFACTS[i];
      expect(artifact.worldId).toBe(world.id);
      expect(artifact.worldNumber).toBe(world.number);
      expect(artifact.accentHex.toLowerCase()).toBe(world.accentColorHex.toLowerCase());
      expect(artifact.eraTag).toContain(world.title);
      expect(artifact.name.trim().length).toBeGreaterThan(4);
      expect(artifact.description.length).toBeLessThanOrEqual(72);
    }

    expect(REAL_WORLD_OBJECTS).toHaveLength(8);
    expect(new Set(REAL_WORLD_OBJECTS.map((o) => o.id)).size).toBe(8);
  });

  it('evaluates 9-tier weekly competitive league progression, Tier 1 safe starter, zone boundaries, and countdown', () => {
    expect(KNOWIQ_LEAGUES).toHaveLength(9);
    expect(getLeagueByTier(1).name).toBe('Spark League');
    expect(getLeagueByTier(9).name).toBe('Apex Crown League');
    expect(getLeagueForWeeklyXp(0).tier).toBe(1);
    expect(getLeagueForWeeklyXp(70).tier).toBe(2);
    expect(getLeagueForWeeklyXp(960).tier).toBe(9);

    // Tier 1 starter league never demotes
    expect(getLeagueZone(1, 12, 1)).toBe('promotion');
    expect(getLeagueZone(3, 12, 1)).toBe('promotion');
    expect(getLeagueZone(4, 12, 1)).toBe('safe');
    expect(getLeagueZone(12, 12, 1)).toBe('safe');

    // Tiers 2..9: 12-player arena -> Top 3 promote, #4-#9 safe, #10-#12 demotion zone
    expect(getLeagueZone(1, 12, 2)).toBe('promotion');
    expect(getLeagueZone(3, 12, 2)).toBe('promotion');
    expect(getLeagueZone(4, 12, 2)).toBe('safe');
    expect(getLeagueZone(9, 12, 2)).toBe('safe');
    expect(getLeagueZone(10, 12, 2)).toBe('demotion');
    expect(getLeagueZone(12, 12, 2)).toBe('demotion');

    const countdown = getWeeklyLeagueCountdown(new Date('2026-06-17T12:00:00').getTime());
    expect(countdown).toMatch(/^\d+d \d+h left$|^\d+h \d+m left$/);
  });

  it('builds 5 concise, valid interactive 3D Mind Lab puzzles covering all 3 modes', () => {
    const qs = build3DMindLabQuestions(202606, 2, 'en');
    expect(qs).toHaveLength(5);
    const modes = new Set(
      qs.map((q) => (q.visualPayload?.kind === 'Object3DChallenge' ? q.visualPayload.mode : ''))
    );
    expect(modes).toEqual(new Set(['block_count', 'top_view', 'memory_shelf']));

    for (const q of qs) {
      expect(q.stem.length).toBeLessThanOrEqual(75);
      expect(q.options.length).toBe(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(4);
    }
  });

  it('renders all 12 world themes, 3D medallions, 5 league shields, and all 4 primary screens without runtime errors', () => {
    const base = makeBaseState();
    base.streak.xp = 185;
    base.streak.currentStreak = 4;

    // 1. All 12 world backdrops & 3D medallions
    for (const world of WORLD_SPECS) {
      const backdropHtml = renderToStaticMarkup(
        React.createElement(WorldThemeBackdrop, {
          pathTheme: world.pathTheme,
          accentColorHex: world.accentColorHex,
          themeMode: 'LIGHT',
        })
      );
      expect(backdropHtml).toContain('<svg');

      const medallionHtml = renderToStaticMarkup(
        React.createElement(World3DMedallion, {
          worldNumber: world.number,
          theme: world.pathTheme,
          size: 44,
        })
      );
      expect(medallionHtml).toContain('<svg');
      expect(medallionHtml).not.toContain('NaN');
    }

    // 2. All 5 League 3D shields
    for (const league of KNOWIQ_LEAGUES) {
      const shieldHtml = renderToStaticMarkup(
        React.createElement(League3DShield, {
          tier: league.tier,
          size: 46,
          active: league.tier === 1,
        })
      );
      expect(shieldHtml).toContain('<svg');
      expect(shieldHtml).not.toContain('NaN');
    }

    // 3. Home / WorldMapScreen
    const homeHtml = renderToStaticMarkup(
      React.createElement(WorldMapScreen, {
        nickname: base.profile.nickname,
        language: 'en',
        themeMode: 'LIGHT',
        streak: base.streak,
        gameProgress: base.gameProgress,
        resources: base.resources,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        doubleXpActive: false,
        dueReviewCount: 0,
        onSelectChapterUnit: () => undefined,
        onStartTask: () => undefined,
        onStartDailyWorkout: () => undefined,
        onStartDailyChallenge: () => undefined,
        onStartDailySpecial: () => undefined,
        onStart3DMindLab: () => undefined,
        onStartAssessment: () => undefined,
        onStartMistakeReview: () => undefined,
        onBuyPowerUp: () => undefined,
        onTogglePinWidget: () => undefined,
      })
    );
    expect(homeHtml).toContain('Bright Schoolhouse');
    expect(homeHtml).toContain('3-Min Workout');
    expect(homeHtml).toContain('Streak');
    expect(homeHtml).toContain('Sparks');
    expect(homeHtml).toContain('Skill Score');
    expect(homeHtml).not.toContain('aria-label="Cognitive Mode"');
    expect(homeHtml).not.toMatch(/\b(2D|3D)\b/);
    expect(homeHtml).not.toContain('undefined');
    expect(homeHtml).not.toContain('NaN');

    // 4. GrowthScreen
    const growthHtml = renderToStaticMarkup(
      React.createElement(GrowthScreen, {
        language: 'en',
        nickname: base.profile.nickname,
        avatarRecipe: base.profile.avatarRecipe,
        inviteCode: base.profile.inviteCode,
        chapterTitle: 'Bright Schoolhouse',
        streak: base.streak,
        gameProgress: base.gameProgress,
        areaProgress: base.areaProgress,
        onOpenMonthlyCheck: () => undefined,
      })
    );
    expect(growthHtml).toContain('Trophy Vault');
    expect(growthHtml).toContain('World Relics');
    expect(growthHtml).not.toMatch(/\b(2D|3D)\b/);
    expect(growthHtml).not.toContain('undefined');
    expect(growthHtml).not.toContain('NaN');

    // 5. FriendsScreen (9-League Weekly Arena — Tier 1 Starter & Tier 2 with Demotion Zone)
    const friendsHtml = renderToStaticMarkup(
      React.createElement(FriendsScreen, {
        profile: base.profile,
        weeklyXp: 45,
        totalXp: 185,
        streakDays: 4,
        leagueTier: 1,
        iqIndex: 108,
        knowledgeLevel: 18,
        tasksCompleted: 12,
        calibrationLabel: 'Baseline',
        topSkill: 'Fluid',
        percentileLabel: 'Top 35%',
        chapterTitle: 'Bright Schoolhouse',
        inviteRewards: base.inviteRewards,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        onSimulateFriendJoin: () => undefined,
        onStartCompetition: () => undefined,
        onReturnHome: () => undefined,
      })
    );
    expect(friendsHtml).toContain('Spark League');
    expect(friendsHtml).toContain('1/9');
    expect(friendsHtml).toContain('Top 3');
    expect(friendsHtml).toContain('Play');
    expect(friendsHtml).toContain('#1');
    expect(friendsHtml).not.toContain('Demotion Zone');
    expect(friendsHtml).not.toContain('undefined');
    expect(friendsHtml).not.toContain('NaN');

    const tier2FriendsHtml = renderToStaticMarkup(
      React.createElement(FriendsScreen, {
        profile: base.profile,
        weeklyXp: 95,
        totalXp: 320,
        streakDays: 8,
        leagueTier: 2,
        iqIndex: 112,
        knowledgeLevel: 21,
        tasksCompleted: 18,
        calibrationLabel: 'Baseline',
        topSkill: 'Fluid',
        percentileLabel: 'Top 30%',
        chapterTitle: 'Bright Schoolhouse',
        inviteRewards: base.inviteRewards,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        onSimulateFriendJoin: () => undefined,
        onStartCompetition: () => undefined,
        onReturnHome: () => undefined,
      })
    );
    expect(tier2FriendsHtml).toContain('Pulse League');
    expect(tier2FriendsHtml).toContain('2/9');
    expect(tier2FriendsHtml).toContain('Bottom 3');

    // 6. MeScreen (3D Stat Icons + 3D World Trophies Showcase)
    for (const kind of ['streak', 'xp', 'hearts', 'hints'] as const) {
      const iconHtml = renderToStaticMarkup(React.createElement(Stat3DIcon, { kind, size: 44 }));
      expect(iconHtml).toContain('<svg');
      expect(iconHtml).not.toContain('NaN');
    }

    const meHtml = renderToStaticMarkup(
      React.createElement(MeScreen, {
        profile: base.profile,
        themeMode: 'LIGHT',
        streak: base.streak,
        resources: base.resources,
        inviteRewards: base.inviteRewards,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        chapterTitle: 'Bright Schoolhouse',
        currentWorldNumber: 1,
        unlockedWorldCount: 3,
        unlockedTrophyCount: 2,
        totalTrophyCount: 12,
        onUpdateProfile: () => undefined,
        onToggleTheme: () => undefined,
        onResetAll: () => undefined,
      })
    );
    expect(meHtml).toContain('World Trophies');
    expect(meHtml).toContain('Scholar Brass');
    expect(meHtml).toContain('W1 · Inspect');
    expect(meHtml).toContain('Total XP');
    expect(meHtml).not.toMatch(/\b(2D|3D)\b/);
    expect(meHtml).not.toContain('undefined');
    expect(meHtml).not.toContain('NaN');
  });
});

describe('QA Verification — App-Wide Soft Motion & Transition System', () => {
  it('defines GPU-composited soft motion tokens, transition classes, and full reduced-motion guards in src/index.css', () => {
    const cssPath = path.resolve(process.cwd(), 'src/index.css');
    const css = fs.readFileSync(cssPath, 'utf8');

    for (const token of [
      '--kq-ease-out',
      '--kq-ease-spring',
      '--kq-ease-soft',
      '--kq-dur-fast',
      '--kq-dur-med',
      '--kq-dur-slow',
    ]) {
      expect(css).toContain(token);
    }

    for (const cls of [
      '.kq-page-enter-right',
      '.kq-page-enter-left',
      '.kq-page-enter-up',
      '.kq-modal-backdrop',
      '.kq-modal-panel',
      '.kq-drawer-backdrop',
      '.kq-drawer-panel',
      '.kq-toast-enter',
      '.kq-feedback-enter',
      '.kq-question-enter',
      '.kq-panel-fade',
      '.kq-overlay-soft-fade',
      '.kq-overlay-soft-fade-unit',
      '.kq-card-interactive',
    ]) {
      expect(css).toContain(cls);
    }

    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('html[data-reduced-motion="true"]');
  });

  it('renders both TransitionOverlay modes, all soft modals, SessionScreen, and OnboardingFlow cleanly', () => {
    const base = makeBaseState();

    // 1. CHAPTER_CLOUD_WIPE overlay
    const cloudHtml = renderToStaticMarkup(
      React.createElement(TransitionOverlay, {
        transition: {
          id: 'tr_cloud',
          kind: 'CHAPTER_CLOUD_WIPE',
          fromTitle: 'Bright Schoolhouse',
          toTitle: 'Emerald Jungle',
          planetName: 'Wild Canopy',
          toEmoji: '🌴',
          accentColorHex: '#0F8B58',
          onCommit: () => undefined,
        },
        avatarRecipe: base.profile.avatarRecipe,
        xp: 120,
        onFinish: () => undefined,
      })
    );
    expect(cloudHtml).toContain('kq-overlay-soft-fade');
    expect(cloudHtml).toContain('Emerald Jungle');

    // 2. UNIT_AVATAR_JUMP overlay
    const jumpHtml = renderToStaticMarkup(
      React.createElement(TransitionOverlay, {
        transition: {
          id: 'tr_jump',
          kind: 'UNIT_AVATAR_JUMP',
          fromUnitLabel: 'Unit 1: Desk Warm-Up',
          fromEmoji: '✏️',
          toUnitLabel: 'Unit 2: Pattern Board',
          toEmoji: '📐',
          accentColorHex: '#5C11ED',
          onCommit: () => undefined,
        },
        avatarRecipe: base.profile.avatarRecipe,
        xp: 120,
        onFinish: () => undefined,
      })
    );
    expect(jumpHtml).toContain('kq-overlay-soft-fade-unit');
    expect(jumpHtml).toContain('kq-modal-panel');
    expect(jumpHtml).toContain('Unit 2: Pattern Board');

    // 3. Modals (DailyQuestChestModal, ParentGateModal, Artifact3DModal without backdrop-blur)
    const chestHtml = renderToStaticMarkup(
      React.createElement(DailyQuestChestModal, {
        reward: { sparks: 15, doubleXpMinutes: 15 },
        soundEnabled: true,
        onClaim: () => undefined,
        onClose: () => undefined,
      })
    );
    expect(chestHtml).toContain('kq-modal-backdrop');
    expect(chestHtml).toContain('kq-modal-panel');

    const gateHtml = renderToStaticMarkup(
      React.createElement(ParentGateModal, {
        actionLabel: 'Reset Progress',
        onSuccess: () => undefined,
        onCancel: () => undefined,
      })
    );
    expect(gateHtml).toContain('kq-modal-backdrop');
    expect(gateHtml).toContain('kq-modal-panel');

    const artifactHtml = renderToStaticMarkup(
      React.createElement(Artifact3DModal, {
        artifact: WORLD_ARTIFACTS[0],
        onClose: () => undefined,
      })
    );
    expect(artifactHtml).toContain('kq-modal-backdrop');
    expect(artifactHtml).toContain('kq-modal-panel');
    expect(artifactHtml).not.toContain('backdrop-blur');

    // 4. SessionScreen active puzzle with kq-question-enter
    const built = buildSessionQuestions({
      count: 3,
      seed: 9091,
      ageMode: 'adult',
      language: 'en',
      areaProgress: base.areaProgress,
    });
    const sessionHtml = renderToStaticMarkup(
      React.createElement(SessionScreen, {
        config: {
          mode: 'QUICK',
          title: 'Smooth Motion Check',
          questions: built.questions,
          beatLabels: built.beatLabels,
          worldTitle: 'Bright Schoolhouse',
        },
        language: 'en',
        nickname: base.profile.nickname,
        avatarRecipe: base.profile.avatarRecipe,
        streakDays: 2,
        inviteCode: base.profile.inviteCode,
        resources: base.resources,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        doubleXpActive: false,
        onConsumeHint: () => true,
        onConsumeHeart: () => undefined,
        onFinish: () => undefined,
        onExit: () => undefined,
      })
    );
    expect(sessionHtml).toContain('kq-question-enter');
    expect(sessionHtml).not.toContain('undefined');
    expect(sessionHtml).not.toContain('NaN');

    // 5. OnboardingFlow initial screen
    const onboardingHtml = renderToStaticMarkup(
      React.createElement(OnboardingFlow, {
        profile: { ...base.profile, onboardingComplete: false },
        onUpdateProfile: () => undefined,
        onApplyInviteCode: () => undefined,
        onComplete: () => undefined,
      })
    );
    expect(onboardingHtml).toContain('KnowIQ');
    expect(onboardingHtml).not.toContain('undefined');
    expect(onboardingHtml).not.toContain('NaN');
  });
});

describe('QA Verification — Trustworthy Synthetic Community & Live Benchmarks', () => {
  it('provides 24 diverse global learners mapped to unique valid 3D avatar presets', () => {
    expect(SYNTHETIC_COMMUNITY_POOL.length).toBe(24);
    const validPresetIds = new Set(AVATAR_3D_PRESETS.map((p) => p.id));
    const seenIds = new Set<string>();
    const seenNames = new Set<string>();
    const seenPresets = new Set<string>();

    for (const p of SYNTHETIC_COMMUNITY_POOL) {
      expect(seenIds.has(p.id)).toBe(false);
      expect(seenNames.has(p.nickname)).toBe(false);
      expect(seenPresets.has(p.avatarPresetId)).toBe(false);
      expect(validPresetIds.has(p.avatarPresetId)).toBe(true);
      expect(p.avatar.portraitMode).toBe('3d_preset');
      expect(p.avatar.portraitPresetId).toBe(p.avatarPresetId);
      expect(p.flag.length).toBeGreaterThan(0);
      expect(p.iqIndex).toBeGreaterThanOrEqual(95);
      expect(p.iqIndex).toBeLessThanOrEqual(140);
      expect(p.streakDays).toBeGreaterThanOrEqual(3);
      expect(p.activityTemplates.length).toBeGreaterThanOrEqual(3);

      seenIds.add(p.id);
      seenNames.add(p.nickname);
      seenPresets.add(p.avatarPresetId);
    }
  });

  it('builds a deterministic 12-player weekly cohort with cloud priority, unique avatars, and monotonic tier scaling', () => {
    const base = makeBaseState();
    const fixedNow = Date.UTC(2026, 9, 15, 14, 30, 0); // Thursday afternoon

    const tier1A = buildWeeklyLeagueCohort({
      tier: 1,
      weekKey: '2026-W42',
      nowMs: fixedNow,
      selfEntry: {
        nickname: base.profile.nickname,
        country: base.profile.country,
        avatar: base.profile.avatarRecipe,
        weeklyXp: 45,
        streakDays: 4,
        iqIndex: 108,
        knowledgeLevel: 18,
        tasksCompleted: 12,
        topSkill: 'Fluid Reasoning',
        activeWorldTitle: 'Bright Schoolhouse',
        isLivePlayer: false,
      },
      realCloudEntries: [{ id: 'cloud_u1', name: 'LiveFriend', xp: 62 }],
      cohortSize: 12,
    });

    const tier1B = buildWeeklyLeagueCohort({
      tier: 1,
      weekKey: '2026-W42',
      nowMs: fixedNow,
      selfEntry: {
        nickname: base.profile.nickname,
        country: base.profile.country,
        avatar: base.profile.avatarRecipe,
        weeklyXp: 45,
        streakDays: 4,
        iqIndex: 108,
        knowledgeLevel: 18,
        tasksCompleted: 12,
        topSkill: 'Fluid Reasoning',
        activeWorldTitle: 'Bright Schoolhouse',
        isLivePlayer: false,
      },
      realCloudEntries: [{ id: 'cloud_u1', name: 'LiveFriend', xp: 62 }],
      cohortSize: 12,
    });

    expect(tier1A).toHaveLength(12);
    expect(tier1A.map((r) => `${r.id}:${r.xp}`)).toEqual(tier1B.map((r) => `${r.id}:${r.xp}`));
    expect(tier1A.some((r) => r.id === 'cloud_u1' && r.isLivePlayer)).toBe(true);
    expect(tier1A.some((r) => r.isSelf)).toBe(true);

    // Verify descending XP sort order & unique IDs
    const ids = new Set(tier1A.map((r) => r.id));
    expect(ids.size).toBe(12);
    for (let i = 1; i < tier1A.length; i++) {
      expect(tier1A[i - 1].xp).toBeGreaterThanOrEqual(tier1A[i].xp);
    }

    // Verify 12-player promotion (1..3), safe (4..9), demotion (10..12) zones
    expect(getLeagueZone(1, 12)).toBe('promotion');
    expect(getLeagueZone(3, 12)).toBe('promotion');
    expect(getLeagueZone(4, 12)).toBe('safe');
    expect(getLeagueZone(9, 12)).toBe('safe');
    expect(getLeagueZone(10, 12)).toBe('demotion');
    expect(getLeagueZone(12, 12)).toBe('demotion');

    // Verify tier 9 scores strictly higher than tier 1 and all 9 tiers return 12 players
    for (let t = 1; t <= 9; t++) {
      const rows = buildWeeklyLeagueCohort({
        tier: t,
        weekKey: '2026-W42',
        nowMs: fixedNow,
        selfEntry: {
          nickname: base.profile.nickname,
          country: base.profile.country,
          avatar: base.profile.avatarRecipe,
          weeklyXp: t * 80,
          streakDays: 10,
          iqIndex: 115,
          knowledgeLevel: 25,
          tasksCompleted: 30,
          topSkill: 'Fluid Reasoning',
          activeWorldTitle: 'Cosmos & Universe',
          isLivePlayer: false,
        },
        cohortSize: 12,
      });
      expect(rows).toHaveLength(12);
    }

    const tier9 = buildWeeklyLeagueCohort({
      tier: 9,
      weekKey: '2026-W42',
      nowMs: fixedNow,
      selfEntry: {
        nickname: base.profile.nickname,
        country: base.profile.country,
        avatar: base.profile.avatarRecipe,
        weeklyXp: 1020,
        streakDays: 20,
        iqIndex: 124,
        knowledgeLevel: 44,
        tasksCompleted: 90,
        topSkill: 'Fluid Reasoning',
        activeWorldTitle: 'Cosmos & Universe',
        isLivePlayer: false,
      },
      cohortSize: 12,
    });
    expect(tier9[0].xp).toBeGreaterThan(tier1A[0].xp);
  });

  it('produces realistic bounded daily pulse, explorer counts, co-op, duel matchmaking, and benchmarks', () => {
    const fixedNow = Date.UTC(2026, 9, 15, 16, 0, 0);

    const pulse = getDailyCommunityPulse('2026-10-15', fixedNow);
    expect(pulse.solversToday).toBeGreaterThanOrEqual(640);
    expect(pulse.solversToday).toBeLessThanOrEqual(2800);
    expect(pulse.avgScoreOutOf5).toBeGreaterThanOrEqual(3.5);
    expect(pulse.avgScoreOutOf5).toBeLessThanOrEqual(4.6);
    expect(pulse.avgTimeSec).toBeGreaterThanOrEqual(45);
    expect(pulse.avgTimeSec).toBeLessThanOrEqual(75);

    for (let w = 1; w <= 12; w++) {
      const explorers = getWorldExplorerCount(w, fixedNow);
      expect(Number.isFinite(explorers)).toBe(true);
      expect(explorers).toBeGreaterThanOrEqual(80);
    }

    const coop = getWeeklyCoopPartner('2026-W42', fixedNow);
    expect(coop.partnerWeeklyXp).toBeGreaterThanOrEqual(48);
    expect(coop.partnerWeeklyXp).toBeLessThanOrEqual(125);
    expect(coop.nudgeReply.length).toBeGreaterThan(8);

    const circle = getActiveFriendCircle(fixedNow, 8);
    expect(circle).toHaveLength(8);

    const duelPeers = getInstantDuelPeers(3, 'COMP-4242', 112, 'syn_03');
    expect(duelPeers).toHaveLength(3);
    expect(duelPeers[0].id).toBe('syn_03');

    const sessBench = computeSessionCommunityBenchmark(90, 42000, 5);
    expect(sessBench.fasterThanPct).toBeGreaterThanOrEqual(18);
    expect(sessBench.fasterThanPct).toBeLessThanOrEqual(97);

    const cohortBench = computeCohortSkillBenchmark(118, 'Adult (18+)');
    expect(cohortBench.topPercent).toBeGreaterThanOrEqual(2);
    expect(cohortBench.topPercent).toBeLessThanOrEqual(92);
    expect(cohortBench.topPercent + cohortBench.beatPercent).toBe(100);
  });

  it('renders trustworthy community data across screens while keeping Under-13 Safe Explorer Mode strictly protected', () => {
    const base = makeBaseState();

    // Adult FriendsScreen: 12 thinkers, Quick Arena Match, no cold AI Rivals label
    const adultFriendsHtml = renderToStaticMarkup(
      React.createElement(FriendsScreen, {
        profile: base.profile,
        weeklyXp: 45,
        totalXp: 185,
        streakDays: 4,
        iqIndex: 108,
        knowledgeLevel: 18,
        tasksCompleted: 12,
        calibrationLabel: 'Baseline',
        topSkill: 'Fluid Reasoning',
        percentileLabel: 'Top 35%',
        chapterTitle: 'Bright Schoolhouse',
        inviteRewards: base.inviteRewards,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        onSimulateFriendJoin: () => undefined,
        onStartCompetition: () => undefined,
        onReturnHome: () => undefined,
        initialTab: 'duels',
      })
    );
    expect(adultFriendsHtml).toContain('aria-label="Friends sections"');
    expect(adultFriendsHtml).toContain('Quick Arena Match');
    expect(adultFriendsHtml).not.toContain('AI Rivals');
    expect(adultFriendsHtml).not.toContain('NaN');
    expect(adultFriendsHtml).not.toContain('undefined');

    // Child-Safe FriendsScreen: completely hides leagues, co-op, and social lists
    const childFriendsHtml = renderToStaticMarkup(
      React.createElement(FriendsScreen, {
        profile: { ...base.profile, age: 9, ageMode: 'explorer' },
        weeklyXp: 45,
        totalXp: 185,
        streakDays: 4,
        iqIndex: 108,
        knowledgeLevel: 18,
        tasksCompleted: 12,
        calibrationLabel: 'Baseline',
        topSkill: 'Fluid Reasoning',
        percentileLabel: 'Top 35%',
        chapterTitle: 'Bright Schoolhouse',
        inviteRewards: base.inviteRewards,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        onSimulateFriendJoin: () => undefined,
        onStartCompetition: () => undefined,
        onReturnHome: () => undefined,
      })
    );
    expect(childFriendsHtml).toContain('Safe Explorer Mode Active');
    expect(childFriendsHtml).not.toContain('Quick Arena Match');
    expect(childFriendsHtml).not.toContain('Promotion Zone');

    // Adult WorldMapScreen & GrowthScreen show community benchmarks
    const worldHtml = renderToStaticMarkup(
      React.createElement(WorldMapScreen, {
        nickname: base.profile.nickname,
        language: 'en',
        themeMode: 'LIGHT',
        streak: base.streak,
        gameProgress: base.gameProgress,
        resources: base.resources,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        doubleXpActive: false,
        dueReviewCount: 0,
        isChildSafe: false,
        onSelectChapterUnit: () => undefined,
        onStartTask: () => undefined,
        onStartDailyChallenge: () => undefined,
        onStartDailySpecial: () => undefined,
        onStartMistakeReview: () => undefined,
        onBuyPowerUp: () => undefined,
        onTogglePinWidget: () => undefined,
      })
    );
    expect(worldHtml).toContain('exploring today');
    expect(worldHtml).toContain('Skill Score');

    const growthHtml = renderToStaticMarkup(
      React.createElement(GrowthScreen, {
        language: 'en',
        nickname: base.profile.nickname,
        avatarRecipe: base.profile.avatarRecipe,
        inviteCode: base.profile.inviteCode,
        chapterTitle: 'Bright Schoolhouse',
        streak: base.streak,
        gameProgress: base.gameProgress,
        areaProgress: base.areaProgress,
        isChildSafe: false,
        onOpenMonthlyCheck: () => undefined,
      })
    );
    expect(growthHtml).toContain('Skill Index');
    expect(growthHtml).toContain('Calibration progress');
    expect(growthHtml).not.toContain('NaN');
    expect(growthHtml).not.toContain('undefined');
  });
});

describe('QA Verification — Chapter Selector UX, Modal Safety & Smooth Theme Transitions', () => {
  it('prevents CSS transform containing-block traps on page wrappers and defines backdrop crossfade', () => {
    const cssPath = path.resolve(process.cwd(), 'src/index.css');
    const css = fs.readFileSync(cssPath, 'utf8');

    // Page entrance transitions must use `backwards` fill-mode so they never trap `position: fixed` modals
    expect(css).toContain('.kq-page-enter-right {\n  animation: kq-page-right 360ms var(--kq-ease-out) backwards;');
    expect(css).toContain('.kq-page-enter-left {\n  animation: kq-page-left 360ms var(--kq-ease-out) backwards;');
    expect(css).toContain('.kq-overlay-soft-fade {\n  animation: kq-overlay-envelope 2550ms ease-in-out forwards;');
    expect(css).toContain('.kq-overlay-soft-fade-unit {\n  animation: kq-overlay-envelope 2350ms ease-in-out forwards;');
    expect(css).not.toContain('will-change: transform, opacity;');

    // Smooth cross-fading world backdrop + global pointer cursor rules
    expect(css).toContain('.kq-backdrop-crossfade');
    expect(css).toContain('@keyframes kq-backdrop-fade');
    expect(css).toContain('button:not(:disabled)');
  });

  it('renders WorldThemeBackdrop cross-fade gradient and TransitionOverlay 3D world crest cleanly', () => {
    const base = makeBaseState();

    for (const world of [WORLD_SPECS[0], WORLD_SPECS[4], WORLD_SPECS[7], WORLD_SPECS[11]]) {
      for (const mode of ['LIGHT', 'DARK'] as const) {
        const bgHtml = renderToStaticMarkup(
          React.createElement(WorldThemeBackdrop, {
            pathTheme: world.pathTheme,
            accentColorHex: world.accentColorHex,
            themeMode: mode,
            gradientBg: mode === 'DARK' ? world.gradientBgDark : world.gradientBgLight,
          })
        );
        expect(bgHtml).toContain('kq-backdrop-crossfade');
        expect(bgHtml).toContain('<svg');
        expect(bgHtml).not.toContain('NaN');
        expect(bgHtml).not.toContain('undefined');
      }
    }

    const chapterTransitionHtml = renderToStaticMarkup(
      React.createElement(TransitionOverlay, {
        transition: {
          id: 'tr_world_crest',
          kind: 'CHAPTER_CLOUD_WIPE',
          fromTitle: 'Bright Schoolhouse',
          toTitle: 'Cosmos & Universe',
          planetName: 'Starlight Orbit',
          toEmoji: '🌌',
          worldNumber: WORLD_SPECS[11].number,
          pathTheme: WORLD_SPECS[11].pathTheme,
          accentColorHex: WORLD_SPECS[11].accentColorHex,
          onCommit: () => undefined,
        },
        avatarRecipe: base.profile.avatarRecipe,
        xp: 240,
        onFinish: () => undefined,
      })
    );
    expect(chapterTransitionHtml).toContain('kq-overlay-soft-fade');
    expect(chapterTransitionHtml).toContain('animate-kq-cloud-depth');
    expect(chapterTransitionHtml).toContain('animate-kq-sunbeam');
    expect(chapterTransitionHtml).toContain('<img');
    expect(chapterTransitionHtml).toContain('Cosmos &amp; Universe');
    expect(chapterTransitionHtml).toContain('World 12');
    expect(chapterTransitionHtml).toContain('<svg');
    expect(chapterTransitionHtml).not.toContain('NaN');

    expect(chapterTransitionHtml).toContain('kq-env-reveal');
    expect(chapterTransitionHtml).toContain('kq-mist-surge');
    expect(chapterTransitionHtml).toContain('Starlight Nebula Bridge');

    const unitDioramaHtml = renderToStaticMarkup(
      React.createElement(TransitionOverlay, {
        transition: {
          id: 'tr_unit_diorama',
          kind: 'UNIT_AVATAR_JUMP',
          fromUnitLabel: 'Unit 1: Desk Warm-Up',
          fromEmoji: '✏️',
          toUnitLabel: 'Unit 2: Pattern Board',
          toEmoji: '📐',
          worldNumber: WORLD_SPECS[1].number,
          pathTheme: WORLD_SPECS[1].pathTheme,
          accentColorHex: '#0F8B58',
          onCommit: () => undefined,
        },
        avatarRecipe: base.profile.avatarRecipe,
        xp: 240,
        onFinish: () => undefined,
      })
    );
    expect(unitDioramaHtml).toContain('kq-overlay-soft-fade-unit');
    expect(unitDioramaHtml).toContain('animate-kq-stage-camera');
    expect(unitDioramaHtml).toContain('animate-kq-land-ring');
    expect(unitDioramaHtml).toContain('kq-run-x');
    expect(unitDioramaHtml).toContain('kq-leg-front');
    expect(unitDioramaHtml).toContain('kq-arm-front');
    expect(unitDioramaHtml).toContain('kq-road-scroll');
    expect(unitDioramaHtml).toContain('Canopy Stone Trail');
    expect(unitDioramaHtml).toContain('<img');
    expect(unitDioramaHtml).not.toContain('NaN');
  });

  it('renders WorldMapScreen cleanly across multiple chapters in both LIGHT and DARK modes', () => {
    const base = makeBaseState();
    for (const chId of ['C01', 'C05', 'C08', 'C12']) {
      for (const themeMode of ['LIGHT', 'DARK'] as const) {
        const html = renderToStaticMarkup(
          React.createElement(WorldMapScreen, {
            nickname: base.profile.nickname,
            language: 'en',
            themeMode,
            streak: base.streak,
            gameProgress: { ...base.gameProgress, currentChapterId: chId, currentUnitIndex: 0 },
            resources: base.resources,
            unlimitedHintsActive: false,
            unlimitedHeartsActive: false,
            doubleXpActive: false,
            dueReviewCount: 0,
            onSelectChapterUnit: () => undefined,
            onStartTask: () => undefined,
            onStartDailyChallenge: () => undefined,
            onStartDailySpecial: () => undefined,
            onStartMistakeReview: () => undefined,
            onBuyPowerUp: () => undefined,
            onTogglePinWidget: () => undefined,
          })
        );
        expect(html).toContain('Stage Path · Unit 1/');
        expect(html).not.toContain('undefined');
        expect(html).not.toContain('NaN');
      }
    }
  });

  it('dynamically updates synthetic community feeds, online thinkers, and league activity across live ticks', () => {
    const t0 = Date.UTC(2026, 9, 15, 14, 30, 0);
    const t1 = t0 + 18_000; // 18 seconds later

    const online0 = getOnlineThinkersCount(t0);
    const online1 = getOnlineThinkersCount(t1);
    expect(online0).toBeGreaterThanOrEqual(840);
    expect(online1).toBeGreaterThanOrEqual(840);

    const feed0 = getLiveCommunityFeedItem(t0);
    const feed1 = getLiveCommunityFeedItem(t1);
    expect(feed0.id).not.toBe(feed1.id);
    expect(feed0.actionText.length).toBeGreaterThan(5);
    expect(feed1.actionText.length).toBeGreaterThan(5);

    const base = makeBaseState();
    const cohort0 = buildWeeklyLeagueCohort({
      tier: 2,
      weekKey: '2026-W42',
      nowMs: t0,
      selfEntry: {
        nickname: base.profile.nickname,
        country: base.profile.country,
        avatar: base.profile.avatarRecipe,
        weeklyXp: 110,
        streakDays: 5,
        iqIndex: 112,
        knowledgeLevel: 22,
        tasksCompleted: 20,
        topSkill: 'Fluid Reasoning',
        activeWorldTitle: 'Emerald Jungle',
        isLivePlayer: false,
      },
      cohortSize: 12,
    });
    const cohort1 = buildWeeklyLeagueCohort({
      tier: 2,
      weekKey: '2026-W42',
      nowMs: t1,
      selfEntry: {
        nickname: base.profile.nickname,
        country: base.profile.country,
        avatar: base.profile.avatarRecipe,
        weeklyXp: 110,
        streakDays: 5,
        iqIndex: 112,
        knowledgeLevel: 22,
        tasksCompleted: 20,
        topSkill: 'Fluid Reasoning',
        activeWorldTitle: 'Emerald Jungle',
        isLivePlayer: false,
      },
      cohortSize: 12,
    });
    const sig0 = cohort0.map((r) => `${r.id}:${r.xp}:${r.lastActiveLabel}`).join('|');
    const sig1 = cohort1.map((r) => `${r.id}:${r.xp}:${r.lastActiveLabel}`).join('|');
    expect(sig0).not.toBe(sig1);
  });

  it('enforces 12 worlds x 10+ units x 18-27 tasks x 6-18 questions with gentle difficulty ramp and 2D+3D hybrid puzzles', () => {
    const base = makeBaseState();
    expect(CHAPTERS.length).toBe(12);

    // World 1 Unit 1 opening stage starts very easy & cozy (Level 1, 6 questions)
    const openingTask = CHAPTERS[0].units[0].tasks[0];
    expect(openingTask.baseDifficulty).toBe(1);
    expect(openingTask.questionCount13Plus).toBe(6);

    let maxTaskCountSeen = 0;
    let maxQuestionCountSeen = 0;

    for (const chapter of CHAPTERS) {
      expect(chapter.units.length).toBeGreaterThanOrEqual(10);
      expect(chapter.guardianTask.questionCount13Plus).toBe(18);

      for (const unit of chapter.units) {
        expect(unit.tasks.length).toBeGreaterThanOrEqual(18);
        expect(unit.tasks.length).toBeLessThanOrEqual(27);
        maxTaskCountSeen = Math.max(maxTaskCountSeen, unit.tasks.length);

        for (const task of unit.tasks) {
          expect(task.questionCount13Plus).toBeGreaterThanOrEqual(6);
          expect(task.questionCount13Plus).toBeLessThanOrEqual(18);
          maxQuestionCountSeen = Math.max(maxQuestionCountSeen, task.questionCount13Plus);
        }
      }

      // Test both an opening Warm-Up task (6 Qs) and a Boss Hyper task (16-18 Qs) per world
      const u0 = chapter.units[0];
      for (const sampleTask of [u0.tasks[0], u0.tasks[u0.tasks.length - 1]]) {
        const built = buildSessionQuestions({
          count: sampleTask.questionCount13Plus,
          seed: 7000 + chapter.spec.number * 37 + sampleTask.questionCount13Plus,
          ageMode: 'adult',
          language: 'en',
          focusArea: sampleTask.focusArea,
          difficulty: sampleTask.baseDifficulty,
          areaProgress: base.areaProgress,
          worldId: chapter.spec.id,
          worldTitle: chapter.spec.title,
          unitTitle: u0.title,
          taskType: sampleTask.type,
        });

        expect(built.questions.length).toBe(sampleTask.questionCount13Plus);
        expect(built.beatLabels.length).toBe(sampleTask.questionCount13Plus);

        const threeDCount = built.questions.filter((q) => q.type === 'OBJECT_3D_CHALLENGE').length;
        const interactive2DCount = built.questions.filter(
          (q) =>
            q.type === 'BALANCE_SCALE' ||
            q.type === 'PATH_TRACE' ||
            q.type === 'LOGIC_DEDUCTION' ||
            q.type === 'GROUP_SORT' ||
            q.type === 'PAIRS_MATCH' ||
            q.type === 'MEMORY_GRID' ||
            q.type === 'PATTERN_MATRIX' ||
            q.type === 'ROTATION_CHOICE' ||
            q.type === 'ORDER_SEQUENCE' ||
            q.type === 'SYMBOL_SEARCH' ||
            q.type === 'RULE_SWITCH' ||
            q.type === 'STROOP_SPRINT' ||
            q.type === 'SENTENCE_BUILD' ||
            q.type === 'DOMINO_SEQUENCE' ||
            q.type === 'NUMBER_MATRIX' ||
            q.type === 'SYMBOL_ALGEBRA' ||
            q.type === 'CHIMP_TEST' ||
            q.type === 'DIGIT_SPAN' ||
            q.type === 'FEATURE_MATCH' ||
            q.type === 'CUBE_NET' ||
            q.type === 'PAPER_FOLD' ||
            q.type === 'GEAR_TRAIN' ||
            q.type === 'SWITCH_CODE' ||
            q.type === 'CORSI_SPAN' ||
            q.type === 'SPATIAL_ADDITION' ||
            q.type === 'FLANKER_ARROWS' ||
            q.type === 'GO_NOGO' ||
            q.type === 'TOWER_OF_LONDON' ||
            q.type === 'TRAIL_MAKING' ||
            q.type === 'VISUAL_NBACK' ||
            q.type === 'WATER_LEVEL'
        ).length;
        const mindOpenerCount = built.questions.filter(
          (q) =>
            q.generatorName === 'world_mind_opener' ||
            q.generatorName === 'symbol_algebra' ||
            q.generatorName === 'domino_sequence' ||
            q.generatorName?.startsWith('number_matrix') ||
            q.generatorName === 'cube_net' ||
            q.generatorName === 'paper_fold' ||
            q.generatorName === 'gear_train' ||
            q.generatorName === 'switch_code' ||
            q.generatorName === 'tower_of_london' ||
            q.generatorName === 'water_level' ||
            q.generatorName === 'trail_making'
        ).length;

        expect(threeDCount).toBeGreaterThanOrEqual(1);
        expect(interactive2DCount).toBeGreaterThanOrEqual(2);
        expect(mindOpenerCount).toBeGreaterThanOrEqual(1);

        for (const q of built.questions) {
          expect(q.stem.trim().length).toBeGreaterThan(5);
          expect(q.stem).not.toContain('NaN');
          expect(q.stem).not.toContain('undefined');
          expect(q.hints.length).toBeGreaterThan(0);
          expect(q.explanationSteps.length).toBeGreaterThan(0);
          if (q.options.length > 0 && q.correctIndex >= 0) {
            expect(q.correctIndex).toBeLessThan(q.options.length);
          }
        }
      }
    }

    expect(maxTaskCountSeen).toBeGreaterThanOrEqual(24);
    expect(maxQuestionCountSeen).toBe(18);

    // Kids mode also fills full count (e.g. 12 Qs) cleanly with gentle 2D + 3D puzzles
    const kidsSession = buildSessionQuestions({
      count: 12,
      seed: 9123,
      ageMode: 'little',
      language: 'en',
      worldId: 'C02',
      unitTitle: 'Canopy Trails',
    });
    expect(kidsSession.questions.length).toBe(12);
    expect(kidsSession.questions.some((q) => q.type === 'OBJECT_3D_CHALLENGE')).toBe(true);
  });

  it('always randomizes session questions across consecutive plays with fresh seeds', () => {
    const base = makeBaseState();
    const signatures = new Set<string>();
    const seeds = new Set<number>();

    for (let run = 0; run < 5; run++) {
      const seed = createFreshSessionSeed();
      seeds.add(seed);
      const built = buildSessionQuestions({
        count: 8,
        seed,
        ageMode: 'adult',
        language: 'en',
        focusArea: 'logic',
        difficulty: 2,
        areaProgress: base.areaProgress,
        worldId: 'C01',
        worldTitle: 'Bright Schoolhouse',
        unitTitle: 'Desk Warm-Up',
        taskType: CHAPTERS[0].units[0].tasks[0].type,
      });
      expect(built.questions).toHaveLength(8);
      const sig = built.questions.map((q) => `${q.type}:${q.stem.slice(0, 40)}`).join('|');
      signatures.add(sig);
    }

    expect(seeds.size).toBe(5);
    expect(signatures.size).toBeGreaterThanOrEqual(4);
  });
});

describe('QA Verification — Mindverse 12-Parameter 96-Game Architecture, New Interactive Boards & Assessment Mode', () => {
  it('defines all 12 cognitive parameter worlds with 8 distinct named games each (96 total) and 5 mastery levels, with zero 2D/3D text', () => {
    expect(MINDVERSE_WORLDS).toHaveLength(12);
    expect(ALL_MINDVERSE_GAMES).toHaveLength(96);

    const uniqueNames = new Set(ALL_MINDVERSE_GAMES.map((g) => g.name));
    expect(uniqueNames.size).toBe(96);

    for (const world of MINDVERSE_WORLDS) {
      expect(world.games).toHaveLength(8);
      expect(world.levels).toHaveLength(5);
      expect(world.parameterName).not.toMatch(/\b(2D|3D)\b/);
      expect(world.gameIdentity).not.toMatch(/\b(2D|3D)\b/);
      expect(world.environmentName).not.toMatch(/\b(2D|3D)\b/);
      for (const g of world.games) {
        expect(g.name).not.toMatch(/\b(2D|3D)\b/);
        expect(g.tagline).not.toMatch(/\b(2D|3D)\b/);
      }
      expect(getWorldMasteryLevel(world.worldId, 0).current.level).toBe(1);
      expect(getWorldMasteryLevel(world.worldId, 50).current.level).toBe(3);
      expect(getWorldMasteryLevel(world.worldId, 98).current.level).toBe(5);
    }

    // Verify CHAPTERS tasks carry real Mindverse game names and zero 2D/3D strings
    for (const ch of CHAPTERS) {
      const mw = getMindverseWorld(ch.spec.id);
      const validNames = new Set(mw.games.map((g) => g.name));
      for (const unit of ch.units) {
        expect(unit.title).not.toMatch(/\b(2D|3D)\b/);
        expect(unit.subtitle).not.toMatch(/\b(2D|3D)\b/);
        for (const task of unit.tasks) {
          expect(task.gameName).toBeDefined();
          expect(validNames.has(task.gameName!)).toBe(true);
          expect(task.skin).not.toMatch(/\b(2D|3D)\b/);
        }
      }
    }
  });

  it('generates valid, solvable RuleSwitch, StroopSprint, and SentenceBuild puzzles across difficulties 1-5 and renders them cleanly in SessionScreen', () => {
    const base = makeBaseState();
    const generated = [
      generateRuleSwitchQuestion(2, 101, 'creativity', 'Rule Switch Challenge'),
      generateStroopSprintQuestion(3, 202, 'processing_speed', 'Color Identification', 'color_conflict'),
      generateStroopSprintQuestion(4, 303, 'quantitative', 'Mental Math Race', 'number_duel'),
      generateSentenceBuildQuestion(2, 404, 'verbal', 'Sentence Reconstruction'),
      generateSentenceBuildQuestion(3, 505, 'working_memory', 'Reverse Memory'),
    ];

    for (const q of generated) {
      expect(q.stem.length).toBeGreaterThan(8);
      expect(q.stem).not.toMatch(/\b(2D|3D)\b/);
      expect(q.gameName).toBeTruthy();
      expect(q.hints.length).toBeGreaterThanOrEqual(1);
      expect(q.explanationSteps.length).toBeGreaterThanOrEqual(1);

      const sessionHtml = renderToStaticMarkup(
        React.createElement(SessionScreen, {
          config: {
            mode: 'WORLD_TASK',
            title: q.gameName ?? 'Skill Game',
            questions: [q],
            beatLabels: [q.gameName ?? 'Skill Game'],
            worldTitle: 'Multiverse World',
            unitTitle: 'Adaptive Rules',
          },
          language: 'en',
          nickname: base.profile.nickname,
          avatarRecipe: base.profile.avatarRecipe,
          streakDays: 3,
          inviteCode: base.profile.inviteCode,
          resources: base.resources,
          unlimitedHintsActive: false,
          unlimitedHeartsActive: false,
          doubleXpActive: false,
          onConsumeHint: () => true,
          onConsumeHeart: () => undefined,
          onFinish: () => undefined,
          onExit: () => undefined,
        })
      );
      expect(sessionHtml).toContain(q.gameName!);
      expect(sessionHtml).not.toMatch(/\b(2D|3D)\b/);
      expect(sessionHtml).not.toContain('NaN');
      expect(sessionHtml).not.toContain('undefined');
    }
  });

  it('builds a 12-parameter Standardized Assessment Mode session with hints disabled and clean clinical header', () => {
    const base = makeBaseState();
    const built = buildAssessmentQuestions({ seed: 7771, language: 'en', difficulty: 2 });
    expect(built.questions).toHaveLength(12);
    expect(built.beatLabels).toHaveLength(12);

    const expectedParams = MINDVERSE_WORLDS.map((w) => w.parameterName);
    expect(built.beatLabels).toEqual(expectedParams);

    const assessHtml = renderToStaticMarkup(
      React.createElement(SessionScreen, {
        config: {
          mode: 'ASSESSMENT',
          isAssessmentMode: true,
          title: '12-Domain Cognitive Assessment',
          questions: built.questions,
          beatLabels: built.beatLabels,
          worldTitle: 'Standardized Evaluation',
        },
        language: 'en',
        nickname: base.profile.nickname,
        avatarRecipe: base.profile.avatarRecipe,
        streakDays: 3,
        inviteCode: base.profile.inviteCode,
        resources: base.resources,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        doubleXpActive: false,
        onConsumeHint: () => true,
        onConsumeHeart: () => undefined,
        onFinish: () => undefined,
        onExit: () => undefined,
      })
    );
    expect(assessHtml).toContain('12-Domain Assessment');
    expect(assessHtml).toContain('No hints · Standardized timing');
    expect(assessHtml).not.toMatch(/\b(2D|3D)\b/);
    expect(assessHtml).not.toContain('NaN');
  });
});

describe('Wave 1 — Speed, Polish, Daily Workout & Crash-Proof Boundaries', () => {
  it('generates Today’s 3-Min Workout with 6 valid, varied, zero-2D/3D challenges focused on weakest area', () => {
    const base = makeBaseState();
    const workout = buildDailyWorkoutQuestions({
      seed: 90210,
      ageMode: 'adult',
      language: 'en',
      areaProgress: base.areaProgress,
      weakestArea: 'logic',
      worldId: 'C01',
    });

    expect(workout.questions).toHaveLength(6);
    expect(workout.beatLabels).toHaveLength(6);
    for (const q of workout.questions) {
      expect(q.stem.length).toBeGreaterThan(5);
      expect(q.stem).not.toContain('NaN');
      expect(q.stem).not.toContain('undefined');
      expect(q.stem).not.toMatch(/\b(2D|3D)\b/);
      if (q.gameName) {
        expect(q.gameName).not.toMatch(/\b(2D|3D)\b/);
      }
    }
  });

  it('renders Today’s 3-Min Workout hero and decluttered 3-tab Daily Hub cleanly on WorldMapScreen', () => {
    const base = makeBaseState();
    const html = renderToStaticMarkup(
      React.createElement(WorldMapScreen, {
        nickname: base.profile.nickname,
        language: 'en',
        themeMode: 'LIGHT',
        streak: base.streak,
        gameProgress: base.gameProgress,
        resources: base.resources,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        doubleXpActive: false,
        dueReviewCount: 0,
        weakestAreaTitle: 'Logical Reasoning',
        dailyWorkoutDoneToday: false,
        onStartDailyWorkout: () => undefined,
        onSelectChapterUnit: () => undefined,
        onStartTask: () => undefined,
        onStartDailyChallenge: () => undefined,
        onStartDailySpecial: () => undefined,
        onStartMistakeReview: () => undefined,
        onBuyPowerUp: () => undefined,
        onTogglePinWidget: () => undefined,
      })
    );

    expect(html).toContain('3-Min Workout');
    expect(html).toContain('3m');
    expect(html).toContain('aria-label="Daily Hub"');
    expect(html).toContain('Quests (0/3)');
    expect(html).toContain('Sparks');
    expect(html).not.toMatch(/\b(2D|3D)\b/);
    expect(html).not.toContain('NaN');
  });

  it('recovers cleanly via AppErrorBoundary state transition without leaking raw crashes', () => {
    const okHtml = renderToStaticMarkup(
      React.createElement(
        AppErrorBoundary,
        { sectionName: 'Spatial Studio', compact: true },
        React.createElement('div', null, 'Healthy Stage')
      )
    );
    expect(okHtml).toContain('Healthy Stage');

    const derived = AppErrorBoundary.getDerivedStateFromError(new Error('WebGL context lost'));
    expect(derived.hasError).toBe(true);
    expect(derived.errorMessage).toContain('WebGL context lost');

    const boundary = new AppErrorBoundary({
      sectionName: 'Spatial Studio',
      compact: true,
      children: null,
    });
    boundary.state = derived;
    const fallbackHtml = renderToStaticMarkup(boundary.render() as React.ReactElement);
    expect(fallbackHtml).toContain('Spatial Studio paused');
    expect(fallbackHtml).toContain('Try Again');
    expect(fallbackHtml).not.toMatch(/\b(2D|3D)\b/);
  });

  it('keeps all 54 avatar portraits and mascot art optimized under strict web size budgets', () => {
    const imgDir = path.resolve(process.cwd(), 'src/assets/images');
    const avatarFiles = fs
      .readdirSync(imgDir)
      .filter((f) => f.startsWith('avatar_') && f.endsWith('.jpg'));
    expect(avatarFiles.length).toBeGreaterThanOrEqual(54);

    for (const file of avatarFiles) {
      const sizeBytes = fs.statSync(path.join(imgDir, file)).size;
      expect(sizeBytes).toBeLessThan(120 * 1024);
    }

    const ogBytes = fs.statSync(path.resolve(process.cwd(), 'public/og-image.jpg')).size;
    expect(ogBytes).toBeLessThan(150 * 1024);
  });

  it('eliminates blank/raw loading fallbacks and renders branded loading transitions cleanly', () => {
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    for (const cls of [
      '.kq-shimmer',
      '.kq-progress-indeterminate',
      '.kq-orbit-cw',
      '.kq-orbit-ccw',
      '.kq-progress-fill-cloud',
      '.kq-progress-fill-unit',
      '.kq-loading-delay',
    ]) {
      expect(css).toContain(cls);
    }

    const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(indexHtml).toContain('id="kq-boot"');
    expect(indexHtml).toContain('ChatGPT_Image_Dec_3__2026__11_03_27_AM_c1c790f5.png');

    for (const rel of [
      'src/App.tsx',
      'src/screens/MeScreen.tsx',
      'src/components/TrophyVaultSection.tsx',
      'src/components/QuestionVisuals.tsx',
    ]) {
      const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
      expect(src).not.toContain('fallback={null}');
      expect(src).not.toContain('Loading view...');
      expect(src).not.toContain('>Loading...<');
    }

    for (const variant of ['growth', 'friends', 'me', 'info', 'generic'] as const) {
      const html = renderToStaticMarkup(React.createElement(ScreenTransitionSkeleton, { variant }));
      expect(html).toContain('kq-loading-delay');
      expect(html).toContain('kq-shimmer');
      expect(html).not.toContain('NaN');
    }

    const duelModalHtml = renderToStaticMarkup(
      React.createElement(ModalLoadingShell, { kind: 'duel', title: 'Duel AB12' })
    );
    expect(duelModalHtml).toContain('kq-modal-panel');
    expect(duelModalHtml).toContain('Duel AB12');

    const artifactModalHtml = renderToStaticMarkup(
      React.createElement(ModalLoadingShell, { kind: 'artifact', title: 'Solar Compass' })
    );
    expect(artifactModalHtml).toContain('kq-orbit-cw');
    expect(artifactModalHtml).not.toContain('backdrop-blur');

    const studioHtml = renderToStaticMarkup(React.createElement(SpatialStudioLoader));
    expect(studioHtml).toContain('h-[252px]');
    expect(studioHtml).toContain('Preparing Spatial Studio');

    const connectingHtml = renderToStaticMarkup(
      React.createElement(DuelConnectingState, { roomCode: 'KQ42' })
    );
    expect(connectingHtml).toContain('KQ42');
    expect(connectingHtml).toContain('kq-shimmer');
  });

  it('renders StreakFlame across all 4 heat tiers with unique gradients and zero flat Flame icons on home', () => {
    const restHtml = renderToStaticMarkup(React.createElement(StreakFlame, { days: 0, size: 18 }));
    const solarHtml = renderToStaticMarkup(React.createElement(StreakFlame, { days: 3, size: 18 }));
    const blazeHtml = renderToStaticMarkup(React.createElement(StreakFlame, { days: 12, size: 18 }));
    const novaHtml = renderToStaticMarkup(React.createElement(StreakFlame, { days: 40, size: 18 }));

    expect(restHtml).not.toContain('kq-flame-flicker');
    expect(solarHtml).toContain('#EA580C');
    expect(blazeHtml).toContain('#DC2626');
    expect(novaHtml).toContain('#6D3DF5');
    expect(novaHtml).toContain('kq-flame-ember');

    const homeSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/screens/WorldMapScreen.tsx'), 'utf8');
    expect(homeSrc).toContain('StreakFlame');
    expect(homeSrc).not.toContain('<Flame');
  });

  it('equips all 12 worlds with photorealistic environment panoramas, road decks, and visible world/unit transitions', () => {
    const imgDir = path.resolve(process.cwd(), 'src/assets/images');
    const envFiles = fs
      .readdirSync(imgDir)
      .filter((f) => f.startsWith('env_') && f.endsWith('.jpg'));
    expect(envFiles.length).toBe(6);
    for (const file of envFiles) {
      const sizeBytes = fs.statSync(path.join(imgDir, file)).size;
      expect(sizeBytes).toBeLessThan(180 * 1024);
    }

    for (const spec of WORLD_SPECS) {
      const env = WORLD_ENVIRONMENTS[spec.pathTheme];
      expect(env).toBeDefined();
      expect(env.imageSrc.length).toBeGreaterThan(0);
      expect(env.envLabel.length).toBeGreaterThan(0);
      expect(env.roadGradient).toContain('linear-gradient');

      const backdropHtml = renderToStaticMarkup(
        React.createElement(WorldThemeBackdrop, {
          pathTheme: spec.pathTheme,
          accentColorHex: spec.accentColorHex,
          themeMode: 'LIGHT',
        })
      );
      expect(backdropHtml).toContain('<img');
    }

    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(appSrc).not.toContain('prefersReducedOs');
    expect(appSrc).toContain('pathTheme: destChapter.spec.pathTheme');
    expect(appSrc).toContain('GrowingUpOverlay');

    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    for (const keyframe of [
      '@keyframes kq-env-reveal',
      '@keyframes kq-mist-surge',
      '@keyframes kq-cloud-vortex-fwd',
      '@keyframes kq-cloud-vortex-bwd',
      '@keyframes kq-crest-showcase',
      '@keyframes kq-raft-travel',
      '@keyframes kq-peak-jump-y',
      '@keyframes kq-rope-climb-pos',
      '@keyframes kq-run-x',
      '@keyframes kq-leg-swing-a',
      '@keyframes kq-arm-swing-a',
      '@keyframes kq-road-scroll',
      '@keyframes kq-dust-puff',
    ]) {
      expect(css).toContain(keyframe);
    }
  });

  it('supports forward/backward swirling cloud wind-up and 4 non-repeating random unit adventure transitions', () => {
    const base = makeBaseState();
    const imgDir = path.resolve(process.cwd(), 'src/assets/images');
    for (const file of [
      'cloud_vortex_layer_1797695520246.jpg',
      'unit_river_canyon_1797695521033.jpg',
      'unit_twin_peaks_1797695520701.jpg',
      'unit_cliff_rope_1797695522446.jpg',
    ]) {
      const sizeBytes = fs.statSync(path.join(imgDir, file)).size;
      expect(sizeBytes).toBeLessThan(180 * 1024);
    }

    const fwdHtml = renderToStaticMarkup(
      React.createElement(TransitionOverlay, {
        transition: {
          id: 'tr_fwd',
          kind: 'CHAPTER_CLOUD_WIPE',
          fromTitle: 'Bright Schoolhouse',
          toTitle: 'Emerald Jungle',
          planetName: 'Wild Canopy',
          toEmoji: '🌴',
          worldNumber: WORLD_SPECS[1].number,
          pathTheme: WORLD_SPECS[1].pathTheme,
          direction: 'forward',
          accentColorHex: WORLD_SPECS[1].accentColorHex,
          onCommit: () => undefined,
        },
        avatarRecipe: base.profile.avatarRecipe,
        xp: 120,
        onFinish: () => undefined,
      })
    );
    expect(fwdHtml).toContain('kq-cloud-vortex-fwd');
    expect(fwdHtml).toContain('kq-crest-showcase');
    expect(fwdHtml).toContain('Upcoming World');

    const bwdHtml = renderToStaticMarkup(
      React.createElement(TransitionOverlay, {
        transition: {
          id: 'tr_bwd',
          kind: 'CHAPTER_CLOUD_WIPE',
          fromTitle: 'Emerald Jungle',
          toTitle: 'Bright Schoolhouse',
          planetName: 'Sunlit Desk',
          toEmoji: '📚',
          worldNumber: WORLD_SPECS[0].number,
          pathTheme: WORLD_SPECS[0].pathTheme,
          direction: 'backward',
          accentColorHex: WORLD_SPECS[0].accentColorHex,
          onCommit: () => undefined,
        },
        avatarRecipe: base.profile.avatarRecipe,
        xp: 120,
        onFinish: () => undefined,
      })
    );
    expect(bwdHtml).toContain('kq-cloud-vortex-bwd');
    expect(bwdHtml).toContain('Previous World');

    const expectedMarker: Record<string, string> = {
      river: 'Emerald River Crossing',
      mountain: 'Summit-to-Summit Leap',
      rope: 'Alpine Rope Ascent',
      sprint: 'Canopy Stone Trail',
    };
    for (const variant of UNIT_TRANSITION_VARIANTS) {
      const html = renderToStaticMarkup(
        React.createElement(TransitionOverlay, {
          transition: {
            id: `tr_unit_${variant}`,
            kind: 'UNIT_AVATAR_JUMP',
            fromUnitLabel: 'Unit 1: Start',
            fromEmoji: '🌿',
            toUnitLabel: 'Unit 2: Ridge',
            toEmoji: '⛰️',
            worldNumber: WORLD_SPECS[1].number,
            pathTheme: WORLD_SPECS[1].pathTheme,
            unitVariant: variant,
            accentColorHex: '#0F8B58',
            onCommit: () => undefined,
          },
          avatarRecipe: base.profile.avatarRecipe,
          xp: 120,
          onFinish: () => undefined,
        })
      );
      expect(html).toContain(expectedMarker[variant]);
      expect(html).toContain('<img');
      expect(html).not.toContain('NaN');
    }

    // Verify zero CSS animation collisions & instant portal mounting
    const trSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TransitionOverlay.tsx'), 'utf8');
    expect(trSrc).toContain('createPortal(node, document.body)');
    expect(trSrc).toContain('z-[9999]');
    expect(trSrc).toContain('style={{ zIndex: 9999 }}');
    expect(trSrc).not.toContain('${vortexClass} animate-kq-cloud-depth');
    expect(trSrc).not.toContain('kq-crest-showcase animate-kq-planet-pop');

    const appFile = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(appFile).not.toContain('if (reducedMotion) {\n      commit();');

    const worldSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/screens/WorldMapScreen.tsx'), 'utf8');
    expect(worldSrc).not.toContain('questionCount13Plus} Qs');

    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(css).toContain('6% {\n    opacity: 1;\n  }');
    expect(css).toContain(':not([data-transition-kind])');

    // Never picks the same adventure twice in a row
    let prev = pickRandomUnitTransition(() => 0.1);
    for (let i = 0; i < 12; i++) {
      const next = pickRandomUnitTransition(() => (i % 4) / 4);
      expect(next).not.toBe(prev);
      prev = next;
    }
  });

  it('defines gliding tab indicator, icon spring pop, and label settle micro-transitions', () => {
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(css).toContain('.kq-tab-glide');
    expect(css).toContain('.kq-tab-icon-pop');
    expect(css).toContain('.kq-tab-label-settle');

    const appFile = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(appFile).toContain('kq-tab-glide');
    expect(appFile).toContain('kq-tab-icon-pop');
  });

  it('supports universal low-literacy accessibility with 15-language voice read-aloud and plain cues', () => {
    const langs: AppLanguage[] = [
      'en', 'zh', 'hi', 'es', 'ar', 'fr', 'bn', 'pt', 'id', 'ur', 'mr', 'te', 'ta', 'gu', 'kn',
    ];
    for (const l of langs) {
      expect(SPEECH_LOCALE_BY_LANGUAGE[l]).toMatch(/^[a-z]{2}-[A-Z]{2}$/);
    }
    expect(sanitizeForSpeech('✨ Hello · World 🧠')).toBe('Hello , World');

    const speakHtml = renderToStaticMarkup(
      React.createElement(SpeakButton, { text: 'Tap the star', language: 'hi' })
    );
    expect(speakHtml).toContain('aria-label="Read aloud"');
    expect(speakHtml).not.toContain('Listen');
    expect(speakHtml).toContain('aria-pressed="false"');

    const base = makeBaseState();
    const worldHtml = renderToStaticMarkup(
      React.createElement(WorldMapScreen, {
        nickname: base.profile.nickname,
        language: 'en',
        themeMode: 'LIGHT',
        streak: base.streak,
        gameProgress: base.gameProgress,
        resources: base.resources,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        doubleXpActive: false,
        dueReviewCount: 0,
        onSelectChapterUnit: () => undefined,
        onStartTask: () => undefined,
        onStartDailyChallenge: () => undefined,
        onStartDailySpecial: () => undefined,
        onStart3DMindLab: () => undefined,
        onStartMistakeReview: () => undefined,
        onBuyPowerUp: () => undefined,
        onTogglePinWidget: () => undefined,
      })
    );
    expect(worldHtml).toContain('Stage map guide');
    expect(worldHtml).toContain('Tap to play');
    expect(worldHtml).not.toContain('Listen');

    const meHtml = renderToStaticMarkup(
      React.createElement(MeScreen, {
        profile: { ...base.profile, voiceGuideEnabled: true },
        themeMode: 'LIGHT',
        streak: base.streak,
        resources: base.resources,
        inviteRewards: base.inviteRewards,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        chapterTitle: 'Bright Schoolhouse',
        onUpdateProfile: () => undefined,
        onToggleTheme: () => undefined,
        onResetAll: () => undefined,
      })
    );
    expect(meHtml).toContain('Read Aloud');
    expect(meHtml).not.toContain('Small');
    expect(meHtml).toContain('Normal');
    expect(meHtml).toContain('Large');
    expect(meHtml).not.toContain('Browse all →');
    expect(meHtml).toContain('Edit Avatar');

    expect(BRANDED_3D_FRAMES).toHaveLength(6);
    expect(new Set(BRANDED_3D_FRAMES.map((f) => f.id)).size).toBe(6);
    expect(new Set(BRANDED_3D_FRAMES.map((f) => f.persona)).size).toBe(6);
    const builderHtml = renderToStaticMarkup(
      React.createElement(AvatarBuilderModal, {
        initialRecipe: base.profile.avatarRecipe,
        xp: base.streak.xp,
        onSave: () => undefined,
        onClose: () => undefined,
      })
    );
    expect(builderHtml).toContain('Branded Outer Frame');
    for (const frame of BRANDED_3D_FRAMES) {
      expect(builderHtml).toContain(frame.label);
      expect(builderHtml).toContain(frame.persona);
    }
  });

  it('enforces safe-area spacing across devices, 3D unit tags, sequential locks, direct Start button, and child-safe Home feed ad gating', () => {
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(css).toContain('--kq-safe-top');
    expect(css).toContain('.kq-safe-top');
    expect(css).toContain('.kq-safe-bottom');

    const capConfig = fs.readFileSync(path.resolve(process.cwd(), 'capacitor.config.json'), 'utf8');
    expect(capConfig).toContain('"overlaysWebView": false');

    for (const rel of ['src/App.tsx', 'src/screens/SessionScreen.tsx', 'src/screens/OnboardingFlow.tsx']) {
      const content = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
      expect(content).toContain('kq-safe-top');
    }

    const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(indexHtml).not.toContain('black-translucent');

    const badgeHtml = renderToStaticMarkup(
      React.createElement(Unit3DBadge, { unitNumber: 1, theme: 'school', size: 36, active: true })
    );
    expect(badgeHtml).toContain('<svg');
    expect(badgeHtml).not.toContain('NaN');

    const tagHtml = renderToStaticMarkup(
      React.createElement(Unit3DTag, { unitNumber: 2, label: 'Unit 2', theme: 'school', locked: true })
    );
    expect(tagHtml).toContain('Unit 2');
    expect(tagHtml).toContain('Locked');

    const worldSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/screens/WorldMapScreen.tsx'), 'utf8');
    expect(worldSrc).toContain('home_feed');
    expect(worldSrc).toContain('isChildSafe={isChildSafe}');
    expect(worldSrc).toContain('isChapterUnlocked');
    expect(worldSrc).toContain('isUnitUnlocked');
    expect(worldSrc).toContain('Unit3DTag');
    expect(worldSrc).toContain('handleDirectStart');
    expect(worldSrc).toContain('ui.watchBonusAd');
    expect(getUiStrings('en').watchBonusAd).toBe('Watch 5s Ad · +10 Bonus Sparks');

    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(appSrc).toContain('setPreviewTarget({ chapterId: targetChapterId, unitIndex: safeDestUnitIdx })');

    const base = makeBaseState();
    const previewHtml = renderToStaticMarkup(
      React.createElement(WorldMapScreen, {
        nickname: base.profile.nickname,
        language: 'en',
        themeMode: 'LIGHT',
        streak: base.streak,
        gameProgress: base.gameProgress,
        previewTarget: { chapterId: CHAPTERS[1].spec.id, unitIndex: 0 },
        resources: base.resources,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        doubleXpActive: false,
        dueReviewCount: 0,
        dailyWorkoutDoneToday: true,
        rewardedAdsRemaining: 3,
        isChildSafe: true,
        onWatchAdForSparks: async () => true,
        onStartDailyWorkout: () => undefined,
        onSelectChapterUnit: () => undefined,
        onStartTask: () => undefined,
        onStartDailySpecial: () => undefined,
        onStartDailyChallenge: () => undefined,
        onStart3DMindLab: () => undefined,
        onStartMistakeReview: () => undefined,
        onBuyPowerUp: () => undefined,
        onTogglePinWidget: () => undefined,
      })
    );
    expect(previewHtml).toContain('Showcase');
    expect(previewHtml).toContain('Locked');
    expect(previewHtml).toContain('Start');
    expect(previewHtml).toContain('W1 U1');
    expect(previewHtml).not.toContain('Watch 5s Ad · +10 Bonus Sparks');
    expect(previewHtml).not.toContain('Sponsored');
    expect(previewHtml).not.toMatch(/\b(2D|3D)\b/);

    const adultHomeHtml = renderToStaticMarkup(
      React.createElement(WorldMapScreen, {
        nickname: base.profile.nickname,
        language: 'en',
        themeMode: 'LIGHT',
        streak: base.streak,
        gameProgress: base.gameProgress,
        previewTarget: null,
        resources: base.resources,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        doubleXpActive: false,
        dueReviewCount: 0,
        dailyWorkoutDoneToday: true,
        rewardedAdsRemaining: 3,
        isChildSafe: false,
        onWatchAdForSparks: async () => true,
        onStartDailyWorkout: () => undefined,
        onSelectChapterUnit: () => undefined,
        onStartTask: () => undefined,
        onStartDailySpecial: () => undefined,
        onStartDailyChallenge: () => undefined,
        onStart3DMindLab: () => undefined,
        onStartMistakeReview: () => undefined,
        onBuyPowerUp: () => undefined,
        onTogglePinWidget: () => undefined,
      })
    );
    expect(adultHomeHtml).toContain('Watch 5s Ad · +10 Bonus Sparks');
    expect(adultHomeHtml).toContain('data-ad-placement="home_feed"');

    const adCfgSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/ads/adConfig.ts'), 'utf8');
    expect(adCfgSrc).toContain('VITE_AD_REWARDED_MAX_PER_DAY');
    expect(adCfgSrc).toContain('VITE_AD_INTERSTITIAL_COOLDOWN_SEC');

    const meHtml = renderToStaticMarkup(
      React.createElement(MeScreen, {
        profile: { ...base.profile, age: 25, ageMode: 'adult' },
        themeMode: 'LIGHT',
        streak: base.streak,
        resources: base.resources,
        inviteRewards: base.inviteRewards,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        chapterTitle: 'Bright Schoolhouse',
        adConsent: 'personalized',
        onChangeAdConsent: () => undefined,
        onPreviewRewardedAd: () => undefined,
        onPreviewInterstitialAd: () => undefined,
        onUpdateProfile: () => undefined,
        onToggleTheme: () => undefined,
        onResetAll: () => undefined,
      })
    );
    expect(meHtml).toContain('Preview Ads');
    expect(meHtml).toContain('· Test');
    expect(meHtml).not.toMatch(/\b(2D|3D)\b/);

    const readme = fs.readFileSync(path.resolve(process.cwd(), 'README.md'), 'utf8');
    expect(readme).toContain('Monetization & Ad Revenue Guide');
    expect(readme).toContain('VITE_ADMOB_REWARDED_UNIT_ID');
    expect(readme).toContain('Building the Latest Android APK');

    const viteCfg = fs.readFileSync(path.resolve(process.cwd(), 'vite.config.ts'), 'utf8');
    expect(viteCfg).toContain('isCapacitorBuild');
    expect(viteCfg).toContain('cleanupOutdatedCaches: true');

    const wf = fs.readFileSync(
      path.resolve(process.cwd(), '.github/workflows/build-android-apk.yml'),
      'utf8'
    );
    expect(wf).not.toContain('npm ci');
    expect(wf).not.toContain("cache: 'npm'");
    expect(wf).toContain('build:apk-web');
    expect(wf).toContain('KnowIQ-latest-debug.apk');

    expect(fs.existsSync(path.resolve(process.cwd(), 'scripts/build-apk.sh'))).toBe(true);
    expect(fs.existsSync(path.resolve(process.cwd(), 'scripts/build-apk.bat'))).toBe(true);
  });

  it('renders all 4 unit transitions full-screen and validates daily streak reminders + comeback bonus', () => {
    const base = makeBaseState();

    // All 4 unit adventure variants render edge-to-edge full-screen (no boxed max-w-lg card wrapper)
    for (const variant of ['river', 'mountain', 'rope', 'sprint'] as const) {
      const html = renderToStaticMarkup(
        React.createElement(TransitionOverlay, {
          transition: {
            id: `tr_unit_${variant}`,
            kind: 'UNIT_AVATAR_JUMP',
            unitVariant: variant,
            fromUnitLabel: 'Unit 1: Desk Warm-Up',
            fromEmoji: '✏️',
            toUnitLabel: 'Unit 2: Pattern Board',
            toEmoji: '📐',
            accentColorHex: '#5C11ED',
            onCommit: () => undefined,
          },
          avatarRecipe: base.profile.avatarRecipe,
          xp: 120,
          onFinish: () => undefined,
        })
      );
      expect(html).toContain('kq-overlay-soft-fade-unit');
      expect(html).toContain('h-[100dvh]');
      expect(html).toContain('kq-safe-top-pad');
      expect(html).toContain('kq-modal-panel');
      expect(html).toContain('Unit 2: Pattern Board');
      expect(html).not.toContain('bg-slate-950/65 p-4');
      expect(html).not.toContain('h-64 sm:h-72');
    }

    // Notification helper contracts
    expect(REMINDER_HOUR_OPTIONS.map((o) => o.label)).toEqual(['9 AM', '3 PM', '7 PM', '9 PM']);
    expect(getDaysSinceLastPlay('2026-12-19', new Date(2026, 11, 21, 12, 0))).toBe(2);
    expect(getDaysSinceLastPlay('2026-12-20', new Date(2026, 11, 21, 12, 0))).toBe(1);
    expect(
      shouldShowComebackBonus({
        lastActiveDateKey: '2026-12-19',
        todayTasksCompleted: 0,
        totalGamesPlayed: 3,
        claimedDateKey: null,
        now: new Date(2026, 11, 21, 12, 0),
      })
    ).toBe(true);
    expect(
      shouldShowComebackBonus({
        lastActiveDateKey: '2026-12-19',
        todayTasksCompleted: 0,
        totalGamesPlayed: 3,
        claimedDateKey: '2026-12-21',
        now: new Date(2026, 11, 21, 12, 0),
      })
    ).toBe(false);
    expect(
      shouldShowComebackBonus({
        lastActiveDateKey: '2026-12-20',
        todayTasksCompleted: 0,
        totalGamesPlayed: 3,
        claimedDateKey: null,
        now: new Date(2026, 11, 21, 12, 0),
      })
    ).toBe(false);
    expect(
      shouldShowEveningReminderBanner({
        enabled: true,
        reminderHour: 19,
        todayTasksCompleted: 0,
        now: new Date(2026, 11, 21, 17, 30),
      })
    ).toBe(true);
    expect(
      shouldShowEveningReminderBanner({
        enabled: true,
        reminderHour: 19,
        todayTasksCompleted: 1,
        now: new Date(2026, 11, 21, 20, 0),
      })
    ).toBe(false);

    // ComebackBonusModal renders celebratory zero-shaming gift UI
    const comebackHtml = renderToStaticMarkup(
      React.createElement(ComebackBonusModal, {
        daysAway: 3,
        currentStreak: 4,
        canGrantFreeze: true,
        onClaim: () => undefined,
        onClose: () => undefined,
      })
    );
    expect(comebackHtml).toContain('Welcome back after 3 days!');
    expect(comebackHtml).toContain('+15 Sparks');
    expect(comebackHtml).toContain('+1 Freeze');
    expect(comebackHtml).toContain('Claim &amp; Start');

    // MeScreen exposes reminder time chips & Test Reminder button
    const meReminderHtml = renderToStaticMarkup(
      React.createElement(MeScreen, {
        profile: { ...base.profile, streakRemindersEnabled: true, reminderHour: 19 },
        themeMode: 'LIGHT',
        streak: base.streak,
        resources: base.resources,
        inviteRewards: base.inviteRewards,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        chapterTitle: 'Bright Schoolhouse',
        onSendTestReminder: async () => 'sent' as const,
        onUpdateProfile: () => undefined,
        onToggleTheme: () => undefined,
        onResetAll: () => undefined,
      })
    );
    expect(meReminderHtml).toContain('Reminder Time');
    expect(meReminderHtml).toContain('9 AM');
    expect(meReminderHtml).toContain('7 PM');
    expect(meReminderHtml).toContain('Test Reminder');
    expect(meReminderHtml).not.toMatch(/\b(2D|3D)\b/);
  });

  it('tracks streak milestones, celebrates with viral share (COPPA-safe), and renders next milestone bar', () => {
    const base = makeBaseState();

    expect(STREAK_MILESTONES.map((m) => m.days)).toEqual([3, 7, 14, 30, 50, 100, 365]);
    const day7 = findNewlyCrossedMilestone(6, 7, []);
    expect(day7?.title).toBe('Week Warrior');
    expect(day7?.grantsFreeze).toBe(true);
    expect(findNewlyCrossedMilestone(6, 7, [7])).toBeNull();
    expect(findNewlyCrossedMilestone(4, 5, [])).toBeNull();

    const nextFrom4 = getNextStreakMilestone(4);
    expect(nextFrom4?.milestone.days).toBe(7);
    expect(nextFrom4?.daysRemaining).toBe(3);
    expect(nextFrom4?.progressPct).toBe(25);
    expect(getNextStreakMilestone(365)).toBeNull();

    const shareText = buildMilestoneShareText(day7!, 'ABC123', 112);
    expect(shareText).toContain('7-day brain streak');
    expect(shareText).toContain('ABC123');
    expect(shareText).toContain('112');

    // Adult 13+ sees WhatsApp & Share buttons
    const adultModalHtml = renderToStaticMarkup(
      React.createElement(StreakMilestoneModal, {
        milestone: day7!,
        freezeGranted: true,
        inviteCode: 'ABC123',
        skillIndex: 112,
        isChildSafe: false,
        onClose: () => undefined,
      })
    );
    expect(adultModalHtml).toContain('Week Warrior');
    expect(adultModalHtml).toContain('+35 Sparks');
    expect(adultModalHtml).toContain('+1 Freeze');
    expect(adultModalHtml).toContain('WhatsApp');
    expect(adultModalHtml).toContain('Keep Going');

    // Under-13 Child Safe Mode hides external WhatsApp link
    const childModalHtml = renderToStaticMarkup(
      React.createElement(StreakMilestoneModal, {
        milestone: day7!,
        freezeGranted: false,
        inviteCode: 'KID123',
        isChildSafe: true,
        onClose: () => undefined,
      })
    );
    expect(childModalHtml).not.toContain('wa.me');
    expect(childModalHtml).toContain('Copy My Milestone');

    // WorldMapScreen displays the next milestone bar in Streak tab
    const homeHtml = renderToStaticMarkup(
      React.createElement(WorldMapScreen, {
        nickname: base.profile.nickname,
        language: 'en',
        themeMode: 'LIGHT',
        streak: { ...base.streak, currentStreak: 4 },
        gameProgress: base.gameProgress,
        resources: base.resources,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        doubleXpActive: false,
        dueReviewCount: 0,
        onSelectChapterUnit: () => undefined,
        onStartTask: () => undefined,
        onStartDailyChallenge: () => undefined,
        onStartDailySpecial: () => undefined,
        onStartMistakeReview: () => undefined,
        onBuyPowerUp: () => undefined,
        onTogglePinWidget: () => undefined,
      })
    );
    expect(homeHtml).toContain('3d');
    expect(homeHtml).toContain('aria-label="Daily Hub"');
    expect(homeHtml).not.toMatch(/\b(2D|3D)\b/);
  });

  it('delivers 2-step onboarding, calmer Home layout, 15-language UI strings, and COPPA-safe viral share loop', () => {
    const base = makeBaseState();

    // All 15 languages return non-empty core UI strings
    const allLangs: AppLanguage[] = [
      'en', 'zh', 'hi', 'es', 'ar', 'fr', 'bn', 'pt', 'id', 'ur', 'mr', 'te', 'ta', 'gu', 'kn',
    ];
    for (const lang of allLangs) {
      const ui = getUiStrings(lang);
      expect(ui.getStartedFast.length).toBeGreaterThan(0);
      expect(ui.todayWorkoutTitle.length).toBeGreaterThan(0);
      expect(ui.morePracticeTitle.length).toBeGreaterThan(0);
      expect(ui.challengeFriend.length).toBeGreaterThan(0);
      expect(ui.inviteShareBody).toContain('{CODE}');
    }

    // Viral share loop helpers
    expect(buildInviteUrl('ab12cd')).toContain('/invite/AB12CD');
    expect(buildInviteShareText('es', 'ab12cd')).toContain('AB12CD');
    expect(buildChallengeShareText('en', 88, 'xyz999')).toContain('88%');
    expect(buildWhatsAppShareUrl('hello world')).toBe('https://wa.me/?text=hello%20world');

    // Onboarding Welcome offers 2-step express CTA + optional 15s warm-up link
    const obEn = renderToStaticMarkup(
      React.createElement(OnboardingFlow, {
        profile: base.profile,
        onUpdateProfile: () => undefined,
        onApplyInviteCode: () => ({ ok: true, message: 'ok' }),
        onComplete: () => undefined,
      })
    );
    expect(obEn).toContain('Get Started');
    expect(obEn).toContain('Try a 15-second warm-up first');

    const obHi = renderToStaticMarkup(
      React.createElement(OnboardingFlow, {
        profile: { ...base.profile, language: 'hi' },
        onUpdateProfile: () => undefined,
        onApplyInviteCode: () => ({ ok: true, message: 'ok' }),
        onComplete: () => undefined,
      })
    );
    expect(obHi).toContain('शुरू करें');

    // Calmer Home consolidates Spatial Lab + 12-Domain Assessment under More Practice & Benchmark
    const homeEs = renderToStaticMarkup(
      React.createElement(WorldMapScreen, {
        nickname: base.profile.nickname,
        language: 'es',
        themeMode: 'LIGHT',
        streak: base.streak,
        gameProgress: base.gameProgress,
        resources: base.resources,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        doubleXpActive: false,
        dueReviewCount: 0,
        onStartDailyWorkout: () => undefined,
        onStart3DMindLab: () => undefined,
        onStartAssessment: () => undefined,
        onStartDailyMindOpener: () => undefined,
        onSelectChapterUnit: () => undefined,
        onStartTask: () => undefined,
        onStartDailyChallenge: () => undefined,
        onStartDailySpecial: () => undefined,
        onStartMistakeReview: () => undefined,
        onBuyPowerUp: () => undefined,
        onTogglePinWidget: () => undefined,
      })
    );
    expect(homeEs).toContain('Entreno de 3 min de hoy');
    expect(homeEs).not.toContain('Más práctica y prueba');
    const practiceSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/screens/PracticeScreen.tsx'), 'utf8');
    expect(practiceSrc).toContain('ui.morePracticeTitle');
    expect(practiceSrc).toContain('ui.spatialLabTitle');
    expect(practiceSrc).toContain('ui.assessmentTitle');

    // FriendsScreen shows localized WhatsApp invite for 13+ and hides it for Under-13
    const friendsAdult = renderToStaticMarkup(
      React.createElement(FriendsScreen, {
        profile: { ...base.profile, age: 25, ageMode: 'adult', language: 'es' },
        weeklyXp: 45,
        totalXp: 185,
        streakDays: 4,
        leagueTier: 1,
        iqIndex: 108,
        knowledgeLevel: 18,
        tasksCompleted: 12,
        calibrationLabel: 'Baseline',
        topSkill: 'Fluid',
        percentileLabel: 'Top 35%',
        chapterTitle: 'Bright Schoolhouse',
        inviteRewards: base.inviteRewards,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        onSimulateFriendJoin: () => undefined,
        onStartCompetition: () => undefined,
        onReturnHome: () => undefined,
        initialTab: 'invite',
      })
    );
    expect(friendsAdult).toContain('Copiar código');
    expect(friendsAdult).toContain('wa.me');

    const friendsChild = renderToStaticMarkup(
      React.createElement(FriendsScreen, {
        profile: { ...base.profile, age: 9, ageMode: 'explorer', language: 'en' },
        weeklyXp: 45,
        totalXp: 185,
        streakDays: 4,
        leagueTier: 1,
        iqIndex: 108,
        knowledgeLevel: 18,
        tasksCompleted: 12,
        calibrationLabel: 'Baseline',
        topSkill: 'Fluid',
        percentileLabel: 'Top 35%',
        chapterTitle: 'Bright Schoolhouse',
        inviteRewards: base.inviteRewards,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        onSimulateFriendJoin: () => undefined,
        onStartCompetition: () => undefined,
        onReturnHome: () => undefined,
      })
    );
    expect(friendsChild).not.toContain('wa.me');
  });

  it('3-tier share bridge builds all social URLs, renders ShareAnywhereModal safely, and makes invite code clickable', async () => {
    const shareUrl = 'https://knowiq.app/invite/ABC123';
    const msg = 'Join KnowIQ with code ABC123';
    expect(buildWhatsAppShareUrl(msg)).toContain('wa.me/?text=');
    expect(buildTelegramShareUrl(msg, shareUrl)).toContain('t.me/share/url');
    expect(buildXShareUrl(msg, shareUrl)).toContain('twitter.com/intent/tweet');
    expect(buildFacebookShareUrl(shareUrl, msg)).toContain('facebook.com/sharer/sharer.php');
    expect(buildSmsShareUrl(msg)).toContain('sms:?body=');
    expect(buildEmailShareUrl('KnowIQ', msg)).toContain('mailto:?subject=');

    // Child-safe mode strictly falls back without invoking native/web external share
    const childResult = await triggerThreeTierShare({
      title: 'KnowIQ',
      text: msg,
      url: shareUrl,
      isChildSafe: true,
    });
    expect(childResult).toBe('fallback');

    const adultDrawer = renderToStaticMarkup(
      React.createElement(ShareAnywhereModal, {
        payload: {
          title: 'Join KnowIQ',
          text: msg,
          url: shareUrl,
          inviteCode: 'ABC123',
          isChildSafe: false,
        },
        onClose: () => undefined,
      })
    );
    expect(adultDrawer).toContain('WhatsApp');
    expect(adultDrawer).toContain('Telegram');
    expect(adultDrawer).toContain('X / Twitter');
    expect(adultDrawer).toContain('Facebook');
    expect(adultDrawer).toContain('SMS / Text');
    expect(adultDrawer).toContain('Email');
    expect(adultDrawer).toContain('ABC123');

    const childDrawer = renderToStaticMarkup(
      React.createElement(ShareAnywhereModal, {
        payload: {
          title: 'KnowIQ Milestone',
          text: msg,
          url: shareUrl,
          inviteCode: 'ABC123',
          isChildSafe: true,
        },
        onClose: () => undefined,
      })
    );
    expect(childDrawer).not.toContain('wa.me');
    expect(childDrawer).not.toContain('t.me/share');
    expect(childDrawer).not.toContain('facebook.com/sharer');

    const base = makeBaseState();
    const friendsHtml = renderToStaticMarkup(
      React.createElement(FriendsScreen, {
        profile: { ...base.profile, age: 25, ageMode: 'adult', language: 'en' },
        weeklyXp: 45,
        totalXp: 185,
        streakDays: 4,
        leagueTier: 1,
        iqIndex: 108,
        knowledgeLevel: 18,
        tasksCompleted: 12,
        calibrationLabel: 'Baseline',
        topSkill: 'Fluid',
        percentileLabel: 'Top 35%',
        chapterTitle: 'Bright Schoolhouse',
        inviteRewards: base.inviteRewards,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        onSimulateFriendJoin: () => undefined,
        onStartCompetition: () => undefined,
        onReturnHome: () => undefined,
        initialTab: 'invite',
      })
    );
    expect(friendsHtml).toContain('Tap code to share anywhere');
    expect(friendsHtml).toContain(`aria-label="Share referral code ${base.profile.inviteCode}"`);
  });

  it('simplifies prompts and renders quiet Secondary English helper for non-English languages', () => {
    expect(simplifyEnglishPhrase('Quick Arithmetic: Compute 12 + 8 − 5 = ?')).toBe(
      'Solve: 12 + 8 − 5 = ?'
    );
    expect(
      simplifyEnglishPhrase('Which tile shows the exact shape rotated 90° clockwise (not flipped)?')
    ).toBe('Which tile shows the exact shape rotated 90° clockwise?');

    const base3d = build3DMindLabQuestions(202612, 2, 'hi')[0];
    const hiCopy = resolveQuestionDisplayCopy(base3d, 'hi', true);
    expect(hiCopy.primaryStem).toContain('ब्लॉक');
    expect(hiCopy.secondaryEnglishStem).toBeTruthy();

    const enCopy = resolveQuestionDisplayCopy(base3d, 'en', true);
    expect(enCopy.secondaryEnglishStem).toBeNull();

    const hiHidden = resolveQuestionDisplayCopy(base3d, 'hi', false);
    expect(hiHidden.secondaryEnglishStem).toBeNull();

    // Verify all 14 non-English languages receive short native prompts for interactive/3D puzzles
    const nonEnLangs: AppLanguage[] = [
      'zh', 'hi', 'es', 'ar', 'fr', 'bn', 'pt', 'id', 'ur', 'mr', 'te', 'ta', 'gu', 'kn',
    ];
    for (const lang of nonEnLangs) {
      const copy = resolveQuestionDisplayCopy(base3d, lang, true);
      expect(copy.primaryStem).not.toBe(base3d.stem);
      expect(copy.secondaryEnglishStem).toBeTruthy();
    }

    const base = makeBaseState();
    const sessionHtml = renderToStaticMarkup(
      React.createElement(SessionScreen, {
        config: {
          mode: 'QUICK',
          title: 'Quick Practice',
          questions: [base3d],
          beatLabels: ['Block Count'],
        },
        language: 'hi',
        nickname: 'Aarav',
        avatarRecipe: base.profile.avatarRecipe,
        streakDays: 3,
        inviteCode: base.profile.inviteCode,
        showSecondaryEnglish: true,
        resources: base.resources,
        unlimitedHintsActive: false,
        unlimitedHeartsActive: false,
        doubleXpActive: false,
        onConsumeHint: () => true,
        onConsumeHeart: () => undefined,
        onFinish: () => undefined,
        onExit: () => undefined,
      })
    );
    expect(sessionHtml).toContain('lang="en"');
    expect(sessionHtml).toContain('EN');
    expect(sessionHtml).toContain('ब्लॉक');
  });

  it('applies unified Calm-Focus 60-30-10 color system tokens across CSS, HTML, and SessionScreen', () => {
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(css).toContain('--kq-bg: #FAF9F7;');
    expect(css).toContain('--kq-surface: #FFFFFF;');
    expect(css).toContain('--kq-bg: #0D0E12;');
    expect(css).toContain('--kq-accent: #5B3CF5;');
    expect(css).toContain('--kq-teal: #0D9488;');
    expect(css).toContain('--kq-amber: #D97706;');
    expect(css).toContain('--kq-coral: #E11D48;');
    expect(css).toContain('.kq-feedback-correct');
    expect(css).toContain('.kq-feedback-error');

    const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('content="#5B3CF5"');
    expect(html).toContain('#0B0E17');

    const sessionSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/screens/SessionScreen.tsx'),
      'utf8'
    );
    expect(sessionSrc).toContain('kq-feedback-correct');
    expect(sessionSrc).toContain('kq-feedback-error');
  });

  it('unifies share flows via useUnifiedShare and localizes invited, Active, and quiz titles across 15 languages', () => {
    const shareFiles = [
      'src/components/StreakMilestoneModal.tsx',
      'src/components/ShareStoryModal.tsx',
      'src/screens/FriendsScreen.tsx',
      'src/screens/MeScreen.tsx',
      'src/screens/SessionScreen.tsx',
    ];
    for (const rel of shareFiles) {
      const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
      expect(src, `${rel} should use useUnifiedShare`).toContain('useUnifiedShare');
      expect(src, `${rel} should not directly call navigator.share`).not.toContain('navigator.share');
      expect(src, `${rel} should not directly call triggerThreeTierShare`).not.toContain('triggerThreeTierShare');
    }

    const meSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/screens/MeScreen.tsx'), 'utf8');
    expect(meSrc).not.toContain(' invited\n');
    expect(meSrc).toContain('ui.invitedCountLabel');
    expect(meSrc).toContain('ui.cloudSyncActiveTitle');

    const worldSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/screens/WorldMapScreen.tsx'), 'utf8');
    expect(worldSrc).toContain('{copy.activeLabel}:');
    expect(worldSrc).toContain('kq-next-stage-glow');
    const practiceScreenSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/screens/PracticeScreen.tsx'), 'utf8');
    expect(practiceScreenSrc).toContain('ui.playDailyPuzzleBtn');
    expect(practiceScreenSrc).toContain('ui.spatialLabTitle');
    expect(practiceScreenSrc).toContain('ui.assessmentTitle');

    const storySrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/ShareStoryModal.tsx'), 'utf8');
    expect(storySrc).not.toContain('const PLATFORMS');
    expect(storySrc).toContain('buildShareChannels');
    expect(storySrc).toContain('ShareAnywhereModal');

    // Every non-English language translates key cleaned-up labels
    const langs: AppLanguage[] = ['zh', 'hi', 'es', 'ar', 'fr', 'bn', 'pt', 'id', 'ur', 'mr', 'te', 'ta', 'gu', 'kn'];
    for (const lang of langs) {
      const ui = getUiStrings(lang);
      expect(ui.invitedCountLabel, `${lang} invitedCountLabel`).not.toBe('{N} invited');
      expect(ui.playDailyPuzzleBtn, `${lang} playDailyPuzzleBtn`).not.toBe('Play Daily Puzzle');
      expect(ui.spatialLabTitle, `${lang} spatialLabTitle`).not.toBe('Spatial Explorer Lab');
      expect(ui.assessmentTitle, `${lang} assessmentTitle`).not.toBe('12-Domain Assessment');
      expect(ui.safeModeActiveTitle, `${lang} safeModeActiveTitle`).not.toBe('Safe Explorer Mode Active');
    }
  });

  it('keeps only the top-bar stem-only Listen icon inside SessionScreen', () => {
    const sessionSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/screens/SessionScreen.tsx'),
      'utf8'
    );
    expect(sessionSrc).not.toContain('SpeakButton');
    expect(sessionSrc).toContain('handleToggleListenQuestion');
    expect(sessionSrc).toContain('Stop reading question');
    expect(sessionSrc).toContain('Read question aloud');

    const speakCalls = [...sessionSrc.matchAll(/speakText\(([^,]+),/g)].map((m) => m[1].trim());
    expect(speakCalls.length).toBeGreaterThanOrEqual(1);
    for (const arg of speakCalls) {
      expect(arg).toBe('question.stem');
    }
  });

  it('enforces <=9 words per prompt, <=6 words per MCQ option, 3/4/5 option scaling, and >=70% puzzle floor', () => {
    const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
    const isCorePuzzle = (q: { type: string; area: string }) =>
      (q.type !== 'MULTIPLE_CHOICE' && q.type !== 'ODD_ONE_OUT' && q.type !== 'SENTENCE_BUILD') ||
      ['quantitative', 'visual_spatial', 'fluid'].includes(q.area);

    const checkPromptAndOptions = (
      label: string,
      q: { id?: string; type: string; stem: string; options?: string[] }
    ) => {
      expect(countWords(q.stem), `${label}/${q.id} stem too long: "${q.stem}"`).toBeLessThanOrEqual(9);
      if (q.type === 'MULTIPLE_CHOICE' || q.type === 'ODD_ONE_OUT') {
        for (const opt of q.options ?? []) {
          expect(countWords(opt), `${label}/${q.id} option too long: "${opt}"`).toBeLessThanOrEqual(6);
        }
      }
    };

    WRITTEN_ITEMS.forEach((q) => checkPromptAndOptions('WRITTEN', q));
    KIDS_ITEMS.forEach((q) => checkPromptAndOptions('KIDS', q));
    HINDI_ITEMS.forEach((q) => checkPromptAndOptions('HINDI', q));
    for (const theme of Object.values(WORLD_PUZZLE_THEMES)) {
      theme.mindOpeners.forEach((m) =>
        checkPromptAndOptions(`THEME_${theme.worldId}`, { ...m, type: 'MULTIPLE_CHOICE' })
      );
    }

    for (const area of COGNITIVE_AREAS) {
      for (let d = 1; d <= 5; d++) {
        const q = generateForArea(area.id, 2100 + d * 73, d, 'en');
        if (q) checkPromptAndOptions(`GEN_${area.id}_L${d}`, q);
      }
    }

    build3DMindLabQuestions(42, 3, 'en').forEach((q) => checkPromptAndOptions('3D_LAB', q));

    // Progressive option counts: 3 (easy/kids), 4 (normal), 5 (hard/boss/mystery)
    expect(resolveTargetMcqOptionCount({ difficultyLevel: 1, ageMode: 'tiny' })).toBe(3);
    expect(resolveTargetMcqOptionCount({ difficultyLevel: 2, ageMode: 'adult' })).toBe(3);
    expect(resolveTargetMcqOptionCount({ difficultyLevel: 3, ageMode: 'adult' })).toBe(4);
    expect(resolveTargetMcqOptionCount({ difficultyLevel: 4, ageMode: 'adult' })).toBe(4);
    expect(resolveTargetMcqOptionCount({ difficultyLevel: 5, ageMode: 'adult' })).toBe(5);
    expect(resolveTargetMcqOptionCount({ difficultyLevel: 3, ageMode: 'adult', taskType: 'BOSS' })).toBe(5);
    expect(resolveTargetMcqOptionCount({ difficultyLevel: 3, ageMode: 'adult', taskType: 'MYSTERY' })).toBe(5);

    const sampleClock = {
      ...WRITTEN_ITEMS[0],
      type: 'MULTIPLE_CHOICE' as const,
      visualPayload: undefined,
      optionVisualCells: undefined,
      stem: 'Clock reads 3:15. Mirror time?',
      options: ['8:45', '9:15', '3:45', '9:45'],
      correctIndex: 0,
    };
    const kidsClock = fitMcqOptionCount(sampleClock, 3, 11);
    expect(kidsClock.options).toHaveLength(3);
    expect(kidsClock.options[kidsClock.correctIndex]).toBe('8:45');
    const normalClock = fitMcqOptionCount(sampleClock, 4, 11);
    expect(normalClock.options).toHaveLength(4);
    expect(normalClock.options[normalClock.correctIndex]).toBe('8:45');
    const bossClock = fitMcqOptionCount(sampleClock, 5, 11);
    expect(bossClock.options).toHaveLength(5);
    expect(new Set(bossClock.options).size).toBe(5);
    expect(bossClock.options[bossClock.correctIndex]).toBe('8:45');

    // >=70% puzzle share across all 12 Worlds, Daily Puzzle, Assessment, and Daily Workout
    for (const wid of Object.keys(WORLD_PUZZLE_THEMES)) {
      const round = buildSessionQuestions({
        ageMode: 'adult',
        language: 'en',
        difficulty: 3,
        count: 10,
        seed: 300 + wid.charCodeAt(2),
        worldId: wid,
        unitTitle: wid,
      });
      round.questions.forEach((q) => checkPromptAndOptions(`WORLD_${wid}`, q));
      expect(round.questions.filter(isCorePuzzle).length / round.questions.length).toBeGreaterThanOrEqual(0.7);
    }

    const daily = buildGlobalDailyPuzzle('2026-12-23', 'en');
    daily.questions.forEach((q) => checkPromptAndOptions('DAILY', q));
    expect(daily.questions.filter(isCorePuzzle).length / daily.questions.length).toBeGreaterThanOrEqual(0.7);

    const assess = buildAssessmentQuestions({ seed: 99, language: 'en' });
    assess.questions.forEach((q) => checkPromptAndOptions('ASSESS', q));
    expect(assess.questions.filter(isCorePuzzle).length / assess.questions.length).toBeGreaterThanOrEqual(0.7);

    const base = makeBaseState();
    const workout = buildDailyWorkoutQuestions({
      ageMode: 'adult',
      language: 'en',
      seed: 123,
      areaProgress: base.areaProgress,
      weakestArea: 'logic',
      worldId: 'C01',
    });
    workout.questions.forEach((q) => checkPromptAndOptions('WORKOUT', q));
    expect(workout.questions.filter(isCorePuzzle).length / workout.questions.length).toBeGreaterThanOrEqual(0.7);
  });

  it('generates valid, culture-fair Domino, Number Matrix, Symbol Algebra, Chimp, Digit Span, Feature Match, and Cube Net IQ puzzles', () => {
    const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
    const validCubeTriples = new Set([
      '0,1,2', '0,2,3', '0,3,4', '0,4,1',
      '5,2,1', '5,3,2', '5,4,3', '5,1,4',
    ]);

    for (let lvl = 1; lvl <= 5; lvl++) {
      const seed = 4200 + lvl * 137;
      const optCount: 3 | 4 | 5 = lvl <= 2 ? 3 : lvl <= 4 ? 4 : 5;

      const domino = generateDominoSequence(seed, lvl, 'en', optCount);
      expect(domino.type).toBe('DOMINO_SEQUENCE');
      expect(countWords(domino.stem)).toBeLessThanOrEqual(9);
      expect(domino.options).toHaveLength(optCount);
      expect(domino.correctIndex).toBeGreaterThanOrEqual(0);
      expect(domino.correctIndex).toBeLessThan(optCount);

      const nGrid = generateNumberMatrix(seed + 1, lvl, 'en', 'grid', optCount);
      const nPyr = generateNumberMatrix(seed + 2, lvl, 'en', 'pyramid', optCount);
      const nOp = generateNumberMatrix(seed + 3, lvl, 'en', 'operator', optCount);
      for (const nm of [nGrid, nPyr, nOp]) {
        expect(nm.type).toBe('NUMBER_MATRIX');
        expect(countWords(nm.stem)).toBeLessThanOrEqual(9);
        expect(nm.options.length).toBeGreaterThanOrEqual(3);
        expect(nm.correctIndex).toBeLessThan(nm.options.length);
      }

      const symAlg = generateSymbolAlgebra(seed + 4, lvl, 'en', optCount);
      expect(symAlg.type).toBe('SYMBOL_ALGEBRA');
      expect(countWords(symAlg.stem)).toBeLessThanOrEqual(9);
      expect(symAlg.options).toHaveLength(optCount);
      expect(symAlg.correctIndex).toBeLessThan(optCount);

      const chimp = generateChimpTest(seed + 5, lvl, 'en');
      expect(chimp.type).toBe('CHIMP_TEST');
      expect(countWords(chimp.stem)).toBeLessThanOrEqual(9);
      if (chimp.visualPayload?.kind === 'ChimpTest') {
        expect(new Set(chimp.visualPayload.positions).size).toBe(chimp.visualPayload.positions.length);
        expect(chimp.openAnswer).toBe(chimp.visualPayload.positions.join(','));
      }

      const dSpan = generateDigitSpan(seed + 6, lvl, 'en');
      expect(dSpan.type).toBe('DIGIT_SPAN');
      expect(countWords(dSpan.stem)).toBeLessThanOrEqual(9);
      if (dSpan.visualPayload?.kind === 'DigitSpan') {
        const expected = dSpan.visualPayload.reverse
          ? [...dSpan.visualPayload.digits].reverse().join('')
          : dSpan.visualPayload.digits.join('');
        expect(dSpan.openAnswer).toBe(expected);
      }

      const fMatch = generateFeatureMatch(seed + 7, lvl, 'en');
      expect(fMatch.type).toBe('FEATURE_MATCH');
      expect(countWords(fMatch.stem)).toBeLessThanOrEqual(9);

      const cube = generateCubeNet(seed + 8, lvl, 'en', optCount);
      expect(cube.type).toBe('CUBE_NET');
      expect(countWords(cube.stem)).toBeLessThanOrEqual(9);
      if (cube.visualPayload?.kind === 'CubeNet') {
        cube.visualPayload.cubeOptions.forEach((triple, idx) => {
          const k = triple.join(',');
          if (idx === cube.correctIndex) {
            expect(validCubeTriples.has(k), `Expected valid answer triple ${k}`).toBe(true);
          } else {
            expect(validCubeTriples.has(k), `Expected invalid distractor triple ${k}`).toBe(false);
          }
        });
      }

      const twist = generatePureIqTwist(seed + 9, lvl, 'en', optCount);
      expect(countWords(twist.stem)).toBeLessThanOrEqual(9);
      expect(twist.generatorName).not.toBe('world_mind_opener');
    }

    // Unpredictable seed helper returns positive integers
    expect(createUnpredictableSeed()).toBeGreaterThan(0);

    // Normal sessions wipe old world_mind_opener trivia and include memory puzzles often (~82%, not rigidly 100%)
    let memoryRounds = 0;
    const totalTrials = 30;
    const typeSignatures = new Set<string>();
    for (let t = 0; t < totalTrials; t++) {
      const s = buildSessionQuestions({
        count: 8,
        seed: 9100 + t * 977,
        ageMode: 'adult',
        language: 'en',
        difficulty: 3,
        worldId: 'C05',
        deterministic: true,
      });
      expect(s.questions.some((q) => q.generatorName === 'world_mind_opener')).toBe(false);
      if (
        s.questions.some(
          (q) =>
            q.type === 'MEMORY_GRID' ||
            q.type === 'CHIMP_TEST' ||
            q.type === 'DIGIT_SPAN' ||
            q.type === 'CORSI_SPAN' ||
            q.type === 'SPATIAL_ADDITION' ||
            q.type === 'VISUAL_NBACK'
        )
      ) {
        memoryRounds += 1;
      }
      typeSignatures.add(s.questions.map((q) => q.type).join('|'));
    }
    expect(memoryRounds).toBeGreaterThanOrEqual(15);
    expect(typeSignatures.size).toBeGreaterThanOrEqual(10);

    // SessionScreen wires 1s animated icon cue + soft focus timer bar (+2 Focus XP)
    const sessionSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/screens/SessionScreen.tsx'),
      'utf8'
    );
    expect(sessionSrc).toContain('QuestionMotionCue');
    expect(sessionSrc).toContain('SoftFocusTimerBar');
    expect(sessionSrc).toContain('focusBonusXp');
  });

  it('generates and validates all 11 new vibrant real-life IQ puzzles across levels 1–5', () => {
    const countWords = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

    for (let lvl = 1; lvl <= 5; lvl++) {
      const seed = 77000 + lvl * 131;
      const optCount = resolveTargetMcqOptionCount({ difficultyLevel: lvl });

      // 1. Paper Folding (reflection math)
      const pf = generatePaperFold(seed + 1, lvl, 'en', optCount);
      expect(pf.type).toBe('PAPER_FOLD');
      expect(countWords(pf.stem)).toBeLessThanOrEqual(9);
      expect(pf.options.length).toBe(optCount);
      pf.options.forEach((o) => expect(countWords(o)).toBeLessThanOrEqual(6));
      if (pf.visualPayload?.kind === 'PaperFold') {
        expect(pf.visualPayload.optionHoleSets.length).toBe(optCount);
        const correctHoles = pf.visualPayload.optionHoleSets[pf.correctIndex];
        expect(correctHoles.length).toBeGreaterThanOrEqual(2);
        // Distinct hole set options
        const sigs = new Set(pf.visualPayload.optionHoleSets.map((set) => [...set].sort((a, b) => a - b).join(',')));
        expect(sigs.size).toBe(pf.visualPayload.optionHoleSets.length);
      }

      // 2. Gear Train (alternating direction parity)
      const gt = generateGearTrain(seed + 2, lvl, 'en', optCount);
      expect(gt.type).toBe('GEAR_TRAIN');
      expect(countWords(gt.stem)).toBeLessThanOrEqual(9);
      if (gt.visualPayload?.kind === 'GearTrain') {
        expect(gt.visualPayload.gears.length).toBeGreaterThanOrEqual(2);
        for (let i = 1; i < gt.visualPayload.gears.length; i++) {
          expect(gt.visualPayload.gears[i].direction).not.toBe(
            gt.visualPayload.gears[i - 1].direction
          );
        }
      }

      // 3. Switch Code (permutation correctness)
      const sc = generateSwitchCode(seed + 3, lvl, 'en', optCount);
      expect(sc.type).toBe('SWITCH_CODE');
      expect(countWords(sc.stem)).toBeLessThanOrEqual(9);
      if (sc.visualPayload?.kind === 'SwitchCode') {
        const expectedCode = sc.visualPayload.outputOrder.map((idx) => idx + 1).join('');
        expect(sc.visualPayload.codeOptions[sc.correctIndex]).toBe(expectedCode);
        expect(new Set(sc.visualPayload.codeOptions).size).toBe(sc.visualPayload.codeOptions.length);
      }

      // 4. Corsi Span
      const cs = generateCorsiSpan(seed + 4, lvl, 'en');
      expect(cs.type).toBe('CORSI_SPAN');
      expect(countWords(cs.stem)).toBeLessThanOrEqual(9);
      if (cs.visualPayload?.kind === 'CorsiSpan') {
        expect(cs.visualPayload.sequence.length).toBeGreaterThanOrEqual(3);
      }

      // 5. Spatial Addition (same-color overlap cancels)
      const sa = generateSpatialAddition(seed + 5, lvl, 'en');
      expect(sa.type).toBe('SPATIAL_ADDITION');
      expect(countWords(sa.stem)).toBeLessThanOrEqual(9);
      if (sa.visualPayload?.kind === 'SpatialAddition') {
        const mapA = new Map(sa.visualPayload.gridA.map((d) => [d.index, d.color]));
        const mapB = new Map(sa.visualPayload.gridB.map((d) => [d.index, d.color]));
        const allIdx = new Set([...mapA.keys(), ...mapB.keys()]);
        const recomputed = [...allIdx]
          .filter((idx) => !(mapA.has(idx) && mapB.has(idx) && mapA.get(idx) === mapB.get(idx)))
          .sort((a, b) => a - b);
        expect([...sa.visualPayload.expectedIndices].sort((a, b) => a - b)).toEqual(recomputed);
      }

      // 6. Flanker Arrows
      const fa = generateFlankerArrows(seed + 6, lvl, 'en');
      expect(fa.type).toBe('FLANKER_ARROWS');
      expect(countWords(fa.stem)).toBeLessThanOrEqual(9);
      if (fa.visualPayload?.kind === 'FlankerArrows') {
        expect(fa.visualPayload.arrows[2]).toBe(fa.visualPayload.centerDir);
      }

      // 7. Go / No-Go
      const gn = generateGoNoGo(seed + 7, lvl, 'en');
      expect(gn.type).toBe('GO_NOGO');
      expect(countWords(gn.stem)).toBeLessThanOrEqual(9);
      if (gn.visualPayload?.kind === 'GoNoGo') {
        expect(gn.visualPayload.trials.some((t) => t.isGo)).toBe(true);
        expect(gn.visualPayload.trials.some((t) => !t.isGo)).toBe(true);
      }

      // 8. Tower of London (BFS-verified optimal move count)
      const tol = generateTowerOfLondon(seed + 8, lvl, 'en');
      expect(tol.type).toBe('TOWER_OF_LONDON');
      expect(countWords(tol.stem)).toBeLessThanOrEqual(9);
      if (tol.visualPayload?.kind === 'TowerOfLondon') {
        expect(tol.visualPayload.minMoves).toBeGreaterThan(0);
      }

      // 9. Trail Making (alternating 1→A→2→B...)
      const tm = generateTrailMaking(seed + 9, lvl, 'en');
      expect(tm.type).toBe('TRAIL_MAKING');
      expect(countWords(tm.stem)).toBeLessThanOrEqual(9);
      if (tm.visualPayload?.kind === 'TrailMaking') {
        expect(tm.visualPayload.expectedOrder.slice(0, 4)).toEqual(['1', 'A', '2', 'B']);
      }

      // 10. Visual N-Back
      const nb = generateVisualNBack(seed + 10, lvl, 'en');
      expect(nb.type).toBe('VISUAL_NBACK');
      expect(countWords(nb.stem)).toBeLessThanOrEqual(9);
      if (nb.visualPayload?.kind === 'VisualNBack') {
        const last = nb.visualPayload.frames[nb.visualPayload.frames.length - 1];
        const prev = nb.visualPayload.frames[nb.visualPayload.frames.length - 1 - nb.visualPayload.nBack];
        expect(last === prev).toBe(nb.visualPayload.isMatch);
      }

      // 11. Water Level Physics (horizon counter-rotates container tilt)
      const wl = generateWaterLevel(seed + 11, lvl, 'en', optCount);
      expect(wl.type).toBe('WATER_LEVEL');
      expect(countWords(wl.stem)).toBeLessThanOrEqual(9);
      if (wl.visualPayload?.kind === 'WaterLevel') {
        expect(wl.visualPayload.optionAnglesDeg[wl.correctIndex]).toBe(-wl.visualPayload.tiltDeg);
      }
    }

    // Confirm SessionScreen handles every single new type
    const sessionSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/screens/SessionScreen.tsx'),
      'utf8'
    );
    for (const qType of [
      'PAPER_FOLD',
      'GEAR_TRAIN',
      'SWITCH_CODE',
      'CORSI_SPAN',
      'SPATIAL_ADDITION',
      'FLANKER_ARROWS',
      'GO_NOGO',
      'TOWER_OF_LONDON',
      'TRAIL_MAKING',
      'VISUAL_NBACK',
      'WATER_LEVEL',
    ]) {
      expect(sessionSrc).toContain(qType);
    }
  });

  it('calibrates Daily Blitz to learner intelligence, randomizes patterns, and preserves APK config invariants', () => {
    const makeAreaMap = (rating: number, totalAttempts = 15): Partial<Record<CognitiveAreaId, AreaProgress>> => {
      const map: Partial<Record<CognitiveAreaId, AreaProgress>> = {};
      for (const a of COGNITIVE_AREAS) {
        map[a.id] = {
          area: a.id,
          rating,
          totalAttempts,
          recentResults: [true, true, false, true],
          historyRatings: [rating - 20, rating],
          starterLevel: rating >= 1100 ? 4 : rating >= 940 ? 2 : 1,
        };
      }
      return map;
    };

    const beginnerMap = makeAreaMap(790, 10);
    const geniusMap = makeAreaMap(1260, 25);

    expect(resolveDailyIntelligenceLevel(beginnerMap, 'little')).toBe(1);
    expect(resolveDailyIntelligenceLevel(beginnerMap, 'adult')).toBe(1);
    expect(resolveDailyIntelligenceLevel(geniusMap, 'adult')).toBe(5);
    expect(resolveDailyIntelligenceLevel(geniusMap, 'little')).toBeLessThanOrEqual(2);

    const dailyBeginner = buildGlobalDailyPuzzle('2026-12-23', 'en', {
      areaProgress: beginnerMap,
      ageMode: 'little',
      mixSeed: 1001,
    });
    const dailyGenius = buildGlobalDailyPuzzle('2026-12-23', 'en', {
      areaProgress: geniusMap,
      ageMode: 'adult',
      mixSeed: 1001,
    });

    expect(dailyBeginner.adaptiveLevel).toBe(1);
    expect(dailyGenius.adaptiveLevel).toBe(5);
    const avgLvl = (arr: { difficultyLevel: number }[]) =>
      arr.reduce((s, q) => s + q.difficultyLevel, 0) / arr.length;
    expect(avgLvl(dailyGenius.questions)).toBeGreaterThan(avgLvl(dailyBeginner.questions));

    // Daily Mind-Opener also adapts to intelligence
    const moLow = buildDailyMindOpener('2026-12-23', 'en', {
      areaProgress: beginnerMap,
      ageMode: 'adult',
      mixSeed: 2002,
    });
    const moHigh = buildDailyMindOpener('2026-12-23', 'en', {
      areaProgress: geniusMap,
      ageMode: 'adult',
      mixSeed: 2002,
    });
    expect(moHigh.adaptiveLevel).toBeGreaterThan(moLow.adaptiveLevel);

    // Randomization across fresh mixSeeds produces distinct Daily Blitz patterns
    const signatures = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const d = buildGlobalDailyPuzzle('2026-12-23', 'en', {
        areaProgress: makeAreaMap(980),
        ageMode: 'adult',
        mixSeed: createFreshSessionSeed(),
      });
      signatures.add(d.questions.map((q) => `${q.type}:${q.generatorSeed ?? 0}`).join('|'));
    }
    expect(signatures.size).toBeGreaterThanOrEqual(10);

    // Gear Train ratio mode produces varied ratios (not hardcoded 2x only)
    const gearRatios = new Set<string>();
    for (let i = 0; i < 25; i++) {
      const g = generateGearTrain(88000 + i * 17, 5, 'en', 4);
      if (g.visualPayload?.kind === 'GearTrain' && g.visualPayload.mode === 'ratio') {
        const gs = g.visualPayload.gears;
        gearRatios.add(`${gs[0].teeth}/${gs[gs.length - 1].teeth}`);
      }
    }
    expect(gearRatios.size).toBeGreaterThanOrEqual(2);

    // Tower of London shuffles color assignments across seeds
    const tolSignatures = new Set<string>();
    for (let i = 0; i < 15; i++) {
      const t = generateTowerOfLondon(99000 + i * 31, 3, 'en');
      if (t.visualPayload?.kind === 'TowerOfLondon') {
        tolSignatures.add(JSON.stringify(t.visualPayload.startPegs));
      }
    }
    expect(tolSignatures.size).toBeGreaterThanOrEqual(3);

    // Capacitor Android APK readiness invariants
    const capCfg = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'capacitor.config.json'), 'utf8')
    );
    expect(capCfg.webDir).toBe('dist');
    expect(capCfg.server?.androidScheme).toBe('https');
    expect(capCfg.plugins?.StatusBar?.overlaysWebView).toBe(false);

    const buildSh = fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/build-apk.sh'),
      'utf8'
    );
    expect(buildSh).toContain('VITE_BUILD_TARGET=capacitor');
    expect(buildSh).toContain('com.google.android.gms.ads.APPLICATION_ID');

    const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(indexHtml).toContain('viewport-fit=cover');
  });

  it('shares real PNG cards directly, hides 0 Tasks, prevents localhost invite leaks, and deduplicates challenge text', () => {
    const invite = buildInviteUrl('JG95HE');
    expect(invite).toContain('/invite/JG95HE');
    expect(invite).not.toMatch(/localhost|127\.0\.0\.1|capacitor:\/\/|file:\/\//i);

    const challengeCopy = buildChallengeShareText('en', 100, 'JG95HE');
    expect(challengeCopy).toContain('100%');
    expect(challengeCopy).toContain('JG95HE');
    expect(challengeCopy).not.toContain('Train your brain with me on KnowIQ!');

    const cardGenSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/utils/shareCardGenerator.ts'),
      'utf8'
    );
    expect(cardGenSrc).toContain('QRCode.toCanvas');
    expect(cardGenSrc).toContain('SHARE_CARD_THEMES');
    expect(cardGenSrc).toContain('obsidian');
    expect(cardGenSrc).toContain('ivory');
    expect(cardGenSrc).toContain('cobalt');
    expect(cardGenSrc).toContain('Get KnowIQ Free');
    expect(cardGenSrc).toContain('SCAN TO PLAY FREE');
    expect(cardGenSrc).toContain('buildViralChallengeMessage');
    expect(cardGenSrc).toContain('buildViralScorecardMessage');
    expect(cardGenSrc).toContain('renderKnowIqShareCardBlob');
    expect(cardGenSrc).toContain('copyImageBlobToClipboard');
    expect(cardGenSrc).toContain('downloadBlobAsPng');

    const anywhereSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/ShareAnywhereModal.tsx'),
      'utf8'
    );
    expect(anywhereSrc).toContain('URL.createObjectURL(activeBlob)');
    expect(anywhereSrc).toContain('SHARE_CARD_THEMES');
    expect(anywhereSrc).toContain('Copy Image');
    expect(anywhereSrc).toContain('buildShareChannels(payload, true)');

    const storySrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/ShareStoryModal.tsx'),
      'utf8'
    );
    expect(storySrc).toContain('renderKnowIqShareCardBlob');
    expect(storySrc).toContain('SHARE_CARD_THEMES');
    expect(storySrc).toContain('tasksCompleted !== undefined && tasksCompleted > 0');
    expect(storySrc).toContain('Copy Image');
    expect(storySrc).toContain('imageBlob');

    const hookSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/hooks/useUnifiedShare.ts'),
      'utf8'
    );
    expect(hookSrc).toContain('cardData: payload.cardData');

    const sessionSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/screens/SessionScreen.tsx'),
      'utf8'
    );
    expect(sessionSrc).toContain('renderKnowIqShareCardBlob');
    expect(sessionSrc).toContain('buildViralChallengeMessage');
    expect(sessionSrc).toContain('imageBlob: blob ?? undefined');
    expect(sessionSrc).toContain('files,');

    const friendsSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/screens/FriendsScreen.tsx'),
      'utf8'
    );
    expect(friendsSrc).not.toContain('${window.location.origin}/invite/');
    expect(friendsSrc).toContain('buildInviteUrl(profile.inviteCode)');
    expect(friendsSrc).toContain('buildViralScorecardMessage');
    expect(friendsSrc).toContain('renderKnowIqShareCardBlob');
    expect(friendsSrc).toContain('imageBlob: blob ?? undefined');

    const duelLobbySrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/CloudDuelLobbyModal.tsx'),
      'utf8'
    );
    expect(duelLobbySrc).not.toContain('${window.location.origin}/duel/');
    expect(duelLobbySrc).toContain('resolvePublicShareOrigin()');
  });

  it('protects Android keystores and configures signed Play Console release AAB builds cleanly', () => {
    const pkg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8'));
    expect(pkg.version).toBe('1.0.6');
    expect(pkg.scripts['build:aab']).toBe('bash scripts/build-release-aab.sh');
    expect(pkg.scripts['android:verify-key']).toBe('bash scripts/verify-upload-key.sh');

    const gitignore = fs.readFileSync(path.resolve(process.cwd(), '.gitignore'), 'utf8');
    expect(gitignore).toContain('*.jks');
    expect(gitignore).toContain('*.keystore');
    expect(gitignore).toContain('*.pem');
    expect(gitignore).toContain('key.properties');

    const debugWf = fs.readFileSync(
      path.resolve(process.cwd(), '.github/workflows/build-android-apk.yml'),
      'utf8'
    );
    expect(debugWf).toContain('@capacitor/share@6');

    const releaseWf = fs.readFileSync(
      path.resolve(process.cwd(), '.github/workflows/build-android-release.yml'),
      'utf8'
    );
    expect(releaseWf).toContain('ANDROID_KEYSTORE_BASE64');
    expect(releaseWf).toContain('build-release-aab.sh');

    const releaseScript = fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/build-release-aab.sh'),
      'utf8'
    );
    expect(releaseScript).toContain('bundleRelease');
    expect(releaseScript).toContain('verify-upload-key.sh');
    expect(releaseScript).toContain('ANDROID_APP_ID');

    const verifyScript = fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/verify-upload-key.sh'),
      'utf8'
    );
    expect(verifyScript).toContain('AD:4E:A2:62:FD:49:EB:89:62:7D:6F:8D:82:88:44:70:C1:D8:7D:42');
    expect(verifyScript).toContain('upload_certificate.pem');
  });

  it('enforces Chapter 1–12 difficulty bands, Day 1–25 onboarding shield, and culture-fair non-verbal puzzles', () => {
    // 1. Chapter 1–12 difficulty bands
    CHAPTERS.forEach((chapter, idx) => {
      const normalTasks = chapter.units.flatMap((u) =>
        u.tasks.filter((t) => t.type !== 'BOSS' && t.type !== 'GUARDIAN')
      );
      const bossTasks = chapter.units.flatMap((u) => u.tasks.filter((t) => t.type === 'BOSS'));
      const guardian = chapter.guardianTask;

      if (idx <= 1) {
        // Ch 1–2: very easy & simple
        expect(normalTasks.every((t) => t.baseDifficulty === 1)).toBe(true);
        expect(bossTasks.every((t) => t.baseDifficulty === 2)).toBe(true);
        expect(guardian.baseDifficulty).toBe(2);
      } else if (idx <= 5) {
        // Ch 3–6: medium but nearly easy
        expect(normalTasks.every((t) => t.baseDifficulty >= 2 && t.baseDifficulty <= 3)).toBe(true);
        expect(bossTasks.every((t) => t.baseDifficulty === 3)).toBe(true);
        expect(guardian.baseDifficulty).toBe(3);
      } else if (idx <= 8) {
        // Ch 7–9: medium to hard
        expect(normalTasks.every((t) => t.baseDifficulty >= 3 && t.baseDifficulty <= 4)).toBe(true);
        expect(bossTasks.every((t) => t.baseDifficulty >= 4 && t.baseDifficulty <= 5)).toBe(true);
        expect(guardian.baseDifficulty).toBe(4);
      } else {
        // Ch 10–12: hard
        expect(normalTasks.every((t) => t.baseDifficulty >= 4 && t.baseDifficulty <= 5)).toBe(true);
        expect(bossTasks.every((t) => t.baseDifficulty === 5)).toBe(true);
        expect(guardian.baseDifficulty).toBe(5);
      }
    });

    // 2. Day 1–25 shield cap resolver
    expect(resolveActiveDayDifficultyCap(0)).toBe(1);
    expect(resolveActiveDayDifficultyCap(1)).toBe(1);
    expect(resolveActiveDayDifficultyCap(7)).toBe(1);
    expect(resolveActiveDayDifficultyCap(8)).toBe(2);
    expect(resolveActiveDayDifficultyCap(15)).toBe(2);
    expect(resolveActiveDayDifficultyCap(25)).toBe(2);
    expect(resolveActiveDayDifficultyCap(26)).toBe(5);
    expect(resolveActiveDayDifficultyCap(60)).toBe(5);
    expect(resolveActiveDayDifficultyCap(undefined)).toBe(5);

    // 3. Option count cap respects activeDays
    expect(
      resolveTargetMcqOptionCount({ difficultyLevel: 5, taskType: 'BOSS', activeDays: 3 })
    ).toBe(3);
    expect(
      resolveTargetMcqOptionCount({ difficultyLevel: 4, taskType: 'STANDARD', activeDays: 14 })
    ).toBe(4);
    expect(
      resolveTargetMcqOptionCount({ difficultyLevel: 2, taskType: 'STANDARD', activeDays: 14 })
    ).toBe(3);

    // 4. Session generation during Days 1–7 strictly clamps difficulty & MCQ option count
    const earlySession = buildSessionQuestions({
      seed: 4242,
      count: 10,
      difficulty: 5,
      ageMode: 'adult',
      language: 'en',
      taskType: 'BOSS',
      deterministic: true,
      activeDays: 3,
    });
    expect(earlySession.questions.length).toBe(10);
    for (const q of earlySession.questions) {
      expect(q.difficultyLevel).toBeLessThanOrEqual(1);
      if (q.options && q.options.length > 0 && (q.type === 'MULTIPLE_CHOICE' || q.type === 'ODD_ONE_OUT' || q.type === 'PATTERN_MATRIX')) {
        expect(q.options.length).toBeLessThanOrEqual(3);
      }
    }

    // 5. Culture-fair non-verbal generator across all 5 levels
    for (let lvl = 1; lvl <= 5; lvl++) {
      for (let s = 1; s <= 12; s++) {
        const item = generateCultureFairNonVerbalItem(lvl * 100 + s * 17, lvl, 'en');
        expect(item.difficultyLevel).toBe(lvl);
        expect(item.options.length).toBeGreaterThanOrEqual(3);
        expect(new Set(item.options).size).toBe(item.options.length);
        expect(item.correctIndex).toBeGreaterThanOrEqual(0);
        expect(item.correctIndex).toBeLessThan(item.options.length);
      }
    }
  });
});






