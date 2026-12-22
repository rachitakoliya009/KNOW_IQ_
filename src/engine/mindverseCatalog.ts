import { CognitiveAreaId } from '../types/knowiq';

export type MindverseEngineKind =
  | 'logic_deduction'
  | 'group_sort'
  | 'rule_switch'
  | 'stroop_sprint'
  | 'sentence_build'
  | 'balance_scale'
  | 'path_trace'
  | 'object_block'
  | 'object_top_view'
  | 'object_memory_shelf'
  | 'pattern_matrix'
  | 'rotation_choice'
  | 'memory_grid'
  | 'order_sequence'
  | 'symbol_search'
  | 'pairs_match'
  | 'mcq_challenge';

export interface MindverseGameSpec {
  id: string;
  name: string;
  tagline: string;
  engine: MindverseEngineKind;
  area: CognitiveAreaId;
}

export interface MindverseLevelSpec {
  level: 1 | 2 | 3 | 4 | 5;
  title: string;
  minPct: number;
  unlockNote: string;
}

export interface MindverseWorldMeta {
  worldId: string;
  number: number;
  parameterName: string;
  gameIdentity: string;
  environmentName: string;
  environmentTagline: string;
  accentHex: string;
  levels: [
    MindverseLevelSpec,
    MindverseLevelSpec,
    MindverseLevelSpec,
    MindverseLevelSpec,
    MindverseLevelSpec,
  ];
  games: [
    MindverseGameSpec,
    MindverseGameSpec,
    MindverseGameSpec,
    MindverseGameSpec,
    MindverseGameSpec,
    MindverseGameSpec,
    MindverseGameSpec,
    MindverseGameSpec,
  ];
}

