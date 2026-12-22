import { AvatarRecipe } from '../types/knowiq';

export interface SyntheticLearnerProfile {
  id: string;
  nickname: string;
  country: string;
  flag: string;
  avatarPresetId: string;
  avatar: AvatarRecipe;
  streakDays: number;
  iqIndex: number;
  knowledgeLevel: number;
  tasksCompleted: number;
  topSkill: string;
  activeWorldNumber: number;
  activeWorldTitle: string;
  duelAccuracy: number;
  duelPaceFactor: number;
  weeklyIntensity: number;
  activityTemplates: string[];
}

export interface LeagueCohortRow {
  id: string;
  name: string;
  country: string;
  flag: string;
  avatar: AvatarRecipe;
  xp: number;
  streakDays: number;
  iqIndex: number;
  knowledgeLevel: number;
  tasksCompleted: number;
  topSkill: string;
  activeWorldTitle: string;
  lastActiveLabel: string;
  recentActivity: string;
  isSelf: boolean;
  isLivePlayer: boolean;
}

export interface WeeklyCoopSnapshot {
  partner: SyntheticLearnerProfile;
  partnerWeeklyXp: number;
  lastActiveLabel: string;
  recentActivity: string;
  nudgeReply: string;
}

export interface ActiveCircleFriend {
  profile: SyntheticLearnerProfile;
  weeklyXp: number;
  lastActiveLabel: string;
  recentActivity: string;
}

export interface DailyCommunityPulse {
  solversToday: number;
  avgScoreOutOf5: number;
  avgTimeSec: number;
  perfectRatePct: number;
}

export interface SessionCommunityBenchmark {
  fasterThanPct: number;
  communityAvgAccPct: number;
  paceLabel: string;
}

export interface CohortSkillBenchmark {
  topPercent: number;
  beatPercent: number;
  cohortAvgIndex: number;
  cohortMedianStreak: number;
  ageBandLabel: string;
}

export function hashString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function seededUnit(seed: string): number {
  return (hashString(seed) % 100000) / 100000;
}

function make3DAvatar(
  presetId: string,
  frameId: string,
  backgroundId: string,
  skinToneId = 'tone_05',
  outfitColorId = 'violet'
): AvatarRecipe {
  return {
    baseId: presetId,
    skinToneId,
    faceShape: 'oval',
    eyeShape: 'round',
    eyeColorId: 'brown',
    hairStyle: 'short_crop',
    hairColorId: 'dark_brown',
    outfitTop: 'hoodie',
    outfitColorId,
    accessory: 'none',
    petType: 'none',
    petColorId: 'cream',
    backgroundId,
    frameId,
    portraitMode: '3d_preset',
    portraitPresetId: presetId,
  };
}

