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

export type ExtraIqKind =
  | 'paper_fold'
  | 'gear_train'
  | 'switch_code'
  | 'corsi_span'
  | 'spatial_addition'
  | 'flanker_arrows'
  | 'go_nogo'
  | 'tower_of_london'
  | 'trail_making'
  | 'visual_nback'
  | 'water_level';

/* -------------------------------------------------------------------------- */
/* 1. Paper Folding & Hole Punch (CogAT #1 — Real Reflection Math!)           */
/* -------------------------------------------------------------------------- */

function unfoldPaperHoles(
  folds: ('right_half' | 'left_half' | 'bottom_half' | 'top_half')[],
  punches: [number, number][]
): number[] {
  // Coordinates live on a 4x4 grid: row 0..3, col 0..3
  // Start from the final folded holes and mirror-unfold in REVERSE order.
  let pts: [number, number][] = punches.map(([r, c]) => [r, c]);

  for (let i = folds.length - 1; i >= 0; i--) {
    const f = folds[i];
    const next: [number, number][] = [];
    for (const [r, c] of pts) {
      next.push([r, c]);
      if (f === 'right_half' || f === 'left_half') {
        next.push([r, 3 - c]);
      } else {
        next.push([3 - r, c]);
      }
    }
    pts = next;
  }

  const uniq = new Set<number>(pts.map(([r, c]) => r * 4 + c));
  return Array.from(uniq).sort((a, b) => a - b);
}

export function generatePaperFold(
  seed: number,
  level: number,
  language: AppLanguage = 'en',
  optionCount: 3 | 4 | 5 = 4
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const twoFolds = lvl >= 2;
  const hFold = rng.pick<'right_half' | 'left_half'>(['right_half', 'left_half']);
  const vFold = rng.pick<'bottom_half' | 'top_half'>(['bottom_half', 'top_half']);
  const folds: ('right_half' | 'left_half' | 'bottom_half' | 'top_half')[] = twoFolds
    ? rng.nextIntBound(2) === 0
      ? [hFold, vFold]
      : [vFold, hFold]
    : [rng.nextIntBound(2) === 0 ? hFold : vFold];

  // Pick a punch coordinate strictly inside the active folded quadrant
  const validRows = folds.includes('bottom_half')
    ? [2, 3]
    : folds.includes('top_half')
      ? [0, 1]
      : [0, 1, 2, 3];
  const validCols = folds.includes('right_half')
    ? [2, 3]
    : folds.includes('left_half')
      ? [0, 1]
      : [0, 1, 2, 3];

  const p1: [number, number] = [rng.pick(validRows), rng.pick(validCols)];
  const foldedPunches: [number, number][] = [p1];
  const answerSet = unfoldPaperHoles(folds, foldedPunches);
  const key = (arr: number[]) => arr.join(',');
  const seen = new Set<string>([key(answerSet)]);
  const optionHoleSets: number[][] = [answerSet];

  // Build plausible wrong distractors (wrong corner, single mirror, missing hole, shifted row/col)
  const candFns: (() => number[])[] = [
    () => unfoldPaperHoles([folds[0]], foldedPunches),
    () => {
      const shifted: [number, number] = [(p1[0] + 1) % 4, p1[1]];
      return unfoldPaperHoles(folds, [shifted]);
    },
    () => {
      const shifted: [number, number] = [p1[0], (p1[1] + 1) % 4];
      return unfoldPaperHoles(folds, [shifted]);
    },
    () => answerSet.slice(0, Math.max(1, answerSet.length - 1)),
    () => unfoldPaperHoles(folds, [[3 - p1[0], 3 - p1[1]]]),
    () => {
      const diag: [number, number] = [p1[1], p1[0]];
      return unfoldPaperHoles(folds, [diag]);
    },
  ];
  for (const fn of rng.shuffled(candFns)) {
    if (optionHoleSets.length >= optionCount) break;
    const cand = fn();
    if (cand.length > 0 && !seen.has(key(cand))) {
      seen.add(key(cand));
      optionHoleSets.push(cand);
    }
  }
  while (optionHoleSets.length < optionCount) {
    const r = rng.nextIntBound(4);
    const c = rng.nextIntBound(4);
    const cand = unfoldPaperHoles(folds, [[r, c]]);
    if (!seen.has(key(cand))) {
      seen.add(key(cand));
      optionHoleSets.push(cand);
    }
  }

  const shuffled = rng.shuffled(optionHoleSets);
  const correctIndex = shuffled.findIndex((s) => key(s) === key(answerSet));

  return {
    id: `gen_paperfold_${lvl}_${seed}`,
    area: 'visual_spatial',
    ageModes: ALL_MODES,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'PAPER_FOLD',
    gameName: 'Paper Fold',
    stem: 'Which hole pattern appears when unfolded?',
    options: shuffled.map((_, i) => `Sheet ${String.fromCharCode(65 + i)}`),
    correctIndex,
    explanationSteps: [
      `Each fold doubles the punch across the crease line.`,
      `Unfolding in reverse gives ${answerSet.length} mirrored holes (Sheet ${String.fromCharCode(65 + correctIndex)}).`,
    ],
    hints: [
      'Unfold the last crease in your mind first.',
      `The unfolded sheet has ${answerSet.length} holes total.`,
    ],
    socraticNudge: 'Mirror the punch backward across each crease.',
    takeaway: 'Work backward: each crease mirrors every hole onto the other half.',
    generatorName: 'paper_fold',
    generatorSeed: seed,
    variantGroup: `vg_paperfold_l${lvl}`,
    visualPayload: {
      kind: 'PaperFold',
      folds,
      foldedPunches,
      optionHoleSets: shuffled,
    },
    choiceReason: 'Mental folding & mirror symmetry',
  };
}

