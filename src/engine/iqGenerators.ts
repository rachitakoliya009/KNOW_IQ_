import {
  AgeModeId,
  AppLanguage,
  CognitiveAreaId,
  QuestionItem,
} from '../types/knowiq';
import { levelDefaultRating } from './eloEngine';
import { SeededRng } from './seededRng';

const ALL_MODES: AgeModeId[] = [
  'tiny',
  'little',
  'explorer',
  'teen',
  'adult',
  'classic',
  'comfort',
];

const CUBE_SYMBOLS = ['dot', 'cross', 'stripe', 'triangle', 'ring', 'star'] as const;
const CUBE_COLORS = ['#6D3DF5', '#0D9488', '#D97706', '#E11D48', '#2563EB', '#059669'];
const SHAPES = ['circle', 'square', 'triangle', 'diamond'] as const;
const MATCH_COLORS = ['#6D3DF5', '#0D9488', '#E11D48', '#D97706', '#2563EB'];

const ALGEBRA_TOKENS = [
  { symbol: 'circle', label: '●', colorHex: '#6D3DF5' },
  { symbol: 'triangle', label: '▲', colorHex: '#D97706' },
  { symbol: 'square', label: '■', colorHex: '#0D9488' },
  { symbol: 'diamond', label: '◆', colorHex: '#E11D48' },
  { symbol: 'hex', label: '⬡', colorHex: '#2563EB' },
] as const;

/**
 * Cryptographically mixed seed so question patterns never feel predictable.
 */
export function createUnpredictableSeed(): number {
  let rand = 0;
  try {
    if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      globalThis.crypto.getRandomValues(buf);
      rand = buf[0] & 0x0fffffff;
    } else {
      rand = Math.floor(Math.random() * 0x0fffffff);
    }
  } catch {
    rand = Math.floor(Math.random() * 0x0fffffff);
  }
  return Math.max(1, (rand ^ (Date.now() & 0x0fffffff)) >>> 0);
}

function makeUniqueDominoOptions(
  answer: [number, number],
  count: number,
  rng: SeededRng
): { options: [number, number][]; correctIndex: number } {
  const key = (t: [number, number]) => `${t[0]}|${t[1]}`;
  const seen = new Set<string>([key(answer)]);
  const pool: [number, number][] = [answer];

  const deltas: [number, number][] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
    [2, 0],
    [0, 2],
  ];
  for (const [da, db] of rng.shuffled(deltas)) {
    if (pool.length >= count) break;
    const cand: [number, number] = [
      ((answer[0] + da) % 7 + 7) % 7,
      ((answer[1] + db) % 7 + 7) % 7,
    ];
    if (!seen.has(key(cand))) {
      seen.add(key(cand));
      pool.push(cand);
    }
  }
  // Fallback if still short
  while (pool.length < count) {
    const cand: [number, number] = [rng.nextIntBound(7), rng.nextIntBound(7)];
    if (!seen.has(key(cand))) {
      seen.add(key(cand));
      pool.push(cand);
    }
  }
  const shuffled = rng.shuffled(pool);
  return {
    options: shuffled,
    correctIndex: shuffled.findIndex((t) => t[0] === answer[0] && t[1] === answer[1]),
  };
}

/**
 * 1. Domino Pattern & Analogy (Mensa / Culture-Fair classic)
 */
