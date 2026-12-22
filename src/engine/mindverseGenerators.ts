import { AgeModeId, CognitiveAreaId, QuestionItem } from '../types/knowiq';

class SeededRng {
  private s: number;
  constructor(seed: number) {
    this.s = (seed >>> 0) || 0x9e3779b9;
  }
  next(): number {
    this.s = (this.s * 1664525 + 1013904223) >>> 0;
    return this.s / 0xffffffff;
  }
  int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1));
  }
  pick<T>(arr: readonly T[]): T {
    return arr[Math.floor(this.next() * arr.length)];
  }
  shuffle<T>(arr: readonly T[]): T[] {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
}

const ALL_AGES: AgeModeId[] = ['tiny', 'little', 'explorer', 'teen', 'adult', 'classic', 'comfort', 'unknown'];

interface ColorSpec {
  name: string;
  hex: string;
  cue: string;
}

const STROOP_COLORS: readonly ColorSpec[] = [
  { name: 'Crimson', hex: '#DC2626', cue: '●' },
  { name: 'Cobalt', hex: '#2563EB', cue: '■' },
  { name: 'Emerald', hex: '#059669', cue: '▲' },
  { name: 'Amber', hex: '#D97706', cue: '◆' },
  { name: 'Violet', hex: '#7C3AED', cue: '★' },
];

const SHAPES: readonly ('circle' | 'square' | 'triangle' | 'diamond')[] = [
  'circle',
  'square',
  'triangle',
  'diamond',
];

const SHAPE_LABELS: Record<'circle' | 'square' | 'triangle' | 'diamond', string> = {
  circle: 'Circle',
  square: 'Square',
  triangle: 'Triangle',
  diamond: 'Diamond',
};

/**
 * WCST-inspired Rule Switch / Category Switching / Pattern Portal generator.
 * Tests cognitive flexibility by explicitly signaling an active rule (and rule-shift)
 * while showing a multi-attribute geometric stimulus card (shape, color, count).
 */
export function generateRuleSwitchQuestion(
  difficulty: number,
  seed: number,
  area: CognitiveAreaId = 'creativity',
  gameName = 'Rule Switch Challenge'
): QuestionItem {
  const rng = new SeededRng(seed);
  const axes: ('shape' | 'color' | 'count')[] = ['shape', 'color', 'count'];
  const activeAxis = rng.pick(axes);
  const prevAxis = rng.pick(axes.filter((a) => a !== activeAxis));
  const ruleShifted = difficulty >= 2 || rng.next() > 0.35;

  const stimShape = rng.pick(SHAPES);
  const colorChoices = rng.shuffle(STROOP_COLORS).slice(0, 4);
  const stimColor = rng.pick(colorChoices);
  const stimCount = rng.int(1, 4);

  const axisLabel = (ax: 'shape' | 'color' | 'count') =>
    ax === 'shape' ? 'Sort by SHAPE' : ax === 'color' ? 'Sort by COLOR' : 'Sort by COUNT';

  let bins: { label: string; sublabel?: string; accentHex?: string }[] = [];
  let correctBinIndex = 0;

  if (activeAxis === 'shape') {
    const orderedShapes = rng.shuffle(SHAPES);
    bins = orderedShapes.map((sh) => ({
      label: SHAPE_LABELS[sh],
      sublabel: 'Match shape only',
    }));
    correctBinIndex = orderedShapes.indexOf(stimShape);
  } else if (activeAxis === 'color') {
    bins = colorChoices.map((c) => ({
      label: c.name,
      sublabel: 'Match color only',
      accentHex: c.hex,
    }));
    correctBinIndex = colorChoices.findIndex((c) => c.name === stimColor.name);
  } else {
    const counts = [1, 2, 3, 4];
    bins = counts.map((n) => ({
      label: `${n} ${n === 1 ? 'Item' : 'Items'}`,
      sublabel: 'Match count only',
    }));
    correctBinIndex = counts.indexOf(stimCount);
  }

  const activeRuleLabel = axisLabel(activeAxis);
  const previousRuleLabel = ruleShifted ? axisLabel(prevAxis) : undefined;
  const stem = ruleShifted
    ? `Rule shifted from ${previousRuleLabel} to ${activeRuleLabel}. Sort this card into the right bin.`
    : `Follow the active rule (${activeRuleLabel}) and sort this card cleanly.`;

  return {
    id: `rule_switch_${seed}_${difficulty}`,
    area,
    ageModes: ALL_AGES,
    difficultyLevel: Math.max(1, Math.min(5, difficulty)),
    itemRating: 880 + difficulty * 95,
    language: 'en',
    type: 'RULE_SWITCH',
    gameName,
    stem,
    options: bins.map((b) => b.label),
    correctIndex: correctBinIndex,
    explanationSteps: [
      `Active rule: ${activeRuleLabel}. Ignore the other two card attributes.`,
      `The card shows ${stimCount} ${stimColor.name.toLowerCase()} ${SHAPE_LABELS[stimShape].toLowerCase()}${stimCount > 1 ? 's' : ''}.`,
      `Therefore it belongs in the "${bins[correctBinIndex].label}" bin.`,
    ],
    hints: [
      `Focus strictly on ${activeAxis.toUpperCase()} — ignore the other visual traits.`,
      `Check the card's ${activeAxis}: ${
        activeAxis === 'shape'
          ? SHAPE_LABELS[stimShape]
          : activeAxis === 'color'
            ? stimColor.name
            : `${stimCount}`
      }.`,
    ],
    generatorName: 'generateRuleSwitchQuestion',
    generatorSeed: seed,
    variantGroup: `rule_switch_${activeAxis}`,
    visualPayload: {
      kind: 'RuleSwitch',
      activeRuleLabel,
      ruleAxis: activeAxis,
      ruleShifted,
      previousRuleLabel,
      stimulus: {
        shape: stimShape,
        colorName: stimColor.name,
        colorHex: stimColor.hex,
        count: stimCount,
      },
      bins,
      correctBinIndex,
    },
    choiceReason: `Trains cognitive set-shifting and selective inhibition under changing sorting criteria.`,
  };
}

