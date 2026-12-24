import {
  AgeModeId,
  AppLanguage,
  AreaProgress,
  COGNITIVE_AREAS,
  CognitiveAreaId,
  DailyPuzzleCellResult,
  DailyPuzzleRecord,
  QuestionItem,
} from '../types/knowiq';
import { areaLevelFromRating } from './eloEngine';
import { SeededRng } from './seededRng';
import {
  generateArithmeticChallenge,
  generateMatrix,
  generateMemoryGrid,
  generateNumberSeries,
  generateRotation,
} from './generators';
import {
  generateBalanceScale,
  generateCategorySort,
  generateLogicDeduction,
  generateRoverPath,
} from './interactiveGenerators';
import {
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
  generatePaperFold,
  generateSpatialAddition,
  generateSwitchCode,
  generateTowerOfLondon,
  generateTrailMaking,
  generateVisualNBack,
  generateWaterLevel,
} from './iqExtraGenerators';
import {
  fitMcqOptionCount,
  resolveTargetMcqOptionCount,
} from './seedBank';

// Fixed global epoch so Daily KnowIQ #N matches for every user on the same calendar date
const DAILY_EPOCH_UTC_MS = Date.UTC(2026, 0, 1);

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyPuzzleNumber(dateKey: string = getLocalDateKey()): number {
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return 1;
  const targetMs = Date.UTC(y, m - 1, d);
  const diffDays = Math.floor((targetMs - DAILY_EPOCH_UTC_MS) / 86400000);
  return Math.max(1, diffDays + 1);
}

export function dateKeyToSeed(dateKey: string): number {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash) % 900000 + 10000;
}

export interface DailyAdaptiveOptions {
  areaProgress?: Partial<Record<CognitiveAreaId, AreaProgress>>;
  ageMode?: AgeModeId;
  /** Pass a high-entropy seed (e.g. createFreshSessionSeed()) to randomize puzzle patterns unpredictably per launch. */
  mixSeed?: number;
}

/**
 * Computes the learner's overall intelligence tier (1..5) from their Elo area ratings
 * while gently capping under-13 kids modes so Daily Blitz stays challenging yet encouraging.
 */
export function resolveDailyIntelligenceLevel(
  areaProgress?: Partial<Record<CognitiveAreaId, AreaProgress>>,
  ageMode?: AgeModeId
): number {
  const isKids = ageMode === 'tiny' || ageMode === 'little';
  if (!areaProgress || Object.keys(areaProgress).length === 0) {
    return isKids ? 1 : 2;
  }
  let weightedSum = 0;
  let totalWeight = 0;
  for (const area of COGNITIVE_AREAS) {
    const prog = areaProgress[area.id];
    if (!prog) continue;
    const weight = prog.totalAttempts > 0 ? 1 + Math.min(2, prog.totalAttempts / 12) : 0.4;
    weightedSum += prog.rating * weight;
    totalWeight += weight;
  }
  const avgRating = totalWeight > 0 ? weightedSum / totalWeight : 900;
  const rawLevel = areaLevelFromRating(avgRating);
  if (isKids) return Math.min(2, rawLevel);
  if (ageMode === 'explorer') return Math.min(4, rawLevel);
  return Math.max(1, Math.min(5, rawLevel));
}

function resolveAreaAdaptiveLevel(
  area: CognitiveAreaId,
  fallbackLevel: number,
  areaProgress?: Partial<Record<CognitiveAreaId, AreaProgress>>,
  ageMode?: AgeModeId
): number {
  const rating = areaProgress?.[area]?.rating;
  if (typeof rating !== 'number') return fallbackLevel;
  const lvl = areaLevelFromRating(rating);
  if (ageMode === 'tiny' || ageMode === 'little') return Math.max(1, Math.min(2, lvl));
  if (ageMode === 'explorer') return Math.max(1, Math.min(4, lvl));
  return Math.max(1, Math.min(5, lvl));
}