export const MINDVERSE_WORLDS: MindverseWorldMeta[] = [
  {
    worldId: 'C01',
    number: 1,
    parameterName: 'Logical Reasoning',
    gameIdentity: 'The Logic Detective',
    environmentName: 'Detective City',
    environmentTagline: 'Uncover clues, test statements, and solve crisp deduction cases.',
    accentHex: '#2563EB',
    levels: [
      { level: 1, title: 'Beginner Detective', minPct: 0, unlockNote: 'First clue cases' },
      { level: 2, title: 'Junior Investigator', minPct: 18, unlockNote: 'Multi-clue deduction' },
      { level: 3, title: 'Case Specialist', minPct: 42, unlockNote: 'Contradiction & escape cases' },
      { level: 4, title: 'Master Detective', minPct: 70, unlockNote: 'Complex decision chains' },
      { level: 5, title: 'Logic Champion', minPct: 92, unlockNote: 'Grand Logic Boss mastery' },
    ],
    games: [
      { id: 'c01_g1', name: 'Mystery Investigation', tagline: 'Eliminate suspects with crisp clues', engine: 'logic_deduction', area: 'logic' },
      { id: 'c01_g2', name: 'Logic Escape Room', tagline: 'Unlock each door by proving the rule', engine: 'path_trace', area: 'logic' },
      { id: 'c01_g3', name: 'Truth or Lie Challenge', tagline: 'Spot which statements hold true together', engine: 'mcq_challenge', area: 'logic' },
      { id: 'c01_g4', name: 'Decision Tree Quest', tagline: 'Build the valid chain of logical steps', engine: 'sentence_build', area: 'logic' },
      { id: 'c01_g5', name: 'Contradiction Hunter', tagline: 'Catch the single claim that breaks the facts', engine: 'group_sort', area: 'logic' },
      { id: 'c01_g6', name: 'Logic Boss Battle', tagline: 'Defeat layered multi-clue trials', engine: 'logic_deduction', area: 'logic' },
      { id: 'c01_g7', name: 'Missing Evidence', tagline: 'Identify the missing premise to seal the case', engine: 'mcq_challenge', area: 'logic' },
      { id: 'c01_g8', name: 'Daily Logic Mystery', tagline: 'Fresh deduction puzzle calibrated daily', engine: 'pairs_match', area: 'logic' },
    ],
  },
  {
    worldId: 'C02',
    number: 2,
    parameterName: 'Analytical Thinking',
    gameIdentity: 'The Master Analyst',
    environmentName: 'Research Laboratory',
    environmentTagline: 'Break down evidence, rank causes, and decode structured systems.',
    accentHex: '#059669',
    levels: [
      { level: 1, title: 'Lab Apprentice', minPct: 0, unlockNote: 'Basic data sorting' },
      { level: 2, title: 'Field Analyst', minPct: 18, unlockNote: 'Root-cause signals' },
      { level: 3, title: 'Systems Investigator', minPct: 42, unlockNote: 'Multi-variable lab tests' },
      { level: 4, title: 'Lead Researcher', minPct: 70, unlockNote: 'Decision simulations' },
      { level: 5, title: 'Master Analyst', minPct: 92, unlockNote: 'Analysis Tournament crown' },
    ],
    games: [
      { id: 'c02_g1', name: 'Data Detective', tagline: 'Extract the decisive signal from clean data', engine: 'group_sort', area: 'fluid' },
      { id: 'c02_g2', name: 'Find the Root Cause', tagline: 'Trace symptoms back to the real cause', engine: 'logic_deduction', area: 'logic' },
      { id: 'c02_g3', name: 'Information Sorting', tagline: 'Classify mixed evidence by active criteria', engine: 'rule_switch', area: 'fluid' },
      { id: 'c02_g4', name: 'Pattern Breakdown', tagline: 'Decompose complex grids into clear rules', engine: 'pattern_matrix', area: 'fluid' },
      { id: 'c02_g5', name: 'Evidence Ranking', tagline: 'Order facts from strongest to weakest proof', engine: 'sentence_build', area: 'logic' },
      { id: 'c02_g6', name: "The Analyst's Lab", tagline: 'Balance interacting variables accurately', engine: 'balance_scale', area: 'quantitative' },
      { id: 'c02_g7', name: 'Decision Simulator', tagline: 'Weigh trade-offs to pick the best outcome', engine: 'mcq_challenge', area: 'logic' },
      { id: 'c02_g8', name: 'Analysis Tournament', tagline: 'High-clarity analytical showdown', engine: 'pairs_match', area: 'fluid' },
    ],
  },
  {
    worldId: 'C03',
    number: 3,
    parameterName: 'Verbal Comprehension',
    gameIdentity: 'The Word Wizard',
    environmentName: 'Magical Library',
    environmentTagline: 'Decode word meanings, build clear sentences, and master nuance.',
    accentHex: '#D97706',
    levels: [
      { level: 1, title: 'Page Seeker', minPct: 0, unlockNote: 'Core vocabulary clues' },
      { level: 2, title: 'Sentence Scribe', minPct: 18, unlockNote: 'Sentence reconstruction' },
      { level: 3, title: 'Lore Keeper', minPct: 42, unlockNote: 'Analogies & story insight' },
      { level: 4, title: 'Archivist Sage', minPct: 70, unlockNote: 'Nuance & meaning chains' },
      { level: 5, title: 'Word Wizard', minPct: 92, unlockNote: 'Meaning Master mastery' },
    ],
    games: [
      { id: 'c03_g1', name: 'Word Detective', tagline: 'Infer unfamiliar meaning from rich context', engine: 'mcq_challenge', area: 'verbal' },
      { id: 'c03_g2', name: 'Synonym & Antonym Quest', tagline: 'Link words by exact meaning or contrast', engine: 'pairs_match', area: 'verbal' },
      { id: 'c03_g3', name: 'Sentence Reconstruction', tagline: 'Assemble scrambled words into clear prose', engine: 'sentence_build', area: 'verbal' },
      { id: 'c03_g4', name: 'Story Comprehension Adventure', tagline: 'Extract the core insight from mini-stories', engine: 'mcq_challenge', area: 'verbal' },
      { id: 'c03_g5', name: 'Vocabulary Treasure Hunt', tagline: 'Group words that share a hidden concept', engine: 'group_sort', area: 'verbal' },
      { id: 'c03_g6', name: 'Analogy Challenge', tagline: 'Complete sharp conceptual relationships', engine: 'pairs_match', area: 'verbal' },
      { id: 'c03_g7', name: 'Word Association Chain', tagline: 'Build the logical bridge between concepts', engine: 'sentence_build', area: 'verbal' },
      { id: 'c03_g8', name: 'Meaning Master Boss', tagline: 'High-precision verbal mastery trial', engine: 'mcq_challenge', area: 'verbal' },
    ],
  },
  {
    worldId: 'C04',
    number: 4,
    parameterName: 'Numerical Reasoning',
    gameIdentity: 'The Number Ninja',
    environmentName: 'Number Kingdom',
    environmentTagline: 'Balance equations, trace number rules, and solve mental math quests.',
    accentHex: '#EA580C',
    levels: [
      { level: 1, title: 'Count Apprentice', minPct: 0, unlockNote: 'Clean arithmetic steps' },
      { level: 2, title: 'Equation Runner', minPct: 18, unlockNote: 'Balance & missing numbers' },
      { level: 3, title: 'Sequence Tactician', minPct: 42, unlockNote: 'Multi-step ratios & towers' },
      { level: 4, title: 'Vault Strategist', minPct: 70, unlockNote: 'Budget & rapid mental math' },
      { level: 5, title: 'Number Ninja', minPct: 92, unlockNote: 'Numerical Boss crown' },
    ],
    games: [
      { id: 'c04_g1', name: 'Number Sequence Quest', tagline: 'Predict the next step in the progression', engine: 'mcq_challenge', area: 'quantitative' },
      { id: 'c04_g2', name: 'Math Treasure Hunt', tagline: 'Solve numeric clues to open the vault', engine: 'balance_scale', area: 'quantitative' },
      { id: 'c04_g3', name: 'Equation Escape', tagline: 'Balance both pans to unlock the gate', engine: 'balance_scale', area: 'quantitative' },
      { id: 'c04_g4', name: 'Mental Math Race', tagline: 'Compare expressions at lightning speed', engine: 'stroop_sprint', area: 'quantitative' },
      { id: 'c04_g5', name: 'Number Tower', tagline: 'Order values from smallest to greatest', engine: 'order_sequence', area: 'quantitative' },
      { id: 'c04_g6', name: 'Missing Number Challenge', tagline: 'Spot the exact value completing the table', engine: 'mcq_challenge', area: 'quantitative' },
      { id: 'c04_g7', name: 'Budget Master', tagline: 'Allocate limited resources cleanly', engine: 'balance_scale', area: 'quantitative' },
      { id: 'c04_g8', name: 'Numerical Boss Battle', tagline: 'Multi-step quantitative mastery duel', engine: 'stroop_sprint', area: 'quantitative' },
    ],
  },
  {
    worldId: 'C05',
    number: 5,
    parameterName: 'Abstract Reasoning',
    gameIdentity: 'The Pattern Architect',
    environmentName: 'Shape Universe',
    environmentTagline: 'Discover nonverbal rules across matrices, transformations, and forms.',
    accentHex: '#7C3AED',
    levels: [
      { level: 1, title: 'Shape Observer', minPct: 0, unlockNote: 'Single-rule forms' },
      { level: 2, title: 'Rule Finder', minPct: 18, unlockNote: 'Dual-attribute patterns' },
      { level: 3, title: 'Matrix Builder', minPct: 42, unlockNote: 'Grid transformations' },
      { level: 4, title: 'Form Synthesizer', minPct: 70, unlockNote: 'Multi-axis progressions' },
      { level: 5, title: 'Pattern Architect', minPct: 92, unlockNote: 'Abstract Master crown' },
    ],
    games: [
      { id: 'c05_g1', name: 'Shape Sequence Puzzle', tagline: 'Track how geometry evolves across steps', engine: 'pattern_matrix', area: 'fluid' },
      { id: 'c05_g2', name: 'Odd One Out', tagline: 'Spot the lone form breaking the rule', engine: 'group_sort', area: 'fluid' },
      { id: 'c05_g3', name: 'Matrix Completion', tagline: 'Complete the missing tile in the 3×3 grid', engine: 'pattern_matrix', area: 'fluid' },
      { id: 'c05_g4', name: 'Symbol Transformation', tagline: 'Predict the rotated or shifted form', engine: 'rotation_choice', area: 'fluid' },
      { id: 'c05_g5', name: 'Pattern Portal', tagline: 'Sort shapes by the shifting portal rule', engine: 'rule_switch', area: 'fluid' },
      { id: 'c05_g6', name: 'Rule Discovery Game', tagline: 'Uncover the unspoken sorting law', engine: 'rule_switch', area: 'fluid' },
      { id: 'c05_g7', name: 'Shape Evolution', tagline: 'Connect each form to its next stage', engine: 'pattern_matrix', area: 'fluid' },
      { id: 'c05_g8', name: 'Abstract Master Challenge', tagline: 'Pure nonverbal reasoning benchmark', engine: 'pattern_matrix', area: 'fluid' },
    ],
  },
  {
    worldId: 'C06',
    number: 6,
    parameterName: 'Spatial Intelligence',
    gameIdentity: 'The Explorer',
    environmentName: 'Spatial Explorer World',
    environmentTagline: 'Rotate structures, inspect silhouettes, and navigate spatial grids.',
    accentHex: '#0284C7',
    levels: [
      { level: 1, title: 'Map Scout', minPct: 0, unlockNote: 'Basic turns & cubes' },
      { level: 2, title: 'Blueprint Reader', minPct: 18, unlockNote: 'Top-down & mirror views' },
      { level: 3, title: 'Route Navigator', minPct: 42, unlockNote: 'Multi-turn spatial paths' },
      { level: 4, title: 'Structure Architect', minPct: 70, unlockNote: 'Hidden blocks & shadows' },
      { level: 5, title: 'Grand Explorer', minPct: 92, unlockNote: 'Spatial Escape mastery' },
    ],
    games: [
      { id: 'c06_g1', name: 'Shape Rotation', tagline: 'Mentally rotate polyominoes with precision', engine: 'rotation_choice', area: 'visual_spatial' },
      { id: 'c06_g2', name: 'Cube Builder', tagline: 'Count every visible and hidden solid block', engine: 'object_block', area: 'visual_spatial' },
      { id: 'c06_g3', name: 'Mirror World', tagline: 'Distinguish true rotations from reflections', engine: 'rotation_choice', area: 'visual_spatial' },
      { id: 'c06_g4', name: 'Map Navigation', tagline: 'Trace turns across the terrain grid', engine: 'path_trace', area: 'visual_spatial' },
      { id: 'c06_g5', name: 'Shape Folding', tagline: 'Match overhead blueprints to solid builds', engine: 'object_top_view', area: 'visual_spatial' },
      { id: 'c06_g6', name: 'Shadow Detective', tagline: 'Identify the exact top-view silhouette', engine: 'object_top_view', area: 'visual_spatial' },
      { id: 'c06_g7', name: 'Construction Mission', tagline: 'Verify architectural block counts', engine: 'object_block', area: 'visual_spatial' },
      { id: 'c06_g8', name: 'Spatial Escape Room', tagline: 'Plot the exact route out of the chamber', engine: 'path_trace', area: 'visual_spatial' },
    ],
  },
  {
    worldId: 'C07',
    number: 7,
    parameterName: 'Working Memory',
    gameIdentity: 'The Memory Guardian',
    environmentName: 'Memory Temple',
    environmentTagline: 'Hold glowing grids, reverse sequences, and spot vanished artifacts.',
    accentHex: '#4F46E5',
    levels: [
      { level: 1, title: 'Temple Initiate', minPct: 0, unlockNote: 'Short recall bursts' },
      { level: 2, title: 'Echo Listener', minPct: 18, unlockNote: 'Reverse order & shelves' },
      { level: 3, title: 'Vault Keeper', minPct: 42, unlockNote: 'Expanded grid spans' },
      { level: 4, title: 'Mind Sentinel', minPct: 70, unlockNote: 'Dual-task interference' },
      { level: 5, title: 'Memory Guardian', minPct: 92, unlockNote: 'Memory Boss mastery' },
    ],
    games: [
      { id: 'c07_g1', name: 'Sequence Master', tagline: 'Rebuild exact multi-step sequences', engine: 'order_sequence', area: 'working_memory' },
      { id: 'c07_g2', name: 'Remember the Objects', tagline: 'Spot which studio artifact vanished', engine: 'object_memory_shelf', area: 'short_term' },
      { id: 'c07_g3', name: 'Reverse Memory', tagline: 'Assemble the recalled tokens backwards', engine: 'sentence_build', area: 'working_memory' },
      { id: 'c07_g4', name: 'Dual Task Challenge', tagline: 'Hold items while filtering live distractors', engine: 'memory_grid', area: 'working_memory' },
      { id: 'c07_g5', name: 'Memory Cards', tagline: 'Match related pairs from active recall', engine: 'pairs_match', area: 'short_term' },
      { id: 'c07_g6', name: 'Number Keeper', tagline: 'Retain and reorder digit chains cleanly', engine: 'order_sequence', area: 'working_memory' },
      { id: 'c07_g7', name: 'Mission Interruption', tagline: 'Recall the illuminated pattern after a pause', engine: 'memory_grid', area: 'short_term' },
      { id: 'c07_g8', name: 'Memory Boss Battle', tagline: 'High-span working memory showdown', engine: 'object_memory_shelf', area: 'working_memory' },
    ],
  },
  {
    worldId: 'C08',
    number: 8,
    parameterName: 'Processing Speed',
    gameIdentity: 'The Speed Champion',
    environmentName: 'Speed Arena',
    environmentTagline: 'Scan targets, resist color interference, and compare numbers cleanly.',
    accentHex: '#6D3DF5',
    levels: [
      { level: 1, title: 'Track Starter', minPct: 0, unlockNote: 'Clean symbol scanning' },
      { level: 2, title: 'Quick Scanner', minPct: 18, unlockNote: 'Color & number sprints' },
      { level: 3, title: 'Tempo Racer', minPct: 42, unlockNote: 'Rapid classification' },
      { level: 4, title: 'Apex Sprinter', minPct: 70, unlockNote: 'High-density detection' },
      { level: 5, title: 'Speed Champion', minPct: 92, unlockNote: 'Precision Sprint crown' },
    ],
    games: [
      { id: 'c08_g1', name: 'Quick Symbol Match', tagline: 'Lock onto every matching target emblem', engine: 'symbol_search', area: 'processing_speed' },
      { id: 'c08_g2', name: 'Rapid Classification', tagline: 'Sort incoming stimuli cleanly under pace', engine: 'rule_switch', area: 'processing_speed' },
      { id: 'c08_g3', name: 'Visual Scanning Race', tagline: 'Sweep the grid with zero false taps', engine: 'symbol_search', area: 'processing_speed' },
      { id: 'c08_g4', name: 'Color Identification', tagline: 'Tap the ink color, ignore the distracting word', engine: 'stroop_sprint', area: 'processing_speed' },
      { id: 'c08_g5', name: 'Number Comparison', tagline: 'Pick the higher value in a split second', engine: 'stroop_sprint', area: 'processing_speed' },
      { id: 'c08_g6', name: 'Target Detection', tagline: 'Spot every rare target across the array', engine: 'symbol_search', area: 'processing_speed' },
      { id: 'c08_g7', name: 'Speed Sorting', tagline: 'Filter the target category rapidly', engine: 'group_sort', area: 'processing_speed' },
      { id: 'c08_g8', name: 'Precision Sprint', tagline: 'Accuracy-first rapid response trial', engine: 'stroop_sprint', area: 'processing_speed' },
    ],
  },
  {
    worldId: 'C09',
    number: 9,
    parameterName: 'Pattern Recognition',
    gameIdentity: 'The Pattern Hunter',
    environmentName: 'Pattern Galaxy',
    environmentTagline: 'Spot hidden regularities across tiles, grids, and cosmic sequences.',
    accentHex: '#0891B2',
    levels: [
      { level: 1, title: 'Star Spotter', minPct: 0, unlockNote: 'Simple visual rhythms' },
      { level: 2, title: 'Tile Tracker', minPct: 18, unlockNote: 'Missing tile deduction' },
      { level: 3, title: 'Signal Decoder', minPct: 42, unlockNote: 'Hidden rule discovery' },
      { level: 4, title: 'Nebula Navigator', minPct: 70, unlockNote: 'Pattern memory grids' },
      { level: 5, title: 'Pattern Hunter', minPct: 92, unlockNote: 'Master Pattern crown' },
    ],
    games: [
      { id: 'c09_g1', name: 'Next Pattern Challenge', tagline: 'Forecast the next rhythmic element', engine: 'pattern_matrix', area: 'fluid' },
      { id: 'c09_g2', name: 'Pattern Detective', tagline: 'Group shapes obeying the same hidden rhythm', engine: 'group_sort', area: 'fluid' },
      { id: 'c09_g3', name: 'Missing Tile Puzzle', tagline: 'Restore the missing cosmic tile', engine: 'pattern_matrix', area: 'fluid' },
      { id: 'c09_g4', name: 'Sequence Builder', tagline: 'Assemble the ordered progression', engine: 'order_sequence', area: 'fluid' },
      { id: 'c09_g5', name: 'Pattern Matching Race', tagline: 'Spot every duplicate pattern quickly', engine: 'symbol_search', area: 'processing_speed' },
      { id: 'c09_g6', name: 'Hidden Rule Discovery', tagline: 'Deduce the active classification rule', engine: 'rule_switch', area: 'fluid' },
      { id: 'c09_g7', name: 'Pattern Memory Grid', tagline: 'Reconstruct the spatial constellation', engine: 'memory_grid', area: 'short_term' },
      { id: 'c09_g8', name: 'Master Pattern Challenge', tagline: 'Deep multi-layer recognition test', engine: 'pattern_matrix', area: 'fluid' },
    ],
  },
  {
    worldId: 'C10',
    number: 10,
    parameterName: 'Problem-Solving Ability',
    gameIdentity: 'The Problem Solver',
    environmentName: 'Engineering Island',
    environmentTagline: 'Engineer balanced structures, plan routes, and resolve constraints.',
    accentHex: '#B45309',
    levels: [
      { level: 1, title: 'Island Tinkerer', minPct: 0, unlockNote: 'Simple load balances' },
      { level: 2, title: 'Bridge Maker', minPct: 18, unlockNote: 'Resource & route plans' },
      { level: 3, title: 'Systems Engineer', minPct: 42, unlockNote: 'Broken machine fixes' },
      { level: 4, title: 'Chief Architect', minPct: 70, unlockNote: 'Tight constraint puzzles' },
      { level: 5, title: 'Problem Solver', minPct: 92, unlockNote: 'Ultimate Problem Boss' },
    ],
    games: [
      { id: 'c10_g1', name: 'Bridge Builder', tagline: 'Counterbalance structural loads cleanly', engine: 'balance_scale', area: 'quantitative' },
      { id: 'c10_g2', name: 'Resource Management', tagline: 'Hit the target load with limited weights', engine: 'balance_scale', area: 'quantitative' },
      { id: 'c10_g3', name: 'Escape Mission', tagline: 'Navigate around hazards to the exit', engine: 'path_trace', area: 'visual_spatial' },
      { id: 'c10_g4', name: 'Solution Finder', tagline: 'Deduce the unique workable assignment', engine: 'logic_deduction', area: 'logic' },
      { id: 'c10_g5', name: 'Strategy Simulator', tagline: 'Sequence steps to solve the bottleneck', engine: 'sentence_build', area: 'creativity' },
      { id: 'c10_g6', name: 'Broken Machine', tagline: 'Inspect the mechanism and count key parts', engine: 'object_block', area: 'visual_spatial' },
      { id: 'c10_g7', name: 'Constraint Challenge', tagline: 'Satisfy every rule simultaneously', engine: 'logic_deduction', area: 'logic' },
      { id: 'c10_g8', name: 'Ultimate Problem Boss', tagline: 'Full engineering systems mastery', engine: 'balance_scale', area: 'creativity' },
    ],
  },
  {
    worldId: 'C11',
    number: 11,
    parameterName: 'Learning & Recall',
    gameIdentity: 'The Knowledge Keeper',
    environmentName: 'Knowledge Academy',
    environmentTagline: 'Absorb new facts, connect concepts, and retrieve knowledge cleanly.',
    accentHex: '#BE185D',
    levels: [
      { level: 1, title: 'Academy Student', minPct: 0, unlockNote: 'Guided fact recall' },
      { level: 2, title: 'Memory Scribe', minPct: 18, unlockNote: 'Paired concept links' },
      { level: 3, title: 'Story Archivist', minPct: 42, unlockNote: 'Delayed story retrieval' },
      { level: 4, title: 'Vault Curator', minPct: 70, unlockNote: 'Cross-domain synthesis' },
      { level: 5, title: 'Knowledge Keeper', minPct: 92, unlockNote: 'Knowledge Vault crown' },
    ],
    games: [
      { id: 'c11_g1', name: 'Learn & Unlock', tagline: 'Master a fresh concept and apply it', engine: 'mcq_challenge', area: 'crystallized' },
      { id: 'c11_g2', name: 'Flashcard Adventure', tagline: 'Pair key concepts with their true facts', engine: 'pairs_match', area: 'long_term' },
      { id: 'c11_g3', name: 'Delayed Recall Mission', tagline: 'Recall the glowing constellation accurately', engine: 'memory_grid', area: 'short_term' },
      { id: 'c11_g4', name: 'Story Recall', tagline: 'Rebuild key events in true order', engine: 'sentence_build', area: 'long_term' },
      { id: 'c11_g5', name: 'Knowledge Collection', tagline: 'Sort discoveries into the right branch', engine: 'group_sort', area: 'crystallized' },
      { id: 'c11_g6', name: 'Teach the Robot', tagline: 'Give the exact sequence of steps to learn', engine: 'sentence_build', area: 'crystallized' },
      { id: 'c11_g7', name: 'Memory Journey', tagline: 'Spot the missing relic from the study shelf', engine: 'object_memory_shelf', area: 'long_term' },
      { id: 'c11_g8', name: 'Knowledge Vault', tagline: 'Retrieve facts across science & history', engine: 'pairs_match', area: 'crystallized' },
    ],
  },
  {
    worldId: 'C12',
    number: 12,
    parameterName: 'Cognitive Flexibility',
    gameIdentity: 'The Mind Shifter',
    environmentName: 'Multiverse World',
    environmentTagline: 'Switch rules effortlessly, pivot perspectives, and beat sudden twists.',
    accentHex: '#6D28D9',
    levels: [
      { level: 1, title: 'Rule Learner', minPct: 0, unlockNote: 'First rule transitions' },
      { level: 2, title: 'Perspective Scout', minPct: 18, unlockNote: 'Category switching' },
      { level: 3, title: 'Twist Adapter', minPct: 42, unlockNote: 'Stroop & Plan B shifts' },
      { level: 4, title: 'Multiverse Guide', minPct: 70, unlockNote: 'Multi-strategy mastery' },
      { level: 5, title: 'Mind Shifter', minPct: 92, unlockNote: 'Mind Shifter Boss crown' },
    ],
    games: [
      { id: 'c12_g1', name: 'Rule Switch Challenge', tagline: 'Adapt immediately as the sorting rule shifts', engine: 'rule_switch', area: 'creativity' },
      { id: 'c12_g2', name: 'Perspective Switch', tagline: 'View the exact structure from overhead', engine: 'object_top_view', area: 'visual_spatial' },
      { id: 'c12_g3', name: 'Changing World', tagline: 'Pivot smoothly when color cues conflict', engine: 'stroop_sprint', area: 'processing_speed' },
      { id: 'c12_g4', name: 'Multi-Strategy Puzzle', tagline: 'Combine deduction & sorting to win', engine: 'logic_deduction', area: 'creativity' },
      { id: 'c12_g5', name: 'Unexpected Twist', tagline: 'Spot the hidden exception to the rule', engine: 'group_sort', area: 'creativity' },
      { id: 'c12_g6', name: 'Category Switching', tagline: 'Shift rapidly between shape, color, and count', engine: 'rule_switch', area: 'fluid' },
      { id: 'c12_g7', name: 'Plan B Challenge', tagline: 'Build an alternate route when blocked', engine: 'path_trace', area: 'creativity' },
      { id: 'c12_g8', name: 'Mind Shifter Boss Battle', tagline: 'Master fluid switching across every domain', engine: 'rule_switch', area: 'creativity' },
    ],
  },
];