/**
 * Stroop Color Identification & Rapid Number Comparison Sprint generator.
 * Tests processing speed, executive inhibition, and crisp mental comparison.
 */
export function generateStroopSprintQuestion(
  difficulty: number,
  seed: number,
  area: CognitiveAreaId = 'processing_speed',
  gameName = 'Color Identification',
  forceVariant?: 'color_conflict' | 'number_duel'
): QuestionItem {
  const rng = new SeededRng(seed);
  const variant =
    forceVariant ??
    (area === 'quantitative' || gameName.toLowerCase().includes('math') || gameName.toLowerCase().includes('number')
      ? 'number_duel'
      : rng.next() > 0.42
        ? 'color_conflict'
        : 'number_duel');

  if (variant === 'color_conflict') {
    const pool = rng.shuffle(STROOP_COLORS).slice(0, 4);
    const inkColor = pool[0];
    const wordColor = pool[1]; // Deliberate Stroop conflict (word != ink)
    const shuffledChoices = rng.shuffle(pool);
    const correctChoiceIndex = shuffledChoices.findIndex((c) => c.name === inkColor.name);

    return {
      id: `stroop_color_${seed}_${difficulty}`,
      area,
      ageModes: ALL_AGES,
      difficultyLevel: Math.max(1, Math.min(5, difficulty)),
      itemRating: 860 + difficulty * 90,
      language: 'en',
      type: 'STROOP_SPRINT',
      gameName,
      stem: `Tap the INK COLOR of the word below — ignore what the text spells.`,
      options: shuffledChoices.map((c) => c.name),
      correctIndex: correctChoiceIndex,
      explanationSteps: [
        `The text spells "${wordColor.name.toUpperCase()}", which is a distractor.`,
        `Its actual ink color is ${inkColor.name}.`,
      ],
      hints: [
        `Do not read the word aloud — look only at the color of the letters.`,
        `Match the letter color swatch to its name below.`,
      ],
      generatorName: 'generateStroopSprintQuestion',
      generatorSeed: seed,
      variantGroup: 'stroop_color_conflict',
      visualPayload: {
        kind: 'StroopSprint',
        variant: 'color_conflict',
        instruction: 'Tap the INK COLOR (ignore the word)',
        promptWord: wordColor.name.toUpperCase(),
        inkColorName: inkColor.name,
        inkColorHex: inkColor.hex,
        choices: shuffledChoices.map((c) => ({
          label: c.name,
          swatchHex: c.hex,
          symbolCue: c.cue,
        })),
        correctChoiceIndex,
      },
      choiceReason: 'Trains selective attention, interference control, and clean processing speed.',
    };
  }

  // Rapid Number Comparison Duel
  const scale = Math.max(1, Math.min(5, difficulty));
  const a1 = rng.int(12 * scale, 28 * scale);
  const a2 = rng.int(5 * scale, 16 * scale);
  const useSub = scale >= 3 && rng.next() > 0.5;
  const leftVal = useSub ? a1 + a2 : a1 + a2;
  const leftExpr = useSub ? `${a1 + a2 + 9} − 9` : `${a1} + ${a2}`;

  let delta = rng.pick([-7, -5, -3, -2, 2, 3, 5, 7]);
  if (scale >= 4) delta = rng.pick([-3, -2, -1, 1, 2, 3]);
  const rightVal = Math.max(4, leftVal + delta);
  const b1 = Math.max(2, Math.floor(rightVal * 0.55));
  const b2 = rightVal - b1;
  const rightExpr = scale >= 2 ? `${b1} + ${b2}` : `${rightVal}`;

  const askGreater = rng.next() > 0.3;
  const leftWins = askGreater ? leftVal > rightVal : leftVal < rightVal;
  const correctChoiceIndex = leftWins ? 0 : 1;

  const duelChoices = [
    { label: leftExpr, symbolCue: 'Left' },
    { label: rightExpr, symbolCue: 'Right' },
  ];

  return {
    id: `stroop_duel_${seed}_${difficulty}`,
    area,
    ageModes: ALL_AGES,
    difficultyLevel: scale,
    itemRating: 870 + scale * 92,
    language: 'en',
    type: 'STROOP_SPRINT',
    gameName: gameName === 'Color Identification' ? 'Number Comparison' : gameName,
    stem: askGreater
      ? `Which expression has the GREATER total value?`
      : `Which expression has the SMALLER total value?`,
    options: duelChoices.map((c) => c.label),
    correctIndex: correctChoiceIndex,
    explanationSteps: [
      `Left side: ${leftExpr} = ${leftVal}.`,
      `Right side: ${rightExpr} = ${rightVal}.`,
      `${leftWins ? leftExpr : rightExpr} is ${askGreater ? 'greater' : 'smaller'}.`,
    ],
    hints: [
      `Estimate the tens place first before adding the ones.`,
      `Left equals ${leftVal}; compare it against the right side.`,
    ],
    generatorName: 'generateStroopSprintQuestion',
    generatorSeed: seed,
    variantGroup: 'stroop_number_duel',
    visualPayload: {
      kind: 'StroopSprint',
      variant: 'number_duel',
      instruction: askGreater ? 'Tap the GREATER value' : 'Tap the SMALLER value',
      duelLeft: leftExpr,
      duelRight: rightExpr,
      choices: duelChoices,
      correctChoiceIndex,
    },
    choiceReason: 'Builds rapid numerical estimation and crisp comparative processing speed.',
  };
}