/* -------------------------------------------------------------------------- */
/* 2. Gear Train Rotation & Speed Ratios (Mechanical Reasoning)               */
/* -------------------------------------------------------------------------- */

export function generateGearTrain(
  seed: number,
  level: number,
  language: AppLanguage = 'en',
  optionCount: 3 | 4 | 5 = 4
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const gearCount = lvl <= 1 ? 3 : lvl <= 3 ? 4 : 5;
  const driverDir: 'cw' | 'ccw' = rng.nextIntBound(2) === 0 ? 'cw' : 'ccw';
  const mode: 'direction' | 'ratio' = lvl >= 4 && rng.nextIntBound(2) === 0 ? 'ratio' : 'direction';

  const palette: ('brass' | 'copper' | 'steel' | 'teal' | 'cobalt')[] = [
    'brass',
    'copper',
    'steel',
    'teal',
    'cobalt',
  ];

  const ratioPairs: [number, number][] = [
    [16, 8],
    [18, 6],
    [12, 8],
    [10, 20],
    [12, 6],
    [16, 16],
  ];
  const [driverTeeth, lastTeeth] = rng.pick(ratioPairs);
  const toothChoices = [8, 10, 12, 14];
  const gears = Array.from({ length: gearCount }, (_, idx) => {
    const direction: 'cw' | 'ccw' =
      idx % 2 === 0 ? driverDir : driverDir === 'cw' ? 'ccw' : 'cw';
    const teeth =
      mode === 'ratio' && idx === 0
        ? driverTeeth
        : mode === 'ratio' && idx === gearCount - 1
          ? lastTeeth
          : rng.pick(toothChoices);
    return {
      teeth,
      color: palette[idx % palette.length],
      direction,
    };
  });

  const last = gears[gears.length - 1];
  const ratioVal = Number((gears[0].teeth / last.teeth).toFixed(1));
  const dirLabel = (d: 'cw' | 'ccw') => (d === 'cw' ? 'Clockwise ↻' : 'Counter-CW ↺');

  let options: string[];
  let correctIndex: number;
  let stem: string;
  let explain: string[];

  if (mode === 'direction') {
    const correctTxt = dirLabel(last.direction);
    const wrongTxt = dirLabel(last.direction === 'cw' ? 'ccw' : 'cw');
    const extras = ['Stays still', 'Both ways', 'Locks tight'].slice(0, Math.max(0, optionCount - 2));
    const pool = rng.shuffled([correctTxt, wrongTxt, ...extras]).slice(0, optionCount);
    if (!pool.includes(correctTxt)) pool[0] = correctTxt;
    options = rng.shuffled(pool);
    correctIndex = options.indexOf(correctTxt);
    stem = 'Which way does the last gear turn?';
    explain = [
      `Meshed gears always flip direction at every contact.`,
      `With ${gearCount} gears starting ${dirLabel(driverDir)}, the last turns ${correctTxt}.`,
    ];
  } else {
    const oppDir = last.direction === 'cw' ? '↺' : '↻';
    const curDir = last.direction === 'cw' ? '↻' : '↺';
    const ansTxt = `${ratioVal} ${ratioVal === 1 ? 'turn' : 'turns'} ${curDir}`;
    const cands = [
      ansTxt,
      `${ratioVal} ${ratioVal === 1 ? 'turn' : 'turns'} ${oppDir}`,
      `1 turn ${curDir}`,
      `0.5 turns ${curDir}`,
      `2 turns ${curDir}`,
      `3 turns ${curDir}`,
      `1.5 turns ${curDir}`,
    ];
    const uniq = Array.from(new Set(cands)).slice(0, optionCount);
    if (!uniq.includes(ansTxt)) uniq[0] = ansTxt;
    options = rng.shuffled(uniq);
    correctIndex = options.indexOf(ansTxt);
    stem = 'Per 1 first turn, last gear makes?';
    explain = [
      `Speed ratio = driver teeth ÷ last teeth = ${gears[0].teeth} ÷ ${last.teeth} = ${ratioVal}.`,
      `Direction alternates across ${gearCount} gears: ${ansTxt}.`,
    ];
  }

  return {
    id: `gen_gears_${lvl}_${seed}`,
    area: 'visual_spatial',
    ageModes: ALL_MODES,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'GEAR_TRAIN',
    gameName: 'Gear Train',
    stem,
    options,
    correctIndex,
    explanationSteps: explain,
    hints: [
      'Each touching gear spins the opposite way.',
      `Odd gear count keeps the start direction; even flips it.`,
    ],
    socraticNudge: 'Trace CW → CCW → CW from left to right.',
    takeaway: 'Every gear mesh flips rotation direction; smaller gears spin faster.',
    generatorName: 'gear_train',
    generatorSeed: seed,
    variantGroup: `vg_gears_${mode}_l${lvl}`,
    visualPayload: {
      kind: 'GearTrain',
      gears,
      driverDir,
      mode,
    },
    choiceReason: 'Mechanical reasoning & rotational intuition',
  };
}