export function buildGlobalDailyPuzzle(
  dateKey: string = getLocalDateKey(),
  language: AppLanguage = 'en',
  options?: DailyAdaptiveOptions
): {
  puzzleNumber: number;
  dateKey: string;
  questions: QuestionItem[];
  beatLabels: string[];
  adaptiveLevel: number;
} {
  const puzzleNumber = getDailyPuzzleNumber(dateKey);
  const dateSeed = dateKeyToSeed(dateKey);
  const hasAdaptive = Boolean(options?.areaProgress || options?.ageMode || options?.mixSeed);
  const mixSeed = options?.mixSeed ? Math.abs(options.mixSeed) : dateSeed;
  const rng = new SeededRng(mixSeed ^ (puzzleNumber * 2654435761));
  const adaptiveLevel = resolveDailyIntelligenceLevel(options?.areaProgress, options?.ageMode);

  const lvlFor = (area: CognitiveAreaId, fallback: number): number =>
    hasAdaptive
      ? resolveAreaAdaptiveLevel(area, adaptiveLevel, options?.areaProgress, options?.ageMode)
      : fallback;

  const targetOpts = (lvl: number) =>
    resolveTargetMcqOptionCount({ difficultyLevel: lvl, ageMode: options?.ageMode });

  // 5 pure culture-fair vibrant visual/math/memory/physics IQ puzzles.
  // Deterministic when options are omitted (global parity); intelligence-adaptive + randomized when options are passed.
  const slot1 = hasAdaptive ? rng.nextIntBound(3) : puzzleNumber % 3;
  const lvl1 = lvlFor('fluid', 2 + (puzzleNumber % 2));
  const s1 = mixSeed + 11 + (hasAdaptive ? rng.nextIntBound(4093) : 0);
  const q1 =
    slot1 === 0
      ? generatePaperFold(s1, lvl1, language, targetOpts(lvl1))
      : slot1 === 1
        ? generateMatrix(s1, lvl1, language)
        : generateDominoSequence(s1, lvl1, language, targetOpts(lvl1));

  const slot2 = hasAdaptive ? rng.nextIntBound(4) : puzzleNumber % 4;
  const lvl2 = lvlFor('quantitative', 2 + (puzzleNumber % 3));
  const s2 = mixSeed + 29 + (hasAdaptive ? rng.nextIntBound(4093) : 0);
  const q2 =
    slot2 === 0
      ? generateGearTrain(s2, lvl2, language, targetOpts(lvl2))
      : slot2 === 1
        ? generateSwitchCode(s2, lvl2, language, targetOpts(lvl2))
        : slot2 === 2
          ? generateSymbolAlgebra(s2, lvl2, language, targetOpts(lvl2))
          : generateNumberMatrix(s2, lvl2, language);

  const slot3 = hasAdaptive ? rng.nextIntBound(4) : puzzleNumber % 4;
  const lvl3 = lvlFor('visual_spatial', 2 + (puzzleNumber % 2));
  const s3 = mixSeed + 47 + (hasAdaptive ? rng.nextIntBound(4093) : 0);
  const q3 =
    slot3 === 0
      ? generateWaterLevel(s3, lvl3, language, targetOpts(lvl3))
      : slot3 === 1
        ? generateTowerOfLondon(s3, lvl3, language)
        : slot3 === 2
          ? generateCubeNet(s3, lvl3, language, targetOpts(lvl3))
          : generateRotation(s3, lvl3, language);

  const slot4 = hasAdaptive ? rng.nextIntBound(4) : puzzleNumber % 4;
  const lvl4 = lvlFor('working_memory', 1 + (puzzleNumber % 3));
  const s4 = mixSeed + 61 + (hasAdaptive ? rng.nextIntBound(4093) : 0);
  const q4 =
    slot4 === 0
      ? generateCorsiSpan(s4, lvl4, language)
      : slot4 === 1
        ? generateSpatialAddition(s4, lvl4, language)
        : slot4 === 2
          ? generateVisualNBack(s4, lvl4, language)
          : generateChimpTest(s4, lvl4, language);

  const slot5 = hasAdaptive ? rng.nextIntBound(3) : puzzleNumber % 3;
  const lvl5 = lvlFor('processing_speed', 2 + (puzzleNumber % 3));
  const s5 = mixSeed + 83 + (hasAdaptive ? rng.nextIntBound(4093) : 0);
  const q5 =
    slot5 === 0
      ? generateTrailMaking(s5, lvl5, language)
      : slot5 === 1
        ? generateFlankerArrows(s5, lvl5, language)
        : generateFeatureMatch(s5, lvl5, language);

  const questions: QuestionItem[] = [q1, q2, q3, q4, q5].map((item, idx) => ({
    ...fitMcqOptionCount(
      item,
      resolveTargetMcqOptionCount({ difficultyLevel: item.difficultyLevel, ageMode: options?.ageMode }),
      mixSeed + 131 + idx
    ),
    id: `daily_${dateKey}_${idx}`,
  }));

  const beatLabels = [
    slot1 === 0 ? 'Paper Fold' : slot1 === 1 ? 'Matrix' : 'Domino',
    slot2 === 0 ? 'Gears' : slot2 === 1 ? 'Switch Code' : slot2 === 2 ? 'Algebra' : 'Num Grid',
    slot3 === 0 ? 'Water Level' : slot3 === 1 ? 'Stacks' : slot3 === 2 ? 'Cube Fold' : 'Rotate',
    slot4 === 0 ? 'Lights' : slot4 === 1 ? 'Overlap' : slot4 === 2 ? 'N-Back' : 'Chimp',
    slot5 === 0 ? 'Trail' : slot5 === 1 ? 'Arrows' : 'Match',
  ];

  return {
    puzzleNumber,
    dateKey,
    questions,
    beatLabels,
    adaptiveLevel,
  };
}

