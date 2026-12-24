import React, { useState } from 'react';
import {
  Box,
  Calendar,
  Check,
  ChevronRight,
  Copy,
  Lightbulb,
  Play,
  Target,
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
import { NativeFeedAdCard } from '../components/NativeFeedAdCard';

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

  const todayKey = getLocalDateKey();
  const todayPuzzleNumber = getDailyPuzzleNumber(todayKey);
  const dailySolvedToday = streak.dailySpecialCompletedDate === todayKey;
  const todayDailyRecord = streak.dailyPuzzleHistory?.[todayKey];
  const dailyMo = buildDailyMindOpener(todayKey, language);
  const twistDoneToday = streak.dailyMindOpenerCompletedDate === todayKey;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <header className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-display font-extrabold tracking-tight text-[var(--kq-text)]">
          Practice
        </h1>
        <p className="text-sm text-[var(--kq-muted)]">
          Extra puzzles, daily twists, and focused skill drills.
        </p>
      </header>

      {/* Daily Picks */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Global Daily Puzzle */}
        <article className="kq-card p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                dailySolvedToday
                  ? 'bg-teal-500/12 text-teal-600 dark:text-teal-400'
                  : 'bg-[var(--kq-accent-soft)] text-[var(--kq-accent)]'
              }`}
            >
              {dailySolvedToday ? <Check className="w-5 h-5" /> : <Calendar className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--kq-accent-ink)]">
                KnowIQ Daily #{todayPuzzleNumber}
              </p>
              <h2 className="text-base font-bold text-[var(--kq-text)] leading-snug">
                {dailySolvedToday
                  ? todayDailyRecord
                    ? `Solved ${todayDailyRecord.correctCount}/${todayDailyRecord.results.length} in ${formatDailyElapsed(todayDailyRecord.elapsedMs)}`
                    : copy.todaysSpecialDone
                  : '5 puzzles · Same worldwide'}
              </h2>
            </div>
          </div>

          {dailySolvedToday && todayDailyRecord ? (
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1">
                {todayDailyRecord.results.map((res, idx) => (
                  <span
                    key={idx}
                    className={`w-4 h-4 rounded-sm inline-block ${
                      res === 'clean'
                        ? 'bg-teal-500'
                        : res === 'hinted'
                          ? 'bg-amber-400'
                          : 'bg-[var(--kq-surface-tint)] border border-[var(--kq-border)]'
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
                className="kq-btn-secondary min-h-[40px] px-3.5 text-xs font-semibold flex items-center gap-1.5"
              >
                {copiedDaily ? <Check className="w-3.5 h-3.5 text-teal-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedDaily ? copy.copiedLabel : 'Copy Grid'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onStartDailySpecial}
              className="kq-btn-primary w-full min-h-[44px] px-4 text-sm font-bold flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{ui.playDailyPuzzleBtn}</span>
            </button>
          )}
        </article>

        {/* Daily Twist (clean teaser, no truncated puzzle stem) */}
        <article className="kq-card p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                twistDoneToday
                  ? 'bg-teal-500/12 text-teal-600 dark:text-teal-400'
                  : 'bg-amber-500/12 text-amber-600 dark:text-amber-300'
              }`}
            >
              {twistDoneToday ? <Check className="w-5 h-5" /> : <Lightbulb className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                {ui.dailyMindOpenerTitle} #{dailyMo.puzzleNumber}
              </p>
              <h2 className="text-base font-bold text-[var(--kq-text)] leading-snug">
                {twistDoneToday ? 'Twist solved today' : 'One quick brain teaser'}
              </h2>
              <p className="text-xs text-[var(--kq-muted)] mt-0.5">
                30-second fresh lateral puzzle
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartDailyMindOpener}
            className="kq-btn-secondary w-full min-h-[44px] px-4 text-sm font-bold flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{twistDoneToday ? ui.replayTwist : ui.solveTwist}</span>
          </button>
        </article>
      </section>

      {/* Core Practice Modes */}
      <section className="kq-card overflow-hidden divide-y divide-[var(--kq-border)]">
        <div className="px-5 py-3.5">
          <h2 className="text-sm font-bold text-[var(--kq-text)]">{ui.morePracticeTitle}</h2>
          <p className="text-xs text-[var(--kq-muted)] mt-0.5">{ui.morePracticeSubtitle}</p>
        </div>

        {/* Mistake Tune-Up */}
        <button
          type="button"
          onClick={onStartMistakeReview}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--kq-surface-tint)]/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Target className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--kq-text)] truncate">
                {copy.mistakeTuneUp}
                {dueReviewCount > 0 ? ` · ${dueReviewCount} due` : ''}
              </p>
              <p className="text-xs text-[var(--kq-muted)] truncate">
                {dueReviewCount > 0
                  ? 'Turn past misses into strengths'
                  : 'All caught up — replay a quick refresher'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--kq-muted)] shrink-0" />
        </button>

        {/* Speed Blitz */}
        <button
          type="button"
          onClick={onStartDailyChallenge}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--kq-surface-tint)]/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-teal-500/12 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--kq-text)] truncate">Daily Speed Blitz</p>
              <p className="text-xs text-[var(--kq-muted)] truncate">5 fast mixed puzzles for bonus XP</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--kq-muted)] shrink-0" />
        </button>

        {/* Spatial Lab */}
        <button
          type="button"
          onClick={onStart3DMindLab}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--kq-surface-tint)]/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--kq-accent-soft)] text-[var(--kq-accent)] flex items-center justify-center shrink-0">
              <Box className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--kq-text)] truncate">{ui.spatialLabTitle}</p>
              <p className="text-xs text-[var(--kq-muted)] truncate">{ui.spatialLabDesc}</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--kq-muted)] shrink-0" />
        </button>

        {/* 12-Domain Assessment */}
        <button
          type="button"
          onClick={onStartAssessment}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--kq-surface-tint)]/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--kq-surface-tint)] text-[var(--kq-text)] flex items-center justify-center shrink-0">
              <Target className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--kq-text)] truncate">{ui.assessmentTitle}</p>
              <p className="text-xs text-[var(--kq-muted)] truncate">{ui.assessmentDesc}</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--kq-muted)] shrink-0" />
        </button>
      </section>

      <NativeFeedAdCard placement="practice_feed" isChildSafe={isChildSafe} />

      {/* Focused Skill Drills */}
      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-bold text-[var(--kq-text)]">Skill Drills</h2>
          <p className="text-xs text-[var(--kq-muted)]">Pick any skill for a quick 5-puzzle round</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {COGNITIVE_AREAS.map((area) => {
            const emojiMap: Record<CognitiveAreaId, string> = {
              verbal: '💬',
              fluid: '🔷',
              working_memory: '🧠',
              processing_speed: '⚡',
              visual_spatial: '🧭',
              quantitative: '🔢',
              crystallized: '🌍',
              short_term: '👀',
              long_term: '🔗',
              logic: '🧩',
              creativity: '✨',
              family_relations: '👨‍👩‍👧',
              social_iq: '🤝',
            };
            return (
              <button
                key={area.id}
                type="button"
                onClick={() => onDrillArea(area.id, area.title)}
                className="kq-card p-3.5 text-left flex items-center gap-2.5 hover:border-[var(--kq-accent)]/45 transition-colors cursor-pointer min-h-[56px]"
              >
                <span className="text-xl leading-none shrink-0 select-none" aria-hidden="true">
                  {emojiMap[area.id]}
                </span>
                <div className="min-w-0">
                  <span className="block text-xs font-bold text-[var(--kq-text)] leading-snug truncate">
                    {area.shortTitle}
                  </span>
                  <span className="block text-[11px] text-[var(--kq-muted)] leading-tight truncate">
                    {area.focusHint}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
