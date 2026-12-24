import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Crown,
  Flame,
  Gift,
  Heart,
  Keyboard,
  Lightbulb,
  PlayCircle,
  RotateCcw,
  Share2,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Square,
  Star,
  Timer,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  ActiveSessionConfig,
  AgeModeId,
  AppLanguage,
  AvatarRecipe,
  COGNITIVE_AREAS,
  CompetitionParticipant,
  DailyPuzzleCellResult,
  QuestionItem,
  ResourceTimerState,
} from '../types/knowiq';
import { getCopyDeck } from '../data/i18n';
import { getUiStrings } from '../data/uiStrings';
import { resolveQuestionDisplayCopy } from '../data/simpleEnglish';
import { buildInviteUrl } from '../utils/shareLoop';
import {
  KnowIqShareCardData,
  buildViralChallengeMessage,
  renderKnowIqShareCardBlob,
} from '../utils/shareCardGenerator';
import { useUnifiedShare } from '../hooks/useUnifiedShare';
import { ShareAnywhereModal } from '../components/ShareAnywhereModal';
import { QuoMascot, QuoSpeechBubble } from '../components/QuoMascot';
import { AvatarPortrait, resolveAvatarShareUrl } from '../components/AvatarRenderer';
import { QuestionAnswerState, QuestionInteractiveArea } from '../components/QuestionVisuals';
import {
  QuestionMotionCue,
  SoftFocusTimerBar,
  getSoftTimerTargetMs,
} from '../components/IqCueAndTimer';
import {
  MechanicMicroDemo,
  resolveMechanicDemoKey,
} from '../components/MechanicMicroDemo';
import { ShareStoryModal } from '../components/ShareStoryModal';
import { FireworksCanvas } from '../components/FireworksCanvas';
import { starsForPerformance } from '../engine/eloEngine';
import { buildDailyShareText, getLocalDateKey } from '../engine/dailyPuzzle';
import {
  computeSessionCommunityBenchmark,
  seededUnit,
} from '../engine/syntheticCommunity';
import { playFeedbackSound } from '../utils/feedbackAudio';
import { copyTextSafely } from '../utils/clipboard';
import { speakText, stopSpeaking } from '../utils/speech';
import { formatCountdown, formatDurationShort } from '../utils/formatCountdown';

export { formatCountdown, formatDurationShort };

export interface QuestionAttemptOutcome {
  item: QuestionItem;
  correct: boolean;
  timeTakenMs: number;
  hintsUsed: number;
  userAnswerText: string;
  correctAnswerText: string;
}

export interface SessionCompletionPayload {
  config: ActiveSessionConfig;
  outcomes: QuestionAttemptOutcome[];
  correctCount: number;
  starsEarned: number;
  xpEarned: number;
  sparksEarned: number;
  specialRewardLabel?: string;
  unlockedDoubleXp?: boolean;
  elapsedMs: number;
  bestCombo: number;
  wonCompetition?: boolean;
  bossDefeated?: boolean;
  overdriveHits?: number;
}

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

