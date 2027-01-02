import React, { useState } from 'react';
import {
  BarChart3,
  Brain,
  Check,
  ChevronRight,
  Compass,
  Copy,
  Eye,
  Globe,
  Hash,
  HeartHandshake,
  Hexagon,
  Lightbulb,
  Link2,
  MessageSquare,
  Play,
  Puzzle,
  Sparkles,
  Target,
  Users,
  Zap,
} from 'lucide-react';
import {
  AppLanguage,
  COGNITIVE_AREAS,
  CognitiveAreaId,
  StreakState,
} from '../types/knowiq';
import {
  buildDailyMindOpener,
  buildDailyShareText,
  formatDailyElapsed,
  getDailyPuzzleNumber,
  getLocalDateKey,
} from '../engine/dailyPuzzle';
import { copyTextSafely } from '../utils/clipboard';
import { getCopyDeck } from '../data/i18n';
import { getUiStrings } from '../data/uiStrings';
import practiceDailyPuzzleImg from '../assets/images/practice_daily_puzzle_1798274727969.jpg';
import practiceSpatialLabImg from '../assets/images/practice_spatial_lab_1798274730123.jpg';
import { NativeFeedAdCard } from '../components/NativeFeedAdCard';

const SKILL_ICON_META: Record<
  CognitiveAreaId,
  { Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; tint: string }
> = {
  verbal: { Icon: MessageSquare, tint: 'bg-amber-500/12 text-amber-600 dark:text-amber-300' },
  fluid: { Icon: Hexagon, tint: 'bg-[#6D3DF5]/12 text-[#6D3DF5] dark:text-violet-300' },
  working_memory: { Icon: Brain, tint: 'bg-[#6D3DF5]/12 text-[#6D3DF5] dark:text-violet-300' },
  processing_speed: { Icon: Zap, tint: 'bg-teal-500/12 text-teal-600 dark:text-teal-300' },
  visual_spatial: { Icon: Compass, tint: 'bg-teal-500/12 text-teal-600 dark:text-teal-300' },
  quantitative: { Icon: Hash, tint: 'bg-sky-500/12 text-sky-600 dark:text-sky-300' },
  crystallized: { Icon: Globe, tint: 'bg-sky-500/12 text-sky-600 dark:text-sky-300' },
  short_term: { Icon: Eye, tint: 'bg-teal-500/12 text-teal-600 dark:text-teal-300' },
  long_term: { Icon: Link2, tint: 'bg-[#6D3DF5]/12 text-[#6D3DF5] dark:text-violet-300' },
  logic: { Icon: Puzzle, tint: 'bg-[#6D3DF5]/12 text-[#6D3DF5] dark:text-violet-300' },
  creativity: { Icon: Sparkles, tint: 'bg-amber-500/12 text-amber-600 dark:text-amber-300' },
  family_relations: { Icon: HeartHandshake, tint: 'bg-rose-500/12 text-rose-600 dark:text-rose-300' },
  social_iq: { Icon: Users, tint: 'bg-rose-500/12 text-rose-600 dark:text-rose-300' },
};

const SIGNATURE_DRILL_IDS: CognitiveAreaId[] = [
  'fluid',
  'visual_spatial',
  'short_term',
  'quantitative',
  'logic',
  'processing_speed',
];