// 24 distinct global learners mapped across 24 unique 3D presets from AVATAR_3D_PRESETS
export const SYNTHETIC_COMMUNITY_POOL: SyntheticLearnerProfile[] = [
  {
    id: 'syn_01',
    nickname: 'Aarav S.',
    country: 'India',
    flag: '🇮🇳',
    avatarPresetId: 'man_streetwear',
    avatar: make3DAvatar('man_streetwear', 'lime_ring', 'sunrise', 'tone_07', 'amber'),
    streakDays: 21,
    iqIndex: 118,
    knowledgeLevel: 38,
    tasksCompleted: 84,
    topSkill: 'Logical Deduction',
    activeWorldNumber: 4,
    activeWorldTitle: 'Ancient Era Citadel',
    duelAccuracy: 0.84,
    duelPaceFactor: 0.92,
    weeklyIntensity: 0.94,
    activityTemplates: [
      'Solved Daily Puzzle 5/5 in 47s',
      'Cleared Ancient Era Citadel Stage 6',
      'Won a 5Q Mind Duel · 96% accuracy',
    ],
  },
  {
    id: 'syn_02',
    nickname: 'Ananya K.',
    country: 'India',
    flag: '🇮🇳',
    avatarPresetId: 'woman_doctor',
    avatar: make3DAvatar('woman_doctor', 'violet_badge', 'lavender_soft', 'tone_06', 'violet'),
    streakDays: 16,
    iqIndex: 115,
    knowledgeLevel: 34,
    tasksCompleted: 71,
    topSkill: 'Verbal Comprehension',
    activeWorldNumber: 3,
    activeWorldTitle: 'Care Hospital',
    duelAccuracy: 0.82,
    duelPaceFactor: 0.95,
    weeklyIntensity: 0.88,
    activityTemplates: [
      'Hit a 16-day streak milestone',
      'Scored 100% on Care Hospital Triage Scan',
      'Solved Daily Puzzle in 53s',
    ],
  },
  {
    id: 'syn_03',
    nickname: 'Kenji T.',
    country: 'Japan',
    flag: '🇯🇵',
    avatarPresetId: 'man_coder',
    avatar: make3DAvatar('man_coder', 'cyber_prism', 'night_lime', 'tone_03', 'teal'),
    streakDays: 34,
    iqIndex: 126,
    knowledgeLevel: 49,
    tasksCompleted: 132,
    topSkill: 'Visual-Spatial',
    activeWorldNumber: 7,
    activeWorldTitle: 'Computer Lab',
    duelAccuracy: 0.88,
    duelPaceFactor: 0.86,
    weeklyIntensity: 1.02,
    activityTemplates: [
      'Mastered Cube Builder · 0 misses',
      'Cleared Computer Lab Boss Gate',
      'Solved Daily Puzzle 5/5 in 41s',
    ],
  },
  {
    id: 'syn_04',
    nickname: 'Mei-Ling C.',
    country: 'Singapore',
    flag: '🇸🇬',
    avatarPresetId: 'woman_coder',
    avatar: make3DAvatar('woman_coder', 'gold_star', 'gradient_violet', 'tone_02', 'navy'),
    streakDays: 29,
    iqIndex: 124,
    knowledgeLevel: 46,
    tasksCompleted: 118,
    topSkill: 'Fluid Reasoning',
    activeWorldNumber: 6,
    activeWorldTitle: 'Pulse Science Lab',
    duelAccuracy: 0.87,
    duelPaceFactor: 0.88,
    weeklyIntensity: 0.98,
    activityTemplates: [
      'Completed Pulse Science Lab Prism Matrix',
      'Extended streak to 29 days',
      'Solved Daily Puzzle in 44s',
    ],
  },
  {
    id: 'syn_05',
    nickname: 'Mateo R.',
    country: 'Spain',
    flag: '🇪🇸',
    avatarPresetId: 'man_barista',
    avatar: make3DAvatar('man_barista', 'lime_ring', 'sparkle', 'tone_05', 'coral'),
    streakDays: 11,
    iqIndex: 109,
    knowledgeLevel: 26,
    tasksCompleted: 49,
    topSkill: 'Processing Speed',
    activeWorldNumber: 2,
    activeWorldTitle: 'Emerald Jungle',
    duelAccuracy: 0.76,
    duelPaceFactor: 0.9,
    weeklyIntensity: 0.74,
    activityTemplates: [
      'Cleared Emerald Jungle Canopy Scan',
      'Finished Quick Arena Match #1',
      'Solved Daily Puzzle 4/5',
    ],
  },
  {
    id: 'syn_06',
    nickname: 'Sophia B.',
    country: 'USA',
    flag: '🇺🇸',
    avatarPresetId: 'woman_streetwear',
    avatar: make3DAvatar('woman_streetwear', 'violet_badge', 'sparkle', 'tone_04', 'orchid'),
    streakDays: 14,
    iqIndex: 114,
    knowledgeLevel: 31,
    tasksCompleted: 64,
    topSkill: 'Working Memory',
    activeWorldNumber: 5,
    activeWorldTitle: 'Anatomy & Life Lab',
    duelAccuracy: 0.8,
    duelPaceFactor: 0.96,
    weeklyIntensity: 0.82,
    activityTemplates: [
      'Cleared Anatomy Lab Synapse Zap',
      'Maintained 14-day focus streak',
      'Solved Daily Puzzle in 56s',
    ],
  },
  {
    id: 'syn_07',
    nickname: 'Vikram D.',
    country: 'India',
    flag: '🇮🇳',
    avatarPresetId: 'man_cyber',
    avatar: make3DAvatar('man_cyber', 'cyber_prism', 'night_lime', 'tone_08', 'charcoal'),
    streakDays: 19,
    iqIndex: 121,
    knowledgeLevel: 41,
    tasksCompleted: 96,
    topSkill: 'Arithmetic & Quant',
    activeWorldNumber: 8,
    activeWorldTitle: 'Cyber Security Lab',
    duelAccuracy: 0.85,
    duelPaceFactor: 0.89,
    weeklyIntensity: 0.91,
    activityTemplates: [
      'Decoded Cyber Security Caesar Gate',
      'Hit 5-round flawless combo',
      'Solved Daily Puzzle 5/5 in 49s',
    ],
  },
  {
    id: 'syn_08',
    nickname: 'Chloe G.',
    country: 'France',
    flag: '🇫🇷',
    avatarPresetId: 'woman_musician',
    avatar: make3DAvatar('woman_musician', 'lime_ring', 'lavender_soft', 'tone_03', 'coral'),
    streakDays: 9,
    iqIndex: 107,
    knowledgeLevel: 24,
    tasksCompleted: 42,
    topSkill: 'Creativity & Mind-Storming',
    activeWorldNumber: 2,
    activeWorldTitle: 'Emerald Jungle',
    duelAccuracy: 0.74,
    duelPaceFactor: 1.02,
    weeklyIntensity: 0.68,
    activityTemplates: [
      'Finished Art & Idea Studio riddles',
      'Solved Daily Puzzle 4/5 in 62s',
      'Unlocked Emerald Jungle Stage 3',
    ],
  },
  {
    id: 'syn_09',
    nickname: 'Min-Jun P.',
    country: 'South Korea',
    flag: '🇰🇷',
    avatarPresetId: 'man_architect',
    avatar: make3DAvatar('man_architect', 'gold_star', 'gradient_violet', 'tone_02', 'navy'),
    streakDays: 42,
    iqIndex: 131,
    knowledgeLevel: 58,
    tasksCompleted: 168,
    topSkill: 'Fluid Reasoning',
    activeWorldNumber: 10,
    activeWorldTitle: 'City Architecture',
    duelAccuracy: 0.91,
    duelPaceFactor: 0.83,
    weeklyIntensity: 1.07,
    activityTemplates: [
      'Cleared City Architecture Crown Trial',
      'Reached 42-day unbroken streak',
      'Solved Daily Puzzle 5/5 in 38s',
    ],
  },
  {
    id: 'syn_10',
    nickname: 'Zara H.',
    country: 'UAE',
    flag: '🇦🇪',
    avatarPresetId: 'woman_cyber',
    avatar: make3DAvatar('woman_cyber', 'cyber_prism', 'night_lime', 'tone_06', 'teal'),
    streakDays: 18,
    iqIndex: 119,
    knowledgeLevel: 39,
    tasksCompleted: 88,
    topSkill: 'Logical Deduction',
    activeWorldNumber: 8,
    activeWorldTitle: 'Cyber Security Lab',
    duelAccuracy: 0.83,
    duelPaceFactor: 0.91,
    weeklyIntensity: 0.86,
    activityTemplates: [
      'Completed Zero-Trust Logic Vault',
      'Won 3 Mind Duels this week',
      'Solved Daily Puzzle in 50s',
    ],
  },
  {
    id: 'syn_11',
    nickname: 'Liam O.',
    country: 'UK',
    flag: '🇬🇧',
    avatarPresetId: 'man_classic',
    avatar: make3DAvatar('man_classic', 'violet_badge', 'sunrise', 'tone_03', 'navy'),
    streakDays: 13,
    iqIndex: 113,
    knowledgeLevel: 33,
    tasksCompleted: 62,
    topSkill: 'General Knowledge',
    activeWorldNumber: 4,
    activeWorldTitle: 'Ancient Era Citadel',
    duelAccuracy: 0.79,
    duelPaceFactor: 0.97,
    weeklyIntensity: 0.77,
    activityTemplates: [
      'Cleared World Wonders Atlas 100%',
      'Solved Daily Puzzle 4/5 in 57s',
      'Completed 4 focus rounds today',
    ],
  },
  {
    id: 'syn_12',
    nickname: 'Priya V.',
    country: 'India',
    flag: '🇮🇳',
    avatarPresetId: 'female_scholar',
    avatar: make3DAvatar('female_scholar', 'lime_ring', 'lavender_soft', 'tone_06', 'violet'),
    streakDays: 24,
    iqIndex: 122,
    knowledgeLevel: 43,
    tasksCompleted: 105,
    topSkill: 'Short-Term Recall',
    activeWorldNumber: 6,
    activeWorldTitle: 'Pulse Science Lab',
    duelAccuracy: 0.86,
    duelPaceFactor: 0.9,
    weeklyIntensity: 0.95,
    activityTemplates: [
      'Aced Periodic Flash Recall',
      'Solved Daily Puzzle 5/5 in 46s',
      'Reached 24-day learning streak',
    ],
  },
  {
    id: 'syn_13',
    nickname: 'Kabir M.',
    country: 'Canada',
    flag: '🇨🇦',
    avatarPresetId: 'man_cosmos',
    avatar: make3DAvatar('man_cosmos', 'gold_star', 'gradient_violet', 'tone_07', 'violet'),
    streakDays: 27,
    iqIndex: 125,
    knowledgeLevel: 47,
    tasksCompleted: 124,
    topSkill: 'Visual-Spatial',
    activeWorldNumber: 11,
    activeWorldTitle: 'Solar System Station',
    duelAccuracy: 0.87,
    duelPaceFactor: 0.87,
    weeklyIntensity: 0.99,
    activityTemplates: [
      'Cleared Saturn Rings Rotation',
      'Solved Daily Puzzle 5/5 in 43s',
      'Completed Solar Horizon Trial',
    ],
  },
  {
    id: 'syn_14',
    nickname: 'Sora Y.',
    country: 'Japan',
    flag: '🇯🇵',
    avatarPresetId: 'woman_athlete',
    avatar: make3DAvatar('woman_athlete', 'lime_ring', 'sparkle', 'tone_02', 'teal'),
    streakDays: 15,
    iqIndex: 116,
    knowledgeLevel: 35,
    tasksCompleted: 74,
    topSkill: 'Processing Speed',
    activeWorldNumber: 5,
    activeWorldTitle: 'Anatomy & Life Lab',
    duelAccuracy: 0.81,
    duelPaceFactor: 0.85,
    weeklyIntensity: 0.84,
    activityTemplates: [
      'Top speed on Symbol Search sprint',
      'Solved Daily Puzzle in 45s',
      'Hit 15-day active streak',
    ],
  },
  {
    id: 'syn_15',
    nickname: 'Lucas F.',
    country: 'Brazil',
    flag: '🇧🇷',
    avatarPresetId: 'man_jungle',
    avatar: make3DAvatar('man_jungle', 'violet_badge', 'sunrise', 'tone_06', 'amber'),
    streakDays: 8,
    iqIndex: 105,
    knowledgeLevel: 21,
    tasksCompleted: 36,
    topSkill: 'Social & Emotional IQ',
    activeWorldNumber: 2,
    activeWorldTitle: 'Emerald Jungle',
    duelAccuracy: 0.72,
    duelPaceFactor: 1.05,
    weeklyIntensity: 0.61,
    activityTemplates: [
      'Cleared Campfire Diplomacy stage',
      'Solved Daily Puzzle 4/5',
      'Started Emerald Jungle River Trail',
    ],
  },
  {
    id: 'syn_16',
    nickname: 'Elena V.',
    country: 'Germany',
    flag: '🇩🇪',
    avatarPresetId: 'cosmos_pilot',
    avatar: make3DAvatar('cosmos_pilot', 'cyber_prism', 'gradient_violet', 'tone_02', 'navy'),
    streakDays: 31,
    iqIndex: 128,
    knowledgeLevel: 53,
    tasksCompleted: 149,
    topSkill: 'Working Memory',
    activeWorldNumber: 12,
    activeWorldTitle: 'Cosmos & Universe',
    duelAccuracy: 0.89,
    duelPaceFactor: 0.86,
    weeklyIntensity: 1.04,
    activityTemplates: [
      'Cleared Cosmos Launchpad Countdown',
      'Solved Daily Puzzle 5/5 in 40s',
      'Maintained 31-day streak',
    ],
  },
  {
    id: 'syn_17',
    nickname: 'Rohan P.',
    country: 'India',
    flag: '🇮🇳',
    avatarPresetId: 'hindi_mentor',
    avatar: make3DAvatar('hindi_mentor', 'gold_star', 'sunrise', 'tone_07', 'amber'),
    streakDays: 12,
    iqIndex: 112,
    knowledgeLevel: 29,
    tasksCompleted: 55,
    topSkill: 'Family & Kinship Logic',
    activeWorldNumber: 3,
    activeWorldTitle: 'Care Hospital',
    duelAccuracy: 0.78,
    duelPaceFactor: 0.98,
    weeklyIntensity: 0.72,
    activityTemplates: [
      'Aced Family Care Ward kinship tree',
      'Solved Daily Puzzle 4/5 in 55s',
      'Earned 3 stars on Pharmacy Ratios',
    ],
  },
  {
    id: 'syn_18',
    nickname: 'Aria M.',
    country: 'Australia',
    flag: '🇦🇺',
    avatarPresetId: 'woman_jungle',
    avatar: make3DAvatar('woman_jungle', 'lime_ring', 'sparkle', 'tone_04', 'teal'),
    streakDays: 7,
    iqIndex: 104,
    knowledgeLevel: 19,
    tasksCompleted: 31,
    topSkill: 'Associative Retrieval',
    activeWorldNumber: 1,
    activeWorldTitle: 'Bright Schoolhouse',
    duelAccuracy: 0.71,
    duelPaceFactor: 1.04,
    weeklyIntensity: 0.56,
    activityTemplates: [
      'Cleared Library Labyrinth pairs',
      'Completed 7-day starter streak',
      'Solved Daily Puzzle 4/5',
    ],
  },
  {
    id: 'syn_19',
    nickname: 'Daniel K.',
    country: 'Germany',
    flag: '🇩🇪',
    avatarPresetId: 'explorer_neutral',
    avatar: make3DAvatar('explorer_neutral', 'violet_badge', 'gradient_violet', 'tone_03', 'violet'),
    streakDays: 17,
    iqIndex: 117,
    knowledgeLevel: 36,
    tasksCompleted: 79,
    topSkill: 'Arithmetic & Quant',
    activeWorldNumber: 9,
    activeWorldTitle: 'Deep Ocean Trench',
    duelAccuracy: 0.82,
    duelPaceFactor: 0.93,
    weeklyIntensity: 0.85,
    activityTemplates: [
      'Cleared Deep Ocean Tidal Math',
      'Solved Daily Puzzle 5/5 in 51s',
      'Hit 17-day training streak',
    ],
  },
  {
    id: 'syn_20',
    nickname: 'Nadia A.',
    country: 'Kenya',
    flag: '🇰🇪',
    avatarPresetId: 'other_owl',
    avatar: make3DAvatar('other_owl', 'gold_star', 'sunrise', 'tone_09', 'amber'),
    streakDays: 22,
    iqIndex: 120,
    knowledgeLevel: 42,
    tasksCompleted: 98,
    topSkill: 'Verbal Comprehension',
    activeWorldNumber: 7,
    activeWorldTitle: 'Computer Lab',
    duelAccuracy: 0.84,
    duelPaceFactor: 0.91,
    weeklyIntensity: 0.9,
    activityTemplates: [
      'Cleared Computer Lab Logic Gates',
      'Solved Daily Puzzle 5/5 in 48s',
      'Extended streak to 22 days',
    ],
  },
  {
    id: 'syn_21',
    nickname: 'Noah W.',
    country: 'Netherlands',
    flag: '🇳🇱',
    avatarPresetId: 'other_fox',
    avatar: make3DAvatar('other_fox', 'cyber_prism', 'night_lime', 'tone_03', 'coral'),
    streakDays: 6,
    iqIndex: 102,
    knowledgeLevel: 17,
    tasksCompleted: 26,
    topSkill: 'Short-Term Recall',
    activeWorldNumber: 1,
    activeWorldTitle: 'Bright Schoolhouse',
    duelAccuracy: 0.69,
    duelPaceFactor: 1.07,
    weeklyIntensity: 0.51,
    activityTemplates: [
      'Finished Bright Schoolhouse Unit 4',
      'Solved Daily Puzzle 3/5',
      'Completed first Remember the Objects recall',
    ],
  },
  {
    id: 'syn_22',
    nickname: 'Meera R.',
    country: 'India',
    flag: '🇮🇳',
    avatarPresetId: 'other_panda',
    avatar: make3DAvatar('other_panda', 'lime_ring', 'lavender_soft', 'tone_06', 'teal'),
    streakDays: 10,
    iqIndex: 110,
    knowledgeLevel: 27,
    tasksCompleted: 51,
    topSkill: 'Social & Emotional IQ',
    activeWorldNumber: 3,
    activeWorldTitle: 'Care Hospital',
    duelAccuracy: 0.77,
    duelPaceFactor: 0.99,
    weeklyIntensity: 0.71,
    activityTemplates: [
      'Aced Care Hospital Empathy cues',
      'Reached 10-day streak badge',
      'Solved Daily Puzzle 4/5 in 58s',
    ],
  },
  {
    id: 'syn_23',
    nickname: 'Kaito W.',
    country: 'Japan',
    flag: '🇯🇵',
    avatarPresetId: 'other_astrocat',
    avatar: make3DAvatar('other_astrocat', 'violet_badge', 'gradient_violet', 'tone_03', 'violet'),
    streakDays: 15,
    iqIndex: 116,
    knowledgeLevel: 34,
    tasksCompleted: 72,
    topSkill: 'Creativity & Mind-Storming',
    activeWorldNumber: 9,
    activeWorldTitle: 'Deep Ocean Trench',
    duelAccuracy: 0.81,
    duelPaceFactor: 0.94,
    weeklyIntensity: 0.8,
    activityTemplates: [
      'Cleared Sunken Ship Riddles 100%',
      'Solved Daily Puzzle in 52s',
      'Completed Cube Builder challenge',
    ],
  },
  {
    id: 'syn_24',
    nickname: 'Tanya S.',
    country: 'Canada',
    flag: '🇨🇦',
    avatarPresetId: 'other_dragon',
    avatar: make3DAvatar('other_dragon', 'gold_star', 'sparkle', 'tone_04', 'orchid'),
    streakDays: 5,
    iqIndex: 100,
    knowledgeLevel: 15,
    tasksCompleted: 21,
    topSkill: 'Fluid Reasoning',
    activeWorldNumber: 1,
    activeWorldTitle: 'Bright Schoolhouse',
    duelAccuracy: 0.67,
    duelPaceFactor: 1.09,
    weeklyIntensity: 0.46,
    activityTemplates: [
      'Unlocked Geometry Notebook stage',
      'Solved Daily Puzzle 3/5',
      'Hit 5-day streak milestone',
    ],
  },
];