export const SessionScreen: React.FC<{
  config: ActiveSessionConfig;
  language: AppLanguage;
  nickname: string;
  avatarRecipe: AvatarRecipe;
  streakDays: number;
  inviteCode: string;
  iqIndex?: number;
  knowledgeLevel?: number;
  tasksCompleted?: number;
  calibrationLabel?: string;
  topSkill?: string;
  percentileLabel?: string;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  voiceGuideEnabled?: boolean;
  onToggleVoiceGuide?: () => void;
  showSecondaryEnglish?: boolean;
  isChildSafe?: boolean;
  reducedMotion?: boolean;
  resources: ResourceTimerState;
  unlimitedHintsActive: boolean;
  unlimitedHeartsActive: boolean;
  doubleXpActive: boolean;
  rewardedAdsRemaining?: number;
  ghostBestTimeMs?: number;
  onConsumeHint: () => boolean;
  onConsumeHeart: () => void;
  onWatchAdForHeart?: () => Promise<boolean>;
  onWatchAdForHint?: () => Promise<boolean>;
  onWatchAdDoubleRewards?: () => Promise<boolean>;
  onFinish: (payload: SessionCompletionPayload) => void;
  onRetryMissed?: (missedItems: QuestionItem[], summary: SessionCompletionPayload) => void;
  onExit: () => void;
  ageMode?: AgeModeId;
  seenMechanicDemos?: string[];
  timedPracticeEnabled?: boolean;
  onMarkMechanicSeen?: (key: string) => void;
  onToggleTimedPractice?: (enabled: boolean) => void;
}> = ({
  config,
  language,
  nickname,
  avatarRecipe,
  streakDays,
  inviteCode,
  iqIndex,
  knowledgeLevel,
  tasksCompleted,
  calibrationLabel,
  topSkill,
  percentileLabel,
  soundEnabled = true,
  onToggleSound,
  voiceGuideEnabled = false,
  onToggleVoiceGuide,
  showSecondaryEnglish = true,
  isChildSafe = false,
  reducedMotion = false,
  resources,
  unlimitedHintsActive,
  unlimitedHeartsActive,
  doubleXpActive,
  rewardedAdsRemaining = 0,
  ghostBestTimeMs,
  onConsumeHint,
  onConsumeHeart,
  onWatchAdForHeart,
  onWatchAdForHint,
  onWatchAdDoubleRewards,
  onFinish,
  onRetryMissed,
  onExit,
  ageMode,
  seenMechanicDemos = [],
  timedPracticeEnabled,
  onMarkMechanicSeen,
  onToggleTimedPractice,
}) => {
  const copy = getCopyDeck(language);
  const ui = getUiStrings(language);
  const {
    shareDrawerPayload,
    copiedKey,
    share: triggerUnifiedShare,
    closeShareDrawer,
  } = useUnifiedShare(2000);
  const challengeCopied = copiedKey === 'session-challenge';
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<QuestionAnswerState>(EMPTY_ANSWER);
  const [hintsShown, setHintsShown] = useState(0);
  const [totalHints, setTotalHints] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [overdriveHits, setOverdriveHits] = useState(0);
  const [focusBonusXp, setFocusBonusXp] = useState(0);
  const inFocusWindowRef = useRef(true);
  const [consecutiveMisses, setConsecutiveMisses] = useState(0);
  const [floatingPopup, setFloatingPopup] = useState<{ id: number; text: string; tone: 'emerald' | 'overdrive' } | null>(null);
  const [bossShakeKey, setBossShakeKey] = useState(0);
  const [memoryFlashVisible, setMemoryFlashVisible] = useState(false);
  const [memoryFlashProgress, setMemoryFlashProgress] = useState(100);
  const [memoryPeeksRemaining, setMemoryPeeksRemaining] = useState(1);
  const [hintEmptyNotice, setHintEmptyNotice] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());
  const [showShareModal, setShowShareModal] = useState(false);
  const [challengeBusy, setChallengeBusy] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [copiedDailyGrid, setCopiedDailyGrid] = useState(false);
  const [adBusy, setAdBusy] = useState(false);
  const [doubledRewardsViaAd, setDoubledRewardsViaAd] = useState(false);
  const [attemptCount, setAttemptCount] = useState(0);
  const [socraticNudge, setSocraticNudge] = useState<string | null>(null);
  const [whyExpanded, setWhyExpanded] = useState(false);
  const [dismissedDemos, setDismissedDemos] = useState<string[]>([]);
  const [localTimedOverride, setLocalTimedOverride] = useState<boolean | null>(null);

  const [feedback, setFeedback] = useState<{
    correct: boolean;
    title: string;
    correctAnswerText: string;
    steps: string[];
    takeaway: string;
    skillBoostLabel?: string;
  } | null>(null);

  const [outcomes, setOutcomes] = useState<QuestionAttemptOutcome[]>([]);
  const [summary, setSummary] = useState<SessionCompletionPayload | null>(null);
  const [competitors, setCompetitors] = useState<CompetitionParticipant[]>(
    () => config.competitionRoom?.participants ?? []
  );
  const [showHeaderControls, setShowHeaderControls] = useState(false);
  const [isSpeakingQuestion, setIsSpeakingQuestion] = useState(false);

  const sessionStartRef = useRef(Date.now());
  const qStartRef = useRef(Date.now());
  const flashIntervalRef = useRef<number | null>(null);
  const question = config.questions[index];
  const isCompetition = config.mode === 'COMPETITION';

  // Stop any active speech whenever the question changes or session finishes
  useEffect(() => {
    setIsSpeakingQuestion(false);
    stopSpeaking();
  }, [question?.id, summary]);

  // Auto read ONLY the question stem aloud when Voice Guide is enabled
  useEffect(() => {
    if (!voiceGuideEnabled || !question || feedback || summary) return;
    const t = window.setTimeout(() => {
      const ok = speakText(question.stem, language, {
        onStart: () => setIsSpeakingQuestion(true),
        onEnd: () => setIsSpeakingQuestion(false),
      });
      if (!ok) setIsSpeakingQuestion(false);
    }, 260);
    return () => {
      window.clearTimeout(t);
      setIsSpeakingQuestion(false);
      stopSpeaking();
    };
  }, [voiceGuideEnabled, question, feedback, summary, language]);

  useEffect(() => () => stopSpeaking(), []);

  const handleToggleListenQuestion = useCallback(() => {
    if (!question) return;
    if (isSpeakingQuestion) {
      stopSpeaking();
      setIsSpeakingQuestion(false);
      return;
    }
    const ok = speakText(question.stem, language, {
      onStart: () => setIsSpeakingQuestion(true),
      onEnd: () => setIsSpeakingQuestion(false),
    });
    if (!ok) setIsSpeakingQuestion(false);
  }, [isSpeakingQuestion, language, question]);
  const isAssessmentMode = Boolean(config.isAssessmentMode || config.mode === 'ASSESSMENT');
  const isBossStage = !isAssessmentMode && (config.taskType === 'BOSS' || config.taskType === 'GUARDIAN');
  const bossTotalShields = isBossStage ? Math.max(3, Math.ceil(config.questions.length * 0.7)) : 0;
  const [bossShieldsLeft, setBossShieldsLeft] = useState<number>(bossTotalShields);
  const [bossLastEvent, setBossLastEvent] = useState<string | null>(null);
  const isCalmAgeDefault =
    ageMode === 'tiny' ||
    ageMode === 'little' ||
    ageMode === 'explorer' ||
    ageMode === 'comfort' ||
    isChildSafe;
  const isTimerEnabled =
    localTimedOverride !== null
      ? localTimedOverride
      : timedPracticeEnabled !== undefined
        ? timedPracticeEnabled
        : !isCalmAgeDefault;
  const activeDemoKey = question ? resolveMechanicDemoKey(question) : null;
  const shouldShowDemo = Boolean(
    activeDemoKey &&
      !feedback &&
      !isAssessmentMode &&
      !seenMechanicDemos.includes(activeDemoKey) &&
      !dismissedDemos.includes(activeDemoKey)
  );
  const dismissActiveDemo = useCallback(() => {
    if (!activeDemoKey) return;
    setDismissedDemos((prev) => (prev.includes(activeDemoKey) ? prev : [...prev, activeDemoKey]));
    onMarkMechanicSeen?.(activeDemoKey);
  }, [activeDemoKey, onMarkMechanicSeen]);
  const isOverdrive = !isAssessmentMode && combo >= 3;
  const isFeverMode = !isAssessmentMode && combo >= 5;
  const isSpecialTask =
    !isAssessmentMode &&
    (config.taskType === 'MYSTERY' || config.taskType === 'BOSS' || config.taskType === 'GUARDIAN');

  const clearFlashTimers = useCallback(() => {
    if (flashIntervalRef.current !== null) {
      window.clearInterval(flashIntervalRef.current);
      flashIntervalRef.current = null;
    }
  }, []);

  const startMemoryFlash = useCallback(
    (durationMs: number) => {
      clearFlashTimers();
      setMemoryFlashVisible(true);
      setMemoryFlashProgress(100);
      const started = Date.now();
      flashIntervalRef.current = window.setInterval(() => {
        const elapsed = Date.now() - started;
        const pct = Math.max(0, 100 - (elapsed / durationMs) * 100);
        setMemoryFlashProgress(pct);
        if (elapsed >= durationMs) {
          clearFlashTimers();
          setMemoryFlashVisible(false);
          setMemoryFlashProgress(0);
        }
      }, 50);
    },
    [clearFlashTimers]
  );

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setAnswer(EMPTY_ANSWER);
    setHintsShown(0);
    setHintEmptyNotice(false);
    setFeedback(null);
    setAttemptCount(0);
    setSocraticNudge(null);
    setWhyExpanded(false);
    setMemoryPeeksRemaining(1);
    qStartRef.current = Date.now();
    if (question?.type === 'MEMORY_GRID' && question.visualPayload?.kind === 'MemoryGrid') {
      startMemoryFlash(question.visualPayload.flashMillis);
    } else {
      clearFlashTimers();
      setMemoryFlashVisible(false);
    }
    return () => clearFlashTimers();
  }, [index, question, startMemoryFlash, clearFlashTimers]);

  const outOfHearts = !isCompetition && !isAssessmentMode && !unlimitedHeartsActive && resources.heartsRemaining <= 0;

  const canCheck = (() => {
    if (!question || feedback || outOfHearts) return false;
    if (question.type === 'BALANCE_SCALE' && question.visualPayload?.kind === 'BalanceScale') {
      return answer.selectedBalanceChips.length > 0;
    }
    if (question.type === 'LOGIC_DEDUCTION' && question.visualPayload?.kind === 'LogicDeduction') {
      const yesCount = Object.values(answer.logicGridMarks).filter((v) => v === 'yes').length;
      return yesCount === question.visualPayload.rowLabels.length;
    }
    if (question.type === 'PATH_TRACE' && question.visualPayload?.kind === 'PathTrace') {
      return answer.selectedPathTarget !== null;
    }
    if (question.type === 'GROUP_SORT' && question.visualPayload?.kind === 'GroupSort') {
      return answer.selectedGroupIndices.length === question.visualPayload.pickCount;
    }
    if (question.type === 'MEMORY_GRID' || question.type === 'SYMBOL_SEARCH') {
      return !memoryFlashVisible && answer.selectedGridIndices.length > 0;
    }
    if (question.type === 'ORDER_SEQUENCE' && question.visualPayload?.kind === 'Sequence') {
      return answer.selectedOrderList.length === question.visualPayload.expectedOrder.length;
    }
    if (question.type === 'SENTENCE_BUILD' && question.visualPayload?.kind === 'SentenceBuild') {
      return answer.selectedOrderList.length === question.visualPayload.expectedTokens.length;
    }
    if (question.type === 'PAIRS_MATCH' && question.visualPayload?.kind === 'Pairs') {
      return Object.keys(answer.selectedPairs).length === question.visualPayload.leftItems.length;
    }
    if (question.type === 'CHIMP_TEST' && question.visualPayload?.kind === 'ChimpTest') {
      return answer.chimpOrder.length === question.visualPayload.positions.length;
    }
    if (question.type === 'DIGIT_SPAN' && question.visualPayload?.kind === 'DigitSpan') {
      return answer.digitInput.length === question.visualPayload.digits.length;
    }
    if (question.type === 'FEATURE_MATCH' && question.visualPayload?.kind === 'FeatureMatch') {
      return question.visualPayload.mode === 'spot'
        ? answer.selectedTileIndex !== null
        : answer.selectedMcqIndex !== null;
    }
    if (question.type === 'CORSI_SPAN' && question.visualPayload?.kind === 'CorsiSpan') {
      return answer.corsiOrder.length === question.visualPayload.sequence.length;
    }
    if (question.type === 'SPATIAL_ADDITION' && question.visualPayload?.kind === 'SpatialAddition') {
      return answer.spatialSelection.length > 0;
    }
    if (question.type === 'GO_NOGO' && question.visualPayload?.kind === 'GoNoGo') {
      return answer.goNoGoScore.length > 0;
    }
    if (question.type === 'TOWER_OF_LONDON' && question.visualPayload?.kind === 'TowerOfLondon') {
      return answer.tolMoves > 0;
    }
    if (question.type === 'TRAIL_MAKING' && question.visualPayload?.kind === 'TrailMaking') {
      return answer.trailOrder.length === question.visualPayload.expectedOrder.length;
    }
    return answer.selectedMcqIndex !== null;
  })();

  const handleUseHint = useCallback(() => {
    if (isAssessmentMode || !question || feedback || hintsShown >= question.hints.length) return;
    const ok = onConsumeHint();
    if (!ok) {
      setHintEmptyNotice(true);
      return;
    }
    setHintEmptyNotice(false);
    setHintsShown((h) => h + 1);
    setTotalHints((t) => t + 1);
  }, [question, feedback, hintsShown, onConsumeHint]);

  const handleCheck = useCallback(() => {
    if (!question || !canCheck) return;
    const elapsed = Date.now() - qStartRef.current;
    let correct = false;
    let userAnswerText = '';
    let correctAnswerText = '';

    const payload = question.visualPayload;
    if (question.type === 'BALANCE_SCALE' && payload?.kind === 'BalanceScale') {
      const addedWeight = answer.selectedBalanceChips.reduce(
        (sum, idx) => sum + (payload.weightChips[idx] ?? 0),
        0
      );
      const rightTotal = payload.rightBaseWeight + addedWeight;
      correct = rightTotal === payload.leftTargetWeight;
      userAnswerText = `${rightTotal} (${payload.rightBaseWeight} + ${addedWeight})`;
      correctAnswerText = `${payload.leftTargetWeight}`;
    } else if (question.type === 'LOGIC_DEDUCTION' && payload?.kind === 'LogicDeduction') {
      const yesEntries = Object.entries(answer.logicGridMarks).filter(([, v]) => v === 'yes');
      correct =
        yesEntries.length === payload.rowLabels.length &&
        payload.solutionRowToCol.every(
          (colIdx, rowIdx) => answer.logicGridMarks[`${rowIdx}_${colIdx}`] === 'yes'
        );
      userAnswerText = yesEntries
        .map(([k]) => {
          const [r, c] = k.split('_').map(Number);
          return `${payload.rowLabels[r]}→${payload.colLabels[c]}`;
        })
        .join(', ');
      correctAnswerText = payload.solutionRowToCol
        .map((c, r) => `${payload.rowLabels[r]}→${payload.colLabels[c]}`)
        .join(', ');
    } else if (question.type === 'PATH_TRACE' && payload?.kind === 'PathTrace') {
      correct = answer.selectedPathTarget === payload.targetIndex;
      const uRow =
        answer.selectedPathTarget !== null
          ? Math.floor(answer.selectedPathTarget / payload.gridSize) + 1
          : 0;
      const uCol =
        answer.selectedPathTarget !== null ? (answer.selectedPathTarget % payload.gridSize) + 1 : 0;
      const tRow = Math.floor(payload.targetIndex / payload.gridSize) + 1;
      const tCol = (payload.targetIndex % payload.gridSize) + 1;
      userAnswerText = `R${uRow}, C${uCol}`;
      correctAnswerText = `Row ${tRow}, Col ${tCol}`;
    } else if (question.type === 'GROUP_SORT' && payload?.kind === 'GroupSort') {
      const sortedUser = [...answer.selectedGroupIndices].sort((a, b) => a - b).join(',');
      const sortedExpected = [...payload.correctIndices].sort((a, b) => a - b).join(',');
      correct = sortedUser === sortedExpected;
      userAnswerText = answer.selectedGroupIndices.map((i) => payload.tiles[i]).join(', ');
      correctAnswerText = `${payload.groupTitle} (${payload.correctIndices.map((i) => payload.tiles[i]).join(' · ')})`;
    } else if (question.type === 'MEMORY_GRID' && payload?.kind === 'MemoryGrid') {
      const sortedUser = [...answer.selectedGridIndices].sort((a, b) => a - b).join(',');
      const sortedExpected = [...payload.highlightedCells].sort((a, b) => a - b).join(',');
      correct = sortedUser === sortedExpected;
      userAnswerText = sortedUser || 'none';
      correctAnswerText = payload.highlightedCells.map((i) => `#${i + 1}`).join(', ');
    } else if (question.type === 'SYMBOL_SEARCH' && payload?.kind === 'SymbolSearch') {
      const sortedUser = [...answer.selectedGridIndices].sort((a, b) => a - b).join(',');
      const sortedExpected = [...payload.targetIndices].sort((a, b) => a - b).join(',');
      correct = sortedUser === sortedExpected;
      userAnswerText = sortedUser || 'none';
      correctAnswerText = `${payload.targetIndices.length} × ${payload.targetSymbol}`;
    } else if (question.type === 'ORDER_SEQUENCE' && payload?.kind === 'Sequence') {
      correct = answer.selectedOrderList.join(',') === payload.expectedOrder.join(',');
      userAnswerText = answer.selectedOrderList.join(' → ');
      correctAnswerText = payload.expectedOrder.join(' → ');
    } else if (question.type === 'SENTENCE_BUILD' && payload?.kind === 'SentenceBuild') {
      correct = answer.selectedOrderList.join('|') === payload.expectedTokens.join('|');
      userAnswerText = answer.selectedOrderList.join(' → ');
      correctAnswerText = payload.expectedTokens.join(' → ');
    } else if (question.type === 'RULE_SWITCH' && payload?.kind === 'RuleSwitch') {
      correct = answer.selectedMcqIndex === payload.correctBinIndex;
      userAnswerText =
        answer.selectedMcqIndex !== null ? payload.bins[answer.selectedMcqIndex]?.label ?? '' : '';
      correctAnswerText = payload.bins[payload.correctBinIndex]?.label ?? '';
    } else if (question.type === 'STROOP_SPRINT' && payload?.kind === 'StroopSprint') {
      correct = answer.selectedMcqIndex === payload.correctChoiceIndex;
      userAnswerText =
        answer.selectedMcqIndex !== null ? payload.choices[answer.selectedMcqIndex]?.label ?? '' : '';
      correctAnswerText = payload.choices[payload.correctChoiceIndex]?.label ?? '';
    } else if (question.type === 'PAIRS_MATCH' && payload?.kind === 'Pairs') {
      correct = Object.entries(payload.correctPairs).every(
        ([k, v]) => answer.selectedPairs[Number(k)] === v
      );
      userAnswerText = Object.entries(answer.selectedPairs)
        .map(([k, v]) => `${payload.leftItems[Number(k)]}→${payload.rightItems[v]}`)
        .join(', ');
      correctAnswerText = Object.entries(payload.correctPairs)
        .map(([k, v]) => `${payload.leftItems[Number(k)]}→${payload.rightItems[v]}`)
        .join(', ');
    } else if (question.type === 'CHIMP_TEST' && payload?.kind === 'ChimpTest') {
      correct =
        answer.chimpOrder.length === payload.positions.length &&
        payload.positions.every((pos, i) => answer.chimpOrder[i] === pos);
      userAnswerText = answer.chimpOrder.map((p) => `#${p + 1}`).join(' → ');
      correctAnswerText = payload.positions.map((p) => `#${p + 1}`).join(' → ');
    } else if (question.type === 'DIGIT_SPAN' && payload?.kind === 'DigitSpan') {
      const expected = payload.reverse
        ? [...payload.digits].reverse().join('')
        : payload.digits.join('');
      correct = answer.digitInput === expected;
      userAnswerText = answer.digitInput || '—';
      correctAnswerText = expected;
    } else if (question.type === 'FEATURE_MATCH' && payload?.kind === 'FeatureMatch') {
      if (payload.mode === 'spot') {
        correct = answer.selectedTileIndex === payload.changedIndex;
        userAnswerText = answer.selectedTileIndex !== null ? `Tile ${answer.selectedTileIndex + 1}` : '—';
        correctAnswerText = payload.changedIndex !== null ? `Tile ${payload.changedIndex + 1}` : 'Same';
      } else {
        const expectedIdx = payload.changedIndex === null ? 0 : 1;
        correct = answer.selectedMcqIndex === expectedIdx;
        userAnswerText = answer.selectedMcqIndex === 0 ? 'Same' : 'Different';
        correctAnswerText = expectedIdx === 0 ? 'Same' : 'Different';
      }
    } else if (question.type === 'CORSI_SPAN' && payload?.kind === 'CorsiSpan') {
      const expected = payload.reverse ? [...payload.sequence].reverse() : payload.sequence;
      correct =
        answer.corsiOrder.length === expected.length &&
        expected.every((idxVal, i) => answer.corsiOrder[i] === idxVal);
      userAnswerText = answer.corsiOrder.map((p) => `#${p + 1}`).join(' → ');
      correctAnswerText = expected.map((p) => `#${p + 1}`).join(' → ');
    } else if (question.type === 'SPATIAL_ADDITION' && payload?.kind === 'SpatialAddition') {
      const sortedUser = [...answer.spatialSelection].sort((a, b) => a - b).join(',');
      const sortedExpected = [...payload.expectedIndices].sort((a, b) => a - b).join(',');
      correct = sortedUser === sortedExpected;
      userAnswerText = answer.spatialSelection.map((p) => `#${p + 1}`).join(', ') || 'none';
      correctAnswerText = payload.expectedIndices.map((p) => `#${p + 1}`).join(', ');
    } else if (question.type === 'GO_NOGO' && payload?.kind === 'GoNoGo') {
      const [hitsStr, faStr] = answer.goNoGoScore.split('/');
      const hits = Number(hitsStr ?? 0);
      const falseAlarms = Number(faStr ?? 0);
      const goCount = payload.trials.filter((t) => t.isGo).length;
      correct = falseAlarms === 0 && hits >= Math.max(1, goCount - 1);
      userAnswerText = `${hits}/${goCount} hits · ${falseAlarms} false`;
      correctAnswerText = `${goCount}/${goCount} green · 0 red`;
    } else if (question.type === 'TOWER_OF_LONDON' && payload?.kind === 'TowerOfLondon') {
      const goalKey = payload.goalPegs.map((p) => p.join('')).join('|');
      correct = answer.tolPegsKey === goalKey;
      userAnswerText = `${answer.tolMoves} moves`;
      correctAnswerText = `Goal matched (${payload.minMoves} best)`;
    } else if (question.type === 'TRAIL_MAKING' && payload?.kind === 'TrailMaking') {
      correct = answer.trailOrder.join(',') === payload.expectedOrder.join(',');
      userAnswerText = answer.trailOrder.join(' → ');
      correctAnswerText = payload.expectedOrder.join(' → ');
    } else {
      correct = answer.selectedMcqIndex === question.correctIndex;
      userAnswerText =
        answer.selectedMcqIndex !== null ? question.options[answer.selectedMcqIndex] ?? '' : '';
      correctAnswerText = question.options[question.correctIndex] ?? '';
    }

    // First-miss gentle Socratic nudge retry (no heart lost, no spoiler!)
    if (!correct && attemptCount === 0 && !isCompetition && !isAssessmentMode) {
      const nudge =
        question.socraticNudge ||
        question.hints[0] ||
        'Take another look—what assumption might be hiding?';
      setAttemptCount(1);
      setSocraticNudge(nudge);
      if (question.type === 'MULTIPLE_CHOICE' || question.type === 'ROTATION_CHOICE') {
        setAnswer((prev) => ({ ...prev, selectedMcqIndex: null }));
      }
      playFeedbackSound('wrong', soundEnabled, 0);
      return;
    }

    if (!correct && !isCompetition && !isAssessmentMode) {
      onConsumeHeart();
    }

    const nextCombo = correct ? combo + 1 : 0;
    const enteredOverdrive = !isAssessmentMode && correct && nextCombo >= 3;
    const enteredFever = !isAssessmentMode && correct && nextCombo >= 5;
    setCombo(nextCombo);
    setBestCombo((b) => Math.max(b, nextCombo));
    if (enteredOverdrive) {
      setOverdriveHits((h) => h + (enteredFever ? 2 : 1));
    }
    setConsecutiveMisses((m) => (correct ? 0 : m + 1));

    const areaShort =
      COGNITIVE_AREAS.find((a) => a.id === question.area)?.shortTitle ?? question.area;
    const estSkillGain = correct
      ? 8 + question.difficultyLevel * 2 + (enteredFever ? 5 : enteredOverdrive ? 3 : 0)
      : 0;
    const gotFocusBonus = !isAssessmentMode && correct && inFocusWindowRef.current;
    if (gotFocusBonus) {
      setFocusBonusXp((x) => x + 2);
    }
    const estXpPop = isAssessmentMode
      ? 0
      : correct
        ? (enteredFever ? 10 : enteredOverdrive ? 8 : 5) + (gotFocusBonus ? 2 : 0)
        : 0;

    if (correct) {
      let critHit = false;
      if (isBossStage) {
        critHit = elapsed <= 9000 || enteredOverdrive;
        const dmg = critHit ? 2 : 1;
        setBossShieldsLeft((s) => Math.max(0, s - dmg));
        setBossLastEvent(critHit ? 'CRIT HIT! -2 Shields' : 'Shield Cracked! -1');
        setBossShakeKey((k) => k + 1);
        playFeedbackSound('bossHit', soundEnabled, nextCombo);
      } else if (!isAssessmentMode && (nextCombo === 3 || nextCombo === 5)) {
        playFeedbackSound('fever', soundEnabled, nextCombo);
      } else {
        playFeedbackSound('correct', soundEnabled, nextCombo);
      }
      if (!isAssessmentMode) {
        const focusTag = gotFocusBonus ? ' · Focus +2' : '';
        const popText = isBossStage
          ? critHit
            ? `CRIT HIT -2 Shields! +${estXpPop} XP`
            : `Shield Cracked! +${estXpPop} XP · ${areaShort} +${estSkillGain}`
          : enteredFever
            ? `FEVER 2× (${nextCombo} streak) · +${estXpPop} XP`
            : enteredOverdrive
              ? `Overdrive ${nextCombo}× · +${estXpPop} XP`
              : `+${estXpPop} XP${focusTag} · ${areaShort} +${estSkillGain}`;
        const popId = Date.now();
        setFloatingPopup({ id: popId, text: popText, tone: enteredOverdrive || isBossStage ? 'overdrive' : 'emerald' });
        window.setTimeout(() => {
          setFloatingPopup((cur) => (cur?.id === popId ? null : cur));
        }, 1200);
      }
    } else {
      if (isBossStage) {
        setBossShieldsLeft((s) => Math.min(bossTotalShields, s + 1));
        setBossLastEvent('Boss Recharged +1 Shield!');
        setBossShakeKey((k) => k + 1);
      }
      playFeedbackSound('wrong', soundEnabled, nextCombo);
    }

    if (isCompetition) {
      setCompetitors((prev) =>
        prev.map((p, idx) => {
          if (p.isSelf) {
            const speedBonus = correct ? Math.max(10, Math.round(45 - elapsed / 400)) : 0;
            return {
              ...p,
              answeredCount: index + 1,
              correctCount: p.correctCount + (correct ? 1 : 0),
              score: p.score + (correct ? 100 + speedBonus : 0),
              finished: index + 1 >= config.questions.length,
              elapsedMs: Date.now() - sessionStartRef.current,
            };
          }
          const roomSeed = config.competitionRoom?.code ?? 'ARENA';
          const hitRoll = seededUnit(`${roomSeed}_${p.id}_q${index}`);
          const accuracyTarget = p.duelAccuracy ?? 0.78;
          const hit = hitRoll <= accuracyTarget;
          const paceFactor = p.duelPaceFactor ?? 1.0;
          const speedRoll = seededUnit(`${roomSeed}_${p.id}_spd${index}`);
          const peerSpeed = hit
            ? Math.max(10, Math.min(44, Math.round((16 + speedRoll * 24) / paceFactor)))
            : 0;
          return {
            ...p,
            answeredCount: index + 1,
            correctCount: p.correctCount + (hit ? 1 : 0),
            score: p.score + (hit ? 100 + peerSpeed : 0),
            finished: index + 1 >= config.questions.length,
          };
        })
      );
    }

    setOutcomes((prev) => [
      ...prev,
      {
        item: question,
        correct,
        timeTakenMs: elapsed,
        hintsUsed: hintsShown,
        userAnswerText,
        correctAnswerText,
      },
    ]);

    setSocraticNudge(null);
    setWhyExpanded(false);
    setFeedback({
      correct,
      title: correct ? copy.rightAnswerTitle : copy.wrongAnswerTitle,
      correctAnswerText,
      steps: question.explanationSteps,
      takeaway:
        question.takeaway ||
        question.explanationSteps[question.explanationSteps.length - 1] ||
        '',
      skillBoostLabel: correct
        ? `${areaShort} +${estSkillGain} · +${estXpPop} XP${enteredOverdrive ? ' (Overdrive)' : ''}`
        : undefined,
    });
  }, [
    question,
    canCheck,
    answer,
    attemptCount,
    isCompetition,
    isAssessmentMode,
    isBossStage,
    bossTotalShields,
    onConsumeHeart,
    combo,
    soundEnabled,
    index,
    config.questions.length,
    hintsShown,
    copy.rightAnswerTitle,
    copy.wrongAnswerTitle,
  ]);

  const handleNext = useCallback(() => {
    if (index < config.questions.length - 1) {
      setIndex((i) => i + 1);
    } else {
      const elapsedMs = Date.now() - sessionStartRef.current;
      const correctCount = outcomes.filter((o) => o.correct).length;
      const stars = starsForPerformance(
        correctCount,
        config.questions.length,
        elapsedMs,
        totalHints,
        bestCombo
      );

      const avgSec = elapsedMs / Math.max(1, config.questions.length) / 1000;
      const speedBonusXp = avgSec <= 12 && correctCount >= 3 ? 10 : avgSec <= 18 ? 5 : 0;
      const specialBonusXp = isSpecialTask ? 10 : 0;
      const overdriveBonusXp = overdriveHits * 3;
      const accPct = Math.round((correctCount / Math.max(1, config.questions.length)) * 100);
      const beatGhost = Boolean(ghostBestTimeMs && elapsedMs < ghostBestTimeMs && accPct >= 80);
      const ghostBonusXp = beatGhost ? 10 : 0;
      const baseXp =
        15 +
        correctCount * 5 +
        speedBonusXp +
        specialBonusXp +
        overdriveBonusXp +
        ghostBonusXp +
        (isAssessmentMode ? 0 : focusBonusXp);
      const xpEarned = doubleXpActive ? baseXp * 2 : baseXp;
      const bossDefeated = isBossStage && bossShieldsLeft === 0;

      const sparksEarned =
        stars +
        (config.taskType === 'MYSTERY' ? 8 : config.taskType === 'BOSS' ? 6 : 2) +
        (config.taskType === 'GUARDIAN' ? 12 : 0) +
        (beatGhost ? 3 : 0);

      const unlockedDoubleXp = config.taskType === 'MYSTERY' || config.taskType === 'GUARDIAN';
      const specialRewardLabel =
        config.taskType === 'MYSTERY'
          ? 'Mystery Chest: +8 Sparks & 15m 2× XP Boost'
          : config.taskType === 'GUARDIAN'
            ? bossDefeated
              ? 'Guardian Defeated: +12 Sparks & 15m 2× XP Boost'
              : 'Chapter Crown Attempt: +12 Sparks'
            : config.taskType === 'BOSS'
              ? bossDefeated
                ? 'Boss Shield Shattered: +6 Bonus Sparks'
                : 'Boss Bonus: +6 Sparks'
              : beatGhost
                ? 'Ghost Time Beaten: +10 XP & +3 Sparks!'
                : overdriveBonusXp > 0
                  ? `Fever / Overdrive Bonus: +${overdriveBonusXp} XP`
                  : speedBonusXp >= 10
                    ? 'Fast Pace Bonus: +10 XP'
                    : undefined;

      const ranked = [...competitors].sort((a, b) => b.score - a.score);
      const wonCompetition = isCompetition && ranked[0]?.isSelf === true;

      playFeedbackSound('celebrate', soundEnabled);

      setSummary({
        config,
        outcomes,
        correctCount,
        starsEarned: stars,
        xpEarned,
        sparksEarned,
        specialRewardLabel,
        unlockedDoubleXp,
        elapsedMs,
        bestCombo,
        wonCompetition,
        bossDefeated,
        overdriveHits,
      });
    }
  }, [
    index,
    config,
    outcomes,
    totalHints,
    bestCombo,
    overdriveHits,
    focusBonusXp,
    isAssessmentMode,
    isSpecialTask,
    isBossStage,
    bossShieldsLeft,
    ghostBestTimeMs,
    doubleXpActive,
    competitors,
    isCompetition,
    soundEnabled,
  ]);

  const requestExit = useCallback(() => {
    if (index === 0 && outcomes.length === 0 && !feedback) {
      onExit();
    } else {
      setShowExitConfirm(true);
    }
  }, [index, outcomes.length, feedback, onExit]);

  // Desktop keyboard shortcuts (1-5 / A-E select, Enter check/continue, H hint, Escape exit modal)
  useEffect(() => {
    if (summary || showShareModal) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (showExitConfirm) setShowExitConfirm(false);
        else requestExit();
        return;
      }

      if (showExitConfirm || outOfHearts || !question) return;

      if (e.key === 'Enter') {
        e.preventDefault();
        if (feedback) handleNext();
        else if (canCheck) handleCheck();
        return;
      }

      if ((e.key === 'h' || e.key === 'H') && !feedback) {
        e.preventDefault();
        handleUseHint();
        return;
      }

      if (
        question.type === 'ORDER_SEQUENCE' &&
        question.visualPayload?.kind === 'Sequence' &&
        !feedback
      ) {
        if (e.key === 'Backspace') {
          e.preventDefault();
          setAnswer((prev) => ({
            ...prev,
            selectedOrderList: prev.selectedOrderList.slice(0, -1),
          }));
          return;
        }
        const seqItems = question.visualPayload.itemsToOrder;
        if (seqItems.includes(e.key)) {
          e.preventDefault();
          setAnswer((prev) =>
            prev.selectedOrderList.includes(e.key)
              ? prev
              : { ...prev, selectedOrderList: [...prev.selectedOrderList, e.key] }
          );
          return;
        }
      }

      const isSinglePick =
        question.type === 'MULTIPLE_CHOICE' ||
        question.type === 'ODD_ONE_OUT' ||
        question.type === 'PICTURE_MATCH' ||
        question.type === 'PATTERN_MATRIX' ||
        question.type === 'ROTATION_CHOICE';

      if (isSinglePick && !feedback) {
        const keyLower = e.key.toLowerCase();
        const numIdx = ['1', '2', '3', '4', '5'].indexOf(keyLower);
        const alphaIdx = ['a', 'b', 'c', 'd', 'e'].indexOf(keyLower);
        const picked = numIdx >= 0 ? numIdx : alphaIdx;
        const maxOpts = question.optionVisualCells?.length ?? question.options.length;
        if (picked >= 0 && picked < maxOpts) {
          e.preventDefault();
          setAnswer((prev) => ({ ...prev, selectedMcqIndex: picked }));
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    summary,
    showShareModal,
    showExitConfirm,
    outOfHearts,
    question,
    feedback,
    canCheck,
    handleCheck,
    handleNext,
    handleUseHint,
    requestExit,
  ]);

  const rankedCompetitors = useMemo(
    () => [...competitors].sort((a, b) => b.score - a.score),
    [competitors]
  );

  if (!question && !summary) return null;

  if (summary) {
    const totalQ = Math.max(1, config.questions.length);
    const accPct = Math.round((summary.correctCount / totalQ) * 100);
    const timeLabel = formatDurationShort(summary.elapsedMs);
    const avgPaceSec = Math.max(1, Math.round(summary.elapsedMs / totalQ / 1000));
    const missedAreas = Array.from(
      new Set(summary.outcomes.filter((o) => !o.correct).map((o) => o.item.area))
    );
    const adaptiveHint =
      accPct >= 80
        ? 'Great pace & accuracy — next task unlocked! Keep your streak going.'
        : missedAreas.length > 0
          ? `Adaptive Focus: Practice ${COGNITIVE_AREAS.find((a) => a.id === missedAreas[0])?.shortTitle ?? missedAreas[0]} in Mistake Tune-Up.`
          : 'Steady run — replay for 3/3 stars anytime or advance forward!';

    const communityBenchmark = computeSessionCommunityBenchmark(accPct, summary.elapsedMs, totalQ);

    return (
      <div className="min-h-[100dvh] bg-[var(--kq-bg)] flex items-center justify-center p-3 sm:p-4 relative">
        <FireworksCanvas active={!reducedMotion} />
        <ShareAnywhereModal
          payload={shareDrawerPayload}
          language={language}
          onClose={closeShareDrawer}
        />
        {showShareModal && (
          <ShareStoryModal
            nickname={nickname}
            avatarRecipe={avatarRecipe}
            xp={summary.xpEarned}
            streakDays={streakDays}
            chapterTitle={config.worldTitle ?? 'KnowIQ Path'}
            inviteCode={inviteCode}
            accuracyPct={accPct}
            bestCombo={summary.bestCombo}
            starsEarned={summary.starsEarned}
            sessionTimeLabel={timeLabel}
            iqIndex={iqIndex}
            knowledgeLevel={knowledgeLevel}
            tasksCompleted={tasksCompleted}
            calibrationLabel={calibrationLabel}
            topSkill={topSkill}
            percentileLabel={percentileLabel}
            language={language}
            isChildSafe={isChildSafe}
            headline={`${config.title}`}
            onClose={() => setShowShareModal(false)}
          />
        )}

        <div className="kq-page-enter-up w-full max-w-xl rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-6 shadow-lg space-y-4 text-center relative z-10">
          <div className="flex justify-center">
            <QuoMascot expression="CELEBRATE" size={72} />
          </div>

          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--kq-text)]">
              {isCompetition
                ? summary.wonCompetition
                  ? 'Arena Match Winner!'
                  : 'Arena Match Complete!'
                : `${config.title} Complete!`}
            </h2>
            {doubleXpActive && (
              <p className="text-xs font-bold text-[#6D3DF5] dark:text-violet-300 mt-1">
                2× XP Boost Applied
              </p>
            )}
            {isCompetition && (
              <p className="text-xs text-[var(--kq-muted)] mt-1 tabular-nums">
                Room {config.competitionRoom?.code} · {competitors.length} Matched Thinkers
              </p>
            )}
          </div>

          {!isCompetition && (
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-7 h-7 sm:w-8 sm:h-8 ${
                    s <= summary.starsEarned
                      ? 'text-[#FFB020] fill-[#FFB020]'
                      : 'text-[var(--kq-border)]'
                  }`}
                />
              ))}
              <span className="text-sm font-bold text-[var(--kq-text)] ml-1 tabular-nums">
                {summary.starsEarned}/3
              </span>
            </div>
          )}

          {summary.specialRewardLabel && (
            <div className="px-3.5 py-2 rounded-2xl bg-[#6D3DF5]/25 border border-violet-400 text-xs font-bold text-[var(--kq-text)]">
              {summary.specialRewardLabel}
            </div>
          )}

          {config.dailyPuzzleNumber !== undefined && (() => {
            const dailyResults: DailyPuzzleCellResult[] = summary.outcomes.map((o) =>
              o.correct ? (o.hintsUsed > 0 ? 'hinted' : 'clean') : 'missed'
            );
            const shareText = buildDailyShareText(
              {
                dateKey: getLocalDateKey(),
                puzzleNumber: config.dailyPuzzleNumber,
                results: dailyResults,
                correctCount: summary.correctCount,
                elapsedMs: summary.elapsedMs,
              },
              Math.max(1, streakDays),
              iqIndex
            );
            return (
              <div className="rounded-2xl bg-[#6D3DF5]/8 border border-[#6D3DF5]/25 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#6D3DF5] dark:text-violet-300">
                    KnowIQ Daily #{config.dailyPuzzleNumber} · Spoiler-Free Grid
                  </span>
                  <button
                    onClick={() => {
                      void copyTextSafely(shareText);
                      setCopiedDailyGrid(true);
                      setTimeout(() => setCopiedDailyGrid(false), 2000);
                    }}
                    className="px-2.5 py-1 rounded-xl bg-[#6D3DF5] text-white text-xs font-bold flex items-center gap-1"
                  >
                    {copiedDailyGrid ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedDailyGrid ? copy.copiedLabel : copy.copyLabel}
                  </button>
                </div>
                <div className="flex items-center justify-center gap-2">
                  {dailyResults.map((res, idx) => (
                    <div key={idx} className="flex flex-col items-center gap-1">
                      <div
                        className={`w-9 h-9 rounded-xl border-2 flex items-center justify-center text-xs font-bold ${
                          res === 'clean'
                            ? 'bg-emerald-500 border-emerald-400 text-white'
                            : res === 'hinted'
                              ? 'bg-amber-400 border-amber-300 text-[#111318]'
                              : 'bg-[var(--kq-surface-tint)] border-[var(--kq-border)] text-[var(--kq-muted)]'
                        }`}
                      >
                        {idx + 1}
                      </div>
                      <span className="text-[11px] font-semibold text-[var(--kq-muted)]">
                        {config.beatLabels[idx] ?? `Q${idx + 1}`}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-semibold text-[var(--kq-muted)]">
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" /> Clean
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-amber-400 inline-block" /> With Hint
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[var(--kq-surface-tint)] border border-[var(--kq-border)] inline-block" /> Missed
                  </span>
                </div>
              </div>
            );
          })()}

          <div className="rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] p-3.5 text-left space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--kq-muted)]">
              <span>{isAssessmentMode ? 'Standardized 12-Domain Report' : copy.basicSessionReport}</span>
              <span className="tabular-nums text-[#6D3DF5] dark:text-violet-300">
                {isAssessmentMode
                  ? 'Calibrated Evaluation'
                  : `+${summary.xpEarned} ${copy.xpLabel} · +${summary.sparksEarned} Sparks`}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-[var(--kq-surface-tint)]">
                <p className="text-sm font-bold text-[var(--kq-text)] tabular-nums">{accPct}%</p>
                <p className="text-[11px] text-[var(--kq-muted)]">{copy.accuracyLabel}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--kq-surface-tint)]">
                <p className="text-sm font-bold text-[var(--kq-text)] tabular-nums">
                  {summary.correctCount}/{totalQ}
                </p>
                <p className="text-[11px] text-[var(--kq-muted)]">{copy.rightAnswerTitle}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--kq-surface-tint)]">
                <p className="text-sm font-bold text-[var(--kq-text)] tabular-nums">{timeLabel}</p>
                <p className="text-[11px] text-[var(--kq-muted)]">{avgPaceSec}s/Q</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--kq-surface-tint)]">
                <p className="text-sm font-bold text-[var(--kq-text)] tabular-nums">
                  {summary.bestCombo}x
                </p>
                <p className="text-[11px] text-[var(--kq-muted)]">Combo</p>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] flex items-start gap-2 text-xs text-[var(--kq-text)]">
              <Sparkles className="w-4 h-4 text-[#6D3DF5] dark:text-violet-300 shrink-0 mt-0.5" />
              <span>{adaptiveHint}</span>
            </div>

            {!isChildSafe && (
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-semibold text-[var(--kq-muted)] px-1 tabular-nums">
                <span>
                  <Users className="w-3.5 h-3.5 inline mr-1 text-[#6D3DF5] dark:text-violet-300" />
                  Ahead of <span className="font-bold text-[var(--kq-text)]">{communityBenchmark.fasterThanPct}%</span> of thinkers on this stage
                </span>
                <span>
                  Avg {communityBenchmark.communityAvgAccPct}% · {communityBenchmark.paceLabel}
                </span>
              </div>
            )}

            {iqIndex !== undefined && (
              <div className="flex items-center justify-between text-[11px] font-bold text-[var(--kq-muted)] px-1">
                <span>
                  Skill Index {iqIndex} {calibrationLabel ? `· ${calibrationLabel}` : ''}
                </span>
                {topSkill && (
                  <span className="text-[#6D3DF5] dark:text-violet-300">
                    {topSkill} {percentileLabel ? `(${percentileLabel})` : ''}
                  </span>
                )}
              </div>
            )}
          </div>

          {isCompetition && rankedCompetitors.length > 0 && (
            <div className="rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] p-3.5 text-left space-y-2">
              <p className="text-xs font-bold text-[var(--kq-muted)] flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-[#FFB020]" /> Arena Standings
              </p>
              <div className="space-y-1.5 max-h-52 overflow-y-auto">
                {rankedCompetitors.map((p, rank) => (
                  <div
                    key={p.id}
                    className={`px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs font-bold ${
                      p.isSelf
                        ? 'bg-[#6D3DF5] text-white'
                        : 'bg-[var(--kq-surface)] text-[var(--kq-text)]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="tabular-nums w-5 shrink-0">#{rank + 1}</span>
                      {p.avatar && (
                        <AvatarPortrait recipe={p.avatar} size={26} roundedSquare />
                      )}
                      {rank === 0 && <Crown className="w-3.5 h-3.5 text-violet-300 shrink-0" />}
                      <span className="truncate">
                        {p.flag ? `${p.flag} ` : ''}
                        {p.name}
                        {p.isSelf && (
                          <span className="text-[11px] font-bold text-violet-200 ml-1.5">
                            YOU
                          </span>
                        )}
                      </span>
                    </span>
                    <span className="tabular-nums shrink-0">
                      {p.correctCount}/{config.questions.length} · {p.score} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(() => {
            const missedItems = summary.outcomes.filter((o) => !o.correct).map((o) => o.item);
            const canRetryMissed = Boolean(onRetryMissed && !isCompetition && missedItems.length > 0);
            const canDoubleViaAd =
              !isChildSafe &&
              !doubledRewardsViaAd &&
              rewardedAdsRemaining > 0 &&
              Boolean(onWatchAdDoubleRewards);
            const bonusSparks = summary.sparksEarned;
            const bonusXp = Math.max(5, Math.round(summary.xpEarned * 0.5));
            return (
              <div className="space-y-2.5">
                {canDoubleViaAd && (
                  <button
                    type="button"
                    disabled={adBusy}
                    onClick={async () => {
                      if (!onWatchAdDoubleRewards) return;
                      setAdBusy(true);
                      try {
                        const ok = await onWatchAdDoubleRewards();
                        if (ok) {
                          setDoubledRewardsViaAd(true);
                          setSummary((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  sparksEarned: prev.sparksEarned * 2,
                                  xpEarned: prev.xpEarned + bonusXp,
                                }
                              : prev
                          );
                        }
                      } finally {
                        setAdBusy(false);
                      }
                    }}
                    className="w-full min-h-[50px] px-4 rounded-2xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-[#111318] font-extrabold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <PlayCircle className="w-5 h-5 shrink-0" />
                    <span>
                      Watch Ad · 2× Sparks (+{bonusSparks}) &amp; +{bonusXp} {copy.xpLabel}
                    </span>
                  </button>
                )}

                {doubledRewardsViaAd && (
                  <div className="px-3.5 py-2.5 rounded-2xl bg-teal-500/12 border border-teal-500/30 text-xs font-bold text-teal-700 dark:text-teal-300 flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{ui.doubleSparksApplied}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onFinish(summary)}
                  className="kq-btn-primary w-full min-h-[50px] text-sm sm:text-base font-extrabold"
                >
                  {copy.collectContinue}
                </button>

                {canRetryMissed && (
                  <button
                    type="button"
                    onClick={() => onRetryMissed?.(missedItems, summary)}
                    className="kq-btn-secondary w-full min-h-[44px] font-bold text-sm flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" /> {ui.retryMissed} ({missedItems.length}{' '}
                    {missedItems.length === 1 ? 'Puzzle' : 'Puzzles'})
                  </button>
                )}

                <div className="flex items-center justify-center gap-3 pt-1">
                  {!isChildSafe && (
                    <button
                      type="button"
                      disabled={challengeBusy}
                      onClick={() => {
                        if (challengeBusy) return;
                        void (async () => {
                          setChallengeBusy(true);
                          try {
                            const pct = Math.round(
                              (summary.correctCount / Math.max(1, summary.outcomes.length)) * 100
                            );
                            const challengeUrl = buildInviteUrl(inviteCode);
                            const safeName =
                              nickname.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'explorer';
                            const imageFilename = `knowiq-challenge-${safeName}.png`;
                            const cardData: KnowIqShareCardData = {
                              mode: 'challenge',
                              theme: 'obsidian',
                              nickname,
                              avatarUrl: resolveAvatarShareUrl(avatarRecipe),
                              subtitle: config.worldTitle ?? 'KnowIQ Brain Training',
                              badgeText: 'Brain Challenge',
                              heroLabel: 'Task Score',
                              heroValue: `${pct}%`,
                              scorePct: pct,
                              starsEarned: summary.starsEarned,
                              highlightLeft: config.title,
                              benchmarkLine:
                                pct >= 100
                                  ? 'Flawless run · Think you can match it?'
                                  : `Completed in ${timeLabel} · Beat my score!`,
                              stats: [
                                { value: `${streakDays}d`, label: copy.streakLabel },
                                { value: `+${summary.xpEarned}`, label: copy.xpLabel },
                                { value: timeLabel, label: 'Time' },
                              ],
                              streakDays,
                              inviteCode,
                              shareUrl: challengeUrl,
                              ctaText: 'BEAT MY SCORE · +15 WELCOME SPARKS',
                              isChildSafe,
                            };
                            const blob = await renderKnowIqShareCardBlob(cardData);
                            const files = blob
                              ? [new File([blob], imageFilename, { type: 'image/png' })]
                              : undefined;
                            await triggerUnifiedShare(
                              {
                                title: 'KnowIQ Challenge',
                                text: buildViralChallengeMessage({
                                  scorePct: pct,
                                  inviteCode,
                                  taskTitle: config.title,
                                }),
                                url: challengeUrl,
                                inviteCode,
                                dialogTitle: ui.challengeFriend,
                                isChildSafe,
                                files,
                                imageBlob: blob ?? undefined,
                                imageFilename,
                                cardData,
                              },
                              { key: 'session-challenge' }
                            );
                          } finally {
                            setChallengeBusy(false);
                          }
                        })();
                      }}
                      aria-label={challengeCopied ? ui.linkCopied : ui.challengeFriend}
                      title={challengeCopied ? ui.linkCopied : ui.challengeFriend}
                      className="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--kq-border)] bg-[var(--kq-bg)] hover:bg-[var(--kq-surface-tint)] disabled:opacity-50 text-[var(--kq-muted)] hover:text-[var(--kq-text)] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      {challengeCopied ? (
                        <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      ) : (
                        <Users className="w-4 h-4" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowShareModal(true)}
                    aria-label={copy.shareReportOnline}
                    title={copy.shareReportOnline}
                    className="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--kq-border)] bg-[var(--kq-bg)] hover:bg-[var(--kq-surface-tint)] text-[var(--kq-muted)] hover:text-[var(--kq-text)] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    );
  }

  const qElapsedSec = Math.max(0, Math.floor((nowMs - qStartRef.current) / 1000));
  const showSafetyNetGuide = consecutiveMisses >= 2 && !feedback && question.hints.length > 0;

  return (
    <div className="min-h-[100dvh] bg-[var(--kq-bg)] kq-safe-x kq-safe-bottom flex flex-col">
      {/* Exit Confirmation Modal */}
      {showExitConfirm && (
        <div
          className="kq-modal-backdrop fixed inset-0 z-50 bg-black/50  flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Leave this session?"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowExitConfirm(false);
          }}
        >
          <div className="kq-modal-panel w-full max-w-sm rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 shadow-2xl space-y-4">
            <div className="space-y-1.5">
              <h3 className="text-base sm:text-lg font-bold text-[var(--kq-text)]">
                Leave this session?
              </h3>
              <p className="text-xs sm:text-sm text-[var(--kq-muted)] leading-relaxed">
                You are on puzzle {index + 1} of {config.questions.length}. Leaving now won&apos;t save XP or stars for this round.
              </p>
            </div>
            <div className="flex gap-2.5">
              <button
                onClick={() => setShowExitConfirm(false)}
                className="flex-1 min-h-[44px] rounded-xl bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white border-b-[3px] border-[#5223C9] active:translate-y-[1px] active:border-b font-bold text-sm"
              >
                Keep Playing
              </button>
              <button
                onClick={onExit}
                className="flex-1 min-h-[44px] rounded-xl border border-[var(--kq-border)] text-[var(--kq-muted)] hover:text-[var(--kq-text)] font-bold text-sm"
              >
                Leave
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <header className="border-b border-[var(--kq-border)] bg-[var(--kq-surface)] px-3 sm:px-[var(--phi-space-lg)] pb-2.5 kq-safe-top-pad">
        <div className="max-w-[var(--phi-measure-focus)] mx-auto flex items-center gap-2 sm:gap-3">
          <button
            onClick={requestExit}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)]"
            aria-label="Exit session"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Segmented Live Beat Progress Strip */}
          <div
            className={`flex-1 flex items-center ${config.questions.length > 10 ? 'gap-0.5' : 'gap-1'}`}
            role="progressbar"
            aria-valuenow={index + (feedback ? 1 : 0)}
            aria-valuemin={0}
            aria-valuemax={config.questions.length}
          >
            {config.questions.map((_, i) => {
              const outcome = outcomes[i];
              const isCurrent = i === index && !outcome;
              return (
                <div
                  key={i}
                  className={`h-2.5 flex-1 rounded-full transition-all duration-300 ${
                    outcome
                      ? outcome.correct
                        ? outcome.hintsUsed > 0
                          ? 'bg-amber-400'
                          : 'bg-emerald-500'
                        : 'bg-rose-400'
                      : isCurrent
                        ? 'bg-[#6D3DF5] dark:bg-violet-400 scale-y-110'
                        : 'bg-[var(--kq-surface-tint)]'
                  }`}
                />
              );
            })}
          </div>

          {question && !summary && (
            <button
              type="button"
              onClick={handleToggleListenQuestion}
              aria-pressed={isSpeakingQuestion}
              aria-label={isSpeakingQuestion ? 'Stop reading question' : 'Read question aloud'}
              title={isSpeakingQuestion ? 'Stop' : 'Read question'}
              className={`min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                isSpeakingQuestion
                  ? 'bg-[var(--kq-accent)] text-white'
                  : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
              }`}
            >
              {isSpeakingQuestion ? (
                <Square className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
            </button>
          )}

          {((!isAssessmentMode && !feedback) || onToggleSound) && (
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowHeaderControls((v) => !v)}
                aria-expanded={showHeaderControls}
                aria-label="Session controls"
                title="Controls"
                className={`min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                  showHeaderControls
                    ? 'bg-[var(--kq-accent-soft)] text-[var(--kq-accent-ink)]'
                    : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              </button>
              {showHeaderControls && (
                <div className="kq-panel-fade absolute right-0 top-11 z-40 w-44 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] shadow-xl p-2 space-y-1">
                  {!isAssessmentMode && !feedback && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = !isTimerEnabled;
                        setLocalTimedOverride(next);
                        onToggleTimedPractice?.(next);
                        setShowHeaderControls(false);
                      }}
                      className="w-full min-h-[40px] px-3 rounded-xl hover:bg-[var(--kq-surface-tint)] flex items-center justify-between text-xs font-semibold text-[var(--kq-text)] cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Timer className="w-4 h-4 text-[var(--kq-muted)]" />
                        <span>Timer</span>
                      </span>
                      <span className="tabular-nums text-[var(--kq-accent-ink)]">
                        {isTimerEnabled ? `${qElapsedSec}s` : 'Off'}
                      </span>
                    </button>
                  )}
                  {onToggleSound && (
                    <button
                      type="button"
                      onClick={() => {
                        onToggleSound();
                        setShowHeaderControls(false);
                      }}
                      className="w-full min-h-[40px] px-3 rounded-xl hover:bg-[var(--kq-surface-tint)] flex items-center justify-between text-xs font-semibold text-[var(--kq-text)] cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        {soundEnabled ? (
                          <Volume2 className="w-4 h-4 text-[var(--kq-muted)]" />
                        ) : (
                          <VolumeX className="w-4 h-4 text-[var(--kq-muted)]" />
                        )}
                        <span>Sound</span>
                      </span>
                      <span className="text-[var(--kq-accent-ink)]">
                        {soundEnabled ? 'On' : 'Off'}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {doubleXpActive && (
            <span className="px-2 py-1 rounded-lg bg-[#6D3DF5] text-white text-[11px] font-bold flex items-center gap-0.5 shrink-0">
              <Zap className="w-3 h-3 fill-current" /> 2×
            </span>
          )}

          {!isCompetition && (
            <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-[var(--kq-surface-tint)] text-xs font-bold text-rose-500 tabular-nums shrink-0">
              <Heart className="w-3.5 h-3.5 fill-rose-500" />
              <span>{unlimitedHeartsActive ? '∞' : resources.heartsRemaining}</span>
            </div>
          )}

          <span className="text-xs font-bold text-[var(--kq-muted)] tabular-nums shrink-0">
            {index + 1}/{config.questions.length}
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-[var(--phi-measure-focus)] w-full mx-auto px-3 sm:px-[var(--phi-space-lg)] py-[var(--phi-space-md)] sm:py-[var(--phi-space-lg)] space-y-[var(--phi-space-md)]">
        {/* Compact Flow Gauge — only shows when streak/bonus is active to keep calm screens spotless */}
        {(isOverdrive || isSpecialTask || combo > 0) && (
          <div
            className={`rounded-xl border px-3.5 py-2 flex items-center justify-between gap-2 text-xs transition-colors ${
              isFeverMode
                ? 'bg-[var(--kq-accent-soft)] border-[var(--kq-accent)]/40'
                : 'bg-[var(--kq-surface)] border-[var(--kq-border)]'
            }`}
          >
            <p className="font-semibold text-[var(--kq-text)] truncate flex items-center gap-1.5">
              {isOverdrive ? (
                <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
              ) : (
                <Gift className="w-3.5 h-3.5 text-[var(--kq-accent)] shrink-0" />
              )}
              <span className="truncate">
                {isFeverMode
                  ? `Fever 2× · ${combo} streak`
                  : isOverdrive
                    ? `Overdrive ${combo}×`
                    : isSpecialTask
                      ? 'Bonus Stage'
                      : `Streak ${combo}`}
              </span>
            </p>
            <div className="flex items-center gap-1 shrink-0" title="3 for Overdrive, 5 for Fever 2×">
              {[1, 2, 3, 4, 5].map((step) => (
                <span
                  key={step}
                  className={`h-1.5 w-3 rounded-full transition-colors duration-200 ${
                    combo >= step ? 'bg-[var(--kq-accent)]' : 'bg-[var(--kq-surface-tint)]'
                  }`}
                />
              ))}
              <span className="text-[11px] font-bold text-[var(--kq-muted)] tabular-nums ml-1 whitespace-nowrap">
                {isFeverMode ? '2×' : isOverdrive ? `${combo}×` : `${combo}/3`}
              </span>
            </div>
          </div>
        )}

        {/* Live Ghost Race Pace Bar (when replaying a stage with a personal best time) */}
        {ghostBestTimeMs && ghostBestTimeMs > 0 && !isCompetition && (
          <div className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#6D3DF5] dark:text-violet-300 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" /> Ghost Race
            </span>
            {(() => {
              const elapsedSec = Math.max(0, Math.round((nowMs - sessionStartRef.current) / 1000));
              const ghostSec = Math.max(1, Math.round(ghostBestTimeMs / 1000));
              const diff = ghostSec - elapsedSec;
              return (
                <span
                  className={`font-bold tabular-nums ${
                    diff >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-300'
                  }`}
                >
                  {diff >= 0
                    ? `${diff}s under your ${ghostSec}s Best Ghost`
                    : `${Math.abs(diff)}s past ${ghostSec}s Best Ghost`}
                </span>
              );
            })()}
          </div>
        )}

        {/* Boss / Guardian Encounter Shield Bar */}
        {isBossStage && (
          <div
            key={bossShakeKey}
            className={`rounded-2xl bg-[#111318] text-white px-4 py-2.5 flex items-center justify-between gap-3 border border-violet-400/40 ${
              bossShakeKey > 0 ? 'animate-kq-boss-hit' : ''
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Shield className="w-4 h-4 text-violet-300 shrink-0" />
              <div className="min-w-0">
                <span className="text-xs font-bold block truncate">
                  {config.taskType === 'GUARDIAN' ? 'Chapter Guardian Shield' : 'Boss Stage Shield'}
                </span>
                <span className="text-[11px] text-white/80 block truncate">
                  {bossLastEvent ?? 'Solve under 9s for CRIT -2 · Misses recharge +1'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1">
                {Array.from({ length: bossTotalShields }, (_, i) => {
                  const intact = i < bossShieldsLeft;
                  return (
                    <span
                      key={i}
                      className={`h-2.5 w-5 rounded-sm transition-colors duration-200 ${
                        intact ? 'bg-amber-400' : 'bg-white/20'
                      }`}
                    />
                  );
                })}
              </div>
              <span className="text-[11px] font-bold text-violet-300 tabular-nums whitespace-nowrap">
                {bossShieldsLeft === 0 ? 'Shattered!' : `${bossShieldsLeft}/${bossTotalShields}`}
              </span>
            </div>
          </div>
        )}

        {isCompetition && rankedCompetitors.length > 0 && (
          <div className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-2.5 flex items-center justify-between gap-3 overflow-x-auto">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#6D3DF5] dark:text-violet-300 shrink-0">
              <Users className="w-4 h-4" />
              <span>AI Duel ({rankedCompetitors.length}/10):</span>
            </div>
            <div className="flex items-center gap-1.5">
              {rankedCompetitors.slice(0, 5).map((p, i) => (
                <span
                  key={p.id}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap tabular-nums ${
                    p.isSelf
                      ? 'bg-[#6D3DF5] text-white'
                      : 'bg-[var(--kq-surface-tint)] text-[var(--kq-text)]'
                  }`}
                >
                  #{i + 1} {p.name}: {p.score}
                </span>
              ))}
            </div>
          </div>
        )}

        {outOfHearts ? (
          <div className="kq-page-enter-up rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-6 text-center space-y-4">
            <div className="flex justify-center">
              <QuoMascot expression="REST" size={80} />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--kq-text)]">0 / 5 Hearts Remaining</h2>
            <p className="text-xs sm:text-sm text-[var(--kq-muted)]">
              Refills in{' '}
              <span className="font-bold text-[var(--kq-text)] tabular-nums">
                {formatCountdown(resources.heartRefillAtMs, nowMs)}
              </span>{' '}
              (5h cycle), or refill +1 Heart with Sparks on Home.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
              {!isChildSafe && rewardedAdsRemaining > 0 && onWatchAdForHeart && (
                <button
                  type="button"
                  disabled={adBusy}
                  onClick={async () => {
                    setAdBusy(true);
                    try {
                      await onWatchAdForHeart();
                    } finally {
                      setAdBusy(false);
                    }
                  }}
                  className="w-full sm:w-auto min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#6D3DF5] hover:bg-[#5E2FE0] disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <PlayCircle className="w-4 h-4 shrink-0" />
                  <span>Watch Ad · Restore +1 Heart</span>
                </button>
              )}
              <button
                onClick={onExit}
                className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-2xl bg-[#6D3DF5] text-white font-bold text-sm"
              >
                {copy.backToHome}
              </button>
            </div>
          </div>
        ) : (
          <div
            key={question.id}
            className="kq-question-enter rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-6 shadow-sm space-y-4 relative"
          >
            {floatingPopup && (
              <div
                key={floatingPopup.id}
                aria-live="polite"
                className={`pointer-events-none absolute top-3 right-4 z-20 px-3 py-1 rounded-xl font-bold text-xs shadow-md animate-kq-pop-up ${
                  floatingPopup.tone === 'overdrive'
                    ? 'bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white border-b-[3px] border-[#5223C9] active:translate-y-[1px] active:border-b'
                    : 'bg-emerald-500 text-white'
                }`}
              >
                {floatingPopup.text}
              </div>
            )}

            <SoftFocusTimerBar
              questionId={question.id}
              targetMs={getSoftTimerTargetMs(question.type, question.difficultyLevel)}
              paused={Boolean(feedback) || showExitConfirm}
              onTickFocus={(inWin) => {
                inFocusWindowRef.current = inWin;
              }}
            />

            <div className="space-y-1.5">
              {(config.worldTitle || config.unitTitle || isAssessmentMode) && (
                <p className="text-[11px] font-bold text-[#6D3DF5] dark:text-violet-300 truncate">
                  {isAssessmentMode
                    ? `${ui.assessmentTitle} · ${index + 1}/${config.questions.length}`
                    : [config.worldTitle, config.unitTitle].filter(Boolean).join(' · ')}
                </p>
              )}
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--kq-muted)]">
                <div className="flex items-center gap-2 min-w-0">
                  <QuestionMotionCue
                    questionId={question.id}
                    questionType={question.type}
                    reducedMotion={reducedMotion}
                  />
                  <span className="truncate">
                    {question.gameName
                      ? question.gameName
                      : question.type === 'DOMINO_SEQUENCE'
                        ? 'Domino pattern'
                        : question.type === 'NUMBER_MATRIX'
                          ? 'Number puzzle'
                          : question.type === 'SYMBOL_ALGEBRA'
                            ? 'Symbol math'
                            : question.type === 'CHIMP_TEST'
                              ? 'Tap 1 to N'
                              : question.type === 'DIGIT_SPAN'
                                ? 'Digit recall'
                                : question.type === 'FEATURE_MATCH'
                                  ? 'Spot changed tile'
                                  : question.type === 'CUBE_NET'
                                    ? 'Fold the cube'
                                    : question.type === 'PAPER_FOLD'
                                      ? 'Paper fold punch'
                                      : question.type === 'GEAR_TRAIN'
                                        ? 'Gear spin logic'
                                        : question.type === 'SWITCH_CODE'
                                          ? 'Trace switch code'
                                          : question.type === 'CORSI_SPAN'
                                            ? 'Light pad recall'
                                            : question.type === 'SPATIAL_ADDITION'
                                              ? 'Overlap cancel'
                                              : question.type === 'FLANKER_ARROWS'
                                                ? 'Center arrow focus'
                                                : question.type === 'GO_NOGO'
                                                  ? 'Go / No-Go reflex'
                                                  : question.type === 'TOWER_OF_LONDON'
                                                    ? 'Stack planner'
                                                    : question.type === 'TRAIL_MAKING'
                                                      ? '1 → A → 2 trail'
                                                      : question.type === 'VISUAL_NBACK'
                                                        ? 'N-Back match'
                                                        : question.type === 'WATER_LEVEL'
                                                          ? 'Water level physics'
                                                          : question.type === 'OBJECT_3D_CHALLENGE'
                                                            ? 'Turn the shape'
                                      : question.type === 'BALANCE_SCALE'
                                        ? 'Balance both sides'
                                        : question.type === 'PATH_TRACE'
                                          ? 'Tap where it lands'
                                          : question.type === 'LOGIC_DEDUCTION'
                                            ? 'Use clues · Mark ✓'
                                            : question.type === 'GROUP_SORT'
                                              ? 'Pick matching tiles'
                                              : question.type === 'MEMORY_GRID'
                                                ? 'Remember the lights'
                                                : question.type === 'ROTATION_CHOICE'
                                                  ? 'Turn & match'
                                                  : question.type === 'PATTERN_MATRIX'
                                                    ? 'Missing tile'
                                                    : question.type === 'PAIRS_MATCH'
                                                      ? 'Match pairs'
                                                      : question.type === 'ORDER_SEQUENCE'
                                                        ? 'Tap in order'
                                                        : question.type === 'SYMBOL_SEARCH'
                                                          ? 'Find matches'
                                                          : question.type === 'RULE_SWITCH'
                                                            ? 'Follow new rule'
                                                            : question.type === 'STROOP_SPRINT'
                                                              ? 'Quick tap'
                                                              : question.type === 'SENTENCE_BUILD'
                                                                ? 'Put in order'
                                                                : `${question.area.replace('_', ' ')} · ${config.beatLabels[index] ?? 'Practice'}`}
                  </span>
                </div>
                <span className="tabular-nums shrink-0">
                  {!isAssessmentMode && config.beatLabels[index] && config.beatLabels[index] !== question.gameName
                    ? `${config.beatLabels[index]} · `
                    : ''}
                  Lv.{question.difficultyLevel}
                </span>
              </div>
            </div>

            {showSafetyNetGuide && (
              <div className="p-3 rounded-2xl bg-[#6D3DF5]/8 border border-[#6D3DF5]/25 flex items-start gap-2 text-xs text-[var(--kq-text)]">
                <ShieldCheck className="w-4 h-4 text-[#6D3DF5] dark:text-violet-300 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-[#6D3DF5] dark:text-violet-300">Helpful Tip: </span>
                  <span>{question.hints[0]}</span>
                </div>
              </div>
            )}

            {(() => {
              const displayCopy = resolveQuestionDisplayCopy(
                question,
                language,
                showSecondaryEnglish
              );
              return (
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex-1 min-w-0 space-y-1">
                    <h1 className="text-lg sm:text-xl font-display font-bold text-[var(--kq-text)] leading-snug whitespace-pre-line">
                      {displayCopy.primaryStem}
                    </h1>
                    {displayCopy.secondaryEnglishStem && (
                      <p
                        lang="en"
                        dir="ltr"
                        className="text-xs font-medium text-[var(--kq-muted)] leading-snug"
                      >
                        <span className="font-bold uppercase tracking-wider opacity-80 mr-1.5">
                          EN
                        </span>
                        {displayCopy.secondaryEnglishStem}
                      </p>
                    )}
                  </div>
                </div>
              );
            })()}

            {shouldShowDemo && activeDemoKey && (
              <MechanicMicroDemo
                mechanicKey={activeDemoKey}
                reducedMotion={reducedMotion}
                onDismiss={dismissActiveDemo}
              />
            )}

            <QuestionInteractiveArea
              question={question}
              answerState={answer}
              language={language}
              onChange={(next) => {
                if (shouldShowDemo) dismissActiveDemo();
                setAnswer(next);
              }}
              disabled={Boolean(feedback)}
              memoryFlashVisible={memoryFlashVisible}
              memoryFlashProgress={memoryFlashProgress}
              memoryPeeksRemaining={memoryPeeksRemaining}
              onReplayMemoryFlash={() => {
                if (
                  question.visualPayload?.kind === 'MemoryGrid' &&
                  memoryPeeksRemaining > 0
                ) {
                  setMemoryPeeksRemaining((p) => Math.max(0, p - 1));
                  startMemoryFlash(question.visualPayload.flashMillis);
                }
              }}
            />

            {socraticNudge && !feedback && (
              <div
                role="status"
                aria-live="polite"
                className="kq-feedback-enter px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2 text-xs sm:text-sm text-[var(--kq-text)]"
              >
                <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-amber-700 dark:text-amber-300">Try again · </span>
                  <span>{socraticNudge}</span>
                </div>
              </div>
            )}

            {hintEmptyNotice && (
              <div className="kq-feedback-enter p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[var(--kq-text)]">
                <span>
                  0 {copy.hintLabel} ·{' '}
                  <span className="tabular-nums">{formatCountdown(resources.hintRefillAtMs, nowMs)}</span>
                </span>
                {!isChildSafe && rewardedAdsRemaining > 0 && onWatchAdForHint && (
                  <button
                    type="button"
                    disabled={adBusy}
                    onClick={async () => {
                      setAdBusy(true);
                      try {
                        const ok = await onWatchAdForHint();
                        if (ok) {
                          setHintEmptyNotice(false);
                          setHintsShown((h) => Math.min(question.hints.length, h + 1));
                          setTotalHints((t) => t + 1);
                        }
                      } finally {
                        setAdBusy(false);
                      }
                    }}
                    className="min-h-[34px] px-3 rounded-xl bg-[#6D3DF5] hover:bg-[#5E2FE0] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <PlayCircle className="w-3.5 h-3.5 text-violet-300" />
                    <span>Watch Ad · +1 Hint</span>
                  </button>
                )}
              </div>
            )}

            {hintsShown > 0 && !feedback && (
              <div className="kq-feedback-enter p-3 rounded-2xl bg-[#FFF3DC] dark:bg-[#3F3524] text-xs sm:text-sm font-semibold text-[#111318] dark:text-[#FFF3DC] flex items-start justify-between gap-2">
                <div className="space-y-1 min-w-0 flex-1">
                  {question.hints.slice(0, hintsShown).map((h, i) => (
                    <p key={i}>
                      {copy.hintLabel} {i + 1}: {h}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {feedback && (
              <div
                className={`kq-feedback-enter p-3.5 sm:p-4 rounded-2xl border space-y-2.5 ${
                  feedback.correct
                    ? 'kq-feedback-correct'
                    : 'kq-feedback-error'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <QuoSpeechBubble
                    expression={feedback.correct ? 'CORRECT' : 'ENCOURAGE'}
                    quoSize={42}
                    message={
                      feedback.correct
                        ? feedback.title
                        : `${feedback.title} ${feedback.correctAnswerText}`
                    }
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    {feedback.skillBoostLabel && (
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                        {feedback.skillBoostLabel}
                      </span>
                    )}
                    {feedback.takeaway && (
                      <button
                        type="button"
                        onClick={() => setWhyExpanded((w) => !w)}
                        aria-expanded={whyExpanded}
                        className="min-h-[34px] px-2.5 rounded-lg bg-[var(--kq-surface)] border border-[var(--kq-border)] hover:border-[var(--kq-accent)]/50 text-xs font-semibold text-[var(--kq-text)] flex items-center gap-1 transition-colors"
                      >
                        <span>Why?</span>
                        {whyExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
                {whyExpanded && feedback.takeaway && (() => {
                  const takeawayCopy = resolveQuestionDisplayCopy(
                    question,
                    language,
                    showSecondaryEnglish
                  );
                  return (
                    <div className="kq-panel-fade text-xs sm:text-sm leading-relaxed text-[var(--kq-text)] pt-2 border-t border-[var(--kq-border)]/70 flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0 flex-1">
                        <CheckCircle2 className="w-4 h-4 text-[var(--kq-accent)] dark:text-violet-300 shrink-0 mt-0.5" />
                        <div className="min-w-0 space-y-0.5">
                          <p>{takeawayCopy.shortTakeaway || feedback.takeaway}</p>
                          {takeawayCopy.secondaryEnglishTakeaway && (
                            <p
                              lang="en"
                              dir="ltr"
                              className="text-[11px] font-medium text-[var(--kq-muted)]"
                            >
                              <span className="font-bold uppercase tracking-wider opacity-80 mr-1">
                                EN
                              </span>
                              {takeawayCopy.secondaryEnglishTakeaway}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            <div className="flex items-center justify-between gap-2.5 pt-1">
              {!feedback ? (
                <>
                  {isAssessmentMode ? (
                    <span className="text-[11px] font-semibold text-[var(--kq-muted)]">
                      No hints · Standardized timing
                    </span>
                  ) : (
                    <button
                      disabled={hintsShown >= question.hints.length}
                      onClick={handleUseHint}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-text)] disabled:opacity-40 flex items-center gap-1.5 hover:bg-[var(--kq-surface-tint)] tabular-nums"
                    >
                      <Lightbulb className="w-4 h-4 text-[#FFB020]" /> {copy.hintLabel} (
                      {unlimitedHintsActive ? '∞' : resources.hintsRemaining})
                    </button>
                  )}
                  <button
                    disabled={!canCheck}
                    onClick={handleCheck}
                    className="min-h-[46px] px-6 sm:px-7 py-2 rounded-2xl bg-[#6D3DF5] hover:bg-[#5E2FE0] disabled:opacity-40 text-white font-bold text-sm tracking-wide transition-colors"
                  >
                    {copy.checkAnswer}
                  </button>
                </>
              ) : (
                <button
                  onClick={handleNext}
                  className="w-full min-h-[48px] rounded-2xl bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white border-b-[3px] border-[#5223C9] active:translate-y-[1px] active:border-b font-bold text-sm tracking-wide transition-colors"
                >
                  {index < config.questions.length - 1 ? copy.continueText : copy.viewReport}
                </button>
              )}
            </div>

            <div className="hidden md:flex items-center justify-center gap-3 text-[11px] text-[var(--kq-muted)] pt-0.5">
              <Keyboard className="w-3.5 h-3.5" />
              <span>1–5 / A–E to pick · Enter to check · H for hint · Esc to exit</span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
