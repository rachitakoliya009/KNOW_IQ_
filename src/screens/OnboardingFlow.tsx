import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Globe2,
  ShieldCheck,
  Sparkles,
  Ticket,
} from 'lucide-react';
import {
  AppLanguage,
  QuestionItem,
  UserProfile,
  ageToAgeMode,
} from '../types/knowiq';
import { VIDEO_LANGUAGES } from '../data/localesAndCountries';
import { getCopyDeck, isRtlLanguage } from '../data/i18n';
import { getUiStrings } from '../data/uiStrings';
import { generateMatrix } from '../engine/generators';
import { QuoMascot } from '../components/QuoMascot';
import welcomeHeroImg from '../assets/images/welcome_hero_sculpture_1798274728526.jpg';
import {
  QuestionAnswerState,
  QuestionInteractiveArea,
} from '../components/QuestionVisuals';
import { FireworksCanvas } from '../components/FireworksCanvas';
import { playFeedbackSound } from '../utils/feedbackAudio';
import {
  OnboardingCalibrationPayload,
  StarterCalibrationOutcome,
  applyStarterCalibration,
} from '../utils/onboardingCalibration';

export type { OnboardingCalibrationPayload, StarterCalibrationOutcome };
export { applyStarterCalibration };

type Step = 'WELCOME' | 'AGE_TAP' | 'QUICK_PICK' | 'WARM_UP';
type QuickVariant = 'goal' | 'time';

const EMPTY_ANSWER: QuestionAnswerState = {
  selectedMcqIndex: null,
  selectedGridIndices: [],
  selectedOrderList: [],
  selectedPairs: {},
  selectedBalanceChips: [],
  logicGridMarks: {},
  selectedPathTarget: null,
  selectedGroupIndices: [],
  chimpOrder: [],
  digitInput: '',
  selectedTileIndex: null,
  corsiOrder: [],
  spatialSelection: [],
  goNoGoScore: '',
  tolPegsKey: '',
  tolMoves: 0,
  trailOrder: [],
};