/* -------------------------------------------------------------------------- */
/* 3. Symbol Pipe / Code Switch (Aon cut-e Switch Challenge style!)           */
/* -------------------------------------------------------------------------- */

export function generateSwitchCode(
  seed: number,
  level: number,
  language: AppLanguage = 'en',
  optionCount: 3 | 4 | 5 = 4
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const inputTokens = [
    { shape: 'circle' as const, colorHex: '#2563EB', label: 'Blue' },
    { shape: 'triangle' as const, colorHex: '#D97706', label: 'Amber' },
    { shape: 'square' as const, colorHex: '#0D9488', label: 'Teal' },
    { shape: 'diamond' as const, colorHex: '#E11D48', label: 'Rose' },
  ];

  // Ensure a non-identity permutation
  let outputOrder = rng.shuffled([0, 1, 2, 3]);
  if (outputOrder.join('') === '0123') {
    outputOrder = [2, 0, 3, 1];
  }
  const correctCode = outputOrder.map((i) => i + 1).join('');

  const seen = new Set<string>([correctCode]);
  const codeOptions: string[] = [correctCode];

  // Inverse / swapped distractors (classic cut-e mental traps!)
  const inv = [0, 0, 0, 0];
  outputOrder.forEach((srcIdx, outPos) => {
    inv[srcIdx] = outPos + 1;
  });
  const traps = [
    inv.join(''),
    [...correctCode].reverse().join(''),
    `${correctCode[1]}${correctCode[0]}${correctCode[2]}${correctCode[3]}`,
    `${correctCode[0]}${correctCode[2]}${correctCode[1]}${correctCode[3]}`,
    `${correctCode[0]}${correctCode[1]}${correctCode[3]}${correctCode[2]}`,
  ];
  for (const t of rng.shuffled(traps)) {
    if (codeOptions.length >= optionCount) break;
    if (!seen.has(t)) {
      seen.add(t);
      codeOptions.push(t);
    }
  }
  while (codeOptions.length < optionCount) {
    const p = rng.shuffled([1, 2, 3, 4]).join('');
    if (!seen.has(p)) {
      seen.add(p);
      codeOptions.push(p);
    }
  }
  const shuffled = rng.shuffled(codeOptions);
  const correctIndex = shuffled.indexOf(correctCode);

  return {
    id: `gen_switch_${lvl}_${seed}`,
    area: 'logic',
    ageModes: ALL_MODES,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'SWITCH_CODE',
    gameName: 'Code Switch',
    stem: 'Which 4-digit code maps top to bottom?',
    options: shuffled.map((c) => c.split('').join(' ')),
    correctIndex,
    explanationSteps: [
      `Read each bottom shape and find its top position (1–4).`,
      `From left to right, the bottom row came from positions ${correctCode.split('').join(' ')}.`,
    ],
    hints: [
      `First bottom shape came from top position ${outputOrder[0] + 1}.`,
      `Code starts with ${correctCode.slice(0, 2)}.`,
    ],
    socraticNudge: 'Check where the first bottom shape came from up top.',
    takeaway: 'Read the output row left-to-right and log each token’s input slot.',
    generatorName: 'switch_code',
    generatorSeed: seed,
    variantGroup: `vg_switch_l${lvl}`,
    visualPayload: {
      kind: 'SwitchCode',
      inputTokens,
      outputOrder,
      codeOptions: shuffled,
    },
    choiceReason: 'Deductive code mapping & working speed',
  };
}

