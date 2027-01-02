import React, { Suspense, lazy, useState } from 'react';
import { Award, Box, CheckCircle2, Crown, Lock, Trophy } from 'lucide-react';
import { TrophyProgress, TrophyTier } from '../engine/gamification';
import { WORLD_ARTIFACTS, WorldArtifactSpec } from '../three/realWorldCatalog';
import { World3DMedallion } from './RealWorld3DBadge';
import { AppErrorBoundary } from './AppErrorBoundary';
import { ModalLoadingShell } from './LoadingTransitions';

const Artifact3DModal = lazy(() =>
  import('./Artifact3DModal').then((m) => ({ default: m.Artifact3DModal }))
);

const TIER_STYLES: Record<TrophyTier, { label: string; accent: string }> = {
  bronze: { label: 'Bronze', accent: 'text-amber-700 dark:text-amber-400' },
  silver: { label: 'Silver', accent: 'text-slate-600 dark:text-slate-300' },
  gold: { label: 'Gold', accent: 'text-[#D97706] dark:text-[#FFB020]' },
  mythic: { label: 'Mythic', accent: 'text-[#6D3DF5] dark:text-violet-300' },
};

export const TrophyVaultSection: React.FC<{
  trophies: TrophyProgress[];
  unlockedWorldCount?: number;
}> = ({ trophies, unlockedWorldCount = 1 }) => {
  const [vaultTab, setVaultTab] = useState<'artifacts' | 'milestones'>('artifacts');
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [activeArtifact, setActiveArtifact] = useState<WorldArtifactSpec | null>(null);
  const unlockedCount = trophies.filter((t) => t.unlocked).length;
  const safeUnlockedWorlds = Math.max(1, Math.min(WORLD_ARTIFACTS.length, unlockedWorldCount));

  const visible = trophies.filter((t) => {
    if (filter === 'unlocked') return t.unlocked;
    if (filter === 'locked') return !t.unlocked;
    return true;
  });

  return (
    <section className="kq-card p-5 sm:p-6 space-y-5">
      {activeArtifact && (
        <AppErrorBoundary
          compact
          sectionName="Relic Inspector"
          resetKey={activeArtifact.worldId}
          onFallbackAction={() => setActiveArtifact(null)}
          fallbackActionLabel="Close"
        >
          <Suspense
            fallback={
              <ModalLoadingShell
                kind="artifact"
                title={activeArtifact.name}
                onClose={() => setActiveArtifact(null)}
              />
            }
          >
            <Artifact3DModal artifact={activeArtifact} onClose={() => setActiveArtifact(null)} />
          </Suspense>
        </AppErrorBoundary>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-[var(--kq-border)]/50">
        <div className="flex items-baseline gap-2.5 sm:pb-3">
          <h2 className="text-base sm:text-lg font-display font-bold text-[var(--kq-text)] flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" aria-hidden="true" /> Trophy Vault
          </h2>
          <span className="text-xs font-bold text-[var(--kq-muted)] tabular-nums">
            {vaultTab === 'artifacts'
              ? `${safeUnlockedWorlds}/${WORLD_ARTIFACTS.length}`
              : `${unlockedCount}/${trophies.length}`}
          </span>
        </div>

        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => setVaultTab('artifacts')}
            className={`pb-3 text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 border-b-2 -mb-px transition-colors cursor-pointer ${
              vaultTab === 'artifacts'
                ? 'border-[#6D3DF5] text-[#6D3DF5] dark:text-violet-300'
                : 'border-transparent text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
            }`}
          >
            <Box className="w-3.5 h-3.5" aria-hidden="true" /> World Relics
          </button>
          <button
            type="button"
            onClick={() => setVaultTab('milestones')}
            className={`pb-3 text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 border-b-2 -mb-px transition-colors cursor-pointer ${
              vaultTab === 'milestones'
                ? 'border-[#6D3DF5] text-[#6D3DF5] dark:text-violet-300'
                : 'border-transparent text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
            }`}
          >
            <Award className="w-3.5 h-3.5" aria-hidden="true" /> Milestones
          </button>
        </div>
      </div>

      {vaultTab === 'artifacts' ? (
        <div key="vault-artifacts" className="kq-panel-fade">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
            {WORLD_ARTIFACTS.map((artifact) => {
              const unlocked = artifact.worldNumber <= safeUnlockedWorlds;
              return (
                <button
                  key={artifact.worldId}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => setActiveArtifact(artifact)}
                  style={
                    unlocked
                      ? {
                          backgroundImage: `radial-gradient(ellipse at 25% 15%, ${artifact.accentHex}22 0%, transparent 70%)`,
                        }
                      : undefined
                  }
                  className={`group p-3.5 rounded-2xl text-left space-y-2.5 transition-all ${
                    unlocked
                      ? 'bg-[var(--kq-surface-tint)]/50 hover:bg-[var(--kq-surface-tint)]/80 active:scale-[0.98] cursor-pointer'
                      : 'bg-[var(--kq-surface-tint)]/25 opacity-50 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="transition-transform duration-200 group-hover:scale-105">
                      <World3DMedallion
                        worldNumber={artifact.worldNumber}
                        size={48}
                        locked={!unlocked}
                      />
                    </div>
                    <span className="text-[11px] font-bold text-[var(--kq-muted)] tabular-nums">
                      W{artifact.worldNumber}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[var(--kq-text)] truncate">
                      {artifact.name}
                    </p>
                    <p
                      className="text-[11px] font-semibold truncate mt-0.5"
                      style={{ color: unlocked ? artifact.accentHex : 'var(--kq-muted)' }}
                    >
                      {unlocked ? 'Spin ↻' : `W${artifact.worldNumber}`}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div key={`vault-milestones-${filter}`} className="kq-panel-fade space-y-3.5">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'unlocked', label: `Earned (${unlockedCount})` },
                { id: 'locked', label: 'Next' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[#6D3DF5] text-white'
                    : 'bg-[var(--kq-surface-tint)]/55 text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <p className="py-6 text-center text-xs font-medium text-[var(--kq-muted)]">
              {filter === 'unlocked'
                ? 'Finish 1 round to unlock.'
                : 'All milestones earned!'}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {visible.map((t) => {
                const pct = Math.min(100, Math.round((t.progress / Math.max(1, t.target)) * 100));
                const tier = TIER_STYLES[t.tier];
                return (
                  <div
                    key={t.id}
                    className={`p-3.5 rounded-2xl space-y-2.5 transition-colors ${
                      t.unlocked
                        ? 'bg-[var(--kq-surface-tint)]/55'
                        : 'bg-[var(--kq-surface-tint)]/30 opacity-85'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          t.unlocked
                            ? t.tier === 'mythic'
                              ? 'bg-[#6D3DF5] text-white'
                              : t.tier === 'gold'
                                ? 'bg-amber-500/20 text-[#D97706] dark:text-[#FFB020]'
                                : 'bg-teal-500/15 text-teal-600 dark:text-teal-400'
                            : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)]'
                        }`}
                      >
                        {!t.unlocked ? (
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : t.tier === 'mythic' ? (
                          <Crown className="w-4 h-4" aria-hidden="true" />
                        ) : t.tier === 'gold' ? (
                          <Trophy className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Award className="w-4 h-4" aria-hidden="true" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-[var(--kq-text)] truncate">{t.title}</p>
                          {t.unlocked ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-teal-500 shrink-0" aria-hidden="true" />
                          ) : (
                            <span className="text-[11px] font-bold text-[var(--kq-muted)] tabular-nums shrink-0">
                              {t.progress}/{t.target}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[var(--kq-muted)] truncate mt-0.5">
                          {t.description} ·{' '}
                          <span className={`font-semibold ${tier.accent}`}>+{t.rewardSparks}</span>
                        </p>
                      </div>
                    </div>

                    {!t.unlocked && (
                      <div className="h-1.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#7C4DFF] to-[#14B8A6] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
