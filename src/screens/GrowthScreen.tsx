import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Brain,
  Calculator,
  CalendarCheck2,
  Flame,
  Layers,
  MessageSquare,
  Play,
  Puzzle,
  Share2,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  AppLanguage,
  AreaProgress,
  AvatarRecipe,
  COGNITIVE_AREAS,
  CognitiveAreaId,
  GameProgressState,
  StreakState,
} from '../types/knowiq';
import { getCopyDeck } from '../data/i18n';
import { areaLevelFromRating, computeCalibratedIqTelemetry } from '../engine/eloEngine';
import { buildMindCoachInsight, evaluateTrophies, getMindRank } from '../engine/gamification';
import { CognitiveRadarChart } from '../components/CognitiveRadarChart';
import { ShareStoryModal } from '../components/ShareStoryModal';
import growthMindCrystalImg from '../assets/images/growth_mind_crystal_1798274727653.jpg';
import { TrophyVaultSection } from '../components/TrophyVaultSection';
import { NativeFeedAdCard } from '../components/NativeFeedAdCard';
import { getUiStrings } from '../data/uiStrings';

type WindowFilter = 'Daily' | 'Weekly' | 'Monthly' | 'Annual';

export function formatLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

interface CognitivePillarDef {
  id: string;
  title: string;
  subtitle: string;
  accentHex: string;
  areas: CognitiveAreaId[];
  icon: React.ReactNode;
}

const COGNITIVE_PILLARS: CognitivePillarDef[] = [
  {
    id: 'logic_patterns',
    title: 'Logic & Patterns',
    subtitle: 'Shapes · Patterns · Puzzles',
    accentHex: '#6D3DF5',
    areas: ['fluid', 'logic', 'visual_spatial', 'creativity'],
    icon: <Brain className="w-4 h-4" />,
  },
  {
    id: 'memory_recall',
    title: 'Memory & Recall',
    subtitle: 'Remember · Recall · Match',
    accentHex: '#0E9F96',
    areas: ['working_memory', 'short_term', 'long_term'],
    icon: <Layers className="w-4 h-4" />,
  },
  {
    id: 'numbers_speed',
    title: 'Numbers & Speed',
    subtitle: 'Numbers · Fast Eyes',
    accentHex: '#EA580C',
    areas: ['quantitative', 'processing_speed'],
    icon: <Calculator className="w-4 h-4" />,
  },
  {
    id: 'verbal_social',
    title: 'Words & People',
    subtitle: 'Words · Facts · Feelings',
    accentHex: '#8B5CF6',
    areas: ['verbal', 'crystallized', 'family_relations', 'social_iq'],
    icon: <MessageSquare className="w-4 h-4" />,
  },
];

function getAreaDelta(prog?: AreaProgress): number {
  if (!prog || !prog.historyRatings || prog.historyRatings.length < 2) return 0;
  const latest = prog.historyRatings[prog.historyRatings.length - 1];
  const prev = prog.historyRatings[prog.historyRatings.length - 2];
  return Math.round(latest - prev);
}

function ratingToSkillScore(rating: number): number {
  return Math.max(60, Math.round(100 + (rating - 840) * 0.25));
}