/* -------------------------------------------------------------------------- */
/* 4. Corsi / Simon Sequential Lights (Spatial Span Working Memory)           */
/* -------------------------------------------------------------------------- */

export function generateCorsiSpan(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const gridSize = lvl >= 4 ? 4 : 3;
  const total = gridSize * gridSize;
  const len = Math.min(7, 3 + Math.floor(lvl * 0.8));
  const reverse = lvl >= 3 && rng.nextIntBound(2) === 0;
  const sequence = rng.shuffled(Array.from({ length: total }, (_, i) => i)).slice(0, len);
  const expected = reverse ? [...sequence].reverse() : sequence;

  return {
    id: `gen_corsi_${lvl}_${seed}`,
    area: 'working_memory',
    ageModes: ALL_MODES,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'CORSI_SPAN',
    gameName: 'Light Sequence',
    stem: reverse ? 'Tap flashed tiles in reverse order.' : 'Tap flashed tiles in exact order.',
    options: [],
    correctIndex: -1,
    openAnswer: expected.join(','),
    explanationSteps: [
      reverse
        ? `Play the flashing trail backward: ${expected.map((i) => `#${i + 1}`).join(' → ')}.`
        : `Exact sequence was: ${expected.map((i) => `#${i + 1}`).join(' → ')}.`,
    ],
    hints: [
      reverse
        ? `Start from the LAST glowing tile (#${expected[0] + 1}).`
        : `Start from the FIRST glowing tile (#${expected[0] + 1}).`,
    ],
    socraticNudge: 'Trace the path with your finger in the air.',
    takeaway: 'Chunk glowing tiles into a connected shape to remember longer trails.',
    generatorName: 'corsi_span',
    generatorSeed: seed,
    variantGroup: `vg_corsi_l${lvl}`,
    visualPayload: {
      kind: 'CorsiSpan',
      gridSize,
      sequence,
      reverse,
      stepMillis: Math.max(520, 760 - lvl * 40),
    },
    choiceReason: 'Sequential visuospatial working memory (Corsi Block)',
  };
}

/* -------------------------------------------------------------------------- */
/* 5. Spatial Addition (WAIS-5 Subtest — Overlap Cancel / Merge!)             */
/* -------------------------------------------------------------------------- */

