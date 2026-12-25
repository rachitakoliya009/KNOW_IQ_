import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bell,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Gift,
  Heart,
  Lightbulb,
  Lock,
  Play,
  PlayCircle,
  Shield,
  Sparkles,
  Star,
  Target,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  AppLanguage,
  AppThemeMode,
  BlueprintChapter,
  BlueprintTask,
  GameProgressState,
  ResourceTimerState,
  StreakState,
} from '../types/knowiq';
import { CHAPTERS } from '../engine/worldCatalog';
import { getMindverseWorld, getWorldMasteryLevel } from '../engine/mindverseCatalog';
import {
  getChapterStats,
  getOverallProgressPct,
  getUnitStats,
  isChapterUnlocked,
  isGuardianUnlocked,
  isTaskCompleted,
  isTaskUnlocked,
  isUnitCompleted,
  isUnitUnlocked,
} from '../engine/progression';
import { getLocalDateKey } from '../engine/dailyPuzzle';
import { QUO_ACCESSORIES, QuoAccessoryId, QuoMascot } from '../components/QuoMascot';
import { DailyQuestChestModal } from '../components/DailyQuestChestModal';
import { Unit3DBadge, Unit3DTag, World3DMedallion } from '../components/RealWorld3DBadge';
import { StreakFlame } from '../components/StreakFlame';
import { NativeFeedAdCard } from '../components/NativeFeedAdCard';
import { TaskNodeVisual } from '../components/TaskNodeVisual';
import { ThemedPathRenderer, computeThemeNodeCoords } from '../components/ThemedPathRenderer';
import { QUO_COMPANION_LINES, evaluateDailyQuests, getMindRank } from '../engine/gamification';
import { getNextStreakMilestone } from '../engine/streakMilestones';
import { getWorldExplorerCount } from '../engine/syntheticCommunity';
import { playFeedbackSound } from '../utils/feedbackAudio';
import { formatCountdown } from '../utils/formatCountdown';
import { getCopyDeck } from '../data/i18n';
import { getUiStrings } from '../data/uiStrings';

const WEEK_DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const journeyLabels: Record<AppLanguage, [string, string]> = {
  en: ['Continue learning', 'Start next task'],
  zh: ['继续学习', '开始下一项任务'],
  hi: ['सीखना जारी रखें', 'अगला कार्य शुरू करें'],
  es: ['Seguir aprendiendo', 'Iniciar la siguiente tarea'],
  ar: ['متابعة التعلم', 'ابدأ المهمة التالية'],
  fr: ['Continuer à apprendre', 'Commencer la prochaine tâche'],
  bn: ['শেখা চালিয়ে যান', 'পরের কাজ শুরু করুন'],
  pt: ['Continuar aprendendo', 'Iniciar próxima tarefa'],
  id: ['Lanjutkan belajar', 'Mulai tugas berikutnya'],
  ur: ['سیکھنا جاری رکھیں', 'اگلا کام شروع کریں'],
  mr: ['शिकत राहा', 'पुढील काम सुरू करा'],
  te: ['నేర్చుకోవడం కొనసాగించండి', 'తదుపరి పని ప్రారంభించండి'],
  ta: ['கற்றலைத் தொடருங்கள்', 'அடுத்த பணியைத் தொடங்குங்கள்'],
  gu: ['શીખવાનું ચાલુ રાખો', 'આગળનું કાર્ય શરૂ કરો'],
  kn: ['ಕಲಿಕೆಯನ್ನು ಮುಂದುವರಿಸಿ', 'ಮುಂದಿನ ಕಾರ್ಯ ಪ್ರಾರಂಭಿಸಿ'],
};

function getLocalizedDayInitial(date: Date, language: AppLanguage, fallback: string): string {
  try {
    return new Intl.DateTimeFormat(language, { weekday: 'narrow' }).format(date);
  } catch {
    return fallback;
  }
}