export const PracticeScreen: React.FC<{
  language: AppLanguage;
  streak: StreakState;
  skillIndex: number;
  dueReviewCount: number;
  isChildSafe?: boolean;
  onStartDailySpecial: () => void;
  onStartDailyMindOpener: () => void;
  onStartMistakeReview: () => void;
  onStart3DMindLab: () => void;
  onStartAssessment: () => void;
  onStartDailyChallenge: () => void;
  onDrillArea: (area: CognitiveAreaId, title: string) => void;
}> = ({
  language,
  streak,
  skillIndex,
  dueReviewCount,
  isChildSafe = false,
  onStartDailySpecial,
  onStartDailyMindOpener,
  onStartMistakeReview,
  onStart3DMindLab,
  onStartAssessment,
  onStartDailyChallenge,
  onDrillArea,
}) => {
  const copy = getCopyDeck(language);
  const ui = getUiStrings(language);
  const [copiedDaily, setCopiedDaily] = useState(false);
  const [showAllDrills, setShowAllDrills] = useState(false);
  const visibleAreas = showAllDrills
    ? COGNITIVE_AREAS
    : COGNITIVE_AREAS.filter((a) => SIGNATURE_DRILL_IDS.includes(a.id));

  const todayKey = getLocalDateKey();
  const todayPuzzleNumber = getDailyPuzzleNumber(todayKey);
  const dailySolvedToday = streak.dailySpecialCompletedDate === todayKey;
  const todayDailyRecord = streak.dailyPuzzleHistory?.[todayKey];
  const dailyMo = buildDailyMindOpener(todayKey, language);
  const twistDoneToday = streak.dailyMindOpenerCompletedDate === todayKey;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <header>
        <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[var(--kq-text)]">
          Practice
        </h1>
      </header>

      {/* Daily Picks */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Global Daily Puzzle */}
        <article className="kq-card overflow-hidden flex flex-col justify-between">
          <div className="relative h-36 w-full bg-[var(--kq-surface-tint)] overflow-hidden">
            <img
              src={practiceDailyPuzzleImg}
              alt="Daily Puzzle"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover dark:brightness-85"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[var(--kq-surface)] to-transparent"
            />
          </div>
          <div className="px-5 pb-5 pt-1 flex flex-col justify-between gap-4 flex-1">
            <div className="min-w-0 space-y-0.5">
              <p className="text-[11px] font-bold tracking-wide text-[#6D3DF5] dark:text-violet-300 tabular-nums">
                Daily #{todayPuzzleNumber}
              </p>
              <h2 className="text-lg font-display font-bold text-[var(--kq-text)] leading-tight tabular-nums">
                {dailySolvedToday
                  ? todayDailyRecord
                    ? `${todayDailyRecord.correctCount}/${todayDailyRecord.results.length} · ${formatDailyElapsed(todayDailyRecord.elapsedMs)}`
                    : copy.todaysSpecialDone
                  : '5 puzzles'}
              </h2>
            </div>

            {dailySolvedToday && todayDailyRecord ? (
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {todayDailyRecord.results.map((res, idx) => (
                    <span
                      key={idx}
                      className={`w-4 h-4 rounded-md inline-block ${
                        res === 'clean'
                          ? 'bg-teal-500'
                          : res === 'hinted'
                            ? 'bg-amber-400'
                            : 'bg-[var(--kq-surface-tint)]'
                      }`}
                      title={`Q${idx + 1}: ${res}`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const txt = buildDailyShareText(todayDailyRecord, streak.currentStreak, skillIndex);
                    void copyTextSafely(txt);
                    setCopiedDaily(true);
                    setTimeout(() => setCopiedDaily(false), 2000);
                  }}
                  className="min-h-[40px] px-4 rounded-full bg-[var(--kq-surface-tint)]/70 hover:bg-[var(--kq-surface-tint)] text-[var(--kq-text)] text-xs font-bold inline-flex items-center gap-1.5 active:scale-[0.97] transition-all cursor-pointer"
                >
                  {copiedDaily ? <Check className="w-3.5 h-3.5 text-teal-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedDaily ? copy.copiedLabel : 'Copy'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onStartDailySpecial}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-gradient-to-r from-[#6D3DF5] to-[#7C4DFF] hover:brightness-105 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-[0_10px_22px_-10px_rgba(109,61,245,0.72)] active:scale-[0.98] transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>{ui.playDailyPuzzleBtn}</span>
              </button>
            )}
          </div>
        </article>

        {/* Daily Twist — balanced warm ambient card */}
        <article
          className="kq-card p-5 sm:p-6 flex flex-col justify-between gap-6"
          style={{
            backgroundImage: twistDoneToday
              ? 'radial-gradient(ellipse at 12% 10%, rgba(20,184,166,0.14) 0%, transparent 64%)'
              : 'radial-gradient(ellipse at 12% 10%, rgba(245,158,11,0.16) 0%, transparent 64%)',
          }}
        >
          <div className="space-y-4">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                twistDoneToday
                  ? 'bg-teal-500/14 text-teal-600 dark:text-teal-300'
                  : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
              }`}
            >
              {twistDoneToday ? (
                <Check className="w-6 h-6 stroke-[2.2]" aria-hidden="true" />
              ) : (
                <Lightbulb className="w-6 h-6" strokeWidth={1.9} aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 space-y-0.5">
              <p
                className={`text-[11px] font-bold tracking-wide tabular-nums ${
                  twistDoneToday
                    ? 'text-teal-600 dark:text-teal-300'
                    : 'text-amber-600 dark:text-amber-300'
                }`}
              >
                {ui.dailyMindOpenerTitle} #{dailyMo.puzzleNumber}
              </p>
              <h2 className="text-lg sm:text-xl font-display font-bold text-[var(--kq-text)] leading-tight">
                {twistDoneToday ? `✓ ${ui.doneLabel}` : '1 teaser · 30s'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartDailyMindOpener}
            className="w-full min-h-[46px] px-4 rounded-2xl bg-[var(--kq-surface-tint)]/75 hover:bg-[var(--kq-surface-tint)] text-[var(--kq-text)] text-sm font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>{twistDoneToday ? ui.replayTwist : ui.solveTwist}</span>
          </button>
        </article>
      </section>

      {/* Core Practice Modes — single calm surface with faint hairlines */}
      <section className="kq-card overflow-hidden divide-y divide-[var(--kq-border)]/35">
        <div className="px-5 pt-4 pb-2.5">
          <h2 className="text-xs font-bold tracking-wide text-[var(--kq-muted)]">
            {ui.morePracticeTitle}
          </h2>
        </div>

        {/* Mistake Tune-Up */}
        <button
          type="button"
          onClick={onStartMistakeReview}
          className="group w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--kq-surface-tint)]/45 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Target className="w-5 h-5" strokeWidth={1.9} aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-[var(--kq-text)] truncate">
              {copy.mistakeTuneUp}
            </p>
            {dueReviewCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-bold tabular-nums shrink-0">
                {dueReviewCount}
              </span>
            )}
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--kq-muted)] group-hover:translate-x-0.5 transition-transform shrink-0" aria-hidden="true" />
        </button>

        {/* Speed Blitz */}
        <button
          type="button"
          onClick={onStartDailyChallenge}
          className="group w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--kq-surface-tint)]/45 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-teal-500/12 text-teal-600 dark:text-teal-300 flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5" strokeWidth={1.9} aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-[var(--kq-text)] truncate">Speed Blitz</p>
            <span className="text-[11px] font-semibold text-[var(--kq-muted)] tabular-nums shrink-0">
              5 Qs
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--kq-muted)] group-hover:translate-x-0.5 transition-transform shrink-0" aria-hidden="true" />
        </button>

        {/* Spatial Lab */}
        <button
          type="button"
          onClick={onStart3DMindLab}
          className="group w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--kq-surface-tint)]/45 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-[var(--kq-surface-tint)] shrink-0">
              <img
                src={practiceSpatialLabImg}
                alt={ui.spatialLabTitle}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover dark:brightness-85"
              />
            </div>
            <p className="text-sm font-semibold text-[var(--kq-text)] truncate">
              {ui.spatialLabTitle}
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--kq-muted)] group-hover:translate-x-0.5 transition-transform shrink-0" aria-hidden="true" />
        </button>

        {/* 12-Domain Assessment */}
        <button
          type="button"
          onClick={onStartAssessment}
          className="group w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--kq-surface-tint)]/45 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#6D3DF5]/12 text-[#6D3DF5] dark:text-violet-300 flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" strokeWidth={1.9} aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-[var(--kq-text)] truncate">
              {ui.assessmentTitle}
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--kq-muted)] group-hover:translate-x-0.5 transition-transform shrink-0" aria-hidden="true" />
        </button>
      </section>

      <NativeFeedAdCard placement="practice_feed" isChildSafe={isChildSafe} />

      {/* Focused Skill Drills — 6 signature visual drills first, expandable to all 13 */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-bold tracking-wide text-[var(--kq-muted)]">
            Drills
          </h2>
          <button
            type="button"
            onClick={() => setShowAllDrills((v) => !v)}
            className="text-xs font-semibold text-[#6D3DF5] dark:text-violet-300 hover:opacity-80 transition-opacity cursor-pointer"
          >
            {showAllDrills ? 'Top 6' : `All ${COGNITIVE_AREAS.length}`}
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {visibleAreas.map((area) => {
            const { Icon, tint } = SKILL_ICON_META[area.id];
            return (
              <button
                key={area.id}
                type="button"
                onClick={() => onDrillArea(area.id, area.title)}
                className="group rounded-2xl bg-[var(--kq-surface)] p-3.5 text-left flex items-center gap-3 hover:bg-[var(--kq-surface-tint)]/75 active:scale-[0.97] transition-all cursor-pointer min-h-[60px]"
              >
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${tint}`}
                  aria-hidden="true"
                >
                  <Icon className="w-4 h-4" strokeWidth={1.9} />
                </span>
                <span className="text-[13px] font-semibold text-[var(--kq-text)] leading-tight truncate">
                  {area.shortTitle}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