export function generateSpatialAddition(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const gridSize = lvl >= 4 ? 4 : 3;
  const total = gridSize * gridSize;
  const allIdx = rng.shuffled(Array.from({ length: total }, (_, i) => i));

  // Guarantee 1 overlap cancellation so the WAIS-5 rule shines clearly!
  const overlapIdx = allIdx[0];
  const uniqueA = allIdx.slice(1, 2 + (lvl >= 3 ? 1 : 0));
  const uniqueB = allIdx.slice(3, 4 + (lvl >= 4 ? 1 : 0));

  const gridA = [
    { index: overlapIdx, color: 'blue' as const },
    ...uniqueA.map((idx, i) => ({ index: idx, color: (i % 2 === 0 ? 'blue' : 'amber') as 'blue' | 'amber' })),
  ];
  const gridB = [
    { index: overlapIdx, color: 'blue' as const },
    ...uniqueB.map((idx, i) => ({ index: idx, color: (i % 2 === 0 ? 'amber' : 'blue') as 'blue' | 'amber' })),
  ];

  // Cancel same-color overlaps; keep single dots
  const mapA = new Map(gridA.map((d) => [d.index, d.color]));
  const mapB = new Map(gridB.map((d) => [d.index, d.color]));
  const expected: number[] = [];
  for (let i = 0; i < total; i++) {
    const a = mapA.get(i);
    const b = mapB.get(i);
    if (a && b && a === b) continue; // canceled!
    if (a || b) expected.push(i);
  }
  expected.sort((x, y) => x - y);

  return {
    id: `gen_spadd_${lvl}_${seed}`,
    area: 'working_memory',
    ageModes: ALL_MODES,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'SPATIAL_ADDITION',
    gameName: 'Spatial Merge',
    stem: 'Merge both grids. Same overlaps cancel.',
    options: [],
    correctIndex: -1,
    openAnswer: expected.join(','),
    explanationSteps: [
      `Tile #${overlapIdx + 1} held Blue in both flashes, so it canceled out.`,
      `Keep all remaining ${expected.length} tiles.`,
    ],
    hints: [
      `Spot which tile appeared in BOTH flashes with the same color.`,
      `${expected.length} tiles remain after canceling.`,
    ],
    socraticNudge: 'Picture laying Glass B directly over Glass A.',
    takeaway: 'Visual superposition lets you cancel matching overlaps effortlessly.',
    generatorName: 'spatial_addition',
    generatorSeed: seed,
    variantGroup: `vg_spadd_l${lvl}`,
    visualPayload: {
      kind: 'SpatialAddition',
      gridSize,
      gridA,
      gridB,
      expectedIndices: expected,
      rule: 'cancel_same',
    },
    choiceReason: 'WAIS-5 visuospatial updating & interference filtering',
  };
}

/* -------------------------------------------------------------------------- */
/* 6. Flanker Arrows (Selective Attention & Conflict Resolution)              */
/* -------------------------------------------------------------------------- */

export function generateFlankerArrows(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const dirs: ('left' | 'right' | 'up' | 'down')[] = ['left', 'right', 'up', 'down'];
  const centerDir = rng.pick(dirs);
  const congruent = lvl <= 1 ? rng.nextIntBound(3) === 0 : rng.nextIntBound(5) === 0;
  const flankDir = congruent ? centerDir : rng.pick(dirs.filter((d) => d !== centerDir));
  const arrows: ('left' | 'right' | 'up' | 'down')[] = [
    flankDir,
    flankDir,
    centerDir,
    flankDir,
    flankDir,
  ];
  const labelMap = { left: 'Left ←', right: 'Right →', up: 'Up ↑', down: 'Down ↓' };
  const correctIndex = dirs.indexOf(centerDir);

  return {
    id: `gen_flanker_${lvl}_${seed}`,
    area: 'processing_speed',
    ageModes: ALL_MODES,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'FLANKER_ARROWS',
    gameName: 'Focus Arrows',
    stem: 'Which way does the center arrow point?',
    options: dirs.map((d) => labelMap[d]),
    correctIndex,
    explanationSteps: [
      `Ignore the 4 outer arrows pointing ${labelMap[flankDir]}.`,
      `The center arrow points ${labelMap[centerDir]}.`,
    ],
    hints: [
      'Lock your eyes strictly on the middle slot (#3).',
      `Not ${labelMap[flankDir]}!`,
    ],
    socraticNudge: 'Tune out the crowd and read only the middle arrow.',
    takeaway: 'Selective focus beats reflexive crowd-following.',
    generatorName: 'flanker_arrows',
    generatorSeed: seed,
    variantGroup: `vg_flanker_${congruent ? 'cong' : 'incong'}`,
    visualPayload: {
      kind: 'FlankerArrows',
      arrows,
      centerDir,
      congruent,
    },
    choiceReason: 'Eriksen Flanker selective attention & conflict control',
  };
}

/* -------------------------------------------------------------------------- */
/* 7. Go / No-Go Impulse Reflex Micro-Burst                                   */
/* -------------------------------------------------------------------------- */