export function generateDominoSequence(
  seed: number,
  level: number,
  language: AppLanguage = 'en',
  optionCount: 3 | 4 | 5 = 4
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const patternKind = rng.nextIntBound(lvl >= 3 ? 4 : 2);
  let tiles: [number, number][];
  let answer: [number, number];
  let mode: 'sequence' | 'analogy' = 'sequence';
  let ruleHint: string;
  let explain: string[];

  const mod7 = (n: number) => ((n % 7) + 7) % 7;

  if (patternKind === 0) {
    // Both halves climb or step predictably (top +a, bottom +b)
    const a0 = rng.nextIntBound(5);
    const b0 = rng.nextIntBound(5);
    const da = 1;
    const db = rng.nextIntBound(2) === 0 ? 1 : -1;
    tiles = [0, 1, 2].map((i) => [mod7(a0 + da * i), mod7(b0 + db * i)] as [number, number]);
    answer = [mod7(a0 + da * 3), mod7(b0 + db * 3)];
    ruleHint = `Top +1, bottom ${db > 0 ? '+1' : '−1'}`;
    explain = [
      `Top dots change by +1 each step (wrapping 6 → 0).`,
      `Bottom dots change by ${db > 0 ? '+1' : '−1'} → [${answer[0]}|${answer[1]}].`,
    ];
  } else if (patternKind === 1) {
    // Constant sum across every domino
    const sum = 4 + rng.nextIntBound(5);
    const start = Math.max(0, sum - 6);
    tiles = [0, 1, 2].map((i) => [start + i, sum - (start + i)] as [number, number]);
    answer = [start + 3, sum - (start + 3)];
    if (answer[0] > 6 || answer[1] < 0) {
      tiles = [
        [1, 5],
        [2, 4],
        [3, 3],
      ];
      answer = [4, 2];
    }
    ruleHint = `Both halves always sum to ${answer[0] + answer[1]}`;
    explain = [
      `Every tile adds up to ${answer[0] + answer[1]} total dots.`,
      `Top climbs by 1, bottom drops by 1 → [${answer[0]}|${answer[1]}].`,
    ];
  } else if (patternKind === 2) {
    // Analogy: swap + shift
    mode = 'analogy';
    const x = rng.nextIntBound(5);
    const y = rng.nextIntBound(5);
    const p = rng.nextIntBound(5);
    const q = rng.nextIntBound(5);
    tiles = [
      [x, y],
      [mod7(y + 1), mod7(x + 1)],
      [p, q],
    ];
    answer = [mod7(q + 1), mod7(p + 1)];
    ruleHint = 'Swap halves, add 1 each';
    explain = [
      `First pair swaps top & bottom and adds +1 to each side.`,
      `Apply to [${p}|${q}] → [${answer[0]}|${answer[1]}].`,
    ];
  } else {
    // Alternating step (+2, -1)
    const a0 = rng.nextIntBound(5);
    const b0 = 2 + rng.nextIntBound(4);
    tiles = [
      [mod7(a0), mod7(b0)],
      [mod7(a0 + 2), mod7(b0 - 1)],
      [mod7(a0 + 1), mod7(b0 + 1)],
    ];
    answer = [mod7(a0 + 3), mod7(b0)];
    ruleHint = 'Top alternates +2/−1; bottom −1/+2';
    explain = [
      `Top follows +2, −1, +2 (wraps after 6).`,
      `Bottom follows −1, +2, −1 → [${answer[0]}|${answer[1]}].`,
    ];
  }

  const { options, correctIndex } = makeUniqueDominoOptions(answer, optionCount, rng);

  return {
    id: `gen_domino_${lvl}_${seed}`,
    area: 'fluid',
    ageModes: ALL_MODES,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'DOMINO_SEQUENCE',
    gameName: 'Domino Pattern',
    stem: mode === 'analogy' ? 'Complete the domino pair.' : 'Pick the next domino.',
    options: options.map((t) => `${t[0]} | ${t[1]}`),
    correctIndex,
    explanationSteps: explain,
    hints: [ruleHint, `Correct top half has ${answer[0]} dots.`],
    socraticNudge: 'Watch top and bottom dots separately.',
    takeaway: 'Track top and bottom halves independently.',
    generatorName: 'domino_sequence',
    generatorSeed: seed,
    variantGroup: `vg_domino_${patternKind}_l${lvl}`,
    visualPayload: {
      kind: 'DominoSequence',
      mode,
      tiles,
      optionTiles: options,
      ruleHint,
    },
    choiceReason: 'Non-verbal domino logic',
  };
}

function makeNumericOptions(answer: number, count: number, rng: SeededRng, minVal = 0): {
  options: string[];
  correctIndex: number;
} {
  const seen = new Set<number>([answer]);
  const vals: number[] = [answer];
  const stepBase = Math.max(1, Math.min(8, Math.round(Math.abs(answer) * 0.12) || 1));
  const offsets = rng.shuffled([
    stepBase,
    -stepBase,
    stepBase * 2,
    -stepBase * 2,
    1,
    -1,
    2,
    -2,
    3,
    4,
  ]);
  for (const off of offsets) {
    if (vals.length >= count) break;
    const cand = answer + off;
    if (cand < minVal || seen.has(cand)) continue;
    seen.add(cand);
    vals.push(cand);
  }
  while (vals.length < count) {
    const cand = Math.max(minVal, answer + vals.length * 2 + 1);
    if (!seen.has(cand)) {
      seen.add(cand);
      vals.push(cand);
    }
  }
  const shuffled = rng.shuffled(vals);
  return {
    options: shuffled.map(String),
    correctIndex: shuffled.indexOf(answer),
  };
}