interface SentenceBankEntry {
  context: string;
  modeLabel: string;
  expected: string[];
  area: CognitiveAreaId;
  gameName: string;
}

const SENTENCE_BANK: readonly SentenceBankEntry[] = [
  {
    context: 'Rebuild the clear rule about scientific observation:',
    modeLabel: 'Sentence Reconstruction',
    expected: ['Careful', 'evidence', 'always', 'outweighs', 'hasty', 'guesses'],
    area: 'verbal',
    gameName: 'Sentence Reconstruction',
  },
  {
    context: 'Assemble the sentence describing focused reading:',
    modeLabel: 'Sentence Reconstruction',
    expected: ['Context', 'clues', 'reveal', 'unfamiliar', 'word', 'meanings'],
    area: 'verbal',
    gameName: 'Sentence Reconstruction',
  },
  {
    context: 'Arrange the detective steps from first clue to final verdict:',
    modeLabel: 'Decision Tree Quest',
    expected: ['Gather clues', 'Spot pattern', 'Test theory', 'Eliminate doubt', 'Confirm verdict'],
    area: 'logic',
    gameName: 'Decision Tree Quest',
  },
  {
    context: 'Order the evidence from strongest proof to weakest rumor:',
    modeLabel: 'Evidence Ranking',
    expected: ['Direct measurement', 'Verified record', 'Eyewitness note', 'Secondhand rumor'],
    area: 'logic',
    gameName: 'Evidence Ranking',
  },
  {
    context: 'Build the best engineering plan to repair a stalled bridge sensor:',
    modeLabel: 'Strategy Simulator',
    expected: ['Isolate power', 'Inspect cable', 'Swap module', 'Run safety test'],
    area: 'creativity',
    gameName: 'Strategy Simulator',
  },
  {
    context: 'Teach the robot the exact morning greenhouse routine:',
    modeLabel: 'Teach the Robot',
    expected: ['Check moisture', 'Open vents', 'Water roots', 'Log reading'],
    area: 'crystallized',
    gameName: 'Teach the Robot',
  },
  {
    context: 'Connect the word chain from spark to discovery:',
    modeLabel: 'Word Association Chain',
    expected: ['Curiosity', 'Question', 'Experiment', 'Insight', 'Breakthrough'],
    area: 'verbal',
    gameName: 'Word Association Chain',
  },
  {
    context: 'Rebuild the true timeline of how planets form:',
    modeLabel: 'Story Recall',
    expected: ['Gas cloud', 'Spinning disk', 'Rocky core', 'Full orbit'],
    area: 'long_term',
    gameName: 'Story Recall',
  },
];

