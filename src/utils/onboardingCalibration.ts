import { AreaProgress, CognitiveAreaId, QuestionItem } from '../types/knowiq';
import { areaLevelFromRating, updateAreaElo } from '../engine/eloEngine';

export interface StarterCalibrationOutcome {
  item: QuestionItem;
  correct: boolean;
  timeTakenMs: number;
}

export interface OnboardingCalibrationPayload {
  outcomes: StarterCalibrationOutcome[];
  xpEarned: number;
  sparksEarned: number;
  teaserSolved: boolean;
  widgetPinned?: boolean;
}

/**
 * Pure Elo calibration helper extracted from OnboardingFlow so returning
 * players never download OnboardingFlow or motion/react during cold start.
 */
export function applyStarterCalibration(
  baseAreas: Record<CognitiveAreaId, AreaProgress>,
  outcomes: StarterCalibrationOutcome[]
): Record<CognitiveAreaId, AreaProgress> {
  const next: Record<CognitiveAreaId, AreaProgress> = { ...baseAreas };
  for (const outcome of outcomes) {
    const areaId = outcome.item.area;
    const prev = next[areaId] ?? {
      area: areaId,
      rating: 840,
      totalAttempts: 0,
      recentResults: [],
      historyRatings: [840],
      starterLevel: 1,
    };
    const optionCount =
      outcome.item.type === 'MEMORY_GRID' ? 0 : Math.max(0, outcome.item.options.length);
    const nextRating = Math.round(
      updateAreaElo(
        prev.rating,
        prev.totalAttempts,
        outcome.item.itemRating,
        outcome.correct,
        optionCount,
        areaId,
        outcome.timeTakenMs
      )
    );
    next[areaId] = {
      ...prev,
      rating: nextRating,
      totalAttempts: prev.totalAttempts + 1,
      recentResults: [...prev.recentResults, outcome.correct].slice(-20),
      historyRatings: [...prev.historyRatings, nextRating].slice(-30),
      starterLevel: areaLevelFromRating(nextRating),
    };
  }
  return next;
}