export function generateGoNoGo(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const count = lvl <= 2 ? 5 : 6;
  const trials = Array.from({ length: count }, (_, idx) => {
    const isGo = idx === 0 ? true : idx === count - 1 ? false : rng.nextIntBound(10) < 6;
    return isGo
      ? { shape: 'circle' as const, colorHex: '#0D9488', isGo: true, label: 'GO' }
      : { shape: 'square' as const, colorHex: '#E11D48', isGo: false, label: 'STOP' };
  });
  const goCount = trials.filter((t) => t.isGo).length;

  return {
    id: `gen_gonogo_${lvl}_${seed}`,
    area: 'processing_speed',
    ageModes: ALL_MODES,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'GO_NOGO',
    gameName: 'Go / No-Go',
    stem: 'Tap teal circles only. Skip crimson squares.',
    options: [],
    correctIndex: -1,
    openAnswer: `${goCount}/0`,
    explanationSteps: [
      `There were ${goCount} GO circles and ${count - goCount} STOP squares.`,
      `Tap fast on GO signals and stay completely still on STOP signals.`,
    ],
    hints: ['Teal circle = Tap! Crimson square = Freeze!'],
    socraticNudge: 'Wait for the solid teal circle before tapping.',
    takeaway: 'Impulse control trains your brain to pause before reacting.',
    generatorName: 'go_nogo',
    generatorSeed: seed,
    variantGroup: `vg_gonogo_l${lvl}`,
    visualPayload: {
      kind: 'GoNoGo',
      trials,
      stepMillis: Math.max(760, 1050 - lvl * 55),
    },
    choiceReason: 'Response inhibition & sustained attention',
  };
}

/* -------------------------------------------------------------------------- */
/* 8. Tower of London Planning (BFS Shortest-Path Verified!)                  */
/* -------------------------------------------------------------------------- */

function solveTowerOfLondonBfs(
  startPegs: string[][],
  goalPegs: string[][],
  capacities: [number, number, number]
): number {
  const serialize = (pegs: string[][]) => pegs.map((p) => p.join('')).join('|');
  const startKey = serialize(startPegs);
  const goalKey = serialize(goalPegs);
  if (startKey === goalKey) return 0;

  const visited = new Set<string>([startKey]);
  const queue: { pegs: string[][]; dist: number }[] = [{ pegs: startPegs, dist: 0 }];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.dist >= 8) continue;
    for (let from = 0; from < 3; from++) {
      if (cur.pegs[from].length === 0) continue;
      for (let to = 0; to < 3; to++) {
        if (from === to) continue;
        if (cur.pegs[to].length >= capacities[to]) continue;
        const next = cur.pegs.map((p) => [...p]);
        next[to].push(next[from].pop()!);
        const k = serialize(next);
        if (k === goalKey) return cur.dist + 1;
        if (!visited.has(k)) {
          visited.add(k);
          queue.push({ pegs: next, dist: cur.dist + 1 });
        }
      }
    }
  }
  return 4;
}

export function generateTowerOfLondon(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const capacities: [number, number, number] = [3, 2, 1];
  const presets: { start: string[][]; goal: string[][] }[] = [
    { start: [['R', 'G'], ['B'], []], goal: [['G'], ['B', 'R'], []] },
    { start: [['R', 'G'], ['B'], []], goal: [['R'], ['G'], ['B']] },
    { start: [['B', 'R'], ['G'], []], goal: [['R', 'B', 'G'], [], []] },
    { start: [['G', 'B'], ['R'], []], goal: [['B', 'G'], [], ['R']] },
    { start: [['R', 'B', 'G'], [], []], goal: [['G', 'R'], ['B'], []] },
    { start: [['B', 'G', 'R'], [], []], goal: [['R'], ['G', 'B'], []] },
  ];
  const rawChosen = rng.pick(lvl <= 2 ? presets.slice(0, 3) : presets.slice(2));
  const colorPerm = rng.shuffled(['R', 'G', 'B']);
  const colorMap: Record<string, string> = {
    R: colorPerm[0],
    G: colorPerm[1],
    B: colorPerm[2],
  };
  const remapPegs = (pegs: string[][]): string[][] => pegs.map((p) => p.map((c) => colorMap[c] ?? c));
  const chosen = { start: remapPegs(rawChosen.start), goal: remapPegs(rawChosen.goal) };
  const minMoves = solveTowerOfLondonBfs(chosen.start, chosen.goal, capacities);

  return {
    id: `gen_tol_${lvl}_${seed}`,
    area: 'logic',
    ageModes: ALL_MODES,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'TOWER_OF_LONDON',
    gameName: 'Peg Planner',
    stem: 'Match the goal peg layout below.',
    options: [],
    correctIndex: -1,
    openAnswer: `${minMoves}`,
    explanationSteps: [
      `Plan ahead so tall pegs free buried spheres cleanly.`,
      `Shortest solution takes ${minMoves} moves.`,
    ],
    hints: [
      `Optimal plan needs only ${minMoves} moves.`,
      'Use the right peg (height 1) as a temporary parking spot.',
    ],
    socraticNudge: 'Picture the final bottom ball first before moving.',
    takeaway: 'Forward planning avoids wasted moves by freeing bottom items early.',
    generatorName: 'tower_of_london',
    generatorSeed: seed,
    variantGroup: `vg_tol_l${lvl}`,
    visualPayload: {
      kind: 'TowerOfLondon',
      capacities,
      startPegs: chosen.start,
      goalPegs: chosen.goal,
      minMoves,
    },
    choiceReason: 'Executive planning & multi-step lookahead',
  };
}