export const GrowthScreen: React.FC<{
  language: AppLanguage;
  nickname: string;
  avatarRecipe: AvatarRecipe;
  inviteCode: string;
  chapterTitle: string;
  tasksCompleted?: number;
  streak: StreakState;
  gameProgress?: GameProgressState;
  areaProgress: Record<CognitiveAreaId, AreaProgress>;
  dueReviewCount?: number;
  isChildSafe?: boolean;
  onOpenMonthlyCheck: () => void;
  onStartMistakeReview?: () => void;
  onDrillArea?: (area: CognitiveAreaId, title: string) => void;
}> = ({
  language,
  nickname,
  avatarRecipe,
  inviteCode,
  chapterTitle,
  tasksCompleted,
  streak,
  gameProgress,
  areaProgress,
  dueReviewCount = 0,
  isChildSafe = false,
  onOpenMonthlyCheck,
  onStartMistakeReview,
  onDrillArea,
}) => {
  const copy = getCopyDeck(language);
  const ui = getUiStrings(language);
  const [skillView, setSkillView] = useState<'radar' | 'pillars' | 'all'>('radar');
  const [windowTab, setWindowTab] = useState<WindowFilter>('Daily');
  const [showShareModal, setShowShareModal] = useState(false);
  const [heroFocus, setHeroFocus] = useState<'index' | 'streak' | 'played' | 'skills' | 'rank' | null>(null);

  const fieldsTried = COGNITIVE_AREAS.filter(
    (a) => (areaProgress[a.id]?.totalAttempts ?? 0) > 0
  ).length;

  const iqTelemetry = computeCalibratedIqTelemetry(
    areaProgress,
    streak.completedEpochDays.length
  );
  const practiceIndex = iqTelemetry.skillIndex;
  const calibrationLabel = `${iqTelemetry.masteryBand} · ${iqTelemetry.calibrationSummary}`;
  const mindRank = getMindRank(streak.xp);
  const coachInsight = useMemo(
    () => buildMindCoachInsight(areaProgress, streak, dueReviewCount),
    [areaProgress, streak, dueReviewCount]
  );
  const trophies = useMemo(
    () =>
      evaluateTrophies(
        streak,
        gameProgress ?? {
          currentChapterId: 'C01',
          currentUnitIndex: 0,
          sparks: 0,
          streakFreezes: 0,
          doubleXpUntilMs: null,
          taskRecords: {},
          restoredPages: [],
        },
        areaProgress
      ),
    [streak, gameProgress, areaProgress]
  );
  const unlockedTrophiesCount = useMemo(
    () => trophies.filter((t) => t.unlocked).length,
    [trophies]
  );

  // Build 28-day (4x7) consistency heatmap
  const heatmapDays = useMemo(() => {
    const out: { key: string; xp: number; label: string; isToday: boolean }[] = [];
    const now = new Date();
    for (let i = 27; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = formatLocalDateKey(d);
      const xp = streak.dailyXpHistory?.[key] ?? 0;
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      out.push({ key, xp, label, isToday: i === 0 });
    }
    return out;
  }, [streak.dailyXpHistory]);

  const sortedAreas = useMemo(
    () =>
      [...COGNITIVE_AREAS].sort(
        (a, b) => (areaProgress[b.id]?.rating ?? 840) - (areaProgress[a.id]?.rating ?? 840)
      ),
    [areaProgress]
  );
  const topThree = sortedAreas.slice(0, 3);
  const readyForPractice = [...sortedAreas].reverse().slice(0, 3);

  // Aggregate the 4 Cognitive Pillars with real Elo averages, deltas & drill target
  const pillarMetrics = useMemo(() => {
    return COGNITIVE_PILLARS.map((pillar) => {
      const ratings = pillar.areas.map((id) => areaProgress[id]?.rating ?? 840);
      const avgRating = ratings.reduce((s, r) => s + r, 0) / pillar.areas.length;
      const score = ratingToSkillScore(avgRating);
      const level = areaLevelFromRating(avgRating);
      const pct = Math.max(12, Math.min(100, Math.round(((avgRating - 720) / 480) * 100)));
      const totalDelta = pillar.areas.reduce((s, id) => s + getAreaDelta(areaProgress[id]), 0);
      const avgDelta = Math.round(totalDelta / pillar.areas.length);
      const weakestId = [...pillar.areas].sort(
        (a, b) => (areaProgress[a]?.rating ?? 840) - (areaProgress[b]?.rating ?? 840)
      )[0];
      const weakestMeta = COGNITIVE_AREAS.find((a) => a.id === weakestId) ?? COGNITIVE_AREAS[0];
      return {
        pillar,
        score,
        level,
        pct,
        delta: avgDelta,
        weakestId,
        weakestTitle: weakestMeta.shortTitle,
      };
    });
  }, [areaProgress]);

  // Compute genuine time-filtered stats for Daily / Weekly / Monthly / Annual
  const windowStats = useMemo(() => {
    const daysBack =
      windowTab === 'Daily' ? 1 : windowTab === 'Weekly' ? 7 : windowTab === 'Monthly' ? 30 : 365;
    const now = new Date();
    const todayKey = formatLocalDateKey(now);
    const activity = streak.dailyActivityHistory ?? {};
    const xpHist = streak.dailyXpHistory ?? {};

    let totalXp = 0;
    let totalTasks = 0;
    let accSum = 0;
    let accCount = 0;
    let activeDays = 0;

    for (let i = 0; i < daysBack; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = formatLocalDateKey(d);
      const snap = activity[key];
      if (snap) {
        totalXp += snap.xp;
        totalTasks += snap.tasks;
        accSum += snap.accuracySum;
        accCount += snap.accuracyCount;
        if (snap.tasks > 0 || snap.xp > 0) activeDays += 1;
      } else if (key === todayKey && (streak.todayTasksCompleted > 0 || (xpHist[key] ?? 0) > 0)) {
        totalXp += xpHist[key] ?? 0;
        totalTasks += streak.todayTasksCompleted;
        accSum += streak.todayAccuracySum;
        accCount += streak.todayAccuracyCount;
        activeDays += 1;
      } else if ((xpHist[key] ?? 0) > 0) {
        totalXp += xpHist[key];
        activeDays += 1;
      }
    }

    if (windowTab === 'Annual') {
      totalXp = Math.max(totalXp, streak.xp);
      totalTasks = Math.max(totalTasks, streak.gamesPlayed);
    }

    const avgAccLabel = accCount > 0 ? `${Math.round(accSum / accCount)}%` : '—';
    const rangeSubtitle =
      windowTab === 'Daily'
        ? 'Today'
        : windowTab === 'Weekly'
          ? `Last 7 days · ${activeDays} active`
          : windowTab === 'Monthly'
            ? `Last 30 days · ${activeDays} active`
            : `Past 12 months · ${Math.max(activeDays, streak.completedEpochDays.length)} active`;

    return { totalXp, totalTasks, avgAccLabel, rangeSubtitle };
  }, [
    windowTab,
    streak.dailyActivityHistory,
    streak.dailyXpHistory,
    streak.todayTasksCompleted,
    streak.todayAccuracySum,
    streak.todayAccuracyCount,
    streak.xp,
    streak.gamesPlayed,
    streak.completedEpochDays.length,
  ]);

  // Build 7-day Daily XP series ending Today
  const dailyXpSeries = useMemo(() => {
    const out: { key: string; label: string; xp: number; isToday: boolean; completedDay: boolean }[] = [];
    const completedSet = new Set(streak.completedDateKeys ?? []);
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = formatLocalDateKey(d);
      const label = i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' });
      const val = streak.dailyXpHistory?.[key] ?? 0;
      const middayEpoch = Math.floor(
        new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0).getTime() / 86400000
      );
      const completedDay =
        completedSet.has(key) ||
        streak.completedEpochDays.includes(middayEpoch) ||
        (i === 0 && streak.todayTasksCompleted > 0);
      out.push({ key, label, xp: val, isToday: i === 0, completedDay });
    }
    return out;
  }, [streak.dailyXpHistory, streak.completedDateKeys, streak.completedEpochDays, streak.todayTasksCompleted]);

  const maxDailyXp = Math.max(40, ...dailyXpSeries.map((d) => d.xp));

  return (
    <div className="max-w-[var(--phi-measure-focus)] mx-auto space-y-5">
      {showShareModal && (
        <ShareStoryModal
          nickname={nickname}
          avatarRecipe={avatarRecipe}
          xp={streak.xp}
          streakDays={streak.currentStreak}
          chapterTitle={chapterTitle}
          inviteCode={inviteCode}
          iqIndex={practiceIndex}
          knowledgeLevel={iqTelemetry.knowledgeLevel}
          tasksCompleted={tasksCompleted}
          calibrationLabel={calibrationLabel}
          topSkill={iqTelemetry.topSkillTitle}
          percentileLabel={iqTelemetry.topPercentileLabel}
          language={language}
          isChildSafe={isChildSafe}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {/* Skill overview — vibrant, open, zero nested boxes */}
      <section className="kq-card kq-growth-overview p-5 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            <button
              type="button"
              onClick={() => setHeroFocus((cur) => (cur === 'index' ? null : 'index'))}
              aria-pressed={heroFocus === 'index'}
              aria-label={`Skill Index ${practiceIndex} — calibration details`}
              className="group relative w-[92px] h-[92px] sm:w-[98px] sm:h-[98px] shrink-0 rounded-full flex items-center justify-center cursor-pointer active:scale-[0.96] transition-transform"
            >
              {/* Soft ambient aurora glow behind the dial */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-tr from-[#7C4DFF]/25 via-transparent to-teal-400/25 blur-lg opacity-85 group-hover:opacity-100 transition-opacity"
              />

              {/* Circular crystal core */}
              <div className="relative w-[68px] h-[68px] sm:w-[72px] sm:h-[72px] rounded-full overflow-hidden shadow-[0_8px_22px_rgba(109,61,245,0.28)]">
                <img
                  src={growthMindCrystalImg}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-115 group-hover:scale-120 transition-transform duration-300 dark:brightness-95"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1E1438]/40 via-transparent to-white/20"
                />
              </div>

              {/* Precision 7-segment radial calibration ring */}
              <svg
                className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                viewBox="0 0 96 96"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="growth-ring" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#8B5CF6" />
                    <stop offset="55%" stopColor="#5B3CF5" />
                    <stop offset="100%" stopColor="#0D9488" />
                  </linearGradient>
                </defs>
                {Array.from({ length: 7 }, (_, i) => {
                  const r = 42;
                  const circ = 2 * Math.PI * r;
                  const gap = 9;
                  const segLen = circ / 7 - gap;
                  const offset = -(i * (circ / 7));
                  const dayNum = i + 1;
                  const filled = dayNum <= iqTelemetry.calibrationDay;
                  const isNext =
                    !iqTelemetry.isCalibrated &&
                    dayNum === Math.min(7, iqTelemetry.calibrationDay + 1);
                  return (
                    <circle
                      key={dayNum}
                      cx="48"
                      cy="48"
                      r={r}
                      fill="none"
                      stroke={
                        filled
                          ? 'url(#growth-ring)'
                          : isNext
                            ? '#7C4DFF'
                            : 'currentColor'
                      }
                      strokeOpacity={filled ? 1 : isNext ? 0.32 : 0.16}
                      strokeWidth={filled ? 4.5 : 3.5}
                      strokeLinecap="round"
                      strokeDasharray={`${segLen} ${circ - segLen}`}
                      strokeDashoffset={offset}
                      className={!filled && !isNext ? 'text-[var(--kq-text)]' : undefined}
                    />
                  );
                })}
              </svg>

              {/* Compact calibration badge anchored cleanly at bottom rim */}
              <span
                aria-hidden="true"
                className={`absolute -bottom-0.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums leading-none shadow-sm ${
                  iqTelemetry.isCalibrated
                    ? 'bg-teal-500 text-white'
                    : 'bg-[var(--kq-surface)] text-[#5B3CF5] dark:text-violet-300'
                }`}
              >
                {iqTelemetry.isCalibrated ? '✓' : `${Math.min(7, iqTelemetry.calibrationDay)}/7`}
              </span>
            </button>

            {/* Clean 2-beat editorial score lockup — zero duplicate clutter */}
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <p className="text-xs font-semibold tracking-wide text-[var(--kq-muted)]">
                  Skill Index
                </p>
                <span aria-hidden="true" className="text-[var(--kq-muted)]/40 text-xs">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#5B3CF5] dark:text-violet-300">
                  <span
                    aria-hidden="true"
                    className={`w-1.5 h-1.5 rounded-full ${
                      iqTelemetry.isCalibrated ? 'bg-teal-500' : 'bg-[#5B3CF5]'
                    }`}
                  />
                  {iqTelemetry.isCalibrated ? 'Calibrated' : 'Calibrating'}
                </span>
              </div>

              <div className="flex items-baseline gap-2.5">
                <h1 className="text-[46px] sm:text-[54px] font-display font-bold tabular-nums leading-[0.95] tracking-[-0.04em] bg-gradient-to-br from-[var(--kq-text)] via-[var(--kq-text)] to-[#5B3CF5] dark:from-white dark:via-violet-100 dark:to-teal-300 bg-clip-text text-transparent">
                  {practiceIndex}
                </h1>
                <span className="text-xs sm:text-[13px] font-semibold text-[var(--kq-muted)] truncate">
                  {iqTelemetry.masteryBand}
                </span>
              </div>

              {isChildSafe && (
                <p className="text-[11.5px] font-semibold text-teal-600 dark:text-teal-400 inline-flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {unlockedTrophiesCount}/{trophies.length} relics · {iqTelemetry.calibrationSummary}
                  </span>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={onOpenMonthlyCheck}
              className="kq-btn-primary flex-1 sm:flex-none min-h-[46px] px-5 rounded-2xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <CalendarCheck2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{copy.monthlyCheck}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowShareModal(true)}
              className="kq-btn-secondary w-[46px] h-[46px] rounded-2xl text-[var(--kq-text)] flex items-center justify-center shrink-0 cursor-pointer"
              aria-label={copy.shareBtn}
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Journey activity — vibrant open metrics, zero box dividers */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 text-center">
          <button
            type="button"
            onClick={() => setHeroFocus((cur) => (cur === 'streak' ? null : 'streak'))}
            aria-pressed={heroFocus === 'streak'}
            className={`px-2 py-2.5 rounded-2xl transition-all active:scale-[0.97] cursor-pointer ${
              heroFocus === 'streak'
                ? 'bg-amber-500/12'
                : 'hover:bg-amber-500/7'
            }`}
          >
            <p className="text-[22px] sm:text-2xl font-display font-bold text-amber-600 dark:text-amber-400 tabular-nums leading-none flex items-center justify-center gap-1.5">
              <Flame className="w-[18px] h-[18px] shrink-0" strokeWidth={2.2} aria-hidden="true" />
              <span>{streak.currentStreak}d</span>
            </p>
            <p className="text-[11px] font-semibold tracking-wide text-[var(--kq-muted)] mt-1.5">Streak</p>
          </button>

          <button
            type="button"
            onClick={() => setHeroFocus((cur) => (cur === 'played' ? null : 'played'))}
            aria-pressed={heroFocus === 'played'}
            className={`px-2 py-2.5 rounded-2xl transition-all active:scale-[0.97] cursor-pointer ${
              heroFocus === 'played'
                ? 'bg-[#5B3CF5]/12'
                : 'hover:bg-[#5B3CF5]/7'
            }`}
          >
            <p className="text-[22px] sm:text-2xl font-display font-bold text-[#5B3CF5] dark:text-violet-300 tabular-nums leading-none flex items-center justify-center gap-1.5">
              <Target className="w-[18px] h-[18px] shrink-0" strokeWidth={2.2} aria-hidden="true" />
              <span>{streak.gamesPlayed.toLocaleString()}</span>
            </p>
            <p className="text-[11px] font-semibold tracking-wide text-[var(--kq-muted)] mt-1.5">Rounds</p>
          </button>

          <button
            type="button"
            onClick={() => setHeroFocus((cur) => (cur === 'skills' ? null : 'skills'))}
            aria-pressed={heroFocus === 'skills'}
            className={`px-2 py-2.5 rounded-2xl transition-all active:scale-[0.97] cursor-pointer ${
              heroFocus === 'skills'
                ? 'bg-teal-500/12'
                : 'hover:bg-teal-500/7'
            }`}
          >
            <p className="text-[22px] sm:text-2xl font-display font-bold text-teal-600 dark:text-teal-400 tabular-nums leading-none flex items-center justify-center gap-1.5">
              <Brain className="w-[18px] h-[18px] shrink-0" strokeWidth={2.2} aria-hidden="true" />
              <span>{fieldsTried}/{COGNITIVE_AREAS.length}</span>
            </p>
            <p className="text-[11px] font-semibold tracking-wide text-[var(--kq-muted)] mt-1.5">Skills tried</p>
          </button>
        </div>

        {/* Interactive insight strip revealed when tapping a stat or the ring */}
        {heroFocus && (
          <div
            role="status"
            aria-live="polite"
            className="kq-panel-fade pt-3 border-t border-[var(--kq-border)]/35 flex items-center justify-between gap-2 text-xs text-[var(--kq-text)]"
          >
            <span className="leading-snug font-medium inline-flex items-center gap-1.5">
              {heroFocus === 'index' &&
                (iqTelemetry.isCalibrated ? (
                  <>
                    <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>Calibrated</span>
                  </>
                ) : (
                  <>
                    <Brain className="w-3.5 h-3.5 text-[#5B3CF5] dark:text-violet-300 shrink-0" />
                    <span>{Math.max(1, 7 - iqTelemetry.calibrationDay)}d left</span>
                  </>
                ))}
              {heroFocus === 'streak' && (
                <>
                  <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Best: {Math.max(streak.longestStreak, streak.currentStreak)}d</span>
                </>
              )}
              {heroFocus === 'played' && (
                <>
                  <Target className="w-3.5 h-3.5 text-[#5B3CF5] dark:text-violet-300 shrink-0" />
                  <span>{streak.gamesPlayed}</span>
                </>
              )}
              {heroFocus === 'skills' && (
                <>
                  <Puzzle className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                  <span>{fieldsTried}/{COGNITIVE_AREAS.length}</span>
                </>
              )}
              {heroFocus === 'rank' && (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-[#5B3CF5] dark:text-violet-300 shrink-0" />
                  <span>Lv.{mindRank.tier} · {streak.xp.toLocaleString()} XP</span>
                </>
              )}
            </span>
            {heroFocus === 'skills' && onDrillArea && readyForPractice[0] && (
              <button
                type="button"
                onClick={() => onDrillArea(readyForPractice[0].id, readyForPractice[0].title)}
                className="shrink-0 text-xs font-bold text-[#6D3DF5] dark:text-violet-300 hover:underline cursor-pointer"
              >
                Drill →
              </button>
            )}
          </div>
        )}

        {/* Calibration progress */}
        <button
          type="button"
          onClick={() => setHeroFocus((cur) => (cur === 'index' ? null : 'index'))}
          aria-pressed={heroFocus === 'index'}
          className="w-full text-left space-y-2 rounded-2xl py-1 transition-opacity hover:opacity-90 cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--kq-muted)] tabular-nums">
            <span>Calibration progress</span>
            <span>{Math.min(7, iqTelemetry.calibrationDay)}/7 days</span>
          </div>
          <div className="grid grid-cols-7 gap-1.5" aria-hidden="true">
            {Array.from({ length: 7 }, (_, i) => {
              const dayNum = i + 1;
              const filled = dayNum <= iqTelemetry.calibrationDay;
              const isCurrent = !iqTelemetry.isCalibrated && dayNum === Math.min(7, iqTelemetry.calibrationDay + 1);
              return (
                <div
                  key={dayNum}
                  title={`Day ${dayNum}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    filled
                      ? iqTelemetry.isCalibrated
                        ? 'bg-gradient-to-r from-teal-500 to-emerald-400'
                        : 'bg-gradient-to-r from-[#7C4DFF] to-[#14B8A6]'
                      : isCurrent
                        ? 'bg-[#6D3DF5]/35'
                        : 'bg-[var(--kq-surface-tint)]/80'
                  }`}
                />
              );
            })}
          </div>
        </button>
      </section>

      {/* Single Focused Next Step — borderless ambient bar */}
      <section
        className="kq-card px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 0% 50%, rgba(109,61,245,0.12) 0%, transparent 62%)',
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <Sparkles className="w-4 h-4 text-[#5B3CF5] dark:text-violet-300 shrink-0" aria-hidden="true" />
          <p className="text-sm sm:text-[15px] font-bold text-[var(--kq-text)] leading-tight truncate">
            {coachInsight.headline}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (coachInsight.mode === 'mistake_review' && onStartMistakeReview) {
              onStartMistakeReview();
            } else {
              onDrillArea?.(coachInsight.targetArea, coachInsight.targetAreaTitle);
            }
          }}
          className="kq-btn-primary min-h-[40px] px-4 sm:px-5 rounded-full text-xs sm:text-[13px] font-bold inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
          <span>{coachInsight.ctaLabel}</span>
        </button>
      </section>

      {/* Minimal Skills Breakdown — Clean Mobile Header + Underline Tabs */}
      <section className="kq-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--kq-border)]/50">
          <h2 className="text-sm font-bold text-[var(--kq-text)] sm:pb-2.5">
            {copy.skillScores}
          </h2>
          <div className="flex items-center gap-5">
            {([
              { id: 'radar', label: 'Chart' },
              { id: 'pillars', label: 'Groups' },
              { id: 'all', label: 'All' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSkillView(t.id)}
                className={`relative pb-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  skillView === t.id
                    ? 'text-[var(--kq-text)]'
                    : 'text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                }`}
              >
                {t.label}
                {skillView === t.id && (
                  <span className="absolute bottom-[-1px] inset-x-0 h-[2px] rounded-full bg-[#6D3DF5]" />
                )}
              </button>
            ))}
          </div>
        </div>

        <div key={skillView} className="kq-panel-fade">
          {skillView === 'radar' ? (
            <CognitiveRadarChart areaProgress={areaProgress} onDrillArea={onDrillArea} />
          ) : skillView === 'pillars' ? (
            <div className="divide-y divide-[var(--kq-border)]">
              {pillarMetrics.map(({ pillar, score, pct, delta, weakestId, weakestTitle }) => (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() =>
                    onDrillArea?.(
                      weakestId,
                      COGNITIVE_AREAS.find((a) => a.id === weakestId)?.title ?? weakestTitle
                    )
                  }
                  className="w-full py-3 first:pt-1 last:pb-1 flex items-center gap-3 text-left hover:opacity-85 transition-opacity cursor-pointer"
                >
                  <span
                    className="flex items-center justify-center shrink-0"
                    style={{ color: pillar.accentHex }}
                    aria-hidden="true"
                  >
                    {pillar.icon}
                  </span>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--kq-text)] truncate">
                        {pillar.title}
                      </span>
                      <span className="text-sm font-bold text-[var(--kq-text)] tabular-nums shrink-0 flex items-center gap-1">
                        {score}
                        {delta !== 0 && (
                          <span
                            className={`text-[11px] font-semibold inline-flex items-center ${
                              delta > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {delta > 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                            {Math.abs(delta)}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: pillar.accentHex }}
                      />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-[var(--kq-border)]/30">
              {COGNITIVE_AREAS.map((area) => {
                const p = areaProgress[area.id];
                const rating = p?.rating ?? 840;
                const lvl = areaLevelFromRating(rating);
                const score = ratingToSkillScore(rating);
                const delta = getAreaDelta(p);
                const barPct = Math.max(12, Math.min(100, Math.round(((score - 60) / 80) * 100)));
                return (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => onDrillArea?.(area.id, area.title)}
                    className="w-full py-2.5 px-2 -mx-2 rounded-xl flex items-center gap-3 text-left hover:bg-[var(--kq-surface-tint)]/40 active:scale-[0.99] transition-all cursor-pointer"
                  >
                    <span className="text-[13px] font-semibold text-[var(--kq-text)] truncate w-28 sm:w-36 shrink-0">
                      {area.shortTitle}
                      <span className="text-[11px] font-medium text-[var(--kq-muted)] ml-1.5 tabular-nums">
                        Lv.{lvl}
                      </span>
                    </span>
                    <div className="flex-1 h-1.5 rounded-full bg-[var(--kq-surface-tint)]/80 overflow-hidden min-w-[40px]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#7C4DFF] to-[#14B8A6] transition-all duration-300"
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                    <span className="text-[13px] font-bold text-[var(--kq-text)] tabular-nums shrink-0 flex items-center justify-end gap-1.5 w-14 text-right">
                      <span>{score}</span>
                      {delta !== 0 && (
                        <span
                          className={`text-[11px] font-bold ${
                            delta > 0 ? 'text-teal-600 dark:text-teal-400' : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {delta > 0 ? `+${delta}` : delta}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Clean Strengths vs Focus Split — open hairline lists, zero nested boxes */}
      <section className="kq-card p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="space-y-2">
          <h3 className="text-[11px] font-bold tracking-wide text-[var(--kq-muted)] flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" /> Strongest
          </h3>
          <div className="divide-y divide-[var(--kq-border)]/35">
            {topThree.map((area, idx) => {
              const score = ratingToSkillScore(areaProgress[area.id]?.rating ?? 840);
              return (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => onDrillArea?.(area.id, area.title)}
                  className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:opacity-80 active:scale-[0.99] transition-all cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="w-4 text-center text-xs font-bold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
                      {idx + 1}
                    </span>
                    <span className="text-[13px] font-semibold text-[var(--kq-text)] truncate">
                      {area.shortTitle}
                    </span>
                  </span>
                  <span className="text-[13px] font-bold text-amber-700 dark:text-amber-300 tabular-nums shrink-0">
                    {score}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 sm:border-l sm:border-[var(--kq-border)]/35 sm:pl-6">
          <h3 className="text-[11px] font-bold tracking-wide text-[var(--kq-muted)] flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-[#5B3CF5] dark:text-violet-300" aria-hidden="true" /> Focus Next
          </h3>
          <div className="divide-y divide-[var(--kq-border)]/35">
            {readyForPractice.map((area) => {
              return (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => onDrillArea?.(area.id, area.title)}
                  className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:opacity-80 active:scale-[0.99] transition-all cursor-pointer"
                >
                  <span className="text-[13px] font-semibold text-[var(--kq-text)] truncate">
                    {area.shortTitle}
                  </span>
                  <span className="text-xs font-bold text-[#5B3CF5] dark:text-violet-300 shrink-0">
                    Drill →
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Calm 7-Day XP Bars + Window Summary */}
      <section className="kq-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-display font-bold text-[var(--kq-text)] flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-[#6D3DF5] dark:text-violet-300" aria-hidden="true" /> Activity
          </h2>
          <div className="flex items-center gap-1">
            {(['Daily', 'Weekly', 'Monthly', 'Annual'] as WindowFilter[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setWindowTab(tab)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                  windowTab === tab
                    ? 'bg-[#6D3DF5] text-white shadow-[0_4px_12px_-4px_rgba(109,61,245,0.65)]'
                    : 'text-[var(--kq-muted)] hover:text-[var(--kq-text)] hover:bg-[var(--kq-surface-tint)]/60'
                }`}
              >
                {tab === 'Daily' ? '1D' : tab === 'Weekly' ? '7D' : tab === 'Monthly' ? '30D' : '1Y'}
              </button>
            ))}
          </div>
        </div>

        <div
          key={windowTab}
          className="kq-panel-fade grid grid-cols-3 gap-2 text-center py-1"
        >
          <div>
            <p className="text-lg font-display font-bold text-[var(--kq-text)] tabular-nums leading-tight">
              {windowStats.totalTasks}
            </p>
            <p className="text-[11px] font-medium text-[var(--kq-muted)] mt-0.5">Tasks</p>
          </div>
          <div>
            <p className="text-lg font-display font-bold text-[#6D3DF5] dark:text-violet-300 tabular-nums leading-tight">
              {windowStats.totalXp}
            </p>
            <p className="text-[11px] font-medium text-[var(--kq-muted)] mt-0.5">XP</p>
          </div>
          <div>
            <p className="text-lg font-display font-bold text-teal-600 dark:text-teal-400 tabular-nums leading-tight">
              {windowStats.avgAccLabel}
            </p>
            <p className="text-[11px] font-medium text-[var(--kq-muted)] mt-0.5">Accuracy</p>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 items-end h-28 pt-1">
          {dailyXpSeries.map((day) => {
            const pct = Math.max(10, Math.round((day.xp / maxDailyXp) * 100));
            return (
              <div key={day.key} className="flex flex-col items-center justify-end h-full gap-1.5">
                <div className="w-full max-w-[24px] flex-1 flex items-end bg-[var(--kq-surface-tint)]/55 rounded-full overflow-hidden">
                  <div
                    className={`w-full rounded-full transition-all duration-300 ${
                      day.isToday
                        ? 'bg-gradient-to-t from-[#6D3DF5] to-[#14B8A6]'
                        : day.completedDay
                          ? 'bg-gradient-to-t from-amber-500 to-amber-300'
                          : 'bg-[#6D3DF5]/35'
                    }`}
                    style={{ height: `${day.xp > 0 ? pct : 7}%` }}
                  />
                </div>
                <span
                  className={`text-[11px] font-bold truncate ${
                    day.isToday ? 'text-[#6D3DF5] dark:text-violet-300' : 'text-[var(--kq-muted)]'
                  }`}
                >
                  {day.label === 'Today' ? 'Now' : day.label.slice(0, 1)}
                </span>
              </div>
            );
          })}
        </div>

        {/* Ultra-minimal 28-day rhythm dots */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--kq-muted)] tabular-nums">
            <span>28-day rhythm</span>
            <span>{heatmapDays.filter((d) => d.xp > 0).length} active</span>
          </div>
          <div className="grid grid-cols-14 gap-1.5">
            {heatmapDays.map((cell) => {
              const intensity =
                cell.xp >= 80
                  ? 'bg-gradient-to-br from-[#7C4DFF] to-[#14B8A6]'
                  : cell.xp >= 35
                    ? 'bg-[#6D3DF5]/65 dark:bg-violet-400/65'
                    : cell.xp > 0
                      ? 'bg-[#6D3DF5]/28 dark:bg-violet-400/30'
                      : 'bg-[var(--kq-surface-tint)]/75';
              return (
                <div
                  key={cell.key}
                  title={`${cell.label}: ${cell.xp} XP`}
                  className={`h-3 rounded-md transition-colors ${intensity} ${
                    cell.isToday ? 'ring-1.5 ring-[#6D3DF5] dark:ring-violet-300' : ''
                  }`}
                />
              );
            })}
          </div>
        </div>
      </section>

      <NativeFeedAdCard placement="growth_feed" isChildSafe={isChildSafe} />

      <TrophyVaultSection
        trophies={trophies}
        unlockedWorldCount={Math.max(
          1,
          parseInt((gameProgress?.currentChapterId ?? 'C01').replace(/\D/g, ''), 10) || 1
        )}
      />

      <p className="pt-3 border-t border-[var(--kq-border)]/70 pb-2 text-center text-[11px] font-medium text-[var(--kq-muted)]/85">{copy.disclaimer}</p>
    </div>
  );
};
