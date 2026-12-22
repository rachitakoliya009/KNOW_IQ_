import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Brain,
  Calculator,
  Layers,
  MessageSquare,
  Play,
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
import {
  computeCohortSkillBenchmark,
  getOnlineThinkersCount,
} from '../engine/syntheticCommunity';
import { CognitiveRadarChart } from '../components/CognitiveRadarChart';
import { ShareStoryModal } from '../components/ShareStoryModal';
import { TrophyVaultSection } from '../components/TrophyVaultSection';
import { NativeFeedAdCard } from '../components/NativeFeedAdCard';
import { SpeakButton } from '../components/SpeakButton';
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
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);

  const fieldsTried = COGNITIVE_AREAS.filter(
    (a) => (areaProgress[a.id]?.totalAttempts ?? 0) > 0
  ).length;

  const iqTelemetry = computeCalibratedIqTelemetry(
    areaProgress,
    streak.completedEpochDays.length
  );
  const practiceIndex = iqTelemetry.skillIndex;
  const calibrationLabel = `${iqTelemetry.masteryBand} · ${iqTelemetry.calibrationSummary}`;
  const cohortBenchmark = computeCohortSkillBenchmark(practiceIndex, 'Active Cohort');
  const onlineThinkers = getOnlineThinkersCount(nowMs);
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

      {/* Hyper-Minimal Growth Hero — One Clear Number */}
      <section className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-medium text-[var(--kq-muted)]">
              Skill Index · {iqTelemetry.masteryBand}
            </p>
            <div className="flex items-baseline gap-2.5">
              <h1 className="text-4xl sm:text-5xl font-display font-bold text-[var(--kq-text)] tabular-nums tracking-tight leading-none">
                {practiceIndex}
              </h1>
              <span className="text-xs font-semibold text-[#6D3DF5] dark:text-violet-300">
                {iqTelemetry.isCalibrated ? 'Calibrated' : 'Baseline'}
              </span>
            </div>
            {!isChildSafe && (
              <p className="text-xs text-[var(--kq-muted)] tabular-nums pt-0.5">
                Top {cohortBenchmark.topPercent}% · Avg {cohortBenchmark.cohortAvgIndex} · {onlineThinkers.toLocaleString()} live
              </p>
            )}
            <p className="text-[11px] text-[var(--kq-muted)] pt-0.5">{ui.mindProfileNote}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenMonthlyCheck}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              {copy.monthlyCheck}
            </button>
            <button
              type="button"
              onClick={() => setShowShareModal(true)}
              className="min-h-[38px] w-[38px] rounded-xl border border-[var(--kq-border)] text-[var(--kq-text)] hover:bg-[var(--kq-surface-tint)] flex items-center justify-center transition-colors cursor-pointer"
              aria-label={copy.shareBtn}
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Minimal 3-stat divider strip */}
        <div className="grid grid-cols-3 divide-x divide-[var(--kq-border)] pt-4 border-t border-[var(--kq-border)] text-center">
          <div className="px-2">
            <p className="text-lg font-display font-bold text-[var(--kq-text)] tabular-nums">
              {streak.currentStreak}d
            </p>
            <p className="text-[11px] text-[var(--kq-muted)]">Streak</p>
          </div>
          <div className="px-2">
            <p className="text-lg font-display font-bold text-[var(--kq-text)] tabular-nums">
              {streak.gamesPlayed}
            </p>
            <p className="text-[11px] text-[var(--kq-muted)]">Played</p>
          </div>
          <div className="px-2">
            <p className="text-lg font-display font-bold text-[var(--kq-text)] tabular-nums">
              {fieldsTried}/{COGNITIVE_AREAS.length}
            </p>
            <p className="text-[11px] text-[var(--kq-muted)]">Skills</p>
          </div>
        </div>

        {/* Hairline Calibration Progress */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-[var(--kq-muted)] tabular-nums">
            <span>Rank {mindRank.tier} · {mindRank.title}</span>
            <span>{iqTelemetry.calibrationDay}/7 days</span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#6D3DF5] transition-all duration-300"
              style={{ width: `${Math.max(5, Math.round((iqTelemetry.calibrationDay / 7) * 100))}%` }}
            />
          </div>
        </div>
      </section>

      {/* Single Focused Next Step */}
      <section className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] px-4 py-3.5 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <Sparkles className="w-4 h-4 text-[#6D3DF5] dark:text-violet-300 shrink-0" />
          <p className="text-sm font-semibold text-[var(--kq-text)] truncate">
            {coachInsight.headline}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <SpeakButton
            language={language}
            variant="ghost"
            label="Listen"
            text={coachInsight.headline}
            ariaLabel="Read next step aloud"
          />
          <button
            type="button"
            onClick={() => {
              if (coachInsight.mode === 'mistake_review' && onStartMistakeReview) {
                onStartMistakeReview();
              } else {
                onDrillArea?.(coachInsight.targetArea, coachInsight.targetAreaTitle);
              }
            }}
            className="min-h-[38px] px-3.5 rounded-xl bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white text-xs font-bold flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors cursor-pointer"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>{coachInsight.ctaLabel}</span>
          </button>
        </div>
      </section>

      {/* Minimal Skills Breakdown — Underline Tabs */}
      <section className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--kq-border)]">
          <h2 className="text-sm font-bold text-[var(--kq-text)] pb-2.5">
            {copy.skillScores}
          </h2>
          <div className="flex items-center gap-4">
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
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: pillar.accentHex }}
                  >
                    {pillar.icon}
                  </div>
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
            <div className="divide-y divide-[var(--kq-border)]">
              {COGNITIVE_AREAS.map((area) => {
                const p = areaProgress[area.id];
                const rating = p?.rating ?? 840;
                const lvl = areaLevelFromRating(rating);
                const score = ratingToSkillScore(rating);
                const delta = getAreaDelta(p);
                return (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => onDrillArea?.(area.id, area.title)}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    <span className="text-sm font-medium text-[var(--kq-text)] truncate">
                      {area.shortTitle}
                      <span className="text-xs text-[var(--kq-muted)] ml-2 tabular-nums">Lv.{lvl}</span>
                    </span>
                    <span className="text-sm font-bold text-[#6D3DF5] dark:text-violet-300 tabular-nums shrink-0 flex items-center gap-1.5">
                      {score}
                      {delta !== 0 && (
                        <span
                          className={`text-[11px] font-semibold ${
                            delta > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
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

      {/* Clean Strengths vs Focus Split */}
      <section className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold text-[var(--kq-muted)] flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-amber-500" /> Strongest
          </h3>
          <div className="divide-y divide-[var(--kq-border)]">
            {topThree.map((area) => {
              const score = ratingToSkillScore(areaProgress[area.id]?.rating ?? 840);
              return (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => onDrillArea?.(area.id, area.title)}
                  className="w-full py-2 flex items-center justify-between text-left hover:opacity-80 cursor-pointer"
                >
                  <span className="text-sm font-semibold text-[var(--kq-text)] truncate">
                    {area.shortTitle}
                  </span>
                  <span className="text-sm font-bold text-[var(--kq-text)] tabular-nums">
                    {score}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5 sm:border-l sm:border-[var(--kq-border)] sm:pl-5">
          <h3 className="text-xs font-bold text-[var(--kq-muted)] flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-[#6D3DF5] dark:text-violet-300" /> Focus Next
          </h3>
          <div className="divide-y divide-[var(--kq-border)]">
            {readyForPractice.map((area) => {
              return (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => onDrillArea?.(area.id, area.title)}
                  className="w-full py-2 flex items-center justify-between text-left hover:opacity-80 cursor-pointer"
                >
                  <span className="text-sm font-semibold text-[var(--kq-text)] truncate">
                    {area.shortTitle}
                  </span>
                  <span className="text-xs font-bold text-[#6D3DF5] dark:text-violet-300">
                    Drill →
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Calm 7-Day XP Bars + Window Summary */}
      <section className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[var(--kq-text)] flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-[#6D3DF5] dark:text-violet-300" /> Activity
          </h2>
          <div className="flex items-center gap-3">
            {(['Daily', 'Weekly', 'Monthly', 'Annual'] as WindowFilter[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setWindowTab(tab)}
                className={`text-xs font-semibold transition-colors cursor-pointer ${
                  windowTab === tab
                    ? 'text-[#6D3DF5] dark:text-violet-300'
                    : 'text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                }`}
              >
                {tab === 'Daily' ? '1D' : tab === 'Weekly' ? '7D' : tab === 'Monthly' ? '30D' : '1Y'}
              </button>
            ))}
          </div>
        </div>

        <div key={windowTab} className="kq-panel-fade grid grid-cols-3 gap-2 text-center py-2 border-y border-[var(--kq-border)]">
          <div>
            <p className="text-base font-bold text-[var(--kq-text)] tabular-nums">{windowStats.totalTasks}</p>
            <p className="text-[11px] text-[var(--kq-muted)]">Tasks</p>
          </div>
          <div>
            <p className="text-base font-bold text-[var(--kq-text)] tabular-nums">{windowStats.totalXp}</p>
            <p className="text-[11px] text-[var(--kq-muted)]">XP</p>
          </div>
          <div>
            <p className="text-base font-bold text-[var(--kq-text)] tabular-nums">{windowStats.avgAccLabel}</p>
            <p className="text-[11px] text-[var(--kq-muted)]">Accuracy</p>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
          {dailyXpSeries.map((day) => {
            const pct = Math.max(8, Math.round((day.xp / maxDailyXp) * 100));
            return (
              <div key={day.key} className="flex flex-col items-center justify-end h-full gap-1.5">
                <div className="w-full max-w-[26px] flex-1 flex items-end bg-[var(--kq-surface-tint)] rounded-lg overflow-hidden">
                  <div
                    className={`w-full rounded-lg transition-all duration-300 ${
                      day.isToday
                        ? 'bg-[#6D3DF5]'
                        : day.completedDay
                          ? 'bg-amber-500'
                          : 'bg-[#6D3DF5]/45'
                    }`}
                    style={{ height: `${day.xp > 0 ? pct : 6}%` }}
                  />
                </div>
                <span
                  className={`text-[10px] font-semibold truncate ${
                    day.isToday ? 'text-[var(--kq-text)]' : 'text-[var(--kq-muted)]'
                  }`}
                >
                  {day.label === 'Today' ? 'Now' : day.label.slice(0, 1)}
                </span>
              </div>
            );
          })}
        </div>

        {/* Ultra-minimal 28-day dots */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-[11px] text-[var(--kq-muted)] tabular-nums">
            <span>28-day rhythm</span>
            <span>{heatmapDays.filter((d) => d.xp > 0).length} active</span>
          </div>
          <div className="grid grid-cols-14 gap-1">
            {heatmapDays.map((cell) => {
              const intensity =
                cell.xp >= 80
                  ? 'bg-[#6D3DF5] dark:bg-violet-400'
                  : cell.xp >= 35
                    ? 'bg-[#6D3DF5]/65 dark:bg-violet-400/65'
                    : cell.xp > 0
                      ? 'bg-[#6D3DF5]/30 dark:bg-violet-400/30'
                      : 'bg-[var(--kq-surface-tint)]';
              return (
                <div
                  key={cell.key}
                  title={`${cell.label}: ${cell.xp} XP`}
                  className={`h-3 rounded-xs ${intensity} ${
                    cell.isToday ? 'ring-1 ring-[var(--kq-text)]' : ''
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

      <p className="text-center text-[11px] text-[var(--kq-muted)] pb-2">{copy.disclaimer}</p>
    </div>
  );
};