export const ALL_MINDVERSE_GAMES: (MindverseGameSpec & {
  worldId: string;
  parameterName: string;
  environmentName: string;
})[] = MINDVERSE_WORLDS.flatMap((w) =>
  w.games.map((g) => ({
    ...g,
    worldId: w.worldId,
    parameterName: w.parameterName,
    environmentName: w.environmentName,
  }))
);

export function getMindverseWorld(worldId: string): MindverseWorldMeta {
  return MINDVERSE_WORLDS.find((w) => w.worldId === worldId) ?? MINDVERSE_WORLDS[0];
}

export function getWorldMasteryLevel(
  worldId: string,
  pctCompleted: number
): {
  current: MindverseLevelSpec;
  next: MindverseLevelSpec | null;
  progressToNextPct: number;
} {
  const world = getMindverseWorld(worldId);
  const clamped = Math.max(0, Math.min(100, pctCompleted));
  let currentIdx = 0;
  for (let i = 0; i < world.levels.length; i++) {
    if (clamped >= world.levels[i].minPct) {
      currentIdx = i;
    }
  }
  const current = world.levels[currentIdx];
  const next = currentIdx < world.levels.length - 1 ? world.levels[currentIdx + 1] : null;
  if (!next) {
    return { current, next: null, progressToNextPct: 100 };
  }
  const span = Math.max(1, next.minPct - current.minPct);
  const progressToNextPct = Math.round(Math.max(0, Math.min(100, ((clamped - current.minPct) / span) * 100)));
  return { current, next, progressToNextPct };
}

export function pickMindverseGameForTask(worldId: string, taskOrdinal: number): MindverseGameSpec {
  const world = getMindverseWorld(worldId);
  return world.games[Math.abs(taskOrdinal) % world.games.length];
}