/* -------------------------------------------------------------------------- */
/* 9. Trail Making (Part B: 1 → A → 2 → B → 3 → C)                            */
/* -------------------------------------------------------------------------- */

export function generateTrailMaking(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const pairs = lvl <= 2 ? 3 : 4; // 6 nodes (1..3, A..C) or 8 nodes (1..4, A..D)
  const expectedOrder: string[] = [];
  for (let i = 1; i <= pairs; i++) {
    expectedOrder.push(String(i));
    expectedOrder.push(String.fromCharCode(64 + i));
  }

  // Spread nodes cleanly across preset non-overlapping coordinates so mobile taps never collide
  const anchorSlots: [number, number][] = [
    [18, 22], [50, 16], [82, 24],
    [22, 50], [52, 48], [80, 52],
    [20, 78], [50, 82], [80, 76],
  ];
  const chosenCoords = rng.shuffled(anchorSlots).slice(0, expectedOrder.length);
  const nodes = expectedOrder.map((label, idx) => ({
    id: label,
    label,
    x: chosenCoords[idx][0],
    y: chosenCoords[idx][1],
  }));

  return {
    id: `gen_trail_${lvl}_${seed}`,
    area: 'processing_speed',
    ageModes: ALL_MODES,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'TRAIL_MAKING',
    gameName: 'Trail Connect',
    stem: 'Connect alternating: 1→A→2→B...',
    options: [],
    correctIndex: -1,
    openAnswer: expectedOrder.join(','),
    explanationSteps: [`Follow alternating order: ${expectedOrder.join(' → ')}.`],
    hints: [`Next target after each number is its matching letter (1→A→2→B).`],
    socraticNudge: 'Switch back and forth: number, letter, number, letter.',
    takeaway: 'Alternating set-shifting strengthens mental flexibility and focus.',
    generatorName: 'trail_making',
    generatorSeed: seed,
    variantGroup: `vg_trail_l${lvl}`,
    visualPayload: {
      kind: 'TrailMaking',
      nodes,
      expectedOrder,
    },
    choiceReason: 'Trail Making Test Part B — visual scanning & task switching',
  };
}

/* -------------------------------------------------------------------------- */
/* 10. Visual N-Back Updating Working Memory                                  */
/* -------------------------------------------------------------------------- */

export function generateVisualNBack(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const nBack: 1 | 2 = lvl >= 3 ? 2 : 1;
  const gridSize = 3;
  const len = nBack === 2 ? 5 : 4;
  const isMatch = rng.nextIntBound(2) === 0;

  const frames: number[] = [];
  for (let i = 0; i < len - 1; i++) {
    frames.push(rng.nextIntBound(gridSize * gridSize));
  }
  const refTile = frames[len - 1 - nBack];
  if (isMatch) {
    frames.push(refTile);
  } else {
    const others = Array.from({ length: 9 }, (_, i) => i).filter((x) => x !== refTile);
    frames.push(rng.pick(others));
  }

  return {
    id: `gen_nback_${lvl}_${seed}`,
    area: 'working_memory',
    ageModes: ALL_MODES,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'VISUAL_NBACK',
    gameName: 'N-Back Flash',
    stem: nBack === 2 ? 'Does final tile match 2 steps back?' : 'Does final tile match previous?',
    options: ['Match (=)', 'Different (≠)'],
    correctIndex: isMatch ? 0 : 1,
    explanationSteps: [
      `Final tile landed on #${frames[frames.length - 1] + 1}.`,
      `${nBack} step${nBack === 2 ? 's' : ''} earlier it was #${refTile + 1} (${isMatch ? 'MATCH' : 'DIFFERENT'}).`,
    ],
    hints: [`Compare only the last flash to ${nBack} flash${nBack === 2 ? 'es' : ''} before it.`],
    socraticNudge: `Count backward ${nBack} step${nBack === 2 ? 's' : ''} as the light jumps.`,
    takeaway: 'Updating memory keeps a rolling buffer of recent positions.',
    generatorName: 'visual_nback',
    generatorSeed: seed,
    variantGroup: `vg_nback_${nBack}`,
    visualPayload: {
      kind: 'VisualNBack',
      gridSize,
      nBack,
      frames,
      isMatch,
      stepMillis: 680,
    },
    choiceReason: 'Working memory updating & fluid intelligence link',
  };
}