const REVERSE_MEMORY_POOLS: readonly string[][] = [
  ['Anchor', 'Beacon', 'Compass', 'Lantern'],
  ['Quartz', 'Amber', 'Cobalt', 'Opal', 'Jade'],
  ['Falcon', 'Otter', 'Lynx', 'Heron'],
  ['38', '14', '72', '59'],
  ['Cinder', 'Breeze', 'Tide', 'Summit', 'Grove'],
  ['Delta', 'Sigma', 'Omega', 'Theta'],
];

/**
 * Interactive Tap-to-Assemble Sentence Reconstruction, Decision Chain, & Reverse Working Memory generator.
 * Separates motor taps from cognitive errors with 1-tap single-token undo.
 */
export function generateSentenceBuildQuestion(
  difficulty: number,
  seed: number,
  area: CognitiveAreaId = 'verbal',
  gameName?: string
): QuestionItem {
  const rng = new SeededRng(seed);
  const isReverseMode =
    area === 'working_memory' ||
    area === 'short_term' ||
    (gameName && gameName.toLowerCase().includes('reverse'));

  if (isReverseMode) {
    const basePool = rng.pick(REVERSE_MEMORY_POOLS);
    const len = Math.min(basePool.length, difficulty >= 4 ? 5 : difficulty >= 2 ? 4 : 3);
    const forward = basePool.slice(0, len);
    const expectedTokens = [...forward].reverse();
    let scrambled = rng.shuffle(forward);
    if (scrambled.join('|') === expectedTokens.join('|')) {
      scrambled = [...forward];
    }

    return {
      id: `sentence_rev_${seed}_${difficulty}`,
      area: 'working_memory',
      ageModes: ALL_AGES,
      difficultyLevel: Math.max(1, Math.min(5, difficulty)),
      itemRating: 890 + difficulty * 95,
      language: 'en',
      type: 'SENTENCE_BUILD',
      gameName: gameName ?? 'Reverse Memory',
      stem: `Read this sequence: ${forward.join(' → ')}. Now assemble it in REVERSE order.`,
      options: [expectedTokens.join(' → ')],
      correctIndex: 0,
      explanationSteps: [
        `Original sequence: ${forward.join(' → ')}.`,
        `Start from the last item (${forward[forward.length - 1]}) and work backwards: ${expectedTokens.join(' → ')}.`,
      ],
      hints: [
        `The first token you tap should be "${expectedTokens[0]}".`,
        `The second token in reverse order is "${expectedTokens[1]}".`,
      ],
      generatorName: 'generateSentenceBuildQuestion',
      generatorSeed: seed,
      variantGroup: 'reverse_memory_build',
      visualPayload: {
        kind: 'SentenceBuild',
        modeLabel: 'Reverse Memory',
        promptContext: `Original order: ${forward.join(' → ')}`,
        tokens: scrambled,
        expectedTokens,
        isReverseRecall: true,
      },
      choiceReason: 'Strengthens active working-memory manipulation by inverting ordered items.',
    };
  }

  const preferred = SENTENCE_BANK.filter((e) => e.area === area);
  const entry = preferred.length > 0 ? rng.pick(preferred) : rng.pick(SENTENCE_BANK);
  let scrambled = rng.shuffle(entry.expected);
  if (scrambled.join('|') === entry.expected.join('|') && scrambled.length > 1) {
    [scrambled[0], scrambled[1]] = [scrambled[1], scrambled[0]];
  }

  return {
    id: `sentence_build_${seed}_${difficulty}`,
    area: entry.area,
    ageModes: ALL_AGES,
    difficultyLevel: Math.max(1, Math.min(5, difficulty)),
    itemRating: 870 + difficulty * 90,
    language: 'en',
    type: 'SENTENCE_BUILD',
    gameName: gameName ?? entry.gameName,
    stem: entry.context,
    options: [entry.expected.join(' ')],
    correctIndex: 0,
    explanationSteps: [
      `Read the assembled order aloud to verify logical flow.`,
      `Correct sequence: ${entry.expected.join(' → ')}.`,
    ],
    hints: [
      `Start with "${entry.expected[0]}".`,
      `End with "${entry.expected[entry.expected.length - 1]}".`,
    ],
    generatorName: 'generateSentenceBuildQuestion',
    generatorSeed: seed,
    variantGroup: `sentence_build_${entry.area}`,
    visualPayload: {
      kind: 'SentenceBuild',
      modeLabel: entry.modeLabel,
      promptContext: entry.context,
      tokens: scrambled,
      expectedTokens: entry.expected,
      isReverseRecall: false,
    },
    choiceReason: 'Trains verbal synthesis, logical sequencing, and structured problem planning.',
  };
}
