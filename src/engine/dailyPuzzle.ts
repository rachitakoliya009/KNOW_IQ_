import {
  AppLanguage,
  DailyPuzzleCellResult,
  DailyPuzzleRecord,
  QuestionItem,
} from '../types/knowiq';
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

export function buildGlobalDailyPuzzle(
  dateKey: string = getLocalDateKey(),
  language: AppLanguage = 'en'
): {
  puzzleNumber: number;
  dateKey: string;
  questions: QuestionItem[];
  beatLabels: string[];
} {
  const puzzleNumber = getDailyPuzzleNumber(dateKey);
  const baseSeed = dateKeyToSeed(dateKey);

  // 5 pure culture-fair visual/math/memory IQ puzzles rotating unpredictably by calendar date
  const q1 =
    puzzleNumber % 2 === 0
      ? generateMatrix(baseSeed + 11, 2 + (puzzleNumber % 2), language)
      : generateDominoSequence(baseSeed + 11, 2 + (puzzleNumber % 2), language);
  const q2 =
    puzzleNumber % 3 === 0
      ? generateSymbolAlgebra(baseSeed + 29, 2 + (puzzleNumber % 3), language)
      : puzzleNumber % 3 === 1
        ? generateNumberMatrix(baseSeed + 29, 2 + (puzzleNumber % 3), language)
        : generateBalanceScale(baseSeed + 29, 2 + (puzzleNumber % 3), language);
  const q3 =
    puzzleNumber % 3 === 0
      ? generateCubeNet(baseSeed + 47, 2 + (puzzleNumber % 2), language)
      : puzzleNumber % 3 === 1
        ? generateRoverPath(baseSeed + 47, 2 + (puzzleNumber % 2), language)
        : generateRotation(baseSeed + 47, 2 + (puzzleNumber % 2), language);
  const q4 =
    puzzleNumber % 3 === 0
      ? generateChimpTest(baseSeed + 61, 1 + (puzzleNumber % 3), language)
      : puzzleNumber % 3 === 1
        ? generateDigitSpan(baseSeed + 61, 1 + (puzzleNumber % 3), language)
        : generateMemoryGrid(baseSeed + 61, 1 + (puzzleNumber % 2), language);
  const q5 =
    puzzleNumber % 2 === 0
      ? generateFeatureMatch(baseSeed + 83, 2 + (puzzleNumber % 3), language)
      : generateNumberMatrix(baseSeed + 83, 2 + (puzzleNumber % 3), language, 'pyramid');

  const questions: QuestionItem[] = [q1, q2, q3, q4, q5].map((item, idx) => ({
    ...fitMcqOptionCount(
      item,
      resolveTargetMcqOptionCount({ difficultyLevel: item.difficultyLevel }),
      baseSeed + 131 + idx
    ),
    id: `daily_${dateKey}_${idx}`,
  }));

  const beatLabels = [
    puzzleNumber % 2 === 0 ? 'Matrix' : 'Domino',
    puzzleNumber % 3 === 0 ? 'Algebra' : puzzleNumber % 3 === 1 ? 'Num Grid' : 'Balance',
    puzzleNumber % 3 === 0 ? 'Cube Fold' : puzzleNumber % 3 === 1 ? 'Path' : 'Rotate',
    puzzleNumber % 3 === 0 ? 'Chimp' : puzzleNumber % 3 === 1 ? 'Digits' : 'Memory',
    puzzleNumber % 2 === 0 ? 'Match' : 'Pyramid',
  ];

  return {
    puzzleNumber,
    dateKey,
    questions,
    beatLabels,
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
  language: AppLanguage = 'en'
): {
  puzzleNumber: number;
  dateKey: string;
  worldId: string;
  question: QuestionItem;
} {
  const puzzleNumber = getDailyPuzzleNumber(dateKey);
  const baseSeed = dateKeyToSeed(dateKey);
  const worldId = DAILY_WORLD_IDS[(puzzleNumber - 1) % DAILY_WORLD_IDS.length];
  const raw = generatePureIqTwist(
    baseSeed + 313,
    1 + (puzzleNumber % 3),
    language,
    resolveTargetMcqOptionCount({ difficultyLevel: 1 + (puzzleNumber % 3) })
  );
  return {
    puzzleNumber,
    dateKey,
    worldId,
    question: {
      ...raw,
      id: `daily_mo_${dateKey}`,
    },
  };
}
