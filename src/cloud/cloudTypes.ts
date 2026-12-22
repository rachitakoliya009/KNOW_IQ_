import {
  AppThemeMode,
  AreaProgress,
  CognitiveAreaId,
  GameProgressState,
  InviteRewardState,
  ResourceTimerState,
  ReviewEntry,
  StreakState,
  UserProfile,
} from '../types/knowiq';

export interface PersistedAppState {
  profile: UserProfile;
  themeMode: AppThemeMode;
  streak: StreakState;
  gameProgress: GameProgressState;
  resources: ResourceTimerState;
  inviteRewards: InviteRewardState;
  areaProgress: Record<CognitiveAreaId, AreaProgress>;
  reviewEntries: Record<string, ReviewEntry>;
}

export interface CloudLeagueEntry {
  userId: string;
  nickname: string;
  country: string;
  weekKey: string;
  weeklyXp: number;
  skillIndex: number;
  leagueTier: number;
  streakDays: number;
}

export interface CloudChallengeRoom {
  roomCode: string;
  hostUid: string;
  hostName: string;
  title: string;
  mode: 'TRIVIA' | 'PUZZLE_RUSH' | 'MIXED';
  worldId: string;
  questionCount: number;
  timeLimitSeconds: number;
  seed: number;
  status: 'WAITING' | 'ACTIVE' | 'FINISHED';
  participantUids: string[];
  hostFinished: boolean;
  hostScore: number;
  hostCorrect: number;
  hostElapsedMs: number;
  guestFinished: boolean;
  guestScore: number;
  guestCorrect: number;
  guestElapsedMs: number;
  guestUid?: string;
  guestName?: string;
  winnerUid?: string;
  winnerName?: string;
}

export function getIsoWeekKey(date: Date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}