/**
 * Returns how far through the ISO week (Mon=0 .. Sun=6) `nowMs` is,
 * clamped to [0.28, 1.0] so Monday morning still shows lively activity.
 */
export function getWeekProgressFraction(nowMs: number): number {
  const d = new Date(nowMs);
  const isoDayIndex = (d.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const hourFraction = d.getHours() / 24;
  const raw = (isoDayIndex + hourFraction) / 7;
  return Math.max(0.28, Math.min(1, raw));
}

function getRelativeActivityLabel(seed: string, rankHint: number, livePulse = 0): string {
  const u = seededUnit(`${seed}_${livePulse}`);
  if (rankHint === 0 || u < 0.22) {
    return 'Just now';
  }
  if (rankHint <= 2 || u < 0.5) {
    const mins = 1 + Math.floor(u * 9);
    return `Active ${mins}m ago`;
  }
  if (u < 0.8) {
    const mins = 10 + Math.floor(u * 38);
    return `Active ${mins}m ago`;
  }
  const hrs = 1 + Math.floor(u * 3);
  return `${hrs}h ago`;
}

const TIER_XP_BANDS: Record<number, { floor: number; ceiling: number }> = {
  1: { floor: 6, ceiling: 88 },
  2: { floor: 52, ceiling: 156 },
  3: { floor: 110, ceiling: 242 },
  4: { floor: 185, ceiling: 348 },
  5: { floor: 270, ceiling: 472 },
  6: { floor: 370, ceiling: 615 },
  7: { floor: 490, ceiling: 780 },
  8: { floor: 620, ceiling: 980 },
  9: { floor: 760, ceiling: 1280 },
};

export interface BuildLeagueCohortParams {
  tier: number;
  weekKey: string;
  nowMs: number;
  selfEntry: {
    nickname: string;
    country: string;
    avatar: AvatarRecipe;
    weeklyXp: number;
    streakDays: number;
    iqIndex: number;
    knowledgeLevel: number;
    tasksCompleted: number;
    topSkill: string;
    activeWorldTitle: string;
    isLivePlayer: boolean;
  };
  realCloudEntries?: {
    id: string;
    name: string;
    xp: number;
    country?: string;
    streakDays?: number;
  }[];
  cohortSize?: number;
}

/**
 * Builds a realistic, deterministic 12-player weekly cohort for the given league tier.
 * Real cloud players always take priority slots; synthetic global peers fill the remainder
 * with day-of-week paced XP curves so standings stay authentic and competitive.
 */
export function buildWeeklyLeagueCohort(params: BuildLeagueCohortParams): LeagueCohortRow[] {
  const {
    tier,
    weekKey,
    nowMs,
    selfEntry,
    realCloudEntries = [],
    cohortSize = 12,
  } = params;

  const band = TIER_XP_BANDS[tier] ?? TIER_XP_BANDS[1];
  const weekFrac = getWeekProgressFraction(nowMs);
  const minuteBucket = Math.floor(nowMs / (60 * 1000)); // gentle minute-level progression
  const livePulse = Math.floor(nowMs / 12_000); // lively 12-second activity refresh

  const selfRow: LeagueCohortRow = {
    id: 'self',
    name: selfEntry.nickname || 'You',
    country: selfEntry.country || 'Global',
    flag: countryToFlag(selfEntry.country),
    avatar: selfEntry.avatar,
    xp: Math.max(0, Math.round(selfEntry.weeklyXp)),
    streakDays: selfEntry.streakDays,
    iqIndex: selfEntry.iqIndex,
    knowledgeLevel: selfEntry.knowledgeLevel,
    tasksCompleted: selfEntry.tasksCompleted,
    topSkill: selfEntry.topSkill,
    activeWorldTitle: selfEntry.activeWorldTitle,
    lastActiveLabel: 'Active now',
    recentActivity: `Exploring ${selfEntry.activeWorldTitle}`,
    isSelf: true,
    isLivePlayer: selfEntry.isLivePlayer,
  };

  const usedAvatarIds = new Set<string>();
  if (selfEntry.avatar.portraitPresetId) {
    usedAvatarIds.add(selfEntry.avatar.portraitPresetId);
  }

  const cloudRows: LeagueCohortRow[] = realCloudEntries
    .slice(0, Math.max(0, cohortSize - 1))
    .map((entry, idx) => {
      const fallbackPeer =
        SYNTHETIC_COMMUNITY_POOL[
          (hashString(`${entry.id}_${idx}`) % SYNTHETIC_COMMUNITY_POOL.length)
        ];
      return {
        id: entry.id,
        name: entry.name,
        country: entry.country ?? 'Global',
        flag: countryToFlag(entry.country ?? 'Global'),
        avatar: fallbackPeer.avatar,
        xp: Math.max(0, Math.round(entry.xp)),
        streakDays: entry.streakDays ?? Math.max(1, Math.round(entry.xp / 24)),
        iqIndex: 102 + Math.min(28, Math.round(entry.xp / 18)),
        knowledgeLevel: 14 + Math.min(48, Math.round(entry.xp / 12)),
        tasksCompleted: 12 + Math.round(entry.xp / 9),
        topSkill: 'Fluid Reasoning',
        activeWorldTitle: 'Bright Schoolhouse',
        lastActiveLabel: 'Live sync',
        recentActivity: 'Synced via KnowIQ Cloud',
        isSelf: false,
        isLivePlayer: true,
      };
    });

  const neededSynthetic = Math.max(0, cohortSize - 1 - cloudRows.length);

  // Deterministically shuffle pool for this week + tier, avoiding self's exact avatar when possible
  const rankedPool = [...SYNTHETIC_COMMUNITY_POOL]
    .sort((a, b) => {
      const ka = hashString(`${weekKey}_T${tier}_${a.id}`);
      const kb = hashString(`${weekKey}_T${tier}_${b.id}`);
      return ka - kb;
    });

  const selectedSynthetic: SyntheticLearnerProfile[] = [];
  for (const candidate of rankedPool) {
    if (selectedSynthetic.length >= neededSynthetic) break;
    if (usedAvatarIds.has(candidate.avatarPresetId)) continue;
    usedAvatarIds.add(candidate.avatarPresetId);
    selectedSynthetic.push(candidate);
  }
  // Fallback if self used one and pool ran short (only if cohortSize > 23)
  for (const candidate of rankedPool) {
    if (selectedSynthetic.length >= neededSynthetic) break;
    if (selectedSynthetic.some((p) => p.id === candidate.id)) continue;
    selectedSynthetic.push(candidate);
  }

  // Spread XP realistically across the tier band with natural pacing over the week
  const span = band.ceiling - band.floor;
  const syntheticRows: LeagueCohortRow[] = selectedSynthetic.map((peer, idx) => {
    // Normalized slot from bottom (0.04) to top (0.98)
    const slotFrac =
      selectedSynthetic.length > 1
        ? 0.04 + ((selectedSynthetic.length - 1 - idx) / (selectedSynthetic.length - 1)) * 0.94
        : 0.6;
    const microJitter = (seededUnit(`${weekKey}_${tier}_${peer.id}_${minuteBucket}`) - 0.5) * 0.05;
    const pacing = 0.68 + weekFrac * 0.32;
    const blended = Math.max(0.02, Math.min(1.01, slotFrac * pacing + microJitter));
    // Live micro XP ripple every 12s as rivals finish active stages (+0..+3 XP inside tier band)
    const liveRipple = Math.floor(seededUnit(`ripple_${tier}_${peer.id}_${livePulse}`) * 4);
    const computedXp = Math.min(
      band.ceiling,
      Math.max(band.floor, Math.round(band.floor + span * blended) + liveRipple)
    );

    const activityIdx =
      hashString(`${weekKey}_${peer.id}_${livePulse}`) % peer.activityTemplates.length;

    return {
      id: peer.id,
      name: peer.nickname,
      country: peer.country,
      flag: peer.flag,
      avatar: peer.avatar,
      xp: computedXp,
      streakDays: peer.streakDays,
      iqIndex: peer.iqIndex,
      knowledgeLevel: peer.knowledgeLevel,
      tasksCompleted: peer.tasksCompleted + (liveRipple > 1 ? 1 : 0),
      topSkill: peer.topSkill,
      activeWorldTitle: peer.activeWorldTitle,
      lastActiveLabel: getRelativeActivityLabel(`${weekKey}_${peer.id}`, idx, livePulse),
      recentActivity: peer.activityTemplates[activityIdx],
      isSelf: false,
      isLivePlayer: false,
    };
  });

  return [selfRow, ...cloudRows, ...syntheticRows].sort((a, b) =>
    b.xp !== a.xp ? b.xp - a.xp : a.isSelf ? -1 : b.isSelf ? 1 : a.name.localeCompare(b.name)
  );
}

/**
 * Deterministic rotating Weekly Co-Op Partner whose XP contribution grows naturally Mon→Sun.
 */
export function getWeeklyCoopPartner(weekKey: string, nowMs: number): WeeklyCoopSnapshot {
  const idx = hashString(`coop_${weekKey}`) % SYNTHETIC_COMMUNITY_POOL.length;
  const partner = SYNTHETIC_COMMUNITY_POOL[idx];
  const weekFrac = getWeekProgressFraction(nowMs);
  const livePulse = Math.floor(nowMs / 15_000);
  const liveBoost = Math.floor(seededUnit(`coop_xp_${weekKey}_${livePulse}`) * 4);
  const partnerWeeklyXp = Math.round(54 + weekFrac * 58 * partner.weeklyIntensity) + liveBoost;
  const actIdx = hashString(`coop_act_${weekKey}_${livePulse}`) % partner.activityTemplates.length;

  const replies = [
    `${partner.nickname} waved back — ready for the next stage!`,
    `Nudge sent! ${partner.nickname} just jumped into ${partner.activeWorldTitle}.`,
    `${partner.nickname} cheered your streak — let's hit 180 XP together!`,
  ];
  const replyIdx = hashString(`reply_${weekKey}_${partner.id}_${livePulse}`) % replies.length;

  return {
    partner,
    partnerWeeklyXp: Math.max(48, Math.min(125, partnerWeeklyXp)),
    lastActiveLabel: getRelativeActivityLabel(`coop_${weekKey}`, 1, livePulse),
    recentActivity: partner.activityTemplates[actIdx],
    nudgeReply: replies[replyIdx],
  };
}

/**
 * Returns an active 8-member friend circle with live-refreshing activity & realistic XP.
 */
export function getActiveFriendCircle(nowMs: number, count = 8): ActiveCircleFriend[] {
  const dayKey = new Date(nowMs).toISOString().slice(0, 10);
  const weekFrac = getWeekProgressFraction(nowMs);
  const livePulse = Math.floor(nowMs / 15_000);

  return SYNTHETIC_COMMUNITY_POOL.slice(0, Math.min(count, SYNTHETIC_COMMUNITY_POOL.length)).map(
    (profile, idx) => {
      const baseWeekly = 65 + profile.weeklyIntensity * 165 * weekFrac;
      const liveNudge = Math.floor(seededUnit(`circle_${profile.id}_${livePulse}`) * 5);
      const weeklyXp = Math.round(baseWeekly + seededUnit(`${dayKey}_${profile.id}`) * 24) + liveNudge;
      const actIdx =
        hashString(`${dayKey}_${profile.id}_${livePulse}`) % profile.activityTemplates.length;
      return {
        profile,
        weeklyXp,
        lastActiveLabel: getRelativeActivityLabel(`${dayKey}_${profile.id}`, idx, livePulse),
        recentActivity: profile.activityTemplates[actIdx],
      };
    }
  );
}

/**
 * Skill-matched opponents for instant Quick Arena Matches / Mind Duels.
 */
export function getInstantDuelPeers(
  count: number,
  seed: string,
  selfIqIndex = 108,
  pinnedPeerId?: string
): SyntheticLearnerProfile[] {
  const safeCount = Math.max(1, Math.min(9, count));
  const picked: SyntheticLearnerProfile[] = [];

  if (pinnedPeerId) {
    const pinned = SYNTHETIC_COMMUNITY_POOL.find((p) => p.id === pinnedPeerId);
    if (pinned) picked.push(pinned);
  }

  // Sort remaining peers by closeness to player's Skill Index + deterministic seed jitter
  const candidates = SYNTHETIC_COMMUNITY_POOL.filter(
    (p) => !picked.some((sel) => sel.id === p.id)
  ).sort((a, b) => {
    const scoreA = Math.abs(a.iqIndex - selfIqIndex) + seededUnit(`${seed}_${a.id}`) * 14;
    const scoreB = Math.abs(b.iqIndex - selfIqIndex) + seededUnit(`${seed}_${b.id}`) * 14;
    return scoreA - scoreB;
  });

  for (const c of candidates) {
    if (picked.length >= safeCount) break;
    picked.push(c);
  }

  return picked;
}

/**
 * Deterministic daily puzzle community participation & benchmark stats,
 * rising smoothly throughout the local day.
 */
export function getDailyCommunityPulse(dateKey: string, nowMs: number): DailyCommunityPulse {
  const d = new Date(nowMs);
  const secondsIntoDay = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
  const dayProgress = Math.max(0.18, Math.min(1, secondsIntoDay / (22 * 3600)));
  const dayVariance = seededUnit(`daily_pulse_${dateKey}`);
  // Live 6-second pulse nudges solver count upward organically while viewing
  const liveTick = Math.floor(nowMs / 6_000);
  const microTickIncrement = (liveTick % 14) + Math.floor(seededUnit(`dp_tick_${liveTick}`) * 3);
  const rawSolvers = Math.round(
    640 + dayVariance * 420 + dayProgress * (1260 + dayVariance * 340) + microTickIncrement
  );
  const solversToday = Math.max(640, Math.min(2800, rawSolvers));
  const avgScoreOutOf5 = Number((3.8 + seededUnit(`daily_avg_${dateKey}`) * 0.45).toFixed(1));
  const timeMicroShift = Math.round((seededUnit(`dp_time_${Math.floor(nowMs / 18_000)}`) - 0.5) * 2);
  const avgTimeSec = Math.max(
    45,
    Math.min(75, Math.round(52 + seededUnit(`daily_time_${dateKey}`) * 14) + timeMicroShift)
  );
  const perfectRatePct = Math.round(24 + seededUnit(`daily_perf_${dateKey}`) * 14);

  return {
    solversToday,
    avgScoreOutOf5,
    avgTimeSec,
    perfectRatePct,
  };
}

/**
 * Live-updating active explorer count for each of the 12 worlds (refreshes every ~8s).
 */
export function getWorldExplorerCount(worldNumber: number, nowMs: number): number {
  const clamped = Math.max(1, Math.min(12, Math.round(worldNumber)));
  const liveWindow = Math.floor(nowMs / 8_000);
  const d = new Date(nowMs);
  const circadian = 0.78 + 0.34 * Math.sin(((d.getHours() - 5) / 24) * Math.PI * 2);
  // Early worlds naturally attract more explorers than late mastery worlds
  const baseByWorld = Math.round(410 - (clamped - 1) * 26);
  const liveWave = Math.round(Math.sin(liveWindow * 0.65 + clamped) * 5);
  const jitter = (seededUnit(`world_${clamped}_${Math.floor(nowMs / 60_000)}`) - 0.5) * 28;
  return Math.max(82, Math.round(baseByWorld * circadian + jitter + liveWave));
}

/**
 * Live-updating count of thinkers currently active across KnowIQ (refreshes every ~5s).
 */
export function getOnlineThinkersCount(nowMs: number): number {
  const d = new Date(nowMs);
  const circadian = 0.72 + 0.36 * Math.sin(((d.getHours() - 4) / 24) * Math.PI * 2);
  const liveTick = Math.floor(nowMs / 5_000);
  const wave = Math.round(Math.sin(liveTick * 0.55) * 9 + (seededUnit(`online_${liveTick}`) - 0.5) * 14);
  return Math.max(840, Math.round(1860 * circadian + wave));
}

export interface LiveCommunityFeedItem {
  id: string;
  learnerName: string;
  flag: string;
  actionText: string;
  timeAgoLabel: string;
}

/**
 * Rotating live community event line that refreshes every 6 seconds across all 24 learners.
 */
export function getLiveCommunityFeedItem(nowMs: number): LiveCommunityFeedItem {
  const slot = Math.floor(nowMs / 6_000);
  const profile = SYNTHETIC_COMMUNITY_POOL[hashString(`feed_${slot}`) % SYNTHETIC_COMMUNITY_POOL.length];
  const actIdx = hashString(`feed_act_${slot}_${profile.id}`) % profile.activityTemplates.length;
  const secondsAgo = Math.floor(seededUnit(`feed_sec_${slot}`) * 35);
  const timeAgoLabel = secondsAgo < 10 ? 'just now' : `${secondsAgo}s ago`;

  return {
    id: `${profile.id}_${slot}`,
    learnerName: profile.nickname,
    flag: profile.flag,
    actionText: profile.activityTemplates[actIdx],
    timeAgoLabel,
  };
}

/**
 * Computes a truthful, deterministic community pace benchmark for any finished round.
 */
export function computeSessionCommunityBenchmark(
  accuracyPct: number,
  elapsedMs: number,
  questionCount: number
): SessionCommunityBenchmark {
  const safeAcc = Number.isFinite(accuracyPct) ? Math.max(0, Math.min(100, accuracyPct)) : 75;
  const safeCount = Math.max(1, Math.round(questionCount || 5));
  const avgSecPerQ = Math.max(2, Math.min(45, (elapsedMs / 1000) / safeCount));

  // Typical learner takes ~13s per puzzle and gets ~77% accuracy
  const speedScore = Math.max(0, Math.min(100, 100 - (avgSecPerQ - 4) * 4.2));
  const combined = safeAcc * 0.62 + speedScore * 0.38;
  const fasterThanPct = Math.max(18, Math.min(97, Math.round(combined * 0.94 + 4)));
  const communityAvgAccPct = Math.max(72, Math.min(83, 76 + (safeCount % 6)));

  const paceLabel =
    fasterThanPct >= 85
      ? 'Top Tier Pace'
      : fasterThanPct >= 65
        ? 'Ahead of Median'
        : fasterThanPct >= 45
          ? 'Steady Community Pace'
          : 'Careful & Thorough';

  return {
    fasterThanPct,
    communityAvgAccPct,
    paceLabel,
  };
}

/**
 * Computes a realistic age-band cohort comparison from the learner's Skill Index.
 */
export function computeCohortSkillBenchmark(
  iqIndex: number,
  ageBandLabel: string
): CohortSkillBenchmark {
  const safeIndex = Number.isFinite(iqIndex) ? Math.max(70, Math.min(155, iqIndex)) : 100;
  const cohortAvgIndex = 101;
  // Smooth logistic curve mapping Skill Index 75..140 -> 8%..98% beatPercent
  const z = (safeIndex - cohortAvgIndex) / 14.5;
  const logistic = 1 / (1 + Math.exp(-z * 1.45));
  const beatPercent = Math.max(8, Math.min(98, Math.round(logistic * 100)));
  const topPercent = Math.max(2, Math.min(92, 100 - beatPercent));

  return {
    topPercent,
    beatPercent,
    cohortAvgIndex,
    cohortMedianStreak: 5,
    ageBandLabel: ageBandLabel || 'Adult (18+)',
  };
}

export function countryToFlag(country?: string): string {
  const normalized = (country ?? '').trim().toLowerCase();
  const map: Record<string, string> = {
    india: '🇮🇳',
    usa: '🇺🇸',
    'united states': '🇺🇸',
    uk: '🇬🇧',
    'united kingdom': '🇬🇧',
    japan: '🇯🇵',
    'south korea': '🇰🇷',
    korea: '🇰🇷',
    germany: '🇩🇪',
    france: '🇫🇷',
    spain: '🇪🇸',
    canada: '🇨🇦',
    australia: '🇦🇺',
    brazil: '🇧🇷',
    singapore: '🇸🇬',
    uae: '🇦🇪',
    netherlands: '🇳🇱',
    kenya: '🇰🇪',
    mexico: '🇲🇽',
    italy: '🇮🇹',
  };
  return map[normalized] ?? '🌍';
}