/* -------------------------------------------------------------------------- */
/* 11. Water Level Tilt Physics (Piaget / Mensa Spatial Physics!)             */
/* -------------------------------------------------------------------------- */

export function generateWaterLevel(
  seed: number,
  level: number,
  language: AppLanguage = 'en',
  optionCount: 3 | 4 | 5 = 4
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const tilts = lvl <= 2 ? [-28, 28, -35, 35] : [-42, -32, 32, 42, -50, 50];
  const tiltDeg = rng.pick(tilts);

  // True physical waterline is always HORIZONTAL in world space -> -tiltDeg relative to jar!
  const trueAngle = -tiltDeg;
  const wrongAngles = [0, tiltDeg, -trueAngle / 2, Math.round(trueAngle * 1.45), 90].filter(
    (a) => Math.abs(a - trueAngle) >= 12
  );
  const uniq = [trueAngle, ...Array.from(new Set(wrongAngles))].slice(0, optionCount);
  const shuffled = rng.shuffled(uniq);
  const correctIndex = shuffled.indexOf(trueAngle);

  return {
    id: `gen_water_${lvl}_${seed}`,
    area: 'visual_spatial',
    ageModes: ALL_MODES,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'WATER_LEVEL',
    gameName: 'Water Physics',
    stem: 'Which jar shows the true water level?',
    options: shuffled.map((_, i) => `Jar ${String.fromCharCode(65 + i)}`),
    correctIndex,
    explanationSteps: [
      `Gravity always pulls calm water flat with the ground horizon.`,
      `Only Jar ${String.fromCharCode(65 + correctIndex)} stays perfectly horizontal.`,
    ],
    hints: ['Compare the water surface to the bottom edge of your screen.'],
    socraticNudge: 'Ignore the tilted glass walls — trust gravity.',
    takeaway: 'Calm liquid always stays level with the horizon, never the bottle.',
    generatorName: 'water_level',
    generatorSeed: seed,
    variantGroup: `vg_water_l${lvl}`,
    visualPayload: {
      kind: 'WaterLevel',
      tiltDeg,
      optionAnglesDeg: shuffled,
      fillPct: 48,
    },
    choiceReason: 'Real-world spatial physics & horizon invariance',
  };
}

export function generateExtraIqPuzzleByKind(
  kind: ExtraIqKind,
  seed: number,
  level: number,
  language: AppLanguage = 'en',
  optionCount: 3 | 4 | 5 = 4
): QuestionItem {
  switch (kind) {
    case 'paper_fold':
      return generatePaperFold(seed, level, language, optionCount);
    case 'gear_train':
      return generateGearTrain(seed, level, language, optionCount);
    case 'switch_code':
      return generateSwitchCode(seed, level, language, optionCount);
    case 'corsi_span':
      return generateCorsiSpan(seed, level, language);
    case 'spatial_addition':
      return generateSpatialAddition(seed, level, language);
    case 'flanker_arrows':
      return generateFlankerArrows(seed, level, language);
    case 'go_nogo':
      return generateGoNoGo(seed, level, language);
    case 'tower_of_london':
      return generateTowerOfLondon(seed, level, language);
    case 'trail_making':
      return generateTrailMaking(seed, level, language);
    case 'visual_nback':
      return generateVisualNBack(seed, level, language);
    case 'water_level':
      return generateWaterLevel(seed, level, language, optionCount);
  }
}

export function getAreaForExtraIqKind(kind: ExtraIqKind): CognitiveAreaId {
  switch (kind) {
    case 'corsi_span':
    case 'spatial_addition':
    case 'visual_nback':
      return 'working_memory';
    case 'flanker_arrows':
    case 'go_nogo':
    case 'trail_making':
      return 'processing_speed';
    case 'switch_code':
    case 'tower_of_london':
      return 'logic';
    default:
      return 'visual_spatial';
  }
}