/**
 * 2. Number Matrix / Number Pyramid / Missing Operator (SHL / Wonderlic / Mensa style)
 */
export function generateNumberMatrix(
  seed: number,
  level: number,
  language: AppLanguage = 'en',
  modeOverride?: 'grid' | 'pyramid' | 'operator',
  optionCount: 3 | 4 | 5 = 4
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const mode =
    modeOverride ??
    (rng.nextIntBound(3) === 0 ? 'pyramid' : rng.nextIntBound(2) === 0 ? 'operator' : 'grid');

  if (mode === 'operator') {
    const ops: ('+' | '-' | '×' | '÷')[] = lvl <= 1 ? ['+', '-'] : ['+', '-', '×', '÷'];
    const op = rng.pick(ops);
    let a = 6 + rng.nextIntBound(14 + lvl * 4);
    let b = 2 + rng.nextIntBound(8 + lvl * 2);
    let result = 0;
    if (op === '+') result = a + b;
    else if (op === '-') {
      if (b > a) [a, b] = [b, a];
      result = a - b;
    } else if (op === '×') {
      a = 3 + rng.nextIntBound(7 + lvl);
      b = 2 + rng.nextIntBound(7);
      result = a * b;
    } else {
      b = 2 + rng.nextIntBound(7);
      result = 2 + rng.nextIntBound(9 + lvl);
      a = b * result;
    }
    const allOps: ('+' | '-' | '×' | '÷')[] = ['+', '-', '×', '÷'];
    const choiceList = optionCount === 3 ? rng.shuffled([op, ...allOps.filter((x) => x !== op).slice(0, 2)]) : allOps;
    const displayMap: Record<string, string> = { '+': '+', '-': '−', '×': '×', '÷': '÷' };
    const options = choiceList.map((o) => displayMap[o]);
    const correctIndex = choiceList.indexOf(op);

    return {
      id: `gen_numop_${lvl}_${seed}`,
      area: 'quantitative',
      ageModes: ALL_MODES,
      difficultyLevel: lvl,
      itemRating: levelDefaultRating(lvl),
      language,
      type: 'NUMBER_MATRIX',
      gameName: 'Equation Lock',
      stem: 'Pick the missing operator.',
      options,
      correctIndex,
      explanationSteps: [`${a} ${displayMap[op]} ${b} = ${result}.`],
      hints: [
        result > Math.max(a, b) ? 'Result grew larger — try + or ×.' : 'Result got smaller — try − or ÷.',
        `Test ${displayMap[op]} between ${a} and ${b}.`,
      ],
      socraticNudge: 'Check if the result is bigger or smaller.',
      takeaway: 'Compare result size to pick the right operator fast.',
      generatorName: 'number_matrix_operator',
      generatorSeed: seed,
      variantGroup: `vg_numop_${op}_l${lvl}`,
      visualPayload: {
        kind: 'NumberMatrix',
        mode: 'operator',
        cells: [a, null, b, '=', result],
        cols: 5,
        missingIndex: 1,
        equationParts: { a, b, result, missingOp: op },
      },
      choiceReason: 'Fast arithmetic deduction',
    };
  }

  if (mode === 'pyramid') {
    const b0 = 2 + rng.nextIntBound(6 + lvl * 2);
    const b1 = 2 + rng.nextIntBound(6 + lvl * 2);
    const b2 = 2 + rng.nextIntBound(6 + lvl * 2);
    const m0 = b0 + b1;
    const m1 = b1 + b2;
    const top = m0 + m1;
    const cells: (number | null)[] = [top, m0, m1, b0, b1, b2];
    const missingIndex = lvl <= 2 ? 0 : rng.nextIntBound(3);
    const answer = cells[missingIndex]!;
    cells[missingIndex] = null;
    const { options, correctIndex } = makeNumericOptions(answer, optionCount, rng, 1);

    return {
      id: `gen_pyramid_${lvl}_${seed}`,
      area: 'quantitative',
      ageModes: ALL_MODES,
      difficultyLevel: lvl,
      itemRating: levelDefaultRating(lvl),
      language,
      type: 'NUMBER_MATRIX',
      gameName: 'Number Pyramid',
      stem: 'Find the missing pyramid number.',
      options,
      correctIndex,
      explanationSteps: [
        `Each upper tile equals the sum of the two below it.`,
        `Middle row: ${b0}+${b1}=${m0}, ${b1}+${b2}=${m1}. Top: ${m0}+${m1}=${top}.`,
      ],
      hints: ['Add the two tiles directly below.', `Missing value is ${answer}.`],
      socraticNudge: 'Add the pair directly underneath.',
      takeaway: 'Upper pyramid bricks always sum the two below.',
      generatorName: 'number_matrix_pyramid',
      generatorSeed: seed,
      variantGroup: `vg_pyramid_m${missingIndex}_l${lvl}`,
      visualPayload: {
        kind: 'NumberMatrix',
        mode: 'pyramid',
        cells,
        cols: 3,
        missingIndex,
      },
      choiceReason: 'Visual additive pyramid',
    };
  }

  // 3×3 Number Matrix
  const rule = rng.nextIntBound(lvl >= 3 ? 3 : 2);
  let grid: number[] = [];
  let explain: string[] = [];
  let hint0 = '';
  if (rule === 0) {
    // Row rule: A + B = C
    const rows = [0, 1, 2].map(() => {
      const a = 2 + rng.nextIntBound(9 + lvl * 3);
      const b = 2 + rng.nextIntBound(9 + lvl * 3);
      return [a, b, a + b];
    });
    grid = rows.flat();
    hint0 = 'Add first two numbers in each row.';
    explain = [
      `Each row obeys A + B = C.`,
      `Bottom row: ${rows[2][0]} + ${rows[2][1]} = ${rows[2][2]}.`,
    ];
  } else if (rule === 1) {
    // Row rule: A × B = C
    const rows = [0, 1, 2].map(() => {
      const a = 2 + rng.nextIntBound(4 + Math.min(3, lvl));
      const b = 2 + rng.nextIntBound(5 + Math.min(3, lvl));
      return [a, b, a * b];
    });
    grid = rows.flat();
    hint0 = 'Multiply first two in each row.';
    explain = [
      `Each row obeys A × B = C.`,
      `Bottom row: ${rows[2][0]} × ${rows[2][1]} = ${rows[2][2]}.`,
    ];
  } else {
    // Row & col rule: 2A + B = C
    const rows = [0, 1, 2].map(() => {
      const a = 2 + rng.nextIntBound(7 + lvl);
      const b = 1 + rng.nextIntBound(8 + lvl);
      return [a, b, a * 2 + b];
    });
    grid = rows.flat();
    hint0 = 'Double the first, then add second.';
    explain = [
      `Rule across every row: (2 × A) + B = C.`,
      `Bottom row: (2 × ${rows[2][0]}) + ${rows[2][1]} = ${rows[2][2]}.`,
    ];
  }
  const missingIndex = 8;
  const answer = grid[missingIndex];
  const cells: (number | null)[] = grid.map((n, idx) => (idx === missingIndex ? null : n));
  const { options, correctIndex } = makeNumericOptions(answer, optionCount, rng, 1);

  return {
    id: `gen_numgrid_${lvl}_${seed}`,
    area: 'quantitative',
    ageModes: ALL_MODES,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'NUMBER_MATRIX',
    gameName: 'Number Matrix',
    stem: 'Find the missing grid number.',
    options,
    correctIndex,
    explanationSteps: explain,
    hints: [hint0, `Check row 3 using the same rule.`],
    socraticNudge: 'Test the top two rows for one shared rule.',
    takeaway: 'Verify the same math rule on rows 1 and 2 first.',
    generatorName: 'number_matrix_grid',
    generatorSeed: seed,
    variantGroup: `vg_numgrid_r${rule}_l${lvl}`,
    visualPayload: {
      kind: 'NumberMatrix',
      mode: 'grid',
      cells,
      cols: 3,
      missingIndex,
    },
    choiceReason: '3×3 quantitative matrix',
  };
}