export function cellResultToEmoji(res: DailyPuzzleCellResult): string {
  if (res === 'clean') return '🟩';
  if (res === 'hinted') return '🟨';
  return '⬜';
}

export function formatDailyElapsed(ms: number): string {
  const sec = Math.max(1, Math.round(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
}

export function buildDailyShareText(
  record: DailyPuzzleRecord,
  streakDays: number,
  skillIndex?: number
): string {
  const grid = record.results.map(cellResultToEmoji).join('');
  const timeStr = formatDailyElapsed(record.elapsedMs);
  const meta = [
    skillIndex !== undefined ? `Skill Index ${skillIndex}` : null,
    streakDays > 0 ? `${streakDays}d streak` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return [
    `KnowIQ Daily #${record.puzzleNumber} · ${record.correctCount}/${record.results.length}`,
    `${grid} · ${timeStr}`,
    meta || 'Daily cognitive puzzle',
  ].join('\n');
}

const DAILY_WORLD_IDS = [
  'C01', 'C02', 'C03', 'C04', 'C05', 'C06',
  'C07', 'C08', 'C09', 'C10', 'C11', 'C12',
];

/**
 * Picks 1 fresh, sub-14-word lateral everyday mind-opener per calendar date
 * rotating across all 12 worlds deterministically for offline + global parity.
 */
export function buildDailyMindOpener(
  dateKey: string = getLocalDateKey(),
  language: AppLanguage = 'en',
  options?: DailyAdaptiveOptions
): {
  puzzleNumber: number;
  dateKey: string;
  worldId: string;
  question: QuestionItem;
  adaptiveLevel: number;
} {
  const puzzleNumber = getDailyPuzzleNumber(dateKey);
  const baseSeed = options?.mixSeed ? Math.abs(options.mixSeed) : dateKeyToSeed(dateKey);
  const worldId = DAILY_WORLD_IDS[(puzzleNumber - 1) % DAILY_WORLD_IDS.length];
  const adaptiveLevel =
    options?.areaProgress || options?.ageMode
      ? resolveDailyIntelligenceLevel(options?.areaProgress, options?.ageMode)
      : 1 + (puzzleNumber % 3);
  const raw = generatePureIqTwist(
    baseSeed + 313,
    adaptiveLevel,
    language,
    resolveTargetMcqOptionCount({ difficultyLevel: adaptiveLevel, ageMode: options?.ageMode })
  );
  return {
    puzzleNumber,
    dateKey,
    worldId,
    adaptiveLevel,
    question: {
      ...raw,
      id: `daily_mo_${dateKey}`,
    },
  };
}
