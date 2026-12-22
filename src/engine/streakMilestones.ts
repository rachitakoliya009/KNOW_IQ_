export interface StreakMilestoneSpec {
  days: number;
  title: string;
  subtitle: string;
  rewardSparks: number;
  grantsFreeze: boolean;
  accentHex: string;
}

export const STREAK_MILESTONES: readonly StreakMilestoneSpec[] = [
  {
    days: 3,
    title: 'Spark Starter',
    subtitle: 'Three days in a row — your daily habit is officially underway!',
    rewardSparks: 20,
    grantsFreeze: false,
    accentHex: '#F59E0B',
  },
  {
    days: 7,
    title: 'Week Warrior',
    subtitle: 'A full week of sharp daily focus! Here is a Streak Freeze shield.',
    rewardSparks: 35,
    grantsFreeze: true,
    accentHex: '#F97316',
  },
  {
    days: 14,
    title: 'Fortnight Focus',
    subtitle: 'Two unstoppable weeks — your mind is building real momentum.',
    rewardSparks: 50,
    grantsFreeze: true,
    accentHex: '#EF4444',
  },
  {
    days: 30,
    title: 'Monthly Master',
    subtitle: 'Thirty straight days! You are in rare company for daily consistency.',
    rewardSparks: 100,
    grantsFreeze: true,
    accentHex: '#8B5CF6',
  },
  {
    days: 50,
    title: 'Golden Flame',
    subtitle: 'Fifty days strong — a true daily thinker.',
    rewardSparks: 150,
    grantsFreeze: true,
    accentHex: '#EAB308',
  },
  {
    days: 100,
    title: 'Century Mind',
    subtitle: 'One hundred days of focused training. Incredible dedication!',
    rewardSparks: 250,
    grantsFreeze: true,
    accentHex: '#06B6D4',
  },
  {
    days: 365,
    title: 'Year of Genius',
    subtitle: '365 consecutive days of growth — legendary milestone achieved.',
    rewardSparks: 500,
    grantsFreeze: true,
    accentHex: '#10B981',
  },
] as const;

export const STREAK_MILESTONES_STORAGE_KEY = 'knowiq_streak_milestones_v1';

/** Returns the exact milestone matching `days`, or null if not a milestone day. */
export function getMilestoneForStreak(days: number): StreakMilestoneSpec | null {
  return STREAK_MILESTONES.find((m) => m.days === days) ?? null;
}

/** Finds the upcoming streak milestone and progress percentage from the previous milestone. */
export function getNextStreakMilestone(currentStreak: number): {
  milestone: StreakMilestoneSpec;
  daysRemaining: number;
  progressPct: number;
} | null {
  const safeDays = Math.max(0, Math.floor(currentStreak));
  const nextIdx = STREAK_MILESTONES.findIndex((m) => m.days > safeDays);
  if (nextIdx === -1) return null;
  const milestone = STREAK_MILESTONES[nextIdx];
  const prevDays = nextIdx > 0 ? STREAK_MILESTONES[nextIdx - 1].days : 0;
  const span = Math.max(1, milestone.days - prevDays);
  const progressPct = Math.max(0, Math.min(100, Math.round(((safeDays - prevDays) / span) * 100)));
  return {
    milestone,
    daysRemaining: milestone.days - safeDays,
    progressPct,
  };
}

/** Returns the newly crossed milestone when streak advances from `prevStreak` to `nextStreak`. */
export function findNewlyCrossedMilestone(
  prevStreak: number,
  nextStreak: number,
  alreadyCelebrated: readonly number[] = []
): StreakMilestoneSpec | null {
  if (nextStreak <= prevStreak) return null;
  const exact = getMilestoneForStreak(nextStreak);
  if (!exact) return null;
  if (alreadyCelebrated.includes(exact.days)) return null;
  return exact;
}

export function buildMilestoneShareText(
  milestone: StreakMilestoneSpec,
  inviteCode: string,
  skillIndex?: number
): string {
  const parts = [
    `I just hit a ${milestone.days}-day brain streak (${milestone.title}) on KnowIQ!`,
    skillIndex !== undefined ? `Skill Index: ${skillIndex}` : null,
    inviteCode ? `Join me with code ${inviteCode} for +15 Welcome Sparks.` : 'Come train your mind with me!',
  ].filter(Boolean);
  return parts.join(' ');
}

export function loadCelebratedMilestones(): number[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(STREAK_MILESTONES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  } catch {
    return [];
  }
}

export function saveCelebratedMilestone(days: number): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const prev = loadCelebratedMilestones();
    if (prev.includes(days)) return;
    const next = [...prev, days].sort((a, b) => a - b);
    localStorage.setItem(STREAK_MILESTONES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}