/**
 * 3. Visual Symbol Algebra (● + ● = 12, ● + ▲ = 17, ▲ = ?)
 */
export function generateSymbolAlgebra(
  seed: number,
  level: number,
  language: AppLanguage = 'en',
  optionCount: 3 | 4 | 5 = 4
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const chosen = rng.shuffled([...ALGEBRA_TOKENS]).slice(0, lvl >= 4 ? 3 : 2);
  const [tA, tB, tC] = chosen;

  const valA = 2 + rng.nextIntBound(6 + lvl * 2);
  let valB = 2 + rng.nextIntBound(7 + lvl * 2);
  if (valB === valA) valB += 2;
  let valC = 2 + rng.nextIntBound(6 + lvl);
  if (valC === valA || valC === valB) valC += 3;

  const equations: {
    tokens: { kind: 'symbol' | 'number' | 'op'; value: string; colorHex?: string }[];
    result: number | '?';
  }[] = [];

  let answer = valB;
  let target = tB;
  let explain: string[];

  if (lvl <= 2) {
    equations.push(
      {
        tokens: [
          { kind: 'symbol', value: tA.symbol, colorHex: tA.colorHex },
          { kind: 'op', value: '+' },
          { kind: 'symbol', value: tA.symbol, colorHex: tA.colorHex },
        ],
        result: valA * 2,
      },
      {
        tokens: [
          { kind: 'symbol', value: tA.symbol, colorHex: tA.colorHex },
          { kind: 'op', value: '+' },
          { kind: 'symbol', value: tB.symbol, colorHex: tB.colorHex },
        ],
        result: valA + valB,
      },
      {
        tokens: [{ kind: 'symbol', value: tB.symbol, colorHex: tB.colorHex }],
        result: '?',
      }
    );
    explain = [
      `${tA.label} + ${tA.label} = ${valA * 2}, so ${tA.label} = ${valA}.`,
      `${valA} + ${tB.label} = ${valA + valB}, so ${tB.label} = ${valB}.`,
    ];
  } else if (lvl === 3) {
    equations.push(
      {
        tokens: [
          { kind: 'symbol', value: tA.symbol, colorHex: tA.colorHex },
          { kind: 'op', value: '+' },
          { kind: 'symbol', value: tA.symbol, colorHex: tA.colorHex },
          { kind: 'op', value: '+' },
          { kind: 'symbol', value: tA.symbol, colorHex: tA.colorHex },
        ],
        result: valA * 3,
      },
      {
        tokens: [
          { kind: 'symbol', value: tA.symbol, colorHex: tA.colorHex },
          { kind: 'op', value: '×' },
          { kind: 'symbol', value: tB.symbol, colorHex: tB.colorHex },
        ],
        result: valA * valB,
      },
      {
        tokens: [
          { kind: 'symbol', value: tB.symbol, colorHex: tB.colorHex },
          { kind: 'op', value: '+' },
          { kind: 'symbol', value: tA.symbol, colorHex: tA.colorHex },
        ],
        result: '?',
      }
    );
    answer = valA + valB;
    target = tB;
    explain = [
      `3 × ${tA.label} = ${valA * 3} → ${tA.label} = ${valA}.`,
      `${valA} × ${tB.label} = ${valA * valB} → ${tB.label} = ${valB}.`,
      `${tB.label} + ${tA.label} = ${valB} + ${valA} = ${answer}.`,
    ];
  } else {
    equations.push(
      {
        tokens: [
          { kind: 'symbol', value: tA.symbol, colorHex: tA.colorHex },
          { kind: 'op', value: '+' },
          { kind: 'symbol', value: tA.symbol, colorHex: tA.colorHex },
        ],
        result: valA * 2,
      },
      {
        tokens: [
          { kind: 'symbol', value: tA.symbol, colorHex: tA.colorHex },
          { kind: 'op', value: '+' },
          { kind: 'symbol', value: tB.symbol, colorHex: tB.colorHex },
        ],
        result: valA + valB,
      },
      {
        tokens: [
          { kind: 'symbol', value: tB.symbol, colorHex: tB.colorHex },
          { kind: 'op', value: '+' },
          { kind: 'symbol', value: tC.symbol, colorHex: tC.colorHex },
        ],
        result: valB + valC,
      },
      {
        tokens: [
          { kind: 'symbol', value: tA.symbol, colorHex: tA.colorHex },
          { kind: 'op', value: '+' },
          { kind: 'symbol', value: tC.symbol, colorHex: tC.colorHex },
        ],
        result: '?',
      }
    );
    answer = valA + valC;
    target = tC;
    explain = [
      `${tA.label} = ${valA}, then ${tB.label} = ${valB}, then ${tC.label} = ${valC}.`,
      `Final line: ${valA} + ${valC} = ${answer}.`,
    ];
  }

  const { options, correctIndex } = makeNumericOptions(answer, optionCount, rng, 1);

  return {
    id: `gen_symalg_${lvl}_${seed}`,
    area: 'quantitative',
    ageModes: ALL_MODES,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'SYMBOL_ALGEBRA',
    gameName: 'Symbol Algebra',
    stem: 'Solve for the missing value.',
    options,
    correctIndex,
    explanationSteps: explain,
    hints: [
      `Solve the top row first to find ${tA.label}.`,
      `Top symbol ${tA.label} equals ${valA}.`,
    ],
    socraticNudge: 'Start with the row containing one shape.',
    takeaway: 'Crack the single-shape row first, then substitute downward.',
    generatorName: 'symbol_algebra',
    generatorSeed: seed,
    variantGroup: `vg_symalg_l${lvl}`,
    visualPayload: {
      kind: 'SymbolAlgebra',
      equations,
      targetSymbol: target.symbol,
      targetColorHex: target.colorHex,
    },
    choiceReason: 'Visual symbolic algebra',
  };
}