function evaluateAnswer(question: QuestionItem, answer: QuestionAnswerState): boolean {
  return answer.selectedMcqIndex === question.correctIndex;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/**
 * Luxury-minimal 3-step onboarding (max 2–3 quick taps, zero typing):
 * Welcome → Age Safety Tap (Under 13 / 13+) → 1 Randomized Quick Tap (Goal or Daily Time) → optional 1-puzzle Warm-Up → straight into Task 1.
 */
export const OnboardingFlow: React.FC<{
  profile: UserProfile;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onApplyInviteCode: (code: string) => void;
  onComplete: (calibration?: OnboardingCalibrationPayload) => void;
}> = ({ profile, onUpdateProfile, onApplyInviteCode, onComplete }) => {
  const [step, setStep] = useState<Step>('WELCOME');
  const [language, setLanguage] = useState<AppLanguage>(profile.language || 'en');
  const [age, setAge] = useState<number>(profile.age || 22);
  const [goalMinutes, setGoalMinutes] = useState<number>(profile.dailyGoalMinutes || 5);
  const [teaserAnswer, setTeaserAnswer] = useState<QuestionAnswerState>(EMPTY_ANSWER);
  const [teaserChecked, setTeaserChecked] = useState(false);
  const [teaserCorrect, setTeaserCorrect] = useState(false);
  const [teaserFireworks, setTeaserFireworks] = useState(false);

  // Pick 1 randomized quick question variant per new visitor so onboarding feels light & fresh
  const [quickVariant] = useState<QuickVariant>(() => {
    const seed = typeof window !== 'undefined' ? Date.now() % 2 : 0;
    return seed === 0 ? 'goal' : 'time';
  });

  const copy = useMemo(() => getCopyDeck(language), [language]);
  const ui = useMemo(() => getUiStrings(language), [language]);
  const isNonEnglish = language !== 'en';
  const dir = isRtlLanguage(language) ? 'rtl' : 'ltr';
  const reducedMotion = profile.reducedMotion ?? prefersReducedMotion();
  const soundEnabled = profile.soundEnabled ?? true;

  const teaserQuestion = useMemo<QuestionItem>(
    () => ({
      ...generateMatrix(7101, 1, language),
      id: 'onboarding_warmup_matrix',
      itemRating: 880,
    }),
    [language]
  );

  const finishOnboarding = (nextAge = age, nextGoalMins = goalMinutes, solvedTeaser = teaserCorrect) => {
    const trimmedInvite = (profile.referredByCode || '').trim();
    if (trimmedInvite) {
      onApplyInviteCode(trimmedInvite);
    }

    onUpdateProfile({
      nickname: profile.nickname || 'Explorer',
      age: nextAge,
      language,
      ageMode: ageToAgeMode(nextAge),
      dailyGoalMinutes: nextGoalMins,
      onboardingComplete: true,
      starterCheckComplete: false,
    });

    onComplete({
      outcomes: [],
      xpEarned: solvedTeaser ? 10 : 0,
      sparksEarned: solvedTeaser ? 2 : 0,
      teaserSolved: solvedTeaser,
    });
  };

  const motionProps = reducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 10 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -8 },
        transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] as const },
      };

  const handleLanguageChange = (nextLang: AppLanguage) => {
    setLanguage(nextLang);
    onUpdateProfile({ language: nextLang });
  };

  return (
    <div
      dir={dir}
      className="min-h-[100dvh] bg-[var(--kq-bg)] text-[var(--kq-text)] flex flex-col justify-between px-5 pb-6 kq-safe-top-pad kq-safe-bottom kq-safe-x"
    >
      <FireworksCanvas active={teaserFireworks} />

      {/* Quiet minimalist top bar */}
      <header className="w-full max-w-md mx-auto flex items-center justify-between pt-2 min-h-[48px]">
        {step === 'WELCOME' ? (
          <span className="font-display font-bold text-lg tracking-tight text-[var(--kq-text)] whitespace-nowrap shrink-0">
            KnowIQ
          </span>
        ) : (
          <button
            type="button"
            onClick={() => {
              if (step === 'AGE_TAP') setStep('WELCOME');
              else if (step === 'QUICK_PICK') setStep('AGE_TAP');
              else if (step === 'WARM_UP') setStep('QUICK_PICK');
            }}
            aria-label="Back"
            className="min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center text-[var(--kq-muted)] hover:text-[var(--kq-text)] hover:bg-[var(--kq-surface-tint)] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}

        {step === 'WELCOME' ? (
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--kq-muted)] cursor-pointer shrink-0">
            <Globe2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <select
              value={language}
              aria-label="Language"
              onChange={(e) => handleLanguageChange(e.target.value as AppLanguage)}
              className="bg-transparent text-xs font-semibold text-[var(--kq-text)] focus:outline-none cursor-pointer pr-1"
            >
              {VIDEO_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-[var(--kq-surface)] text-[var(--kq-text)]">
                  {l.label}
                </option>
              ))}
            </select>
          </label>
        ) : step === 'WARM_UP' ? (
          <button
            type="button"
            onClick={() => finishOnboarding()}
            className="min-h-[44px] px-3 rounded-xl text-xs font-semibold text-[var(--kq-muted)] hover:text-[var(--kq-text)] transition-colors cursor-pointer whitespace-nowrap"
          >
            {copy.skipLabel} →
          </button>
        ) : (
          <span className="text-xs font-semibold text-[var(--kq-muted)] tabular-nums">
            {step === 'AGE_TAP' ? '1 / 2' : '2 / 2'}
          </span>
        )}
      </header>

      {/* Hairline progress for quick tap steps */}
      {step !== 'WELCOME' && (
        <div className="w-full max-w-md mx-auto mt-2">
          <div className="h-[2px] w-full rounded-full bg-[var(--kq-border)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--kq-accent)] transition-all duration-300"
              style={{
                width: step === 'AGE_TAP' ? '33%' : step === 'QUICK_PICK' ? '66%' : '100%',
              }}
            />
          </div>
        </div>
      )}

      {/* Main centered content */}
      <main className="flex-1 flex items-center justify-center w-full max-w-md mx-auto py-6">
        <AnimatePresence mode="wait">
          {/* 1. WELCOME — One calm focal point + One dominant bottom button */}
          {step === 'WELCOME' && (
            <motion.div
              key="welcome"
              {...motionProps}
              className="w-full text-center space-y-6"
            >
              <div className="flex justify-center">
                <div className="w-56 sm:w-64 aspect-square rounded-[28px] overflow-hidden border border-[var(--kq-border)] bg-[var(--kq-surface)] shadow-sm animate-kq-float">
                  <img
                    src={welcomeHeroImg}
                    alt="KnowIQ"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover dark:brightness-90 dark:contrast-105"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-[var(--kq-text)] leading-[1.12] [text-wrap:balance]">
                  {copy.appTagline}
                </h1>
                {isNonEnglish && (
                  <p className="text-sm font-medium text-[var(--kq-muted)]">
                    Simple daily brain games.
                  </p>
                )}

                {profile.referredByCode && (
                  <p className="pt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
                    <Ticket className="w-3.5 h-3.5 shrink-0" />
                    <span>{profile.referredByCode} · +15</span>
                  </p>
                )}
              </div>
            </motion.div>
          )}

          {/* 2. Q1 (REQUIRED SAFETY TAP): Under 13 / 13+ — tap = instant next */}
          {step === 'AGE_TAP' && (
            <motion.div key="age-tap" {...motionProps} className="w-full space-y-6">
              <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[var(--kq-text)] [text-wrap:balance]">
                How old are you?
              </h2>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    setAge(10);
                    setStep('QUICK_PICK');
                  }}
                  className="w-full min-h-[72px] px-5 py-4 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] hover:border-[var(--kq-accent)] active:scale-[0.99] transition-all flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="text-2xl shrink-0" aria-hidden="true">🧒</span>
                    <div className="min-w-0">
                      <p className="text-base font-bold text-[var(--kq-text)]">Under 13</p>
                      <p className="text-xs text-[var(--kq-muted)] flex items-center gap-1 mt-0.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                        <span>Safe Mode · No ads</span>
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-[var(--kq-muted)] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAge(22);
                    setStep('QUICK_PICK');
                  }}
                  className="w-full min-h-[72px] px-5 py-4 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] hover:border-[var(--kq-accent)] active:scale-[0.99] transition-all flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="text-2xl shrink-0" aria-hidden="true">🧑</span>
                    <div className="min-w-0">
                      <p className="text-base font-bold text-[var(--kq-text)]">13 or older</p>
                      <p className="text-xs text-[var(--kq-muted)] mt-0.5">Full app &amp; duels</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-[var(--kq-muted)] shrink-0" />
                </button>
              </div>
            </motion.div>
          )}

          {/* 3. Q2 (RANDOMIZED QUICK TAP): Goal OR Daily Time — tap = instant next */}
          {step === 'QUICK_PICK' && (
            <motion.div key="quick-pick" {...motionProps} className="w-full space-y-6">
              <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[var(--kq-text)] [text-wrap:balance]">
                {quickVariant === 'goal' ? 'Your goal?' : 'Daily time?'}
              </h2>

              {quickVariant === 'goal' ? (
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { emoji: '🧠', label: 'Focus', mins: 5 },
                    { emoji: '⚡', label: 'Speed', mins: 3 },
                    { emoji: '🧩', label: 'Logic', mins: 5 },
                    { emoji: '💭', label: 'Memory', mins: 5 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => {
                        setGoalMinutes(opt.mins);
                        setTeaserAnswer(EMPTY_ANSWER);
                        setTeaserChecked(false);
                        setTeaserCorrect(false);
                        setStep('WARM_UP');
                      }}
                      className="min-h-[88px] p-4 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] hover:border-[var(--kq-accent)] active:scale-[0.98] transition-all flex flex-col items-center justify-center gap-2 text-center cursor-pointer"
                    >
                      <span className="text-2xl" aria-hidden="true">{opt.emoji}</span>
                      <span className="text-sm font-bold text-[var(--kq-text)]">{opt.label}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {[
                    { emoji: '⏱️', label: '2 min', note: 'Light daily habit', mins: 2 },
                    { emoji: '🔥', label: '5 min', note: 'Best balance', mins: 5 },
                    { emoji: '🎯', label: '10 min', note: 'Deep focus', mins: 10 },
                  ].map((opt) => (
                    <button
                      key={opt.mins}
                      type="button"
                      onClick={() => {
                        setGoalMinutes(opt.mins);
                        setTeaserAnswer(EMPTY_ANSWER);
                        setTeaserChecked(false);
                        setTeaserCorrect(false);
                        setStep('WARM_UP');
                      }}
                      className="w-full min-h-[68px] px-5 py-3.5 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] hover:border-[var(--kq-accent)] active:scale-[0.99] transition-all flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span className="text-2xl shrink-0" aria-hidden="true">{opt.emoji}</span>
                        <div>
                          <p className="text-base font-bold text-[var(--kq-text)]">{opt.label}</p>
                          <p className="text-xs text-[var(--kq-muted)]">{opt.note}</p>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-[var(--kq-muted)] shrink-0" />
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => finishOnboarding(age, goalMinutes, false)}
                className="w-full min-h-[44px] text-xs font-semibold text-[var(--kq-muted)] hover:text-[var(--kq-text)] transition-colors cursor-pointer"
              >
                Skip straight to Task 1 →
              </button>
            </motion.div>
          )}

          {/* 4. OPTIONAL Q3: 1 Quick Visual Pattern Warm-Up → straight into Task 1 */}
          {step === 'WARM_UP' && (
            <motion.div key="warm-up" {...motionProps} className="w-full space-y-4">
              <div className="flex items-center gap-3">
                <QuoMascot
                  expression={!teaserChecked ? 'THINKING' : teaserCorrect ? 'CELEBRATE' : 'ENCOURAGE'}
                  size={48}
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--kq-accent-ink)]">
                    Warm-Up · 1 Puzzle
                  </p>
                  <h2 className="text-base font-bold text-[var(--kq-text)] leading-snug">
                    {teaserQuestion.stem}
                  </h2>
                </div>
              </div>

              <div className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4">
                <QuestionInteractiveArea
                  question={teaserQuestion}
                  answerState={teaserAnswer}
                  language={language}
                  onChange={setTeaserAnswer}
                  disabled={teaserChecked}
                  memoryFlashVisible={false}
                  onReplayMemoryFlash={() => {}}
                />
              </div>

              {teaserChecked && (
                <p
                  className={`text-xs font-semibold text-center ${
                    teaserCorrect
                      ? 'text-teal-700 dark:text-teal-300'
                      : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {teaserCorrect
                    ? '✓ Nice! +10 XP added.'
                    : `${copy.wrongAnswerReassure} Ready for Task 1.`}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Pinned Thumb-Zone Bottom CTA */}
      <footer className="w-full max-w-md mx-auto pt-2 space-y-2">
        {step === 'WELCOME' && (
          <>
            <button
              type="button"
              onClick={() => setStep('AGE_TAP')}
              className="kq-btn-primary w-full min-h-[54px] px-6 text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{ui.getStartedFast}</span>
              <ArrowRight className="w-5 h-5 shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => {
                setTeaserAnswer(EMPTY_ANSWER);
                setTeaserChecked(false);
                setTeaserCorrect(false);
                setTeaserFireworks(false);
                setStep('WARM_UP');
              }}
              className="w-full min-h-[40px] text-xs font-semibold text-[var(--kq-muted)] hover:text-[var(--kq-text)] transition-colors cursor-pointer"
            >
              {ui.tryWarmUpLink}
            </button>
          </>
        )}

        {step === 'WARM_UP' && !teaserChecked && (
          <button
            type="button"
            disabled={teaserAnswer.selectedMcqIndex === null}
            onClick={() => {
              const ok = evaluateAnswer(teaserQuestion, teaserAnswer);
              setTeaserCorrect(ok);
              setTeaserChecked(true);
              if (ok) setTeaserFireworks(true);
              playFeedbackSound(ok ? 'celebrate' : 'wrong', soundEnabled, ok ? 2 : 0);
            }}
            className="kq-btn-primary w-full min-h-[54px] text-base font-bold disabled:opacity-40 cursor-pointer"
          >
            {copy.checkAnswer}
          </button>
        )}

        {step === 'WARM_UP' && teaserChecked && (
          <button
            type="button"
            onClick={() => finishOnboarding(age, goalMinutes, teaserCorrect)}
            className="kq-btn-primary w-full min-h-[54px] text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Start Task 1</span>
            <ArrowRight className="w-5 h-5 shrink-0" />
          </button>
        )}
      </footer>
    </div>
  );
};