export const WorldMapScreen: React.FC<{
  nickname: string;
  language: AppLanguage;
  themeMode: AppThemeMode;
  streak: StreakState;
  gameProgress: GameProgressState;
  previewTarget?: { chapterId: string; unitIndex: number } | null;
  resources: ResourceTimerState;
  unlimitedHintsActive: boolean;
  unlimitedHeartsActive: boolean;
  doubleXpActive: boolean;
  dueReviewCount: number;
  skillIndex?: number;
  soundEnabled?: boolean;
  isChildSafe?: boolean;
  rewardedAdsRemaining?: number;
  weakestAreaTitle?: string;
  dailyWorkoutDoneToday?: boolean;
  focusNextStageSignal?: number;
  showEveningReminder?: boolean;
  onDismissEveningReminder?: () => void;
  onStartDailyWorkout?: () => void;
  onWatchAdForSparks?: () => Promise<boolean>;
  onWatchAdForHeart?: () => Promise<boolean>;
  onWatchAdForStreakFreeze?: () => Promise<boolean>;
  onSelectChapterUnit: (chapterId: string, unitIndex: number, isPreview?: boolean) => void;
  onExitPreview?: () => void;
  onStartTask: (chapter: BlueprintChapter, task: BlueprintTask, unitTitle: string) => void;
  onStartDailyChallenge: () => void;
  onStartDailySpecial: () => void;
  onStartDailyMindOpener?: () => void;
  onStart3DMindLab?: () => void;
  onStartAssessment?: () => void;
  onStartMistakeReview: () => void;
  onBuyPowerUp: (item: 'double_xp' | 'streak_freeze' | 'heart_refill') => void;
  onSelectQuoAccessory?: (accessoryId: QuoAccessoryId, costSparks: number) => void;
  onClaimDailyQuest?: (questId: string, rewardSparks: number) => void;
  onClaimDailyChest?: (sparks: number, doubleXpMinutes: number) => void;
  onTogglePinWidget: () => void;
}> = ({
  language,
  themeMode,
  streak,
  gameProgress,
  previewTarget = null,
  resources,
  unlimitedHintsActive,
  unlimitedHeartsActive,
  doubleXpActive,
  dueReviewCount,
  skillIndex,
  soundEnabled = true,
  isChildSafe = false,
  rewardedAdsRemaining = 0,
  weakestAreaTitle,
  dailyWorkoutDoneToday = false,
  focusNextStageSignal = 0,
  showEveningReminder = false,
  onDismissEveningReminder,
  onStartDailyWorkout,
  onWatchAdForSparks,
  onWatchAdForHeart,
  onWatchAdForStreakFreeze,
  onSelectChapterUnit,
  onExitPreview,
  onStartTask,
  onStartDailyChallenge,
  onStartDailySpecial,
  onStartDailyMindOpener,
  onStart3DMindLab,
  onStartAssessment,
  onStartMistakeReview,
  onBuyPowerUp,
  onSelectQuoAccessory,
  onClaimDailyQuest,
  onClaimDailyChest,
  onTogglePinWidget,
}) => {
  const copy = getCopyDeck(language);
  const ui = getUiStrings(language);
  const [hubTab, setHubTab] = useState<'streak' | 'quests' | 'vault'>('streak');
  const [showWorldGames, setShowWorldGames] = useState(false);
  const [showSwitchModal, setShowSwitchModal] = useState(false);
  const [modalTab, setModalTab] = useState<'worlds' | 'units'>('worlds');
  const [modalWorldId, setModalWorldId] = useState<string>(gameProgress.currentChapterId);
  const [showChestModal, setShowChestModal] = useState(false);
  const [quoTipIndex, setQuoTipIndex] = useState<number | null>(null);
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const [adBusy, setAdBusy] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    if (!focusNextStageSignal) return;
    const t = window.setTimeout(() => {
      const el = document.getElementById('kq-active-stage-node');
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 180);
    return () => window.clearTimeout(t);
  }, [focusNextStageSignal]);

  useEffect(() => {
    if (!showSwitchModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowSwitchModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showSwitchModal]);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const viewedChapterId = previewTarget?.chapterId ?? gameProgress.currentChapterId;
  const currentChapterIndex = Math.max(
    0,
    CHAPTERS.findIndex((c) => c.spec.id === viewedChapterId)
  );
  const currentChapter = CHAPTERS[currentChapterIndex] ?? CHAPTERS[0];
  const safeUnitIdx = Math.max(
    0,
    Math.min(
      currentChapter.units.length - 1,
      previewTarget?.unitIndex ?? gameProgress.currentUnitIndex
    )
  );
  const currentUnit = currentChapter.units[safeUnitIdx] ?? currentChapter.units[0];
  const isPreviewMode = previewTarget !== null;
  const spec = currentChapter.spec;

  const chapterStats = getChapterStats(currentChapter, gameProgress.taskRecords);
  const unitStats = getUnitStats(currentUnit, gameProgress.taskRecords);
  const mindWorld = getMindverseWorld(spec.id);
  const masteryInfo = getWorldMasteryLevel(spec.id, chapterStats.pct);
  const overallPct = getOverallProgressPct(CHAPTERS, gameProgress.taskRecords);
  const nextChapter = CHAPTERS[currentChapterIndex + 1] ?? null;
  const prevChapter = CHAPTERS[currentChapterIndex - 1] ?? null;
  const nextChapterUnlocked = nextChapter
    ? isChapterUnlocked(currentChapterIndex + 1, CHAPTERS, gameProgress.taskRecords)
    : false;
  const currentUnitUnlocked = isUnitUnlocked(
    currentChapterIndex,
    safeUnitIdx,
    CHAPTERS,
    gameProgress.taskRecords
  );

  const isTaskPlayable = (idx: number): boolean =>
    isTaskUnlocked(currentChapterIndex, safeUnitIdx, idx, CHAPTERS, gameProgress.taskRecords);

  const nextPlayableIndex = currentUnit.tasks.findIndex(
    (t, idx) => isTaskPlayable(idx) && !isTaskCompleted(t.id, gameProgress.taskRecords)
  );
  const nextPlayableTask =
    nextPlayableIndex >= 0
      ? currentUnit.tasks[nextPlayableIndex]
      : currentUnit.tasks[currentUnit.tasks.length - 1];

  // Always compute the learner's TRUE active resume point (even while showcasing a locked world/unit)
  const resumeChapterIndex = Math.max(
    0,
    CHAPTERS.findIndex((c) => c.spec.id === gameProgress.currentChapterId)
  );
  const resumeChapter = CHAPTERS[resumeChapterIndex] ?? CHAPTERS[0];
  const resumeUnitIndex = Math.max(
    0,
    Math.min(resumeChapter.units.length - 1, gameProgress.currentUnitIndex)
  );
  const resumeUnit = resumeChapter.units[resumeUnitIndex] ?? resumeChapter.units[0];
  const resumeTaskIndex = resumeUnit.tasks.findIndex(
    (t, idx) =>
      isTaskUnlocked(resumeChapterIndex, resumeUnitIndex, idx, CHAPTERS, gameProgress.taskRecords) &&
      !isTaskCompleted(t.id, gameProgress.taskRecords)
  );
  const resumeTask =
    resumeTaskIndex >= 0
      ? resumeUnit.tasks[resumeTaskIndex]
      : resumeUnit.tasks[resumeUnit.tasks.length - 1];
  const isViewingDifferentFromResume =
    isPreviewMode ||
    !currentUnitUnlocked ||
    currentChapter.spec.id !== resumeChapter.spec.id ||
    safeUnitIdx !== resumeUnitIndex;

  const resumeDestination = (() => {
    if (resumeTaskIndex >= 0) {
      return { chapter: resumeChapter, task: resumeTask, unit: resumeUnit, taskNumber: resumeTaskIndex + 1, replay: false };
    }
    const nextUnitIdx = resumeUnitIndex + 1;
    if (
      nextUnitIdx < resumeChapter.units.length &&
      isUnitUnlocked(resumeChapterIndex, nextUnitIdx, CHAPTERS, gameProgress.taskRecords)
    ) {
      const nextUnit = resumeChapter.units[nextUnitIdx];
      return { chapter: resumeChapter, task: nextUnit.tasks[0], unit: nextUnit, taskNumber: 1, replay: false };
    }
    if (
      isGuardianUnlocked(resumeChapterIndex, CHAPTERS, gameProgress.taskRecords) &&
      !isTaskCompleted(resumeChapter.guardianTask.id, gameProgress.taskRecords)
    ) {
      return { chapter: resumeChapter, task: resumeChapter.guardianTask, unit: null, taskNumber: 0, replay: false };
    }
    return { chapter: resumeChapter, task: resumeTask, unit: resumeUnit, taskNumber: resumeTaskIndex >= 0 ? resumeTaskIndex + 1 : resumeUnit.tasks.length, replay: true };
  })();
  const handleDirectStart = () => {
    onStartTask(resumeDestination.chapter, resumeDestination.task, resumeDestination.unit?.title ?? 'Guardian Trial');
  };

  const nowDate = new Date(nowMs);
  const todayJsDay = nowDate.getDay();
  const todayMonIdx = todayJsDay === 0 ? 6 : todayJsDay - 1;
  const completedDateKeySet = new Set(streak.completedDateKeys ?? []);
  const weekDays = WEEK_DAYS.map((fallbackLabel, idx) => {
    const dayDate = new Date(
      nowDate.getFullYear(),
      nowDate.getMonth(),
      nowDate.getDate() + (idx - todayMonIdx)
    );
    const key = getLocalDateKey(dayDate);
    const middayEpoch = Math.floor(
      new Date(dayDate.getFullYear(), dayDate.getMonth(), dayDate.getDate(), 12, 0, 0).getTime() /
        86400000
    );
    const hasLegacyEpoch = streak.completedEpochDays.includes(middayEpoch);
    const isToday = idx === todayMonIdx;
    const isCompleted =
      completedDateKeySet.has(key) ||
      hasLegacyEpoch ||
      (isToday && streak.todayTasksCompleted > 0);
    return {
      key,
      label: getLocalizedDayInitial(dayDate, language, fallbackLabel),
      dayNumber: dayDate.getDate(),
      isToday,
      isCompleted,
    };
  });
  const weekCompletedCount = weekDays.filter((d) => d.isCompleted).length;

  const rowStepPx = 136;
  const totalNodes = currentUnit.tasks.length + 1;
  const svgHeight = (totalNodes - 1) * rowStepPx + 84;
  const nodeCoords = computeThemeNodeCoords(spec.pathTheme, totalNodes, rowStepPx);
  const segmentUnlocked = Array.from({ length: totalNodes - 1 }, (_, i) =>
    i < currentUnit.tasks.length - 1
      ? isTaskPlayable(i + 1)
      : isGuardianUnlocked(currentChapterIndex, CHAPTERS, gameProgress.taskRecords)
  );

  const todayKey = getLocalDateKey(nowDate);
  const todayXp = streak.dailyXpHistory?.[todayKey] ?? 0;
  const dailySolvedToday = streak.dailySpecialCompletedDate === todayKey;
  const worldExplorers = getWorldExplorerCount(spec.number, nowMs);
  const mindRank = getMindRank(streak.xp);
  const questSummary = evaluateDailyQuests(todayKey, streak, gameProgress);
  const completedQuestsCount = questSummary.quests.filter((q) => q.completed).length;
  const hasClaimableQuest =
    questSummary.chestReady || questSummary.quests.some((q) => q.completed && !q.claimed);
  const quoExpression = dailySolvedToday
    ? 'CELEBRATE'
    : streak.currentStreak >= 3
      ? 'PROUD'
      : 'WELCOME';

  const showLockedToast = (msg: string) => {
    setLockNotice(msg);
    setTimeout(() => setLockNotice(null), 2600);
  };

  return (
    <div className="space-y-5 pb-24 lg:pb-0">
      {!showSwitchModal && !showChestModal && createPortal(
        <aside className="kq-resume-dock lg:hidden" aria-label="Continue learning">
          <div className="kq-resume-inner">
            <div className="min-w-0 flex-1">
              <p className="kq-resume-location">
                {resumeDestination.replay ? 'Replay' : `World ${resumeDestination.chapter.spec.number}`}
                {resumeDestination.unit ? ` · Unit ${resumeDestination.unit.indexInChapter + 1} · Task ${resumeDestination.taskNumber}` : ' · Guardian'}
              </p>
              <p className="kq-resume-title">{resumeDestination.task.skin}</p>
            </div>
            <button type="button" onClick={handleDirectStart} className="kq-btn-primary kq-resume-action">
              <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
              <span>{journeyLabels[language][1]}</span>
            </button>
          </div>
        </aside>, document.body
      )}
      {showChestModal && (
        <DailyQuestChestModal
          reward={{ sparks: 20, doubleXpMinutes: 15 }}
          soundEnabled={soundEnabled}
          isChildSafe={isChildSafe}
          rewardedAdsRemaining={rewardedAdsRemaining}
          onWatchAdDoubleBonus={onWatchAdForSparks}
          onClaim={() => {
            onClaimDailyChest?.(20, 15);
            setShowChestModal(false);
          }}
          onClose={() => setShowChestModal(false)}
        />
      )}

      {isPreviewMode && (
        <div className="rounded-2xl bg-gradient-to-r from-[#141026] to-[#1D1638] text-white border border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 shadow-lg">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              <Lock className="w-3.5 h-3.5 text-violet-300" />
            </span>
            <p className="text-xs font-semibold text-violet-100 truncate">
              Showcase · World {spec.number} · {currentUnit.title} (Tasks Locked)
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onExitPreview && (
              <button
                type="button"
                onClick={onExitPreview}
                className="min-h-[34px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Back to W{resumeChapter.spec.number}
              </button>
            )}
            <button
              type="button"
              onClick={handleDirectStart}
              className="kq-btn-primary px-3.5 py-1.5 text-xs min-h-[34px] flex items-center gap-1.5"
            >
              <Play className="w-3 h-3 fill-current" />
              Start
            </button>
          </div>
        </div>
      )}

      {/* Keep the next lesson visible before secondary activities. */}
      <section className="kq-card kq-journey-hero p-5 sm:p-6 space-y-5 relative overflow-hidden">
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="kq-quo-welcome" aria-hidden="true">
              <QuoMascot expression="WELCOME" size={44} animate={false} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-display font-bold text-[var(--kq-text)] tracking-tight">
                {journeyLabels[language][0]}
                </h1>
              </div>
              <p className="text-xs sm:text-sm text-[var(--kq-muted)] truncate mt-0.5">
                {resumeChapter.spec.title} · {resumeUnit.title}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDirectStart}
            className="kq-btn-primary hidden lg:flex lg:w-auto lg:min-w-[196px] min-h-[50px] px-6 text-sm sm:text-base font-extrabold items-center justify-center gap-2 shrink-0 active:scale-[0.98] transition-transform"
          >
            <Play className="w-4 h-4 fill-current shrink-0" />
            <span>{journeyLabels[language][1]}</span>
          </button>
        </div>

        {/* Journey status */}
        <div className="kq-journey-stats relative grid grid-cols-3 gap-2.5 pt-3.5 border-t border-[var(--kq-border)] text-center">
          <button
            type="button"
            onClick={() => {
              setHubTab('streak');
              document.getElementById('kq-daily-hub')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
            className="rounded-xl bg-amber-500/8 hover:bg-amber-500/16 active:scale-[0.97] border border-amber-500/20 py-2.5 px-2 transition-all cursor-pointer"
          >
            <p className="text-lg sm:text-xl font-display font-extrabold text-[var(--kq-text)] tabular-nums leading-tight flex items-center justify-center gap-1">
              <span aria-hidden="true">🔥</span>
              <span>{streak.currentStreak}d</span>
            </p>
            <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 mt-0.5">Streak</p>
          </button>
          <div
            className="rounded-xl bg-rose-500/8 border border-rose-500/20 py-2.5 px-2"
          >
            <p className="text-lg sm:text-xl font-display font-extrabold text-[var(--kq-text)] tabular-nums leading-tight flex items-center justify-center gap-1">
              <Heart className="w-5 h-5 fill-rose-500 text-rose-500" aria-hidden="true" />
              <span>{unlimitedHeartsActive ? '∞' : resources.heartsRemaining}</span>
            </p>
            <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 mt-0.5">Hearts</p>
          </div>
          <button
            type="button"
            onClick={() => {
              document.getElementById('kq-active-stage-node')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
            className="rounded-xl bg-teal-500/8 hover:bg-teal-500/16 active:scale-[0.97] border border-teal-500/20 py-2.5 px-2 transition-all cursor-pointer"
          >
            <p className="text-lg sm:text-xl font-display font-extrabold text-[var(--kq-text)] tabular-nums leading-tight flex items-center justify-center gap-1">
              <span aria-hidden="true">🧠</span>
              <span>{skillIndex ?? 100}</span>
            </p>
            <p className="text-[11px] font-semibold text-teal-700 dark:text-teal-300 mt-0.5">Skill Score</p>
          </button>
        </div>
      </section>

      {onStartDailyWorkout && (
        <button
          type="button"
          onClick={onStartDailyWorkout}
          className="kq-daily-shortcut w-full flex items-center gap-3 text-left"
        >
          <span className="kq-daily-icon" aria-hidden="true"><Zap className="w-5 h-5" /></span>
          <span className="flex-1 min-w-0">
            <span className="block font-bold text-[var(--kq-text)]">{ui.todayWorkoutTitle}</span>
            <span className="block text-sm text-[var(--kq-muted)]">{dailyWorkoutDoneToday ? ui.doneLabel : ui.quickSprintSubtitle}</span>
          </span>
          <ChevronRight className="w-5 h-5 text-[var(--kq-muted)] shrink-0" aria-hidden="true" />
        </button>
      )}

      {/* Golden Ratio (61.8% / 38.2%) Editorial Desktop Layout / Single-Column Mobile */}
      <div className="kq-phi-grid items-start">
        {/* PRIMARY ZONE (61.8%): Active World Header + Interactive Tactile Stage Path */}
        <div className="space-y-[var(--phi-space-md)] sm:space-y-[var(--phi-space-lg)] min-w-0">
          {/* Active World & Unit Card — Refined surface with subtle ambient world tint */}
          <section
            className="kq-card overflow-hidden"
            style={{
              backgroundImage: `linear-gradient(135deg, ${spec.accentColorHex}14 0%, transparent 56%)`,
            }}
          >
            <div className="h-1.5 w-full" style={{ backgroundColor: spec.accentColorHex }} />
            <div className="p-4 sm:p-[var(--phi-space-lg)] space-y-4">
              <div className="kq-world-heading flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <World3DMedallion
                    worldNumber={spec.number}
                    theme={spec.pathTheme}
                    size={48}
                    locked={!currentUnitUnlocked}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--kq-muted)] flex flex-wrap items-center gap-1.5">
                      <span>World {spec.number} of 12 · {spec.title}</span>
                      {!currentUnitUnlocked && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                          <Lock className="w-3 h-3" /> Showcase
                        </span>
                      )}
                    </p>
                    <h2 className="text-lg sm:text-xl font-extrabold text-[var(--kq-text)] leading-tight tracking-tight">
                      {currentUnit.title}
                    </h2>
                    <p className="text-xs text-[var(--kq-muted)] mt-0.5">
                      {mindWorld.parameterName} · Level {masteryInfo.current.level}/5
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setModalWorldId(currentChapter.spec.id);
                    setModalTab('worlds');
                    setShowSwitchModal(true);
                  }}
                  className="kq-btn-secondary min-h-[38px] px-3 text-xs font-semibold flex items-center gap-1 shrink-0"
                >
                  {copy.chaptersBtn} <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* 5-Level Mastery Progress */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between text-xs text-[var(--kq-muted)] tabular-nums gap-2">
                  <span>
                    {copy.unitProgressLabel}: {unitStats.completed}/{unitStats.total} ({chapterStats.pct}%)
                    {!isChildSafe ? ` · ${worldExplorers.toLocaleString()} exploring today` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowWorldGames((v) => !v)}
                    className="font-semibold text-[var(--kq-accent-ink)] hover:underline flex items-center gap-0.5 cursor-pointer shrink-0"
                  >
                    <span>8 Games</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${showWorldGames ? 'rotate-180' : ''}`}
                    />
                  </button>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {mindWorld.levels.map((lv) => {
                    const reached = masteryInfo.current.level >= lv.level;
                    return (
                      <div
                        key={lv.level}
                        title={`Level ${lv.level}: ${lv.title}`}
                        className="h-1.5 rounded-full transition-colors"
                        style={{
                          backgroundColor: reached ? spec.accentColorHex : 'var(--kq-surface-tint)',
                        }}
                      />
                    );
                  })}
                </div>

                {showWorldGames && (
                  <div className="kq-panel-fade pt-2 grid grid-cols-2 gap-x-4 gap-y-1 border-t border-[var(--kq-border)] mt-2">
                    {mindWorld.games.map((g, gIdx) => {
                      const taskIdx = currentUnit.tasks.findIndex((t) => t.gameName === g.name);
                      const resolvedIdx = taskIdx >= 0 ? taskIdx : gIdx % currentUnit.tasks.length;
                      const matchingTask = currentUnit.tasks[resolvedIdx];
                      const unlocked = isTaskPlayable(resolvedIdx);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => {
                            if (!unlocked) {
                              showLockedToast('Finish the previous stage first');
                              return;
                            }
                            onStartTask(currentChapter, matchingTask, currentUnit.title);
                          }}
                          className={`py-2 text-left border-b border-[var(--kq-border)]/60 transition-colors flex items-center justify-between gap-2 ${
                            unlocked
                              ? 'hover:text-[var(--kq-accent-ink)] cursor-pointer'
                              : 'opacity-55 cursor-not-allowed'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[var(--kq-text)] truncate">{g.name}</p>
                            <p className="text-[11px] text-[var(--kq-muted)] truncate">{g.tagline}</p>
                          </div>
                          {!unlocked && <Lock className="w-3.5 h-3.5 text-[var(--kq-muted)] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Compact direct jump to active stage (secondary to Today's Workout hero) */}
              <button
                type="button"
                onClick={handleDirectStart}
                className="kq-btn-secondary w-full min-h-[44px] px-4 text-sm font-bold flex items-center justify-center gap-2"
              >
                <Play className="w-3.5 h-3.5 fill-current shrink-0 text-[var(--kq-accent)]" />
                <span className="truncate">
                  {isViewingDifferentFromResume
                    ? `Resume W${resumeChapter.spec.number} U${resumeUnitIndex + 1}`
                    : `Play ${resumeTask.skin}`}
                </span>
              </button>

              {/* Sculpted Unit Tags Strip + World Stepper (tap any unit/world to showcase with transition) */}
              <div className="space-y-2.5 pt-2.5 border-t border-[var(--kq-border)]">
                <div
                  className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
                  aria-label="Units in this world"
                >
                  {currentChapter.units.map((u, idx) => {
                    const unlocked = isUnitUnlocked(
                      currentChapterIndex,
                      idx,
                      CHAPTERS,
                      gameProgress.taskRecords
                    );
                    const completed = isUnitCompleted(u, gameProgress.taskRecords);
                    const active = idx === safeUnitIdx;
                    return (
                      <Unit3DTag
                        key={u.id}
                        unitNumber={idx + 1}
                        label={`Unit ${idx + 1}`}
                        theme={spec.pathTheme}
                        active={active}
                        completed={completed}
                        locked={!unlocked}
                        onClick={() => onSelectChapterUnit(spec.id, idx)}
                      />
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--kq-muted)]">
                  {prevChapter ? (
                    <button
                      type="button"
                      onClick={() => onSelectChapterUnit(prevChapter.spec.id, 0)}
                      className="min-h-[34px] px-2.5 rounded-xl hover:bg-[var(--kq-surface-tint)] flex items-center gap-1 cursor-pointer"
                      aria-label="Previous Chapter"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" /> W{prevChapter.spec.number}
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold text-[var(--kq-muted)]">
                      World 1 Start
                    </span>
                  )}

                  {nextChapter && (
                    <button
                      type="button"
                      onClick={() => onSelectChapterUnit(nextChapter.spec.id, 0)}
                      className={`min-h-[34px] px-2.5 rounded-xl flex items-center gap-1 cursor-pointer ${
                        nextChapterUnlocked
                          ? 'text-[var(--kq-accent-ink)] font-semibold hover:bg-[var(--kq-accent-soft)]'
                          : 'text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)] hover:text-[var(--kq-text)]'
                      }`}
                      aria-label={
                        nextChapterUnlocked
                          ? 'Next Chapter'
                          : `Showcase World ${nextChapter.spec.number} (Locked)`
                      }
                    >
                      {!nextChapterUnlocked && <Lock className="w-3 h-3" />}
                      <span>W{nextChapter.spec.number}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Interactive Learning Stage Path (Option B physical tactile joy) */}
          <section className="kq-card p-4 sm:p-5 flex flex-col items-center">
            <div className="w-full flex items-center justify-between gap-2 pb-3 mb-2 border-b border-[var(--kq-border)]">
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-[var(--kq-text)] truncate flex items-center gap-2">
                  <Unit3DBadge
                    unitNumber={safeUnitIdx + 1}
                    theme={spec.pathTheme}
                    size={28}
                    active
                    completed={isUnitCompleted(currentUnit, gameProgress.taskRecords)}
                  />
                  <span>
                    Stage Path · Unit {safeUnitIdx + 1}/{currentChapter.units.length}
                  </span>
                </h2>
                <p className="text-xs text-[var(--kq-muted)] truncate tabular-nums">
                  {unitStats.completed}/{unitStats.total} cleared · {spec.subtitle}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {nextPlayableIndex >= 4 && (
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('kq-active-stage-node');
                      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className="kq-btn-secondary min-h-[34px] px-2.5 text-xs text-[var(--kq-accent-ink)] whitespace-nowrap"
                  >
                    Stage {nextPlayableIndex + 1} ↓
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    playFeedbackSound('unlock', soundEnabled, 1);
                    setQuoTipIndex((prev) =>
                      prev === null ? 0 : (prev + 1) % QUO_COMPANION_LINES.length
                    );
                  }}
                  className="rounded-xl p-1 hover:bg-[var(--kq-surface-tint)] transition-transform active:scale-95 shrink-0 cursor-pointer"
                  title="Tap Quo for a mind-power tip"
                  aria-label="Tap Quo companion for a tip"
                >
                  <QuoMascot expression={quoExpression} size={40} animate={false} />
                </button>
              </div>
            </div>

            {/* Simple universal symbol legend so first-time learners understand instantly */}
            <div
              className="w-full flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pb-2.5 mb-1 text-[11px] font-medium text-[var(--kq-muted)]"
              aria-label="Stage map guide"
            >
              <span className="inline-flex items-center gap-1">
                <Play className="w-3 h-3 text-[var(--kq-accent)] fill-current" aria-hidden="true" />
                <span>Play</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" strokeWidth={3} aria-hidden="true" />
                <span>Done</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Lock className="w-3 h-3" strokeWidth={2.5} aria-hidden="true" />
                <span>Locked</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Star className="w-3 h-3 text-amber-500 fill-amber-500" aria-hidden="true" />
                <span>Stars</span>
              </span>
            </div>

            {quoTipIndex !== null && (
              <div className="w-full mb-3 px-3.5 py-2.5 rounded-xl bg-[var(--kq-accent-soft)] text-xs font-medium text-[var(--kq-text)] flex items-center justify-between gap-2">
                <span className="min-w-0 flex-1">{QUO_COMPANION_LINES[quoTipIndex]}</span>
                <button
                  type="button"
                  onClick={() => setQuoTipIndex(null)}
                  className="min-w-[32px] min-h-[32px] flex items-center justify-center text-[var(--kq-muted)] hover:text-[var(--kq-text)] shrink-0 cursor-pointer"
                  aria-label="Dismiss tip"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div
              className="relative w-full max-w-[356px] mx-auto mt-4 pb-8"
              style={{ height: `${svgHeight + 80}px` }}
            >
              <ThemedPathRenderer
                pathTheme={spec.pathTheme}
                accentColorHex={spec.accentColorHex}
                themeMode={themeMode}
                coords={nodeCoords}
                segmentUnlocked={segmentUnlocked}
                svgHeight={svgHeight}
                landmarkEmojis={currentUnit.landmarkEmojis}
              />

              {currentUnit.tasks.map((task, idx) => {
                const rec = gameProgress.taskRecords[task.id];
                const stars = rec?.stars ?? 0;
                const completed = isTaskCompleted(task.id, gameProgress.taskRecords);
                const unlocked = isTaskPlayable(idx);
                const isNextActive = unlocked && !completed;
                const coord = nodeCoords[idx] ?? { x: 150, y: 38 + idx * rowStepPx };
                const isBoss = task.type === 'BOSS';
                const isMystery = task.type === 'MYSTERY';

                return (
                  <div
                    key={task.id}
                    id={isNextActive ? 'kq-active-stage-node' : undefined}
                    className="absolute -translate-x-1/2 -translate-y-7 flex flex-col items-center w-40 sm:w-44"
                    style={{ left: `${(coord.x / 300) * 100}%`, top: `${coord.y}px` }}
                  >
                    <button
                      onClick={() => {
                        if (!unlocked) {
                          showLockedToast(copy.completePrevFirst);
                          return;
                        }
                        onStartTask(currentChapter, task, currentUnit.title);
                      }}
                      className={`relative w-14 h-14 rounded-full border-2 flex items-center justify-center transition-transform ${
                        !unlocked
                          ? 'bg-[var(--kq-surface-tint)] border-[var(--kq-border)] text-[var(--kq-muted)] cursor-not-allowed'
                          : isNextActive
                            ? 'node-3d kq-next-stage-glow border-white dark:border-[#0F1115] ring-[4px] ring-[var(--kq-accent)]/60 text-white scale-105 hover:scale-110'
                            : 'node-3d border-white dark:border-[#0F1115] text-white hover:scale-105'
                      }`}
                      style={
                        unlocked
                          ? {
                              backgroundColor: completed
                                ? '#6D3DF5'
                                : isBoss
                                  ? '#D97706'
                                  : isMystery
                                    ? '#2563EB'
                                    : spec.accentColorHex,
                            }
                          : undefined
                      }
                      aria-label={!unlocked ? `${task.skin} (Locked)` : task.skin}
                    >
                      <span className={!unlocked ? 'opacity-55' : ''}>
                        <TaskNodeVisual task={task} className="w-6 h-6" />
                      </span>

                      {!unlocked ? (
                        <span
                          className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[var(--kq-surface)] border border-[var(--kq-border)] text-[var(--kq-muted)] flex items-center justify-center"
                          aria-hidden="true"
                        >
                          <Lock className="w-2.5 h-2.5" strokeWidth={2.5} />
                        </span>
                      ) : completed ? (
                        <span
                          className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[var(--kq-surface)] border border-emerald-600 text-emerald-700 dark:text-emerald-400 flex items-center justify-center"
                          aria-hidden="true"
                        >
                          <Check className="w-3 h-3" strokeWidth={3} />
                        </span>
                      ) : isNextActive ? (
                        <span
                          className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[var(--kq-surface)] border border-[var(--kq-accent)] text-[var(--kq-accent)] flex items-center justify-center"
                          aria-hidden="true"
                        >
                          <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                        </span>
                      ) : null}
                    </button>

                    <div
                      className={`mt-2 max-w-full px-2.5 py-1 rounded-xl text-center ${
                        isNextActive
                          ? 'bg-[var(--kq-accent)] text-white shadow-sm'
                          : 'bg-[var(--kq-surface)]/92'
                      } ${!unlocked ? 'opacity-65' : ''}`}
                    >
                      <p
                        className={`text-xs sm:text-[13px] font-semibold leading-snug truncate tabular-nums ${
                          isNextActive ? 'text-white' : 'text-[var(--kq-text)]'
                        }`}
                      >
                        {isBoss ? '👑 ' : isMystery ? '✨ ' : ''}
                        {task.skin}
                      </p>
                      {isNextActive && (
                        <p className="text-[11px] font-bold text-white/95 leading-tight mt-0.5 flex items-center justify-center gap-1">
                          <Play className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                          <span>Tap to play</span>
                        </p>
                      )}
                      {completed && (
                        <div className="flex items-center justify-center gap-0.5 mt-1">
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= stars ? 'text-amber-500 fill-amber-500' : 'text-[var(--kq-border)]'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Star Milestone Checkpoints every 3 stages along the path */}
              {currentUnit.tasks.map((task, idx) => {
                if ((idx + 1) % 3 !== 0 || idx === currentUnit.tasks.length - 1) return null;
                const coord = nodeCoords[idx] ?? { x: 150, y: 38 + idx * rowStepPx };
                const milestoneStars = currentUnit.tasks
                  .slice(0, idx + 1)
                  .reduce((sum, t) => sum + (gameProgress.taskRecords[t.id]?.stars ?? 0), 0);
                const maxStars = (idx + 1) * 3;
                const sideClass = coord.x >= 150 ? 'left-1.5' : 'right-1.5';
                const reached = milestoneStars >= Math.ceil(maxStars * 0.5);
                return (
                  <div
                    key={`ms-${task.id}`}
                    className={`absolute ${sideClass} -translate-y-1/2 pointer-events-none select-none flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums border ${
                      reached
                        ? 'bg-amber-500/15 border-amber-500/35 text-amber-700 dark:text-amber-300'
                        : 'bg-[var(--kq-surface)]/85 border-[var(--kq-border)] text-[var(--kq-muted)]'
                    }`}
                    style={{ top: `${coord.y + rowStepPx / 2}px` }}
                    aria-hidden="true"
                  >
                    <Star
                      className={`w-2.5 h-2.5 ${
                        reached ? 'text-amber-500 fill-amber-500' : 'text-[var(--kq-muted)]'
                      }`}
                    />
                    <span>{milestoneStars}</span>
                  </div>
                );
              })}

              {/* Guardian Finale Node */}
              {(() => {
                const gIdx = currentUnit.tasks.length;
                const gRec = gameProgress.taskRecords[currentChapter.guardianTask.id];
                const gStars = gRec?.stars ?? 0;
                const gCompleted = isTaskCompleted(
                  currentChapter.guardianTask.id,
                  gameProgress.taskRecords
                );
                const guardianUnlocked = isGuardianUnlocked(
                  currentChapterIndex,
                  CHAPTERS,
                  gameProgress.taskRecords
                );
                const gCoord = nodeCoords[gIdx] ?? { x: 150, y: 38 + gIdx * rowStepPx };
                return (
                  <div
                    className="absolute -translate-x-1/2 -translate-y-6 flex flex-col items-center w-36 sm:w-44"
                    style={{ left: `${(gCoord.x / 300) * 100}%`, top: `${gCoord.y}px` }}
                  >
                    <button
                      onClick={() => {
                        if (!guardianUnlocked) {
                          showLockedToast(
                            `Clear all ${currentChapter.units.length} units first (${chapterStats.unitsCompleted}/${currentChapter.units.length}) 🔒`
                          );
                          return;
                        }
                        onStartTask(currentChapter, currentChapter.guardianTask, `${spec.title} Finale`);
                      }}
                      className={`relative w-15 h-15 rounded-full border-2 flex items-center justify-center text-2xl transition-transform ${
                        guardianUnlocked
                          ? 'node-3d bg-[#111318] text-white border-amber-400 hover:scale-105'
                          : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)] border-[var(--kq-border)] cursor-not-allowed'
                      }`}
                      aria-label={
                        guardianUnlocked
                          ? currentChapter.guardianTask.skin
                          : `${currentChapter.guardianTask.skin} (Locked)`
                      }
                    >
                      <span className={guardianUnlocked ? '' : 'opacity-55 grayscale'}>
                        {spec.guideEmoji}
                      </span>

                      {!guardianUnlocked ? (
                        <span
                          className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[var(--kq-surface)] border border-[var(--kq-border)] text-[var(--kq-muted)] flex items-center justify-center"
                          aria-hidden="true"
                        >
                          <Lock className="w-2.5 h-2.5" strokeWidth={2.5} />
                        </span>
                      ) : gCompleted ? (
                        <span
                          className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[var(--kq-surface)] border border-amber-500 text-amber-600 dark:text-amber-400 flex items-center justify-center"
                          aria-hidden="true"
                        >
                          <Check className="w-3 h-3" strokeWidth={3} />
                        </span>
                      ) : null}
                    </button>
                    <div
                      className={`mt-2 max-w-full px-3 py-1 rounded-xl text-center ${
                        guardianUnlocked
                          ? 'bg-[#111318] text-white'
                          : 'bg-[var(--kq-surface)]/92 text-[var(--kq-muted)]'
                      }`}
                    >
                      <p className="text-xs sm:text-[13px] font-semibold truncate">
                        🏆 {currentChapter.guardianTask.skin}
                      </p>
                      {gCompleted && (
                        <div className="flex items-center justify-center gap-0.5 mt-1">
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              className={`w-3 h-3 ${
                                s <= gStars ? 'text-amber-400 fill-amber-400' : 'text-white/30'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (Sticky Rail on Desktop): Gentle Reminders & Daily Hub */}
        <div className="space-y-5 lg:space-y-6 min-w-0">
          {dailyWorkoutDoneToday && !isChildSafe && onWatchAdForSparks && rewardedAdsRemaining > 0 && (
            <button
              type="button"
              disabled={adBusy}
              onClick={async () => {
                setAdBusy(true);
                try {
                  await onWatchAdForSparks();
                } finally {
                  setAdBusy(false);
                }
              }}
              className="kq-btn-secondary w-full min-h-[44px] px-4 text-xs font-bold flex items-center justify-center gap-1.5 text-[var(--kq-accent-ink)] disabled:opacity-50"
            >
              <PlayCircle className="w-4 h-4 shrink-0" />
              <span>{ui.watchBonusAd}</span>
            </button>
          )}

          {/* Gentle Evening Streak Reminder (only when reminders enabled, today untouched, late day) */}
          {showEveningReminder && streak.todayTasksCompleted === 0 && (
            <section className="rounded-2xl bg-[#6D3DF5]/10 border border-[#6D3DF5]/25 px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Bell className="w-4 h-4 text-[#6D3DF5] dark:text-violet-300 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--kq-text)]">
                    {ui.quickEveningRound}
                  </p>
                  <p className="text-[11px] text-[var(--kq-muted)] truncate">
                    {streak.currentStreak >= 2
                      ? `${streak.currentStreak}d · ${ui.eveningReminderDefault}`
                      : ui.eveningReminderDefault}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleDirectStart}
                  className="kq-btn-primary px-3 py-1.5 text-xs min-h-[34px] whitespace-nowrap"
                >
                  {ui.startShort}
                </button>
                {onDismissEveningReminder && (
                  <button
                    type="button"
                    onClick={onDismissEveningReminder}
                    aria-label={ui.dismissLabel}
                    className="w-8 h-8 rounded-full text-[var(--kq-muted)] flex items-center justify-center hover:text-[var(--kq-text)]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </section>
          )}

          {/* Streak Protection Banner (only when streak >= 2 and untouched today) */}
          {!showEveningReminder && streak.currentStreak >= 2 && streak.todayTasksCompleted === 0 && (
            <section className="rounded-2xl bg-amber-500/10 border border-amber-500/25 px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <StreakFlame days={streak.currentStreak} size={20} lit />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--kq-text)]">
                    Keep your {streak.currentStreak}-day streak
                  </p>
                  <p className="text-[11px] text-[var(--kq-muted)] truncate">
                    Finish one stage today.
                  </p>
                </div>
              </div>
              <button
                onClick={handleDirectStart}
                className="kq-btn-secondary px-3 py-1.5 text-xs min-h-[34px] shrink-0 whitespace-nowrap"
              >
                Play
              </button>
            </section>
          )}

          {dueReviewCount > 0 && (
            <button
              onClick={onStartMistakeReview}
              className="kq-card w-full px-4 py-3.5 text-xs font-semibold text-[var(--kq-accent-ink)] hover:bg-[var(--kq-accent-soft)] flex items-center justify-between transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Target className="w-4 h-4 shrink-0" />
                <span>
                  {copy.mistakeTuneUp} ({dueReviewCount} due)
                </span>
              </span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          )}

          {/* Compact 3-Tab Daily Hub (Single-level container with hairline dividers) */}
          <section id="kq-daily-hub" className="kq-card overflow-hidden">
            <div
              role="tablist"
              aria-label="Daily Hub"
              className="grid grid-cols-3 border-b border-[var(--kq-border)]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={hubTab === 'streak'}
                onClick={() => setHubTab('streak')}
                className={`relative min-h-[42px] px-2 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  hubTab === 'streak'
                    ? 'text-[var(--kq-text)]'
                    : 'text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                }`}
              >
                <StreakFlame
                  days={streak.currentStreak}
                  size={16}
                  lit={streak.todayTasksCompleted > 0 || streak.currentStreak > 0}
                />
                <span className="truncate">{streak.currentStreak}d</span>
                {hubTab === 'streak' && (
                  <span className="absolute bottom-0 inset-x-3 h-[2px] bg-[var(--kq-accent)] rounded-t-full" />
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={hubTab === 'quests'}
                onClick={() => setHubTab('quests')}
                className={`relative min-h-[42px] px-2 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  hubTab === 'quests'
                    ? 'text-[var(--kq-text)]'
                    : 'text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                }`}
              >
                <Gift className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Quests ({completedQuestsCount}/3)</span>
                {hasClaimableQuest && hubTab !== 'quests' && (
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-[var(--kq-accent)] shrink-0"
                  />
                )}
                {hubTab === 'quests' && (
                  <span className="absolute bottom-0 inset-x-3 h-[2px] bg-[var(--kq-accent)] rounded-t-full" />
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={hubTab === 'vault'}
                onClick={() => setHubTab('vault')}
                className={`relative min-h-[42px] px-2 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  hubTab === 'vault'
                    ? 'text-[var(--kq-text)]'
                    : 'text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="truncate tabular-nums">{gameProgress.sparks} Sparks</span>
                {hubTab === 'vault' && (
                  <span className="absolute bottom-0 inset-x-3 h-[2px] bg-[var(--kq-accent)] rounded-t-full" />
                )}
              </button>
            </div>

            <div className="p-4">
              {hubTab === 'streak' && (
                <div key="hub-streak" className="kq-panel-fade space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[var(--kq-text)] tabular-nums truncate">
                        {streak.currentStreak}-day streak · {weekCompletedCount}/7 days
                      </h3>
                      <p className="text-xs text-[var(--kq-muted)] tabular-nums">
                        {todayXp} {copy.xpLabel} today · {streak.xp} total
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onTogglePinWidget}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors shrink-0 cursor-pointer ${
                        streak.widgetPinned
                          ? 'bg-[var(--kq-accent-soft)] text-[var(--kq-accent-ink)] border-[var(--kq-accent)]/30'
                          : 'border-[var(--kq-border)] text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                      }`}
                    >
                      {streak.widgetPinned ? copy.pinnedLabel : copy.pinWidget}
                    </button>
                  </div>

                  <div className="grid grid-cols-7 gap-1">
                    {weekDays.map((day) => (
                      <div key={day.key} className="flex flex-col items-center gap-1">
                        <span
                          className={`text-[11px] font-medium ${
                            day.isCompleted
                              ? 'text-amber-600 dark:text-amber-400'
                              : day.isToday
                                ? 'text-[var(--kq-accent-ink)]'
                                : 'text-[var(--kq-muted)]'
                          }`}
                        >
                          {day.label}
                        </span>
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold transition-transform ${
                            day.isCompleted
                              ? 'bg-gradient-to-br from-amber-400/25 via-orange-500/20 to-amber-500/30 ring-1 ring-amber-500/50 shadow-[0_0_12px_-2px_rgba(245,158,11,0.55)] scale-105'
                              : day.isToday
                                ? 'border-2 border-dashed border-[var(--kq-accent)] text-[var(--kq-accent-ink)]'
                                : 'border border-[var(--kq-border)] text-[var(--kq-muted)]'
                          }`}
                        >
                          {day.isCompleted ? (
                            <StreakFlame days={Math.max(1, streak.currentStreak)} size={22} lit />
                          ) : (
                            <span className="tabular-nums">{day.dayNumber}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {(() => {
                    const nextMs = getNextStreakMilestone(streak.currentStreak);
                    if (!nextMs) return null;
                    return (
                      <div className="pt-3 border-t border-[var(--kq-border)] space-y-1.5">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <span className="font-medium text-[var(--kq-text)] flex items-center gap-1.5 truncate">
                            <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            {ui.nextMilestonePrefix}: {nextMs.milestone.days}-day {nextMs.milestone.title}
                          </span>
                          <span className="text-[var(--kq-muted)] tabular-nums shrink-0">
                            {nextMs.daysRemaining}d · +{nextMs.milestone.rewardSparks} Sparks
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${nextMs.progressPct}%`,
                              backgroundColor: nextMs.milestone.accentHex,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })()}

                  <div className="pt-3 border-t border-[var(--kq-border)] space-y-1.5">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-medium text-[var(--kq-text)] flex items-center gap-1.5 truncate">
                        <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        Rank {mindRank.tier}: {mindRank.title}
                      </span>
                      <span className="text-[var(--kq-muted)] tabular-nums shrink-0">
                        {mindRank.nextTitle ? `${mindRank.xpToNext} XP left` : 'Max'}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300 bg-[var(--kq-accent)]"
                        style={{ width: `${mindRank.progressPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={onStartDailyChallenge}
                      className="kq-btn-secondary flex-1 min-h-[38px] px-3 text-xs"
                    >
                      {copy.dailyBlitz}
                    </button>
                    {nextChapter && (
                      <button
                        type="button"
                        onClick={() => onSelectChapterUnit(nextChapter.spec.id, 0)}
                        className={`kq-btn-secondary flex-1 min-h-[38px] px-3 text-xs flex items-center justify-center gap-1 truncate cursor-pointer ${
                          !nextChapterUnlocked ? 'opacity-80 hover:opacity-100' : ''
                        }`}
                      >
                        {!nextChapterUnlocked && <Lock className="w-3 h-3 shrink-0" />}
                        <span className="truncate">
                          {nextChapterUnlocked ? `Next: W${nextChapter.spec.number}` : `Preview W${nextChapter.spec.number}`}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {hubTab === 'quests' && (
                <div key="hub-quests" className="kq-panel-fade space-y-3">
                  <div className="divide-y divide-[var(--kq-border)]">
                    {questSummary.quests.map((q) => {
                      const pct = Math.min(100, (q.progress / Math.max(1, q.target)) * 100);
                      return (
                        <div key={q.id} className="py-2.5 first:pt-0 flex items-center gap-3">
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                              q.completed
                                ? 'bg-emerald-500 text-white'
                                : 'border border-[var(--kq-border)]'
                            }`}
                          >
                            {q.completed && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>

                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-medium text-[var(--kq-text)] truncate">
                                {q.title}
                              </p>
                              {!q.claimed && !(q.completed && onClaimDailyQuest) && (
                                <span className="text-[11px] text-[var(--kq-muted)] tabular-nums shrink-0">
                                  {q.progress}/{q.target}
                                </span>
                              )}
                            </div>
                            <div className="h-1 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  q.completed ? 'bg-emerald-500' : 'bg-[var(--kq-accent)]'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          {q.claimed ? (
                            <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
                              Claimed
                            </span>
                          ) : q.completed && onClaimDailyQuest ? (
                            <button
                              type="button"
                              onClick={() => onClaimDailyQuest(q.id, q.rewardSparks)}
                              className="kq-btn-primary min-h-[28px] px-2.5 text-xs shrink-0 whitespace-nowrap"
                            >
                              +{q.rewardSparks}
                            </button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={!questSummary.chestReady}
                    onClick={() => setShowChestModal(true)}
                    className={`w-full min-h-[40px] px-3.5 text-xs font-semibold flex items-center justify-between gap-2 transition-colors rounded-xl ${
                      questSummary.chestReady
                        ? 'kq-btn-primary'
                        : questSummary.chestOpened
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 cursor-default'
                          : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)] cursor-not-allowed'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Gift className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {questSummary.chestOpened
                          ? 'Mystery Chest Opened'
                          : questSummary.chestReady
                            ? 'Open Mystery Chest'
                            : 'Mystery Chest (+20 Sparks)'}
                      </span>
                    </span>
                    <span className="tabular-nums text-[11px] shrink-0">
                      {questSummary.chestReady ? 'Claim →' : `${completedQuestsCount}/3`}
                    </span>
                  </button>
                </div>
              )}

              {hubTab === 'vault' && (
                <div key="hub-vault" className="kq-panel-fade space-y-3">
                  <div className="flex items-center justify-between text-xs pb-2.5 border-b border-[var(--kq-border)]">
                    <span className="flex items-center gap-1.5 font-medium text-[var(--kq-text)] tabular-nums">
                      <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                      {unlimitedHeartsActive ? '∞' : resources.heartsRemaining}
                    </span>
                    <span className="flex items-center gap-1.5 font-medium text-[var(--kq-text)] tabular-nums">
                      <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                      {unlimitedHintsActive ? '∞' : resources.hintsRemaining}
                      <span className="text-[var(--kq-muted)] font-normal">
                        {unlimitedHintsActive
                          ? copy.activeLabel
                          : resources.hintsRemaining < 3
                            ? formatCountdown(resources.hintRefillAtMs, nowMs)
                            : copy.fullLabel}
                      </span>
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={gameProgress.sparks < 15 || doubleXpActive}
                      onClick={() => onBuyPowerUp('double_xp')}
                      className="kq-btn-secondary p-2.5 disabled:opacity-45 text-left space-y-0.5 min-h-[54px]"
                    >
                      <p className="text-xs font-semibold text-[var(--kq-text)] flex items-center gap-1">
                        <Zap className="w-3.5 h-3.5 text-[var(--kq-accent)] shrink-0" /> 2× XP
                      </p>
                      <p className="text-[11px] text-[var(--kq-muted)] tabular-nums">
                        {doubleXpActive && gameProgress.doubleXpUntilMs
                          ? formatCountdown(gameProgress.doubleXpUntilMs, nowMs)
                          : '15 Sparks'}
                      </p>
                    </button>

                    <button
                      type="button"
                      disabled={gameProgress.sparks < 20 || gameProgress.streakFreezes >= 2}
                      onClick={() => onBuyPowerUp('streak_freeze')}
                      className="kq-btn-secondary p-2.5 disabled:opacity-45 text-left space-y-0.5 min-h-[54px]"
                    >
                      <p className="text-xs font-semibold text-[var(--kq-text)] flex items-center gap-1">
                        <Shield className="w-3.5 h-3.5 text-sky-500 shrink-0" /> Freeze
                      </p>
                      <p className="text-[11px] text-[var(--kq-muted)] tabular-nums">
                        {gameProgress.streakFreezes}/2 · 20
                      </p>
                    </button>

                    <button
                      type="button"
                      disabled={gameProgress.sparks < 10 || resources.heartsRemaining >= 5}
                      onClick={() => onBuyPowerUp('heart_refill')}
                      className="kq-btn-secondary p-2.5 disabled:opacity-45 text-left space-y-0.5 min-h-[54px]"
                    >
                      <p className="text-xs font-semibold text-[var(--kq-text)] flex items-center gap-1">
                        <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 shrink-0" /> +1
                      </p>
                      <p className="text-[11px] text-[var(--kq-muted)] tabular-nums">10 Sparks</p>
                    </button>
                  </div>

                  {onSelectQuoAccessory && (
                    <div className="pt-2.5 border-t border-[var(--kq-border)] space-y-2">
                      <p className="text-xs font-medium text-[var(--kq-muted)]">Quo Style</p>
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                        {QUO_ACCESSORIES.map((acc) => {
                          const owned =
                            acc.costSparks === 0 ||
                            (gameProgress.unlockedQuoAccessories ?? []).includes(acc.id);
                          const equipped = (gameProgress.quoAccessoryId ?? 'classic') === acc.id;
                          const canAfford = gameProgress.sparks >= acc.costSparks;
                          return (
                            <button
                              key={acc.id}
                              type="button"
                              disabled={!owned && !canAfford}
                              onClick={() => onSelectQuoAccessory(acc.id, acc.costSparks)}
                              className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors shrink-0 cursor-pointer disabled:opacity-45 ${
                                equipped
                                  ? 'bg-[var(--kq-accent-soft)] text-[var(--kq-accent-ink)] border-[var(--kq-accent)]/40'
                                  : 'bg-[var(--kq-surface)] text-[var(--kq-text)] border-[var(--kq-border)] hover:bg-[var(--kq-surface-tint)]'
                              }`}
                            >
                              {acc.name}
                              {!owned ? ` (${acc.costSparks})` : equipped ? ' ✓' : ''}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {!isChildSafe && (onWatchAdForSparks || onWatchAdForHeart || onWatchAdForStreakFreeze) && (
                    <div className="pt-2.5 border-t border-[var(--kq-border)] space-y-2">
                      <div className="flex items-center justify-between text-xs text-[var(--kq-muted)]">
                        <span className="flex items-center gap-1.5">
                          <PlayCircle className="w-3.5 h-3.5 text-[var(--kq-accent)]" />
                          Free Boosts
                        </span>
                        <span className="tabular-nums">{rewardedAdsRemaining} left</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {onWatchAdForSparks && (
                          <button
                            type="button"
                            disabled={adBusy || rewardedAdsRemaining <= 0}
                            onClick={async () => {
                              setAdBusy(true);
                              try {
                                await onWatchAdForSparks();
                              } finally {
                                setAdBusy(false);
                              }
                            }}
                            className="kq-btn-secondary min-h-[36px] px-3 text-xs flex items-center justify-center gap-1.5 disabled:opacity-45"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span>+10 Sparks</span>
                          </button>
                        )}
                        {!unlimitedHeartsActive && resources.heartsRemaining < 5 && onWatchAdForHeart ? (
                          <button
                            type="button"
                            disabled={adBusy || rewardedAdsRemaining <= 0}
                            onClick={async () => {
                              setAdBusy(true);
                              try {
                                await onWatchAdForHeart();
                              } finally {
                                setAdBusy(false);
                              }
                            }}
                            className="kq-btn-secondary min-h-[36px] px-3 text-xs flex items-center justify-center gap-1.5 disabled:opacity-45"
                          >
                            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 shrink-0" />
                            <span>+1 Heart</span>
                          </button>
                        ) : onWatchAdForStreakFreeze ? (
                          <button
                            type="button"
                            disabled={adBusy || rewardedAdsRemaining <= 0 || gameProgress.streakFreezes >= 2}
                            onClick={async () => {
                              setAdBusy(true);
                              try {
                                await onWatchAdForStreakFreeze();
                              } finally {
                                setAdBusy(false);
                              }
                            }}
                            className="kq-btn-secondary min-h-[36px] px-3 text-xs flex items-center justify-center gap-1.5 disabled:opacity-45"
                          >
                            <Shield className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                            <span>Streak Freeze</span>
                          </button>
                        ) : null}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

        </div>
      </div>

      {/* Non-intrusive Native Feed Ad Slot (13+ only; strictly zero ads in Under-13 Safe Mode) */}
      <NativeFeedAdCard placement="home_feed" isChildSafe={isChildSafe} />

      {/* Viewport-anchored Locked Stage Toast */}
      {lockNotice &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 md:bottom-6 inset-x-0 z-50 flex justify-center px-4 pointer-events-none"
          >
            <div className="kq-toast-enter max-w-sm rounded-xl bg-[#111318] text-white border border-white/15 px-4 py-3 text-xs font-medium text-center flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-violet-300 shrink-0" />
              <span>{lockNotice}</span>
            </div>
          </div>,
          document.body
        )}

      {/* Chapter & Unit Switch Modal */}
      {showSwitchModal &&
        typeof document !== 'undefined' &&
        (() => {
          const modalChapter =
            CHAPTERS.find((c) => c.spec.id === modalWorldId) ?? currentChapter;
          const modalIsCurrentWorld = modalChapter.spec.id === currentChapter.spec.id;

          return createPortal(
            <div
              className="kq-modal-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-2 sm:p-4"
              role="dialog"
              aria-modal="true"
              aria-label={copy.chaptersBtn}
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowSwitchModal(false);
              }}
            >
              <div className="kq-modal-panel w-full max-w-xl max-h-[86dvh] flex flex-col overflow-hidden rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)]">
                <div className="shrink-0 px-5 pt-4 pb-3 border-b border-[var(--kq-border)] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-base sm:text-lg font-bold text-[var(--kq-text)] truncate">
                        Explore Worlds &amp; Units
                      </h2>
                      <p className="text-xs text-[var(--kq-muted)] truncate tabular-nums">
                        {copy.activeLabel}: W{currentChapter.spec.number} · {currentChapter.spec.title} ({overallPct}% complete)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowSwitchModal(false)}
                      className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-[var(--kq-muted)] hover:text-[var(--kq-text)] hover:bg-[var(--kq-surface-tint)] cursor-pointer shrink-0"
                      aria-label="Close"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div
                    className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--kq-surface-tint)]"
                    role="tablist"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={modalTab === 'worlds'}
                      onClick={() => setModalTab('worlds')}
                      className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        modalTab === 'worlds'
                          ? 'bg-[var(--kq-surface)] text-[var(--kq-text)] border border-[var(--kq-border)]'
                          : 'text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                      }`}
                    >
                      Worlds (12)
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={modalTab === 'units'}
                      onClick={() => setModalTab('units')}
                      className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer truncate px-2 ${
                        modalTab === 'units'
                          ? 'bg-[var(--kq-surface)] text-[var(--kq-text)] border border-[var(--kq-border)]'
                          : 'text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                      }`}
                    >
                      W{modalChapter.spec.number} Units ({modalChapter.units.length})
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">
                  {modalTab === 'worlds' ? (
                    <div className="divide-y divide-[var(--kq-border)]">
                      {CHAPTERS.map((ch, chIdx) => {
                        const isSelected = ch.spec.id === currentChapter.spec.id;
                        const worldUnlocked = isChapterUnlocked(
                          chIdx,
                          CHAPTERS,
                          gameProgress.taskRecords
                        );
                        const stats = getChapterStats(ch, gameProgress.taskRecords);

                        return (
                          <div
                            key={ch.spec.id}
                            className={`py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 ${
                              worldUnlocked ? '' : 'opacity-85'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                if (isSelected) {
                                  setModalWorldId(ch.spec.id);
                                  setModalTab('units');
                                  return;
                                }
                                setShowSwitchModal(false);
                                onSelectChapterUnit(ch.spec.id, 0);
                              }}
                              className="flex-1 min-w-0 text-left flex items-center gap-3 cursor-pointer"
                            >
                              <World3DMedallion
                                worldNumber={ch.spec.number}
                                theme={ch.spec.pathTheme}
                                size={40}
                                locked={!worldUnlocked}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-semibold text-[var(--kq-text)] truncate">
                                    {ch.spec.number}. {ch.spec.title}
                                  </p>
                                  {isSelected ? (
                                    <span className="text-[11px] font-medium text-[var(--kq-accent-ink)] shrink-0">
                                      {copy.activeLabel}
                                    </span>
                                  ) : !worldUnlocked ? (
                                    <Lock className="w-3.5 h-3.5 text-[var(--kq-muted)] shrink-0" />
                                  ) : null}
                                </div>
                                <p className="text-xs text-[var(--kq-muted)] truncate">
                                  {worldUnlocked ? ch.spec.themeEra : `Showcase preview · Tasks locked`}
                                </p>
                                <div className="mt-1.5 h-1 w-32 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
                                  <div
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${worldUnlocked ? Math.max(4, stats.pct) : 0}%`,
                                      backgroundColor: ch.spec.accentColorHex,
                                    }}
                                  />
                                </div>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setModalWorldId(ch.spec.id);
                                setModalTab('units');
                              }}
                              className="kq-btn-secondary min-h-[34px] px-2.5 text-xs flex items-center gap-1 shrink-0 cursor-pointer"
                            >
                              {worldUnlocked ? (
                                <>
                                  {stats.pct}% <ChevronRight className="w-3.5 h-3.5" />
                                </>
                              ) : (
                                <>
                                  <Lock className="w-3 h-3" /> Preview
                                </>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="pb-3 border-b border-[var(--kq-border)] flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <World3DMedallion
                            worldNumber={modalChapter.spec.number}
                            theme={modalChapter.spec.pathTheme}
                            size={38}
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[var(--kq-text)] truncate">
                              World {modalChapter.spec.number}: {modalChapter.spec.title}
                            </p>
                            <p className="text-xs text-[var(--kq-muted)] truncate">
                              {modalChapter.spec.themeEra}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setModalTab('worlds')}
                          className="kq-btn-secondary min-h-[34px] px-2.5 text-xs shrink-0"
                        >
                          All 12
                        </button>
                      </div>

                      <div className="divide-y divide-[var(--kq-border)]">
                        {(() => {
                          const modalChapterIdx = CHAPTERS.findIndex(
                            (c) => c.spec.id === modalChapter.spec.id
                          );
                          return modalChapter.units.map((u, idx) => {
                            const active = modalIsCurrentWorld && idx === safeUnitIdx;
                            const unitUnlocked = isUnitUnlocked(
                              modalChapterIdx,
                              idx,
                              CHAPTERS,
                              gameProgress.taskRecords
                            );
                            const unitDone = isUnitCompleted(u, gameProgress.taskRecords);
                            const uStats = getUnitStats(u, gameProgress.taskRecords);

                            return (
                              <button
                                key={u.id}
                                type="button"
                                onClick={() => {
                                  setShowSwitchModal(false);
                                  onSelectChapterUnit(modalChapter.spec.id, idx);
                                }}
                                className={`w-full py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                                  !unitUnlocked
                                    ? 'opacity-80 hover:opacity-100'
                                    : active
                                      ? 'text-[var(--kq-accent-ink)]'
                                      : 'hover:text-[var(--kq-accent-ink)]'
                                }`}
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <Unit3DBadge
                                    unitNumber={idx + 1}
                                    theme={modalChapter.spec.pathTheme}
                                    size={36}
                                    active={active}
                                    completed={unitDone}
                                    locked={!unitUnlocked}
                                  />
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-[var(--kq-text)] truncate">
                                      Unit {idx + 1}: {u.title}
                                    </p>
                                    <div className="mt-1 h-1 w-28 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
                                      <div
                                        className="h-full rounded-full"
                                        style={{
                                          width: `${unitUnlocked ? Math.max(4, uStats.pct) : 0}%`,
                                          backgroundColor: active
                                            ? 'var(--kq-accent)'
                                            : modalChapter.spec.accentColorHex,
                                        }}
                                      />
                                    </div>
                                  </div>
                                </div>
                                <span className="text-xs font-medium tabular-nums shrink-0 flex items-center gap-1">
                                  {!unitUnlocked ? (
                                    <Lock className="w-3.5 h-3.5 text-[var(--kq-muted)]" />
                                  ) : active ? (
                                    <>
                                      <Check className="w-3.5 h-3.5" />
                                      {uStats.pct}%
                                    </>
                                  ) : (
                                    `${uStats.pct}%`
                                  )}
                                </span>
                              </button>
                            );
                          });
                        })()}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>,
            document.body
          );
        })()}
    </div>
  );
};