/**
 * 4. Human Benchmark "Chimp Test" (Tap 1 → N in spatial order after tiles mask!)
 */
export function generateChimpTest(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const gridCols = lvl <= 2 ? 3 : 4;
  const gridRows = lvl <= 1 ? 3 : 4;
  const totalCells = gridCols * gridRows;
  const count = lvl === 1 ? 4 : lvl === 2 ? 5 : lvl === 3 ? 6 : lvl === 4 ? 7 : 8;
  const positions = rng
    .shuffled(Array.from({ length: totalCells }, (_, i) => i))
    .slice(0, count);
  const hideMode = lvl >= 4 ? 'after_flash' : 'after_first';
  const flashMillis = lvl >= 5 ? 2400 : 3200;

  return {
    id: `gen_chimp_${lvl}_${seed}`,
    area: 'short_term',
    ageModes: ALL_MODES,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'CHIMP_TEST',
    gameName: 'Chimp Memory',
    stem: hideMode === 'after_flash' ? 'Memorize, then tap 1→N.' : 'Tap 1, then rest hidden.',
    options: [],
    correctIndex: 0,
    openAnswer: positions.join(','),
    explanationSteps: [
      `Hold number positions visually as one path from 1 to ${count}.`,
      `Tap ${positions.map((_, idx) => idx + 1).join(' → ')} in exact spatial order.`,
    ],
    hints: [
      'Scan 1 → 2 → 3 as a triangle shape before tapping.',
      'After tapping 1, recall the positions rather than numbers.',
    ],
    socraticNudge: 'Picture the path connecting 1 to the end.',
    takeaway: 'Visual path chunking doubles spatial number recall.',
    generatorName: 'chimp_test',
    generatorSeed: seed,
    variantGroup: `vg_chimp_n${count}_l${lvl}`,
    visualPayload: {
      kind: 'ChimpTest',
      gridCols,
      gridRows,
      positions,
      hideMode,
      flashMillis,
    },
    choiceReason: 'Human Benchmark spatial sequence test',
  };
}

