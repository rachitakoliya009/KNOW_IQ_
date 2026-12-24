import React, { useEffect, useState } from 'react';
import { ArrowRight, Flame, Sparkles, TrendingUp, Zap } from 'lucide-react';

export interface GrowingUpCelebrationData {
  id: string;
  xpEarned: number;
  newXp: number;
  prevSkillScore: number;
  newSkillScore: number;
  streakDays: number;
  streakExtended: boolean;
  accuracyPct: number;
  nextStageLabel: string;
  isStarterRound?: boolean;
}

const DURATION_MS = 2500;

/**
 * Full-screen 2.5s "Growing Up" level-up celebration card shown immediately after
 * completing a task, before landing on Home with the next stage glowing.
 */
export const GrowingUpOverlay: React.FC<{
  data: GrowingUpCelebrationData;
  onComplete: () => void;
}> = ({ data, onComplete }) => {
  const [barReady, setBarReady] = useState(false);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setBarReady(true);
    });
    const timer = window.setTimeout(() => {
      onComplete();
    }, DURATION_MS);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onComplete();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [data.id, onComplete]);

  const skillDelta = data.newSkillScore - data.prevSkillScore;
  const level = Math.floor(data.newXp / 60) + 1;
  const xpIntoLevel = data.newXp % 60;
  const prevXpIntoLevel = Math.max(0, (data.newXp - data.xpEarned) % 60);
  const startPct = data.newXp - data.xpEarned < Math.floor(data.newXp / 60) * 60
    ? 8
    : Math.max(6, Math.round((prevXpIntoLevel / 60) * 100));
  const targetPct = Math.max(startPct + 8, Math.min(100, Math.round((xpIntoLevel / 60) * 100) || 100));

  const headline = data.isStarterRound
    ? 'Your mind journey begins'
    : skillDelta > 0
      ? 'You just grew sharper'
      : 'Another step stronger';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={headline}
      onClick={onComplete}
      className="fixed inset-0 z-[70] flex items-center justify-center p-5 bg-[#0F1220]/92 backdrop-blur-md cursor-pointer select-none kq-modal-backdrop"
    >
      {/* Ambient radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] rounded-full bg-[#6D3DF5]/35 blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 w-[260px] h-[260px] rounded-full bg-teal-400/20 blur-3xl" />
      </div>

      <div className="relative w-full max-w-sm rounded-3xl bg-[#161B2E]/95 border border-violet-400/35 p-6 sm:p-7 text-center text-white shadow-2xl space-y-5 kq-modal-panel">
        {/* Rising emblem */}
        <div className="mx-auto w-20 h-20 rounded-2xl bg-gradient-to-br from-[#6D3DF5] via-indigo-500 to-teal-500 flex items-center justify-center shadow-[0_12px_36px_-8px_rgba(109,61,245,0.75)]">
          <TrendingUp className="w-10 h-10 text-white stroke-[2.5]" aria-hidden="true" />
        </div>

        <div className="space-y-1.5">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Level {level} · +{data.xpEarned} XP</span>
          </p>
          <h2 className="text-2xl sm:text-3xl font-display font-extrabold tracking-tight leading-tight">
            {headline}
          </h2>
          <p className="text-xs sm:text-sm text-white/75 tabular-nums">
            {data.accuracyPct}% accuracy · Progress saved
          </p>
        </div>

        {/* 3 Core Scores — rising live */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="rounded-2xl bg-white/8 border border-white/10 px-2 py-3">
            <Flame
              className={`w-4 h-4 mx-auto mb-1 ${data.streakExtended ? 'text-amber-400' : 'text-amber-300'}`}
              aria-hidden="true"
            />
            <p className="text-lg font-extrabold tabular-nums leading-tight">
              {data.streakDays}d
            </p>
            <p className="text-[11px] text-white/70">Streak</p>
          </div>
          <div className="rounded-2xl bg-white/8 border border-white/10 px-2 py-3">
            <Zap className="w-4 h-4 mx-auto mb-1 text-violet-300 fill-violet-300" aria-hidden="true" />
            <p className="text-lg font-extrabold tabular-nums leading-tight">
              +{data.xpEarned}
            </p>
            <p className="text-[11px] text-white/70">XP</p>
          </div>
          <div className="rounded-2xl bg-white/8 border border-white/10 px-2 py-3">
            <TrendingUp className="w-4 h-4 mx-auto mb-1 text-teal-300" aria-hidden="true" />
            <p className="text-lg font-extrabold tabular-nums leading-tight">
              {data.newSkillScore}
              {skillDelta > 0 && (
                <span className="text-xs text-teal-300 ml-0.5">▲</span>
              )}
            </p>
            <p className="text-[11px] text-white/70">Skill Score</p>
          </div>
        </div>

        {/* Rising growth meter */}
        <div className="space-y-1.5 text-left">
          <div className="flex items-center justify-between text-[11px] font-semibold text-white/75 tabular-nums">
            <span>Growing to Level {level + 1}</span>
            <span>{xpIntoLevel}/60 XP</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-white/12 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#6D3DF5] via-indigo-400 to-teal-400 transition-all duration-1000 ease-out"
              style={{ width: `${barReady ? targetPct : startPct}%` }}
            />
          </div>
        </div>

        {/* Next glowing stage pointer */}
        <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-500/15 border border-teal-400/30 text-xs font-semibold text-teal-200 max-w-full">
          <span className="truncate">Next: {data.nextStageLabel}</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </div>

        {/* 2.5s auto-dismiss progress hairline */}
        <div className="space-y-1.5 pt-1">
          <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-white/55 rounded-full origin-left"
              style={{
                width: barReady ? '100%' : '0%',
                transition: `width ${DURATION_MS}ms linear`,
              }}
            />
          </div>
          <p className="text-[11px] text-white/55">Tap anywhere to continue</p>
        </div>
      </div>
    </div>
  );
};
