import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  Check,
  Clock,
  Cloud,
  Copy,
  Crown,
  Gift,
  Heart,
  Lightbulb,
  Link2,
  Lock,
  LogIn,
  Play,
  RefreshCw,
  Share2,
  ShieldCheck,
  Swords,
  Ticket,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  AGE_MODES,
  AvatarRecipe,
  CompetitionParticipant,
  CompetitionRoom,
  InviteRewardState,
  LeagueWeekOutcome,
  UserProfile,
  effectiveAgeMode,
} from '../types/knowiq';
import {
  CloudChallengeRoom,
  CloudLeagueEntry,
  fetchMyRecentDuels,
  fetchWeeklyCohortLeague,
  getIsoWeekKey,
} from '../cloud/knowiqCloud';
import {
  LeagueCohortRow,
  buildWeeklyLeagueCohort,
  countryToFlag,
  getActiveFriendCircle,
  getInstantDuelPeers,
  getOnlineThinkersCount,
  getWeeklyCoopPartner,
} from '../engine/syntheticCommunity';
import { AvatarPortrait, resolveAvatarShareUrl } from '../components/AvatarRenderer';
import { League3DShield } from '../components/RealWorld3DBadge';
import { ShareStoryModal } from '../components/ShareStoryModal';
import { ShareAnywhereModal } from '../components/ShareAnywhereModal';
import { NativeFeedAdCard } from '../components/NativeFeedAdCard';
import { formatCountdown } from '../utils/formatCountdown';
import { getCopyDeck } from '../data/i18n';
import { getUiStrings } from '../data/uiStrings';
import { copyTextSafely } from '../utils/clipboard';
import {
  KnowIqShareCardData,
  buildViralScorecardMessage,
  renderKnowIqShareCardBlob,
} from '../utils/shareCardGenerator';
import {
  buildInviteSharePayload,
  buildInviteShareText,
  buildInviteUrl,
  buildWhatsAppShareUrl,
} from '../utils/shareLoop';
import { useUnifiedShare } from '../hooks/useUnifiedShare';
import { isValidDuelRoomCode } from '../utils/stateSanitizer';

export interface LeagueSpec {
  tier: number;
  name: string;
  emoji: string;
  minWeeklyXp: number;
  tagline: string;
  accentHex: string;
  arenaGradient: string;
}

export const KNOWIQ_LEAGUES: LeagueSpec[] = [
  {
    tier: 1,
    name: 'Spark League',
    emoji: '🌱',
    minWeeklyXp: 0,
    tagline: 'Starter Arena · No Demotion',
    accentHex: '#D97706',
    arenaGradient: 'linear-gradient(145deg, #2C1810 0%, #161820 60%, #0F1115 100%)',
  },
  {
    tier: 2,
    name: 'Pulse League',
    emoji: '⚡',
    minWeeklyXp: 70,
    tagline: 'Rising Rhythm',
    accentHex: '#94A3B8',
    arenaGradient: 'linear-gradient(145deg, #162238 0%, #161820 60%, #0F1115 100%)',
  },
  {
    tier: 3,
    name: 'Amber League',
    emoji: '🔶',
    minWeeklyXp: 150,
    tagline: 'Golden Stride',
    accentHex: '#F59E0B',
    arenaGradient: 'linear-gradient(145deg, #3B2208 0%, #161820 60%, #0F1115 100%)',
  },
  {
    tier: 4,
    name: 'Emerald League',
    emoji: '💚',
    minWeeklyXp: 240,
    tagline: 'Sharp Focus',
    accentHex: '#10B981',
    arenaGradient: 'linear-gradient(145deg, #092F24 0%, #161820 60%, #170E38 100%)',
  },
  {
    tier: 5,
    name: 'Sapphire League',
    emoji: '💎',
    minWeeklyXp: 350,
    tagline: 'Deep Clarity',
    accentHex: '#38BDF8',
    arenaGradient: 'linear-gradient(145deg, #0A2547 0%, #161820 60%, #0F1115 100%)',
  },
  {
    tier: 6,
    name: 'Ruby League',
    emoji: '❤️‍🔥',
    minWeeklyXp: 470,
    tagline: 'Crimson Drive',
    accentHex: '#F43F5E',
    arenaGradient: 'linear-gradient(145deg, #3E0F24 0%, #161820 60%, #0F1115 100%)',
  },
  {
    tier: 7,
    name: 'Orbit League',
    emoji: '🪐',
    minWeeklyXp: 610,
    tagline: 'High Velocity',
    accentHex: '#A855F7',
    arenaGradient: 'linear-gradient(145deg, #161820 0%, #161820 60%, #0F1115 100%)',
  },
  {
    tier: 8,
    name: 'Nova League',
    emoji: '🌟',
    minWeeklyXp: 780,
    tagline: 'Starlight Elite',
    accentHex: '#22D3EE',
    arenaGradient: 'linear-gradient(145deg, #082F3F 0%, #161820 60%, #0F1115 100%)',
  },
  {
    tier: 9,
    name: 'Apex Crown League',
    emoji: '👑',
    minWeeklyXp: 960,
    tagline: 'Grand Summit',
    accentHex: '#FACC15',
    arenaGradient: 'linear-gradient(145deg, #2F2107 0%, #161820 60%, #0F1115 100%)',
  },
];

export function getLeagueByTier(tier: number): LeagueSpec {
  const safeTier = Math.max(1, Math.min(KNOWIQ_LEAGUES.length, Math.round(tier || 1)));
  return KNOWIQ_LEAGUES[safeTier - 1] ?? KNOWIQ_LEAGUES[0];
}

export function getLeagueForWeeklyXp(weeklyXp: number): LeagueSpec {
  let active = KNOWIQ_LEAGUES[0];
  for (const l of KNOWIQ_LEAGUES) {
    if (weeklyXp >= l.minWeeklyXp) active = l;
  }
  return active;
}

export type LeagueZone = 'promotion' | 'safe' | 'demotion';

export function getLeagueZone(rank: number, totalRows: number, tier?: number): LeagueZone {
  if (rank <= 3) return 'promotion';
  // Bottom starter league (Tier 1) never demotes
  if (tier === 1) return 'safe';
  if (totalRows >= 9 && rank >= totalRows - 2) return 'demotion';
  if (totalRows >= 6 && rank >= totalRows - 1) return 'demotion';
  return 'safe';
}

export function getWeeklyLeagueCountdown(nowMs: number): string {
  const now = new Date(nowMs);
  const daysUntilSunday = (7 - now.getDay()) % 7;
  const endOfWeek = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysUntilSunday,
    23,
    59,
    59,
    999
  );
  const diffMs = Math.max(0, endOfWeek.getTime() - nowMs);
  const totalHours = Math.floor(diffMs / 3600000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const mins = Math.floor((diffMs % 3600000) / 60000);
  if (days > 0) return `${days}d ${hours}h left`;
  return `${hours}h ${mins}m left`;
}

interface ScorecardData {
  isSelf: boolean;
  peerId?: string;
  nickname: string;
  country: string;
  flag?: string;
  avatar: AvatarRecipe;
  iqIndex: number;
  knowledgeLevel: number;
  tasksCompleted: number;
  streakDays: number;
  weeklyXp: number;
  totalXp: number;
  league: LeagueSpec;
  topSkill?: string;
  activeWorldTitle?: string;
  recentActivity?: string;
}