/**
 * 5. Digit Span Forward & Reverse (WAIS-5 clinical working memory)
 */
export function generateDigitSpan(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const length = lvl === 1 ? 3 : lvl === 2 ? 4 : lvl === 3 ? 5 : lvl === 4 ? 5 : 6;
  const reverse = lvl >= 3 ? rng.nextIntBound(2) === 0 : false;

  const digits: number[] = [];
  for (let i = 0; i < length; i++) {
    let d = rng.nextIntBound(10);
    // Avoid trivial consecutive repeats
    if (i > 0 && d === digits[i - 1]) d = (d + 1 + rng.nextIntBound(8)) % 10;
    digits.push(d);
  }
  const expected = reverse ? [...digits].reverse() : digits;

  return {
    id: `gen_dspan_${lvl}_${seed}`,
    area: 'working_memory',
    ageModes: ALL_MODES,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'DIGIT_SPAN',
    gameName: reverse ? 'Reverse Digit Span' : 'Digit Span',
    stem: reverse ? 'Tap digits in reverse order.' : 'Tap digits in exact order.',
    options: [],
    correctIndex: 0,
    openAnswer: expected.join(''),
    explanationSteps: [
      `Shown sequence: ${digits.join(' · ')}.`,
      reverse ? `Reversed: ${expected.join(' · ')}.` : `Forward: ${expected.join(' · ')}.`,
    ],
    hints: [
      reverse ? 'Start from the very last flashed digit.' : 'Repeat digits quietly as pairs.',
      `First digit to enter is ${expected[0]}.`,
    ],
    socraticNudge: reverse ? 'Flip the sequence from back to front.' : 'Group into short rhythm chunks.',
    takeaway: 'Chunking digits in pairs multiplies working memory.',
    generatorName: 'digit_span',
    generatorSeed: seed,
    variantGroup: `vg_dspan_${reverse ? 'rev' : 'fwd'}_${length}`,
    visualPayload: {
      kind: 'DigitSpan',
      digits,
      reverse,
      stepMillis: lvl >= 4 ? 650 : 820,
    },
    choiceReason: 'WAIS-5 Digit Span working memory',
  };
}

