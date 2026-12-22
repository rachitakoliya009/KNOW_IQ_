import { ChapterPathTheme } from '../types/knowiq';

export type UnitTransitionVariant = 'river' | 'mountain' | 'rope' | 'sprint';

export const UNIT_TRANSITION_VARIANTS: readonly UnitTransitionVariant[] = [
  'river',
  'mountain',
  'rope',
  'sprint',
] as const;

let lastPickedUnitVariant: UnitTransitionVariant | null = null;

/** Randomly selects one of the 4 unit adventure scenes without repeating the previous one back-to-back. */
export function pickRandomUnitTransition(rng: () => number = Math.random): UnitTransitionVariant {
  const pool = lastPickedUnitVariant
    ? UNIT_TRANSITION_VARIANTS.filter((v) => v !== lastPickedUnitVariant)
    : [...UNIT_TRANSITION_VARIANTS];
  const idx = Math.floor(rng() * pool.length) % pool.length;
  const chosen = pool[idx] ?? 'sprint';
  lastPickedUnitVariant = chosen;
  return chosen;
}

export type ActiveTransitionState =
  | {
      id: string;
      kind: 'CHAPTER_CLOUD_WIPE';
      fromTitle: string;
      toTitle: string;
      planetName: string;
      toEmoji: string;
      worldNumber?: number;
      pathTheme?: ChapterPathTheme;
      direction?: 'forward' | 'backward';
      accentColorHex: string;
      onCommit: () => void;
    }
  | {
      id: string;
      kind: 'UNIT_AVATAR_JUMP';
      fromUnitLabel: string;
      fromEmoji: string;
      toUnitLabel: string;
      toEmoji: string;
      worldNumber?: number;
      pathTheme?: ChapterPathTheme;
      unitVariant?: UnitTransitionVariant;
      accentColorHex: string;
      onCommit: () => void;
    };