export const FriendsScreen: React.FC<{
  profile: UserProfile;
  weeklyXp: number;
  totalXp: number;
  streakDays: number;
  leagueTier?: number;
  lastLeagueOutcome?: LeagueWeekOutcome | null;
  onDismissLeagueOutcome?: () => void;
  iqIndex: number;
  knowledgeLevel: number;
  tasksCompleted: number;
  calibrationLabel: string;
  topSkill: string;
  percentileLabel: string;
  chapterTitle: string;
  inviteRewards: InviteRewardState;
  unlimitedHintsActive: boolean;
  unlimitedHeartsActive: boolean;
  cloudUid?: string | null;
  claimedCoopWeeks?: string[];
  onClaimWeeklyCoop?: (weekKey: string, sparks: number, doubleXpMinutes: number) => void;
  onSignInGoogle?: () => Promise<void>;
  onCreateCloudDuel?: (questionCount: 5 | 8 | 10) => Promise<void>;
  onOpenCloudDuel?: (roomCode: string) => void;
  onSimulateFriendJoin: () => void;
  onStartCompetition: (room: CompetitionRoom) => void;
  onReturnHome?: () => void;
  initialTab?: 'league' | 'duels' | 'invite';
}> = ({
  profile,
  weeklyXp,
  totalXp,
  streakDays,
  leagueTier = 1,
  lastLeagueOutcome = null,
  onDismissLeagueOutcome,
  iqIndex,
  knowledgeLevel,
  tasksCompleted,
  calibrationLabel,
  topSkill,
  percentileLabel,
  chapterTitle,
  inviteRewards,
  unlimitedHintsActive,
  unlimitedHeartsActive,
  cloudUid,
  claimedCoopWeeks = [],
  onClaimWeeklyCoop,
  onSignInGoogle,
  onCreateCloudDuel,
  onOpenCloudDuel,
  onSimulateFriendJoin,
  onStartCompetition,
  onReturnHome,
  initialTab = 'league',
}) => {
  const [friendsTab, setFriendsTab] = useState<'league' | 'duels' | 'invite'>(initialTab);
  const [copiedComp, setCopiedComp] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [cloudDuelCodeInput, setCloudDuelCodeInput] = useState('');
  const [joinMessage, setJoinMessage] = useState<string | null>(null);
  const [nudgedId, setNudgedId] = useState<string | null>(null);
  const [selectedScorecard, setSelectedScorecard] = useState<ScorecardData | null>(null);
  const [scorecardStatFocus, setScorecardStatFocus] = useState<'iq' | 'level' | 'tasks' | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [sharingScorecard, setSharingScorecard] = useState(false);
  const {
    shareDrawerPayload,
    copiedKey,
    share: triggerUnifiedShare,
    copy: copyUnified,
    closeShareDrawer,
  } = useUnifiedShare(1800);
  const copiedInvite = copiedKey === 'invite-share';
  const copiedCodeOnly = copiedKey === 'invite-code';
  const [nowMs, setNowMs] = useState(Date.now());
  const [cloudLeague, setCloudLeague] = useState<CloudLeagueEntry[]>([]);
  const [loadingLeague, setLoadingLeague] = useState(false);
  const [recentDuels, setRecentDuels] = useState<CloudChallengeRoom[]>([]);
  const [creatingCloudDuel, setCreatingCloudDuel] = useState(false);
  const [cloudQuestionCount, setCloudQuestionCount] = useState<5 | 8 | 10>(5);
  const [duelError, setDuelError] = useState<string | null>(null);
  const [previewLeagueTier, setPreviewLeagueTier] = useState<number | null>(null);
  const [lockedLeagueNotice, setLockedLeagueNotice] = useState<string | null>(null);

  const [compCode, setCompCode] = useState(() => `COMP-${Math.floor(1000 + Math.random() * 9000)}`);
  const [questionCount, setQuestionCount] = useState<5 | 8 | 10>(5);
  const [playerCount, setPlayerCount] = useState<number>(4);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!selectedScorecard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedScorecard(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedScorecard]);

  const effMode = effectiveAgeMode(profile.ageMode);
  const isChildSafe = AGE_MODES[effMode].isUnder13;
  const copy = getCopyDeck(profile.language);
  const ui = getUiStrings(profile.language);

  const loadCloudSocial = async () => {
    if (!cloudUid || isChildSafe) return;
    setLoadingLeague(true);
    try {
      const [entries, duels] = await Promise.all([
        fetchWeeklyCohortLeague(getIsoWeekKey()),
        fetchMyRecentDuels(cloudUid),
      ]);
      setCloudLeague(entries);
      setRecentDuels(duels);
    } catch {
      // Offline or permission fallback — local practice cohort remains available
    } finally {
      setLoadingLeague(false);
    }
  };

  useEffect(() => {
    void loadCloudSocial();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloudUid, isChildSafe]);

  const oneWeekAgo = nowMs - 7 * 24 * 3600 * 1000;
  const weeklyInvites = inviteRewards.invitedFriendsTimestamps.filter((t) => t >= oneWeekAgo).length;
  const totalInvites = inviteRewards.invitedFriendsTimestamps.length;

  // Every newcomer starts at Tier 1 (Spark League) and promotes/demotes at week's end based on Top 3 / Bottom 3 finish
  const currentLeague = getLeagueByTier(leagueTier);
  const nextLeague = KNOWIQ_LEAGUES.find((l) => l.tier === currentLeague.tier + 1) ?? null;
  const currentWeekKey = getIsoWeekKey();

  const realCloudOthers = cloudLeague
    .filter((entry) => entry.userId !== cloudUid)
    .map((entry) => ({
      id: `cloud_${entry.userId}`,
      name: `${entry.nickname}`,
      xp: entry.weeklyXp,
    }));

  const leagueRows: LeagueCohortRow[] = buildWeeklyLeagueCohort({
    tier: currentLeague.tier,
    weekKey: currentWeekKey,
    nowMs,
    selfEntry: {
      nickname: profile.nickname || 'You',
      country: profile.country,
      avatar: profile.avatarRecipe,
      weeklyXp,
      streakDays,
      iqIndex,
      knowledgeLevel,
      tasksCompleted,
      topSkill,
      activeWorldTitle: chapterTitle,
      isLivePlayer: Boolean(cloudUid),
    },
    realCloudEntries: realCloudOthers,
    cohortSize: 12,
  });

  const selfRankIndex = leagueRows.findIndex((r) => r.isSelf);
  const selfRank = selfRankIndex >= 0 ? selfRankIndex + 1 : leagueRows.length;
  const selfZone = getLeagueZone(selfRank, leagueRows.length, currentLeague.tier);
  const rowAbove = selfRankIndex > 0 ? leagueRows[selfRankIndex - 1] : null;
  const xpToOvertake = rowAbove ? Math.max(1, rowAbove.xp - weeklyXp + 1) : 0;
  const promoCutoffRow = leagueRows[2] ?? null;
  const xpToPromote =
    selfRank <= 3 || !promoCutoffRow ? 0 : Math.max(1, promoCutoffRow.xp - weeklyXp + 1);
  const promoBarPct =
    selfRank <= 3
      ? 100
      : promoCutoffRow && promoCutoffRow.xp > 0
        ? Math.max(6, Math.min(96, Math.round((weeklyXp / (promoCutoffRow.xp + 1)) * 100)))
        : 10;
  const safePreviewTier =
    previewLeagueTier !== null && previewLeagueTier <= currentLeague.tier
      ? previewLeagueTier
      : currentLeague.tier;
  const viewedLeague =
    KNOWIQ_LEAGUES.find((l) => l.tier === safePreviewTier) ?? currentLeague;
  const leagueCountdown = getWeeklyLeagueCountdown(nowMs);
  const onlineThinkers = getOnlineThinkersCount(nowMs);

  const openScorecardForLeagueRow = (row: LeagueCohortRow) => {
    if (row.isSelf) {
      setSelectedScorecard(selfScorecard);
      return;
    }
    setSelectedScorecard({
      isSelf: false,
      peerId: row.id.startsWith('syn_') ? row.id : undefined,
      nickname: row.name,
      country: row.country,
      flag: row.flag,
      avatar: row.avatar,
      iqIndex: row.iqIndex,
      knowledgeLevel: row.knowledgeLevel,
      tasksCompleted: row.tasksCompleted,
      streakDays: row.streakDays,
      weeklyXp: row.xp,
      totalXp: row.xp * 4 + row.tasksCompleted * 12,
      league: getLeagueForWeeklyXp(row.xp),
      topSkill: row.topSkill,
      activeWorldTitle: row.activeWorldTitle,
      recentActivity: row.recentActivity,
    });
  };

  const coopSnapshot = getWeeklyCoopPartner(currentWeekKey, nowMs);
  const activeCircle = getActiveFriendCircle(nowMs, 8);
  const duelPreviewPeers = getInstantDuelPeers(Math.max(1, playerCount - 1), compCode, iqIndex);

  const coopTarget = 180;
  const coopProgress = Math.min(coopTarget, weeklyXp + coopSnapshot.partnerWeeklyXp);
  const coopReady = coopProgress >= coopTarget;
  const coopClaimed = claimedCoopWeeks.includes(currentWeekKey);
  const inviteUrl = buildInviteUrl(profile.inviteCode);

  const selfScorecard: ScorecardData = {
    isSelf: true,
    nickname: profile.nickname || 'Explorer',
    country: profile.country,
    flag: countryToFlag(profile.country),
    avatar: profile.avatarRecipe,
    iqIndex,
    knowledgeLevel,
    tasksCompleted,
    streakDays,
    weeklyXp,
    totalXp,
    league: currentLeague,
    topSkill,
    activeWorldTitle: chapterTitle,
  };

  const regenerateCompCode = () => {
    setCompCode(`COMP-${Math.floor(1000 + Math.random() * 9000)}`);
  };

  const launchCompetitionExam = (overrideCode?: string, pinnedPeerId?: string) => {
    const count = Math.max(2, Math.min(10, playerCount));
    const roomCode = overrideCode || compCode;
    const matchedPeers = getInstantDuelPeers(count - 1, roomCode, iqIndex, pinnedPeerId);
    const participants: CompetitionParticipant[] = [
      {
        id: 'self',
        name: profile.nickname || 'You',
        isSelf: true,
        score: 0,
        correctCount: 0,
        answeredCount: 0,
        finished: false,
        elapsedMs: 0,
        country: profile.country,
        flag: countryToFlag(profile.country),
        avatar: profile.avatarRecipe,
        iqIndex,
      },
      ...matchedPeers.map((peer) => ({
        id: peer.id,
        name: peer.nickname,
        isSelf: false,
        score: 0,
        correctCount: 0,
        answeredCount: 0,
        finished: false,
        elapsedMs: 0,
        country: peer.country,
        flag: peer.flag,
        avatar: peer.avatar,
        iqIndex: peer.iqIndex,
        duelAccuracy: peer.duelAccuracy,
        duelPaceFactor: peer.duelPaceFactor,
      })),
    ];

    onStartCompetition({
      code: roomCode,
      title: `Arena Match (${count} Players)`,
      questionCount,
      maxPlayers: 10,
      status: 'RUNNING',
      participants,
    });
  };

  if (isChildSafe) {
    return (
      <div className="max-w-xl mx-auto space-y-4">
        <div className="kq-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-display font-bold text-[var(--kq-text)]">
                {ui.safeModeActiveTitle}
              </h1>
            </div>
          </div>

          <p className="text-sm text-[var(--kq-text)] leading-relaxed">
            🛡️ Social hidden under 13
          </p>

          {onReturnHome && (
            <button
              onClick={onReturnHome}
              className="w-full min-h-[44px] rounded-2xl bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white active:scale-[0.99] font-bold text-sm transition-all shadow-sm"
            >
              Back to Worlds
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Sculpted Open Underline Tabs: airy, grounded 3-tab bar */}
      <div
        role="tablist"
        aria-label="Friends sections"
        className="flex items-center gap-7 px-1 border-b border-[var(--kq-border)]/70"
      >
        {([
          { id: 'league', label: 'League', Icon: Crown },
          { id: 'duels', label: 'Duels', Icon: Swords },
          { id: 'invite', label: 'Invite', Icon: Gift },
        ] as const).map(({ id, label, Icon }) => {
          const active = friendsTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFriendsTab(id)}
              className={`relative min-h-[44px] px-1 pb-2 text-sm whitespace-nowrap transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                active
                  ? 'font-bold text-[var(--kq-text)]'
                  : 'font-medium text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 transition-colors ${
                  active ? 'text-[#6D3DF5] dark:text-violet-300' : 'opacity-70'
                }`}
                strokeWidth={active ? 2.1 : 1.75}
                aria-hidden="true"
              />
              <span>{label}</span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-1 right-1 bottom-0.5 h-[2.5px] rounded-full bg-gradient-to-r from-[#6D3DF5] to-[#14B8A6] transition-all"
                />
              )}
            </button>
          );
        })}
      </div>
      {showShareModal && (
        <ShareStoryModal
          nickname={selfScorecard.nickname}
          avatarRecipe={selfScorecard.avatar}
          xp={selfScorecard.totalXp}
          streakDays={selfScorecard.streakDays}
          chapterTitle={chapterTitle}
          inviteCode={profile.inviteCode}
          iqIndex={selfScorecard.iqIndex}
          knowledgeLevel={selfScorecard.knowledgeLevel}
          tasksCompleted={selfScorecard.tasksCompleted}
          leagueName={`${currentLeague.emoji} ${currentLeague.name}`}
          calibrationLabel={calibrationLabel}
          topSkill={topSkill}
          percentileLabel={percentileLabel}
          headline={`${currentLeague.emoji} ${currentLeague.name}`}
          language={profile.language}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {/* Detailed Friend / Player Scorecard Modal */}
      {selectedScorecard && (
        <div
          className="kq-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/50  p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selectedScorecard.isSelf ? copy.myScorecard : selectedScorecard.nickname}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedScorecard(null);
          }}
        >
          <div className="kq-modal-panel kq-card w-full max-w-md p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[var(--kq-text)]">
                {selectedScorecard.isSelf ? copy.myScorecard : `${selectedScorecard.nickname}`}
              </h2>
              <button
                onClick={() => setSelectedScorecard(null)}
                className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)]"
                aria-label={copy.closeLabel}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl p-4 bg-gradient-to-br from-[#2B126E] to-[#111318] text-white space-y-4">
              <div className="flex items-center gap-3">
                <AvatarPortrait
                  recipe={selectedScorecard.avatar}
                  size={54}
                  roundedSquare
                  xp={selectedScorecard.totalXp}
                  showLevelBadge
                />
                <div className="min-w-0">
                  <p className="text-base font-bold truncate">
                    {selectedScorecard.flag ? `${selectedScorecard.flag} ` : ''}
                    {selectedScorecard.nickname}{' '}
                    <span className="text-xs font-normal text-white/75">({selectedScorecard.country})</span>
                  </p>
                  <p className="text-xs font-bold text-violet-300">
                    {selectedScorecard.league.emoji} {selectedScorecard.league.name} · {selectedScorecard.league.tier}/9
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-white/10">
                  <p className="text-base font-bold tabular-nums">{selectedScorecard.iqIndex}</p>
                  <p className="text-[11px] text-white/80">Skill Index</p>
                </div>
                <div className="p-2.5 rounded-xl bg-white/10">
                  <p className="text-base font-bold tabular-nums">{selectedScorecard.knowledgeLevel}</p>
                  <p className="text-[11px] text-white/80">{copy.knowledgeLabel}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-white/10">
                  <p className="text-base font-bold tabular-nums">{selectedScorecard.tasksCompleted}</p>
                  <p className="text-[11px] text-white/80">{copy.tasksDoneLabel}</p>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-white/80 pt-1 border-t border-white/15 tabular-nums">
                <span>
                  {selectedScorecard.isSelf
                    ? calibrationLabel
                    : `🔥 ${selectedScorecard.streakDays}d Streak`}
                </span>
                <span>
                  {selectedScorecard.isSelf
                    ? `${topSkill} · ${percentileLabel}`
                    : `⚡ ${selectedScorecard.weeklyXp} XP/wk`}
                </span>
              </div>

              {!selectedScorecard.isSelf && (selectedScorecard.topSkill || selectedScorecard.recentActivity) && (
                <div className="text-[11px] text-white/75 space-y-0.5 pt-1 border-t border-white/10">
                  {selectedScorecard.topSkill && (
                    <p>
                      Top Skill: <span className="font-bold text-white">{selectedScorecard.topSkill}</span>
                      {selectedScorecard.activeWorldTitle ? ` · ${selectedScorecard.activeWorldTitle}` : ''}
                    </p>
                  )}
                  {selectedScorecard.recentActivity && (
                    <p className="text-violet-300">{selectedScorecard.recentActivity}</p>
                  )}
                </div>
              )}
            </div>

            <div className="flex gap-2">
              {selectedScorecard.isSelf ? (
                <button
                  onClick={() => {
                    setSelectedScorecard(null);
                    setShowShareModal(true);
                  }}
                  className="flex-1 min-h-[44px] rounded-2xl bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white active:scale-[0.99] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm"
                >
                  <Share2 className="w-4 h-4" /> {copy.shareScorecard}
                </button>
              ) : (
                <button
                  onClick={() => {
                    const targetPeerId = selectedScorecard.peerId;
                    setSelectedScorecard(null);
                    launchCompetitionExam(undefined, targetPeerId);
                  }}
                  className="flex-1 min-h-[44px] rounded-2xl bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white active:scale-[0.99] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm"
                >
                  <Swords className="w-4 h-4" /> Challenge {selectedScorecard.nickname}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {friendsTab === 'league' && (
        <div className="space-y-6">
          {/* Weekly League Settlement Verdict Banner */}
          {lastLeagueOutcome && (() => {
        const destLeague = getLeagueByTier(lastLeagueOutcome.toTier);
        const isPromo = lastLeagueOutcome.status === 'promoted';
        const isDemote = lastLeagueOutcome.status === 'demoted';
        return (
          <div
            className={`rounded-2xl p-4 flex items-center justify-between gap-3 ${
              isPromo
                ? 'bg-emerald-500/12'
                : isDemote
                  ? 'bg-rose-500/10'
                  : 'bg-[#6D3DF5]/10'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <League3DShield tier={destLeague.tier} size={44} active />
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--kq-text)] truncate">
                  {isPromo
                    ? `Promoted to ${destLeague.name}!`
                    : isDemote
                      ? `Moved to ${destLeague.name}`
                      : `Stayed in ${destLeague.name}`}
                </p>
                <p className="text-xs text-[var(--kq-muted)] tabular-nums">
                  Finished #{lastLeagueOutcome.rank}/12 · {lastLeagueOutcome.weeklyXp} XP · New week live
                </p>
              </div>
            </div>
            {onDismissLeagueOutcome && (
              <button
                type="button"
                onClick={onDismissLeagueOutcome}
                className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)] cursor-pointer shrink-0"
                aria-label="Dismiss weekly result"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        );
      })()}

      {/* 9-League Weekly Arena World */}
      <section className="kq-card overflow-hidden">
        {/* Arena Top Stage: 9-Shield Progression Rail + Countdown + Top 3 Podium */}
        <div
          className="p-4 sm:p-6 text-white space-y-4 relative overflow-hidden"
          style={{ background: viewedLeague.arenaGradient }}
        >
          {/* Header Row */}
          <div
            key={`league-hdr-${viewedLeague.tier}`}
            className="kq-panel-fade flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2.5">
              <League3DShield tier={viewedLeague.tier} size={48} active />
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg sm:text-xl font-display font-bold tracking-tight leading-tight">
                    {viewedLeague.name}
                  </h1>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-white/14 text-violet-300 tabular-nums">
                    {viewedLeague.tier}/9
                  </span>
                </div>
                <p className="text-xs text-white/85 font-semibold tabular-nums">
                  {viewedLeague.tier === currentLeague.tier
                    ? nextLeague
                      ? `Top 3 → ${nextLeague.name}`
                      : 'Top Summit · Defend #1–#3'
                    : viewedLeague.tagline}
                  {` · ${onlineThinkers.toLocaleString()} live`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/12 text-violet-300 tabular-nums">
                <Clock className="w-3.5 h-3.5" /> {leagueCountdown}
              </span>
              {cloudUid && (
                <button
                  type="button"
                  onClick={() => void loadCloudSocial()}
                  className="min-h-[34px] min-w-[34px] rounded-xl bg-white/12 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
                  aria-label="Refresh league standings"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingLeague ? 'animate-spin' : ''}`} />
                </button>
              )}
            </div>
          </div>

          {/* 9-League Horizontal Shield Progression Rail (Higher leagues truly locked) */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 overflow-x-auto py-1.5 px-1 snap-x">
              {KNOWIQ_LEAGUES.map((tierSpec) => {
                const isCurrent = tierSpec.tier === currentLeague.tier;
                const isCleared = tierSpec.tier < currentLeague.tier;
                const isViewed = tierSpec.tier === viewedLeague.tier;
                const isLocked = tierSpec.tier > currentLeague.tier;
                return (
                  <button
                    key={tierSpec.tier}
                    type="button"
                    aria-disabled={isLocked}
                    onClick={() => {
                      if (isLocked) {
                        const prevTierName =
                          KNOWIQ_LEAGUES[tierSpec.tier - 2]?.name ?? currentLeague.name;
                        setLockedLeagueNotice(
                          `Finish Top 3 in ${prevTierName} to unlock ${tierSpec.name} 🔒`
                        );
                        setTimeout(() => setLockedLeagueNotice(null), 3200);
                        return;
                      }
                      setLockedLeagueNotice(null);
                      setPreviewLeagueTier(tierSpec.tier === currentLeague.tier ? null : tierSpec.tier);
                    }}
                    className={`relative snap-center flex flex-col items-center gap-1 px-2.5 py-2 rounded-2xl transition-all shrink-0 min-w-[68px] ${
                      isLocked
                        ? 'bg-white/4 opacity-50 cursor-not-allowed'
                        : isViewed
                          ? 'bg-white/18 ring-2 ring-violet-400 scale-105 cursor-pointer'
                          : isCurrent
                            ? 'bg-white/12 ring-1 ring-white/40 cursor-pointer'
                            : 'bg-white/8 hover:bg-white/14 opacity-90 cursor-pointer'
                    }`}
                    aria-label={
                      isLocked
                        ? `${tierSpec.name} (Locked)`
                        : `Tier ${tierSpec.tier}: ${tierSpec.name}`
                    }
                  >
                    <div className="relative">
                      <League3DShield
                        tier={tierSpec.tier}
                        size={isCurrent ? 44 : 36}
                        active={isCurrent}
                        locked={isLocked}
                      />
                      {isLocked && (
                        <span
                          aria-hidden="true"
                          className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#111318] border border-white/25 text-white/85 flex items-center justify-center"
                        >
                          <Lock className="w-2.5 h-2.5" />
                        </span>
                      )}
                      {isCleared && (
                        <span
                          aria-hidden="true"
                          className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center"
                        >
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-bold tracking-wide whitespace-nowrap">
                      {tierSpec.name.replace(' League', '').replace(' Crown', '')}
                    </span>
                    <span
                      className={`text-[11px] font-bold tabular-nums ${
                        isCurrent
                          ? 'text-violet-200'
                          : isCleared
                            ? 'text-emerald-300'
                            : 'text-white/80'
                      }`}
                    >
                      {isCurrent ? 'HERE' : isCleared ? 'DONE' : 'LOCKED'}
                    </span>
                  </button>
                );
              })}
            </div>

            {lockedLeagueNotice && (
              <div className="kq-feedback-enter rounded-xl bg-black/40 px-3 py-2 text-[11px] font-semibold text-white/95 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 min-w-0">
                  <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="truncate">{lockedLeagueNotice}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setLockedLeagueNotice(null)}
                  className="text-white/80 hover:text-white shrink-0"
                  aria-label="Dismiss notice"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Elevated Top 3 Podium Stage */}
          {leagueRows.length >= 3 && (
            <div className="grid grid-cols-3 items-end gap-2 sm:gap-4 pt-1 max-w-md mx-auto">
              {[
                { row: leagueRows[1], rank: 2, height: 'h-16', medal: '#CBD5E1', label: '#2' },
                { row: leagueRows[0], rank: 1, height: 'h-22', medal: '#FACC15', label: '#1' },
                { row: leagueRows[2], rank: 3, height: 'h-13', medal: '#F59E0B', label: '#3' },
              ].map(({ row, rank, height, medal, label }) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => openScorecardForLeagueRow(row)}
                  className="flex flex-col items-center text-center group cursor-pointer focus:outline-none"
                >
                  {rank === 1 && (
                    <Crown className="w-5 h-5 text-[#FACC15] fill-[#FACC15] mb-1" />
                  )}
                  <div
                    className={`rounded-2xl p-0.5 mb-1.5 transition-transform group-hover:scale-105 ${
                      row.isSelf ? 'ring-2 ring-violet-400' : ''
                    }`}
                  >
                    <AvatarPortrait
                      recipe={row.avatar}
                      size={rank === 1 ? 52 : 42}
                      roundedSquare
                    />
                  </div>
                  <p className="text-xs font-bold truncate max-w-[96px]">
                    {row.isSelf ? 'You' : `${row.flag} ${row.name}`}
                  </p>
                  <p className="text-[11px] font-bold text-violet-300 tabular-nums mb-1.5">
                    {row.xp} XP
                  </p>
                  <div
                    className={`w-full ${height} rounded-t-2xl flex items-start justify-center pt-2 font-display font-bold text-sm text-[#140D33] shadow-inner`}
                    style={{
                      background: `linear-gradient(180deg, ${medal} 0%, ${medal}99 100%)`,
                    }}
                  >
                    {label}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Personal Chase & Promotion Spotlight */}
          <div className="rounded-2xl bg-white/[0.08] backdrop-blur-md px-4 py-3.5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-9 h-9 rounded-xl font-display font-bold text-sm flex items-center justify-center tabular-nums shrink-0 shadow-sm ${
                    selfZone === 'promotion'
                      ? 'bg-gradient-to-br from-emerald-400 to-teal-400 text-[#07261F]'
                      : selfZone === 'demotion'
                        ? 'bg-gradient-to-br from-rose-400 to-amber-400 text-[#2B0A10]'
                        : 'bg-gradient-to-br from-[#7C4DFF] to-[#6D3DF5] text-white'
                  }`}
                >
                  #{selfRank}
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-bold leading-tight truncate text-white">
                    {selfZone === 'promotion'
                      ? nextLeague
                        ? `↑ ${nextLeague.name.replace(' League', '').replace(' Crown', '')}`
                        : '👑 Top 3'
                      : selfZone === 'demotion'
                        ? 'Bottom 3'
                        : 'Top 3 race'}
                  </p>
                  <p className="text-[11px] font-medium text-white/75 tabular-nums truncate mt-0.5">
                    {rowAbove
                      ? `+${xpToOvertake} XP → #${selfRank - 1}`
                      : `Leading · ${weeklyXp} XP`}
                  </p>
                </div>
              </div>
              {onReturnHome && (
                <button
                  type="button"
                  onClick={onReturnHome}
                  className="min-h-[38px] px-4 rounded-full bg-gradient-to-r from-[#7C4DFF] to-[#14B8A6] hover:brightness-105 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 shadow-[0_6px_18px_-6px_rgba(124,77,255,0.75)] active:scale-[0.97] transition-all cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-current" aria-hidden="true" /> Play
                </button>
              )}
            </div>

            {/* Promotion Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold tracking-wide text-white/85 tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className={`w-1.5 h-1.5 rounded-full ${
                      selfZone === 'promotion'
                        ? 'bg-emerald-300'
                        : selfZone === 'demotion'
                          ? 'bg-rose-400'
                          : 'bg-teal-300'
                    }`}
                  />
                  Top 3
                </span>
                <span
                  className={`font-bold ${
                    selfRank <= 3
                      ? 'text-emerald-300'
                      : selfZone === 'demotion'
                        ? 'text-rose-300'
                        : 'text-violet-200'
                  }`}
                >
                  {selfRank <= 3 ? '✓ In' : `+${xpToPromote} XP`}
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/14 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    selfZone === 'promotion'
                      ? 'bg-gradient-to-r from-emerald-400 to-teal-300 shadow-[0_0_12px_rgba(45,212,191,0.55)]'
                      : selfZone === 'demotion'
                        ? 'bg-gradient-to-r from-rose-400 to-amber-400 shadow-[0_0_12px_rgba(251,113,133,0.45)]'
                        : 'bg-gradient-to-r from-violet-400 via-[#7C4DFF] to-teal-300 shadow-[0_0_12px_rgba(124,77,255,0.55)]'
                  }`}
                  style={{ width: `${selfRank <= 3 ? 100 : Math.max(4, promoBarPct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 12-Player Weekly Standings with Promotion / Demotion Dividers */}
        <div className="p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-[var(--kq-muted)] px-1">
            <span className="flex items-center gap-1.5">
              {cloudUid && <Cloud className="w-3.5 h-3.5 text-emerald-500" />}
              12 · Top 3 ↑{currentLeague.tier > 1 ? ' · Bottom 3 ↓' : ''}
            </span>
            <span className="tabular-nums">{weeklyXp} XP</span>
          </div>

          <div className="space-y-1">
            {leagueRows.map((row, idx) => {
              const rank = idx + 1;
              const zone = getLeagueZone(rank, leagueRows.length, currentLeague.tier);
              const showPromoDivider = rank === 4;
              const demotionStartRank =
                currentLeague.tier > 1 && leagueRows.length >= 9
                  ? leagueRows.length - 2
                  : currentLeague.tier > 1 && leagueRows.length >= 6
                    ? leagueRows.length - 1
                    : -1;
              const showDemoteDivider = demotionStartRank > 0 && rank === demotionStartRank;

              return (
                <React.Fragment key={row.id}>
                  {showPromoDivider && (
                    <div className="flex items-center gap-2 py-2 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      <div className="h-px flex-1 bg-emerald-500/30" />
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <ArrowUp className="w-3.5 h-3.5" /> Top 3
                      </span>
                      <div className="h-px flex-1 bg-emerald-500/30" />
                    </div>
                  )}

                  {showDemoteDivider && (
                    <div className="flex items-center gap-2 py-2 text-[11px] font-bold text-rose-500">
                      <div className="h-px flex-1 bg-rose-500/30" />
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <ArrowDown className="w-3.5 h-3.5" /> Bottom 3
                      </span>
                      <div className="h-px flex-1 bg-rose-500/30" />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => openScorecardForLeagueRow(row)}
                    className={`w-full text-left px-3 py-2.5 rounded-2xl flex items-center justify-between gap-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                      row.isSelf
                        ? 'bg-[#6D3DF5] text-white shadow-sm'
                        : zone === 'promotion'
                          ? 'bg-emerald-500/[0.06] hover:bg-emerald-500/[0.12] text-[var(--kq-text)]'
                          : zone === 'demotion'
                            ? 'bg-rose-500/[0.06] hover:bg-rose-500/[0.12] text-[var(--kq-text)]'
                            : 'hover:bg-[var(--kq-surface-tint)]/55 text-[var(--kq-text)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 text-center font-display font-bold tabular-nums shrink-0 ${
                          row.isSelf
                            ? 'text-violet-300'
                            : rank === 1
                              ? 'text-amber-500'
                              : rank === 2
                                ? 'text-[var(--kq-muted)]'
                                : rank === 3
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-[var(--kq-muted)]'
                        }`}
                      >
                        {rank}
                      </span>
                      <AvatarPortrait
                        recipe={row.avatar}
                        size={34}
                        roundedSquare
                      />
                      <div className="min-w-0">
                        <p className="truncate leading-tight">
                          {row.flag} {row.name}
                          {row.isSelf && (
                            <span className="ml-1.5 text-[11px] font-bold text-violet-200">
                              YOU
                            </span>
                          )}
                          {!row.isSelf && row.isLivePlayer && (
                            <span className="ml-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                              · Cloud
                            </span>
                          )}
                        </p>
                        <p
                          className={`text-[11px] font-medium truncate tabular-nums ${
                            row.isSelf ? 'text-white/75' : 'text-[var(--kq-muted)]'
                          }`}
                        >
                          🔥 {row.streakDays}d · {row.lastActiveLabel}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`tabular-nums font-bold shrink-0 ${
                        row.isSelf ? 'text-violet-300' : 'text-[var(--kq-text)]'
                      }`}
                    >
                      {row.xp} XP
                    </span>
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </section>

      {/* Second Row: Golden Ratio 38.2% Scorecard / 61.8% Weekly Friend Quest */}
      <div className="kq-phi-grid-reverse items-stretch">
        <div className="min-w-0">
          <section className="relative overflow-hidden h-full rounded-[22px] bg-gradient-to-br from-[#2B126E] via-[#1C1243] to-[#111318] text-white p-4 sm:p-[var(--phi-space-lg)] space-y-3.5 flex flex-col justify-between shadow-lg">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 w-36 h-36 rounded-full bg-violet-500/20 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-12 -left-10 w-32 h-32 rounded-full bg-teal-400/12 blur-2xl"
            />

            <div className="relative flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelectedScorecard(selfScorecard)}
                className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer focus:outline-none focus:ring-2 focus:ring-violet-300 rounded-xl"
                aria-label={`Inspect ${profile.nickname} scorecard`}
              >
                <span className="transition-transform group-hover:scale-105 shrink-0">
                  <AvatarPortrait recipe={profile.avatarRecipe} size={46} roundedSquare xp={totalXp} showLevelBadge />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-violet-300 inline-flex items-center gap-1">
                    <span aria-hidden="true">🪪</span>
                    {copy.myScorecard}
                  </p>
                  <h3 className="text-base font-bold truncate">{profile.nickname}</h3>
                </div>
              </button>
              <span
                title={`${currentLeague.name} · Tier ${currentLeague.tier}/9`}
                className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-xl select-none shrink-0"
                aria-label={currentLeague.name}
              >
                {currentLeague.emoji}
              </span>
            </div>

            <div className="relative grid grid-cols-3 gap-2 text-center">
              <button
                type="button"
                onClick={() => setScorecardStatFocus((cur) => (cur === 'tasks' ? null : 'tasks'))}
                aria-pressed={scorecardStatFocus === 'tasks'}
                className={`p-2.5 rounded-xl transition-all active:scale-95 cursor-pointer ${
                  scorecardStatFocus === 'tasks'
                    ? 'bg-amber-500/30 ring-1 ring-amber-300'
                    : 'bg-white/10 hover:bg-white/16'
                }`}
              >
                <span className="text-sm leading-none block mb-1 select-none" aria-hidden="true">🔥</span>
                <p className="text-base font-bold tabular-nums leading-tight">{streakDays}d</p>
                <p className="text-[11px] text-white/80 mt-0.5">Streak</p>
              </button>
              <button
                type="button"
                onClick={() => setScorecardStatFocus((cur) => (cur === 'level' ? null : 'level'))}
                aria-pressed={scorecardStatFocus === 'level'}
                className={`p-2.5 rounded-xl transition-all active:scale-95 cursor-pointer ${
                  scorecardStatFocus === 'level'
                    ? 'bg-[#6D3DF5]/45 ring-1 ring-violet-300'
                    : 'bg-white/10 hover:bg-white/16'
                }`}
              >
                <span className="text-sm leading-none block mb-1 select-none" aria-hidden="true">⚡</span>
                <p className="text-base font-bold tabular-nums leading-tight">{totalXp.toLocaleString()}</p>
                <p className="text-[11px] text-white/80 mt-0.5">XP</p>
              </button>
              <button
                type="button"
                onClick={() => setScorecardStatFocus((cur) => (cur === 'iq' ? null : 'iq'))}
                aria-pressed={scorecardStatFocus === 'iq'}
                className={`p-2.5 rounded-xl transition-all active:scale-95 cursor-pointer ${
                  scorecardStatFocus === 'iq'
                    ? 'bg-teal-500/30 ring-1 ring-teal-300'
                    : 'bg-white/10 hover:bg-white/16'
                }`}
              >
                <span className="text-sm leading-none block mb-1 select-none" aria-hidden="true">🧠</span>
                <p className="text-base font-bold tabular-nums leading-tight">{iqIndex}</p>
                <p className="text-[11px] text-white/80 mt-0.5">Skill Score</p>
              </button>
            </div>

            {scorecardStatFocus && (
              <div
                role="status"
                aria-live="polite"
                className="relative kq-panel-fade px-3 py-2 rounded-xl bg-white/10 text-[11px] text-white/95 leading-snug"
              >
                {scorecardStatFocus === 'iq' &&
                  `🧠 ${calibrationLabel} · Standing in ${percentileLabel}.`}
                {scorecardStatFocus === 'level' &&
                  `⭐ ${currentLeague.name} (${currentLeague.tier}/9) · ${totalXp.toLocaleString()} total XP.`}
                {scorecardStatFocus === 'tasks' &&
                  `✅ 🔥 ${streakDays}d streak · ⚡ ${weeklyXp.toLocaleString()} XP this week.`}
              </div>
            )}

            <div className="relative flex flex-wrap items-center justify-between gap-1 text-[11px] text-white/80 px-1">
              <span className="truncate">{calibrationLabel}</span>
              <span className="font-bold text-violet-300 inline-flex items-center gap-1 shrink-0">
                <span aria-hidden="true">✨</span>
                {topSkill} · {percentileLabel}
              </span>
            </div>

            <button
              type="button"
              disabled={sharingScorecard}
              onClick={() => {
                if (sharingScorecard) return;
                void (async () => {
                  setSharingScorecard(true);
                  try {
                    const safeName =
                      (selfScorecard.nickname || 'explorer')
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-') || 'explorer';
                    const imageFilename = `knowiq-scorecard-${safeName}.png`;
                    const hasTasks = selfScorecard.tasksCompleted > 0;
                    const shareText = buildViralScorecardMessage({
                      nickname: selfScorecard.nickname,
                      iqIndex: selfScorecard.iqIndex,
                      knowledgeLevel: selfScorecard.knowledgeLevel,
                      tasksCompleted: selfScorecard.tasksCompleted,
                      topSkill,
                      percentileLabel,
                      xp: selfScorecard.totalXp,
                      streakDays: selfScorecard.streakDays,
                      leagueName: `${currentLeague.emoji} ${currentLeague.name}`,
                      inviteCode: isChildSafe ? undefined : profile.inviteCode,
                      isChildSafe,
                    });
                    const cardData: KnowIqShareCardData = {
                      mode: 'scorecard',
                      theme: 'obsidian',
                      nickname: selfScorecard.nickname,
                      avatarUrl: resolveAvatarShareUrl(selfScorecard.avatar),
                      subtitle: `${currentLeague.emoji} ${currentLeague.name} · ${chapterTitle}`,
                      badgeText: 'Brain Scorecard',
                      heroLabel: 'Skill Index',
                      heroValue: `${selfScorecard.iqIndex}`,
                      heroSubtext: calibrationLabel,
                      highlightLeft: `Strongest: ${topSkill}`,
                      highlightRight: percentileLabel,
                      stats: [
                        {
                          value: `${selfScorecard.knowledgeLevel}`,
                          label: copy.knowledgeLabel,
                        },
                        {
                          value: hasTasks
                            ? `${selfScorecard.tasksCompleted}`
                            : `${selfScorecard.streakDays}d`,
                          label: hasTasks ? copy.tasksLabel : copy.streakLabel,
                        },
                        {
                          value: `${selfScorecard.totalXp}`,
                          label: copy.xpLabel,
                        },
                      ],
                      streakDays: selfScorecard.streakDays,
                      inviteCode: isChildSafe ? undefined : profile.inviteCode,
                      shareUrl: isChildSafe ? undefined : inviteUrl,
                      ctaText: 'JOIN FREE · +15 WELCOME SPARKS',
                      isChildSafe,
                    };
                    const blob = await renderKnowIqShareCardBlob(cardData);
                    const files = blob
                      ? [new File([blob], imageFilename, { type: 'image/png' })]
                      : undefined;
                    await triggerUnifiedShare(
                      {
                        title: 'KnowIQ Scorecard',
                        text: shareText,
                        url: isChildSafe ? undefined : inviteUrl,
                        inviteCode: isChildSafe ? undefined : profile.inviteCode,
                        dialogTitle: copy.shareScorecard,
                        isChildSafe,
                        files,
                        imageBlob: blob ?? undefined,
                        imageFilename,
                        cardData,
                      },
                      { childSafeCopyValue: shareText, key: 'friends-scorecard' }
                    );
                  } finally {
                    setSharingScorecard(false);
                  }
                })();
              }}
              className="relative w-full min-h-[42px] rounded-xl bg-[#6D3DF5] hover:bg-[#5E2FE0] disabled:opacity-50 active:scale-[0.99] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <Share2 className="w-4 h-4" /> {copy.shareScorecard}
            </button>
          </section>
        </div>

        <section className="kq-card p-4 sm:p-[var(--phi-space-lg)] flex flex-col justify-between space-y-4 min-w-0">
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-[#6D3DF5] dark:text-violet-300">
              {copy.weeklyFriendQuest}
            </span>
            <div className="flex items-center gap-3">
              <AvatarPortrait recipe={coopSnapshot.partner.avatar} size={46} roundedSquare />
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-[var(--kq-text)] truncate">
                  Co-Op with {coopSnapshot.partner.flag} {coopSnapshot.partner.nickname}
                </h2>
                <p className="text-xs text-[var(--kq-muted)] tabular-nums truncate">
                  +{coopSnapshot.partnerWeeklyXp} XP contributed · 🔥 {coopSnapshot.partner.streakDays}d · {coopSnapshot.lastActiveLabel}
                </p>
              </div>
            </div>
            <p className="text-xs text-[var(--kq-muted)]">
              Hit {coopTarget} combined XP · Reward: +15 Sparks &amp; 15m 2× XP
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold tabular-nums">
              <span className="text-[var(--kq-muted)]">
                You ({weeklyXp}) + {coopSnapshot.partner.nickname.split(' ')[0]} ({coopSnapshot.partnerWeeklyXp})
              </span>
              <span className="text-[#6D3DF5] dark:text-violet-300">
                {coopProgress}/{coopTarget} XP
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
              <div
                className="h-full bg-[#6D3DF5] rounded-full transition-all"
                style={{ width: `${Math.round((coopProgress / coopTarget) * 100)}%` }}
              />
            </div>
            <p className="text-[11px] text-[var(--kq-muted)] truncate">
              Latest: {coopSnapshot.recentActivity}
            </p>
          </div>

          {coopClaimed ? (
            <div className="w-full min-h-[42px] rounded-xl bg-emerald-500/12 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-1.5">
              <Check className="w-4 h-4" /> Claimed · +15 ✨
            </div>
          ) : coopReady && onClaimWeeklyCoop ? (
            <button
              onClick={() => onClaimWeeklyCoop(currentWeekKey, 15, 15)}
              className="w-full min-h-[42px] rounded-xl bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white active:scale-[0.99] text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm"
            >
              <Gift className="w-4 h-4" /> Claim +15 · 2× XP
            </button>
          ) : (
            <button
              onClick={() => {
                setNudgedId(coopSnapshot.partner.id);
                setTimeout(() => setNudgedId(null), 2600);
              }}
              className="kq-btn-secondary w-full min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 px-3 cursor-pointer"
            >
              {nudgedId === coopSnapshot.partner.id
                ? `✓ ${coopSnapshot.nudgeReply}`
                : `👋 Nudge ${coopSnapshot.partner.nickname}`}
            </button>
          )}
        </section>
      </div>
        </div>
      )}

      {friendsTab === 'duels' && (
        <div className="space-y-6">
      {/* Live Cloud 1v1 Seeded Duels */}
      <section className="kq-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold tracking-tight text-[var(--kq-text)] flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#6D3DF5] dark:text-violet-300 shrink-0" strokeWidth={2.1} />
            1v1 Duel
          </h2>
          {cloudUid && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Live
            </span>
          )}
        </div>

        {!cloudUid ? (
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs font-medium text-[var(--kq-muted)]">
              Cloud rooms
            </span>
            {onSignInGoogle && (
              <button
                onClick={() => void onSignInGoogle()}
                className="kq-btn-primary min-h-[42px] px-5 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" /> Sign in
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2.5 items-center">
              <div className="flex items-center gap-1 rounded-2xl border border-[var(--kq-border)]/75 bg-[var(--kq-bg)]/75 shadow-[inset_0_1px_2px_rgba(20,21,26,0.05)] p-1">
                {([5, 8, 10] as const).map((q) => (
                  <button
                    key={q}
                    onClick={() => setCloudQuestionCount(q)}
                    className={`flex-1 min-h-[36px] rounded-xl text-xs font-bold tabular-nums transition-all cursor-pointer ${
                      cloudQuestionCount === q
                        ? 'bg-[var(--kq-surface)] text-[#6D3DF5] dark:text-violet-300 border border-[var(--kq-border)]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_6px_rgba(20,21,26,0.08)]'
                        : 'border border-transparent text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                    }`}
                  >
                    {q}Q
                  </button>
                ))}
              </div>
              <button
                disabled={creatingCloudDuel}
                onClick={async () => {
                  if (!onCreateCloudDuel) return;
                  setCreatingCloudDuel(true);
                  setDuelError(null);
                  try {
                    await onCreateCloudDuel(cloudQuestionCount);
                  } catch (err) {
                    setDuelError(
                      err instanceof Error ? err.message : 'Retry'
                    );
                  } finally {
                    setCreatingCloudDuel(false);
                  }
                }}
                className="kq-btn-primary min-h-[46px] px-6 rounded-2xl text-xs sm:text-sm flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <Swords className="w-3.5 h-3.5" />
                {creatingCloudDuel ? '…' : 'Create'}
              </button>
            </div>

            <div className="flex items-center gap-2 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] shadow-[inset_0_1px_2px_rgba(20,21,26,0.04),0_2px_8px_rgba(20,21,26,0.03)] p-1.5 pl-4 focus-within:border-[#6D3DF5]/50 transition-colors">
              <input
                value={cloudDuelCodeInput}
                onChange={(e) => {
                  setCloudDuelCodeInput(e.target.value.toUpperCase());
                  if (duelError) setDuelError(null);
                }}
                placeholder="DUEL-XXXX"
                maxLength={24}
                className="flex-1 min-w-0 min-h-[36px] bg-transparent text-sm font-mono font-bold tracking-wider text-[var(--kq-text)] placeholder:text-[var(--kq-muted)]/60 focus:outline-none"
              />
              <button
                disabled={!cloudDuelCodeInput.trim()}
                onClick={() => {
                  const code = cloudDuelCodeInput.trim().toUpperCase();
                  if (!isValidDuelRoomCode(code)) {
                    setDuelError('DUEL-4821');
                    return;
                  }
                  setDuelError(null);
                  if (onOpenCloudDuel) {
                    onOpenCloudDuel(code);
                    setCloudDuelCodeInput('');
                  }
                }}
                className="min-h-[36px] px-4 rounded-xl bg-[#111318] dark:bg-violet-500/25 border-b-2 border-black/40 dark:border-violet-400/20 text-white dark:text-violet-200 disabled:opacity-35 text-xs font-bold shrink-0 active:translate-y-[1px] transition-all cursor-pointer"
              >
                Open
              </button>
            </div>

            {duelError && (
              <p className="text-xs font-semibold text-rose-500 px-1">{duelError}</p>
            )}

            {recentDuels.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {recentDuels.slice(0, 4).map((d) => (
                  <button
                    key={d.roomCode}
                    onClick={() => onOpenCloudDuel?.(d.roomCode)}
                    className="px-3 py-1.5 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)]/80 hover:border-[#6D3DF5]/40 shadow-xs text-[11px] font-bold text-[var(--kq-text)] tabular-nums transition-all cursor-pointer"
                  >
                    {d.roomCode} · {d.status === 'FINISHED' ? d.winnerName : d.status}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Scroll-Feed Native Ad */}
      <NativeFeedAdCard placement="friends_feed" isChildSafe={isChildSafe} />

        </div>
      )}

      {friendsTab === 'invite' && (
        <div className="space-y-6">
        {/* Invite a Friend & Short Referral Code */}
        <section className="kq-card p-5 sm:p-6 space-y-5 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-[var(--kq-text)] tracking-tight flex items-center gap-2">
              <Gift className="w-5 h-5 text-[#6D3DF5] dark:text-violet-300 shrink-0" strokeWidth={2} />
              <span>{copy.inviteFriend}</span>
            </h1>
            <span className="px-2.5 py-1 rounded-full bg-amber-500/12 text-amber-700 dark:text-amber-300 text-[11px] font-bold tabular-nums shrink-0">
              {ui.eachBonusSparks}
            </span>
          </div>

          {/* Luminous Sculpted Porcelain Referral Code Plate */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                void triggerUnifiedShare(
                  buildInviteSharePayload({
                    lang: profile.language,
                    inviteCode: profile.inviteCode,
                    isChildSafe,
                    dialogTitle: ui.shareLinkBtn,
                  }),
                  { childSafeCopyValue: profile.inviteCode, key: 'invite-share' }
                );
              }}
              aria-label={`Share referral code ${profile.inviteCode}`}
              className="group relative overflow-hidden w-full rounded-2xl bg-[var(--kq-surface)] border border-[#6D3DF5]/25 hover:border-[#6D3DF5]/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_28px_-10px_rgba(91,60,245,0.20)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_14px_34px_-10px_rgba(91,60,245,0.28)] px-4 py-5 flex flex-col items-center gap-2 active:scale-[0.99] transition-all cursor-pointer"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-48 h-24 rounded-full bg-[#6D3DF5]/10 blur-2xl"
              />
              <span className="relative font-display text-2xl sm:text-[28px] font-bold tracking-[0.26em] text-[#6D3DF5] dark:text-violet-300 tabular-nums pl-[0.26em]">
                {profile.inviteCode}
              </span>
              <span className="relative inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--kq-muted)] group-hover:text-[#6D3DF5] dark:group-hover:text-violet-300 transition-colors">
                <Share2 className="w-3 h-3" />
                {isChildSafe ? ui.tapToCopyCodeLabel : ui.tapCodeToShareLabel}
              </span>
            </button>

            <div className={`grid gap-2.5 ${isChildSafe ? 'grid-cols-2' : 'grid-cols-3'}`}>
              <button
                type="button"
                onClick={() => void copyUnified(profile.inviteCode, 'invite-code')}
                className="kq-btn-secondary min-h-[44px] px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedCodeOnly ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span className="truncate">{copiedCodeOnly ? ui.copiedLabel : ui.copyCodeBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  void triggerUnifiedShare(
                    buildInviteSharePayload({
                      lang: profile.language,
                      inviteCode: profile.inviteCode,
                      isChildSafe,
                      dialogTitle: ui.shareLinkBtn,
                    }),
                    { childSafeCopyValue: profile.inviteCode, key: 'invite-share' }
                  );
                }}
                className="kq-btn-primary min-h-[44px] px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedInvite ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                <span className="truncate">{copiedInvite ? ui.linkCopied : ui.shareLinkBtn}</span>
              </button>
              {!isChildSafe && (
                <a
                  href={buildWhatsAppShareUrl(
                    `${buildInviteShareText(profile.language, profile.inviteCode)} ${inviteUrl}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-3 rounded-2xl bg-gradient-to-b from-emerald-500 to-emerald-600 hover:brightness-105 border-b-[3px] border-emerald-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_6px_16px_-6px_rgba(5,150,105,0.45)] active:translate-y-[1px] active:border-b text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                >
                  <span className="truncate">{ui.whatsappBtn}</span>
                </a>
              )}
            </div>
          </div>

          {/* Ultra-minimal Reward Progress Trackers */}
          <div className="space-y-2.5 pt-1">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span className="flex items-center gap-2 text-[var(--kq-text)] min-w-0">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span className="truncate">1 → 1d {copy.hintLabel}</span>
                  {unlimitedHintsActive && (
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                      ∞ {formatCountdown(inviteRewards.unlimitedHintsUntilMs, nowMs)}
                    </span>
                  )}
                </span>
                <span className="text-[var(--kq-muted)] tabular-nums shrink-0">
                  {Math.min(1, totalInvites)}/1
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--kq-bg)] border border-[var(--kq-border)]/70 shadow-[inset_0_1px_2px_rgba(20,21,26,0.06)] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#6D3DF5] to-[#14B8A6] rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, totalInvites * 100)}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span className="flex items-center gap-2 text-[var(--kq-text)] min-w-0">
                  <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 shrink-0" />
                  <span className="truncate">5 / wk → 3d ∞</span>
                  {unlimitedHeartsActive && (
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                      ∞ {formatCountdown(inviteRewards.unlimitedHeartsUntilMs, nowMs)}
                    </span>
                  )}
                </span>
                <span className="text-[var(--kq-muted)] tabular-nums shrink-0">
                  {Math.min(5, weeklyInvites)}/5
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--kq-bg)] border border-[var(--kq-border)]/70 shadow-[inset_0_1px_2px_rgba(20,21,26,0.06)] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-rose-400 to-rose-500 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, (weeklyInvites / 5) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onSimulateFriendJoin}
            className="kq-btn-secondary w-full min-h-[42px] px-3.5 rounded-2xl text-xs font-bold text-[var(--kq-muted)] hover:text-[var(--kq-text)] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#6D3DF5] dark:text-violet-300 shrink-0" />
            +1
          </button>
        </section>
        </div>
      )}

      {friendsTab === 'duels' && (
        /* Quick Arena Match (Instant Skill-Matched Timed Duel) */
        <section className="kq-card p-5 sm:p-6 space-y-4 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold tracking-tight text-[var(--kq-text)] flex items-center gap-2">
              <Swords className="w-4 h-4 text-[#6D3DF5] dark:text-violet-300 shrink-0" strokeWidth={2.1} />
              {ui.quickArenaMatchTitle}
            </h2>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="font-mono text-xs font-bold tracking-wider text-[var(--kq-muted)] tabular-nums">
                {compCode}
              </span>
              <button
                onClick={() => {
                  void copyTextSafely(compCode);
                  setCopiedComp(true);
                  setTimeout(() => setCopiedComp(false), 1800);
                }}
                aria-label="Copy room code"
                className="w-8 h-8 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] hover:border-[#6D3DF5]/40 shadow-xs text-[var(--kq-text)] flex items-center justify-center transition-all cursor-pointer"
              >
                {copiedComp ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={regenerateCompCode}
                aria-label="Refresh match opponents"
                className="w-8 h-8 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] hover:border-[#6D3DF5]/40 shadow-xs text-[var(--kq-text)] flex items-center justify-center transition-all cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--kq-border)]/75 bg-[var(--kq-bg)]/70 shadow-[inset_0_1px_2px_rgba(20,21,26,0.04)] p-4 space-y-4">
            {/* Compact Opponents Strip */}
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {duelPreviewPeers.slice(0, 5).map((peer) => (
                <div
                  key={peer.id}
                  className="flex items-center gap-1.5 pr-2.5 py-0.5 pl-0.5 rounded-full bg-[var(--kq-surface)] border border-[var(--kq-border)]/80 shadow-xs shrink-0"
                >
                  <AvatarPortrait recipe={peer.avatar} size={24} roundedSquare />
                  <span className="text-[11px] font-semibold text-[var(--kq-text)] whitespace-nowrap">
                    {peer.flag} {peer.nickname.split(' ')[0]}
                  </span>
                </div>
              ))}
              {duelPreviewPeers.length > 5 && (
                <span className="px-2.5 py-1 rounded-full bg-[var(--kq-surface)] border border-[var(--kq-border)]/70 text-[11px] font-bold text-[var(--kq-muted)] tabular-nums shrink-0">
                  +{duelPreviewPeers.length - 5}
                </span>
              )}
            </div>

            {/* Minimal Controls Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--kq-muted)]">
                    Players
                  </label>
                  <span className="text-sm font-bold text-[var(--kq-text)] tabular-nums">
                    {playerCount}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease players"
                    disabled={playerCount <= 2}
                    onClick={() => setPlayerCount((c) => Math.max(2, c - 1))}
                    className="w-8 h-8 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] shadow-xs hover:border-[#6D3DF5]/40 disabled:opacity-35 text-sm font-bold text-[var(--kq-text)] flex items-center justify-center shrink-0 transition-all cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    type="range"
                    min={2}
                    max={10}
                    value={playerCount}
                    onChange={(e) => setPlayerCount(Number(e.target.value))}
                    className="flex-1 min-w-0 h-1.5 accent-[#6D3DF5] cursor-pointer"
                  />
                  <button
                    type="button"
                    aria-label="Increase players"
                    disabled={playerCount >= 10}
                    onClick={() => setPlayerCount((c) => Math.min(10, c + 1))}
                    className="w-8 h-8 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] shadow-xs hover:border-[#6D3DF5]/40 disabled:opacity-35 text-sm font-bold text-[var(--kq-text)] flex items-center justify-center shrink-0 transition-all cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--kq-muted)]">
                  Qs
                </label>
                <div className="flex gap-1 rounded-2xl border border-[var(--kq-border)]/75 bg-[var(--kq-surface-tint)]/45 shadow-[inset_0_1px_2px_rgba(20,21,26,0.04)] p-1">
                  {([5, 8, 10] as const).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setQuestionCount(q)}
                      className={`flex-1 min-h-[32px] rounded-xl text-xs font-bold tabular-nums transition-all cursor-pointer ${
                        questionCount === q
                          ? 'bg-[var(--kq-surface)] text-[#6D3DF5] dark:text-violet-300 border border-[var(--kq-border)]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_6px_rgba(20,21,26,0.08)]'
                          : 'border border-transparent text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                      }`}
                    >
                      {q}Q
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={() => launchCompetitionExam()}
              className="kq-btn-primary w-full min-h-[50px] rounded-2xl text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start</span>
            </button>
          </div>

          <div className="flex items-center gap-2 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] shadow-[inset_0_1px_2px_rgba(20,21,26,0.04),0_2px_8px_rgba(20,21,26,0.03)] p-1.5 pl-4 focus-within:border-[#6D3DF5]/50 transition-colors">
            <input
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
              placeholder="CODE"
              className="flex-1 min-w-0 min-h-[36px] bg-transparent text-sm font-mono font-bold tracking-wider text-[var(--kq-text)] placeholder:text-[var(--kq-muted)]/60 focus:outline-none"
            />
            <button
              disabled={!joinCodeInput.trim()}
              onClick={() => {
                const c = joinCodeInput.trim();
                setJoinMessage(`Joined ${c}`);
                launchCompetitionExam(c);
              }}
              className="min-h-[36px] px-5 rounded-xl bg-[#111318] dark:bg-violet-500/25 border-b-2 border-black/40 dark:border-violet-400/20 text-white dark:text-violet-200 disabled:opacity-35 text-xs font-bold shrink-0 active:translate-y-[1px] transition-all cursor-pointer"
            >
              {copy.joinBtn}
            </button>
          </div>
          {joinMessage && <p className="text-xs font-bold text-emerald-500 px-1">{joinMessage}</p>}
        </section>
      )}

      {friendsTab === 'invite' && (
      /* Active Friend Circle & Tap-to-View Scorecards */
      <section className="kq-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-bold text-[var(--kq-text)] tracking-tight flex items-center gap-2">
            <span>{copy.friendScorecards}</span>
            <span className="px-2 py-0.5 rounded-full bg-[var(--kq-surface-tint)] text-[11px] font-bold text-[var(--kq-muted)] tabular-nums">
              {activeCircle.length}
            </span>
          </h2>
          <button
            onClick={() => setSelectedScorecard(selfScorecard)}
            className="kq-btn-secondary min-h-[36px] px-3.5 rounded-xl text-xs font-bold text-[#6D3DF5] dark:text-violet-300 flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Award className="w-3.5 h-3.5" /> {copy.myScorecard}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {activeCircle.map(({ profile: f, weeklyXp: friendWeeklyXp, lastActiveLabel, recentActivity }) => {
            const friendLeague = getLeagueForWeeklyXp(friendWeeklyXp);
            const cardData: ScorecardData = {
              isSelf: false,
              peerId: f.id,
              nickname: f.nickname,
              country: f.country,
              flag: f.flag,
              avatar: f.avatar,
              iqIndex: f.iqIndex,
              knowledgeLevel: f.knowledgeLevel,
              tasksCompleted: f.tasksCompleted,
              streakDays: f.streakDays,
              weeklyXp: friendWeeklyXp,
              totalXp: friendWeeklyXp * 4 + f.tasksCompleted * 12,
              league: friendLeague,
              topSkill: f.topSkill,
              activeWorldTitle: f.activeWorldTitle,
              recentActivity,
            };

            return (
              <div
                key={f.id}
                className="group p-3 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)]/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_2px_10px_rgba(20,21,26,0.04)] hover:border-[#6D3DF5]/40 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_8px_20px_-8px_rgba(91,60,245,0.18)] hover:-translate-y-[1px] transition-all flex items-center justify-between gap-3"
              >
                <button
                  onClick={() => setSelectedScorecard(cardData)}
                  className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer"
                >
                  <AvatarPortrait recipe={f.avatar} size={42} roundedSquare />
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-[var(--kq-text)] truncate leading-snug">
                      {f.flag} {f.nickname}
                    </p>
                    <p className="text-xs text-[var(--kq-muted)] tabular-nums truncate mt-0.5">
                      {f.iqIndex} · 🔥 {f.streakDays}d · {lastActiveLabel}
                    </p>
                  </div>
                </button>
                <button
                  onClick={() => launchCompetitionExam(undefined, f.id)}
                  className="min-h-[36px] px-3.5 rounded-xl bg-[var(--kq-accent-soft)] hover:bg-[#6D3DF5] border border-[#6D3DF5]/20 hover:border-[#5223C9] hover:border-b-2 text-[#6D3DF5] dark:text-violet-300 hover:text-white shadow-xs text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer"
                >
                  <Swords className="w-3.5 h-3.5" /> Duel
                </button>
              </div>
            );
          })}
        </div>
      </section>
      )}
      <ShareAnywhereModal
        payload={shareDrawerPayload}
        language={profile.language}
        onClose={closeShareDrawer}
      />
    </div>
  );
};