/**
 * 6. Feature Match / Spot the Changed Tile (Creyos / BrainHQ style)
 */
export function generateFeatureMatch(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const gridSize = lvl <= 2 ? 3 : 4;
  const total = gridSize * gridSize;
  const mode: 'spot' | 'same_diff' = lvl <= 1 ? 'same_diff' : rng.nextIntBound(3) === 0 ? 'same_diff' : 'spot';

  const leftCells = Array.from({ length: total }, () => ({
    shape: rng.pick([...SHAPES]),
    colorHex: rng.pick(MATCH_COLORS),
    rotated: rng.nextIntBound(2) === 0,
  }));
  const rightCells = leftCells.map((c) => ({ ...c }));

  let changedIndex: number | null = null;
  const shouldDiffer = mode === 'spot' || rng.nextIntBound(2) === 0;
  if (shouldDiffer) {
    changedIndex = rng.nextIntBound(total);
    const orig = rightCells[changedIndex];
    if (rng.nextIntBound(2) === 0) {
      const otherShapes = SHAPES.filter((s) => s !== orig.shape);
      rightCells[changedIndex] = { ...orig, shape: rng.pick([...otherShapes]) };
    } else {
      const otherColors = MATCH_COLORS.filter((c) => c !== orig.colorHex);
      rightCells[changedIndex] = { ...orig, colorHex: rng.pick(otherColors) };
    }
  }

  return {
    id: `gen_fmatch_${lvl}_${seed}`,
    area: 'processing_speed',
    ageModes: ALL_MODES,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'FEATURE_MATCH',
    gameName: mode === 'spot' ? 'Spot the Change' : 'Feature Match',
    stem: mode === 'spot' ? 'Tap the changed tile.' : 'Same or different boards?',
    options: mode === 'same_diff' ? ['Same', 'Different'] : [],
    correctIndex: mode === 'same_diff' ? (changedIndex === null ? 0 : 1) : 0,
    openAnswer: changedIndex === null ? 'same' : String(changedIndex),
    explanationSteps: [
      changedIndex === null
        ? 'Every row and column matches identically.'
        : `Tile at Row ${Math.floor(changedIndex / gridSize) + 1}, Col ${(changedIndex % gridSize) + 1} changed.`,
    ],
    hints: [
      'Compare row by row instead of randomly.',
      changedIndex !== null
        ? `Check row ${Math.floor(changedIndex / gridSize) + 1}.`
        : 'Look carefully — no tile differs!',
    ],
    socraticNudge: 'Scan left to right, one row at a time.',
    takeaway: 'Row-by-row scanning catches tiny visual changes fast.',
    generatorName: 'feature_match',
    generatorSeed: seed,
    variantGroup: `vg_fmatch_${mode}_g${gridSize}`,
    visualPayload: {
      kind: 'FeatureMatch',
      mode,
      gridSize,
      leftCells,
      rightCells,
      changedIndex,
    },
    choiceReason: 'Visual processing speed & attention',
  };
}

/**
 * 7. Cube Net Folding (Real opposite-face & adjacent-face geometry!)
 * Face indices for cross net:
 *       [0: Top]
 * [4:L] [1:Front] [2:Right] [3:Back]
 *       [5: Bottom]
 * Opposite pairs: (0,5), (1,3), (2,4)
 */
export function generateCubeNet(
  seed: number,
  level: number,
  language: AppLanguage = 'en',
  optionCount: 3 | 4 | 5 = 4
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const syms = rng.shuffled([...CUBE_SYMBOLS]);
  const cols = rng.shuffled([...CUBE_COLORS]);
  const faces = syms.map((symbol, idx) => ({
    symbol,
    colorHex: cols[idx],
  }));

  // Valid visible triples [top, front, right] around positive orientation corners of the net!
  const validTriples: [number, number, number][] = [
    [0, 1, 2],
    [0, 2, 3],
    [0, 3, 4],
    [0, 4, 1],
    [5, 2, 1],
    [5, 3, 2],
    [5, 4, 3],
    [5, 1, 4],
  ];
  const answer = rng.pick(validTriples);

  // Build guaranteed-invalid distractors: either opposite faces touching OR wrong chirality!
  const invalidCandidates: [number, number, number][] = [
    [0, 1, 4], // flipped chirality (wrong order!)
    [0, 2, 1], // flipped chirality
    [0, 3, 2], // flipped chirality
    [0, 4, 3], // flipped chirality
    [0, 5, 1], // 0 & 5 are opposite!
    [1, 3, 2], // 1 & 3 are opposite!
    [2, 4, 0], // 2 & 4 are opposite!
    [5, 0, 2], // 0 & 5 are opposite!
  ];
  const distractorList = rng
    .shuffled(invalidCandidates)
    .filter((t) => !(t[0] === answer[0] && t[1] === answer[1] && t[2] === answer[2]))
    .slice(0, optionCount - 1);

  const cubeOptions = rng.shuffled([answer, ...distractorList]);
  const correctIndex = cubeOptions.findIndex(
    (t) => t[0] === answer[0] && t[1] === answer[1] && t[2] === answer[2]
  );

  return {
    id: `gen_cubenet_${lvl}_${seed}`,
    area: 'visual_spatial',
    ageModes: ALL_MODES,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'CUBE_NET',
    gameName: 'Cube Fold',
    stem: 'Which cube folds from this net?',
    options: cubeOptions.map((_, i) => `Cube ${String.fromCharCode(65 + i)}`),
    correctIndex,
    explanationSteps: [
      `Opposite faces never touch on a folded cube.`,
      `Check the clockwise order around the corner — only Cube ${String.fromCharCode(65 + correctIndex)} matches.`,
    ],
    hints: [
      'Rule out cubes showing two opposite faces together.',
      'Check which side sits immediately right of the front face.',
    ],
    socraticNudge: 'Check opposite faces first, then left vs right.',
    takeaway: 'Eliminate opposite faces first to solve cube nets fast.',
    generatorName: 'cube_net',
    generatorSeed: seed,
    variantGroup: `vg_cubenet_l${lvl}`,
    visualPayload: {
      kind: 'CubeNet',
      faces,
      cubeOptions,
    },
    choiceReason: '3D mental folding & spatial visualization',
  };
}

/**
 * Pure visual/math IQ twist (replaces old wordy trivia mind-openers).
 */
export function generatePureIqTwist(
  seed: number,
  level: number,
  language: AppLanguage = 'en',
  optionCount: 3 | 4 | 5 = 4
): QuestionItem {
  const rng = new SeededRng(seed);
  const pick = rng.nextIntBound(4);
  if (pick === 0) return generateSymbolAlgebra(seed, level, language, optionCount);
  if (pick === 1) return generateDominoSequence(seed, level, language, optionCount);
  if (pick === 2) return generateNumberMatrix(seed, level, language, undefined, optionCount);
  return generateCubeNet(seed, level, language, optionCount);
}

export function generateIqPuzzleByKind(
  kind:
    | 'domino'
    | 'number_matrix'
    | 'symbol_algebra'
    | 'chimp'
    | 'digit_span'
    | 'feature_match'
    | 'cube_net',
  seed: number,
  level: number,
  language: AppLanguage = 'en',
  optionCount: 3 | 4 | 5 = 4
): QuestionItem {
  switch (kind) {
    case 'domino':
      return generateDominoSequence(seed, level, language, optionCount);
    case 'number_matrix':
      return generateNumberMatrix(seed, level, language, undefined, optionCount);
    case 'symbol_algebra':
      return generateSymbolAlgebra(seed, level, language, optionCount);
    case 'chimp':
      return generateChimpTest(seed, level, language);
    case 'digit_span':
      return generateDigitSpan(seed, level, language);
    case 'feature_match':
      return generateFeatureMatch(seed, level, language);
    case 'cube_net':
      return generateCubeNet(seed, level, language, optionCount);
  }
}

export function getAreaForIqKind(kind: string): CognitiveAreaId {
  switch (kind) {
    case 'chimp':
      return 'short_term';
    case 'digit_span':
      return 'working_memory';
    case 'feature_match':
      return 'processing_speed';
    case 'cube_net':
      return 'visual_spatial';
    case 'number_matrix':
    case 'symbol_algebra':
      return 'quantitative';
    default:
      return 'fluid';
  }
}
