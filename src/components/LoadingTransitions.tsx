import React, { useEffect, useRef, useState } from 'react';
import { Box, Swords, X } from 'lucide-react';
import { KnowIQBrandMark } from './KnowIQBrandMark';

/**
 * Reusable diagonal-sheen skeleton block (GPU-composited transform, zero layout shift).
 */
export const ShimmerBlock: React.FC<{
  className?: string;
  rounded?: string;
  style?: React.CSSProperties;
}> = ({ className = '', rounded = 'rounded-xl', style }) => (
  <div
    aria-hidden="true"
    style={style}
    className={`kq-shimmer bg-[var(--kq-surface-tint)] border border-[var(--kq-border)]/50 ${rounded} ${className}`}
  />
);

/**
 * Thin indeterminate violet light beam signaling active view/data preparation
 * without stopwatch-spinner anxiety.
 */
export const LoadingBeam: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`relative h-[3px] w-full overflow-hidden rounded-full bg-[#6D3DF5]/12 ${className}`}
  >
    <div className="kq-progress-indeterminate absolute inset-y-0 w-2/5 rounded-full bg-gradient-to-r from-transparent via-[#6D3DF5] to-[#8B5CF6]" />
  </div>
);

/**
 * Tab-aware structural skeleton matching the exact geometry of KnowIQ's primary screens
 * to eliminate blank frames and cumulative layout shift during lazy chunk transitions.
 * Includes a subtle 120ms entrance buffer so already-cached screens switch with zero flicker.
 */
export const ScreenTransitionSkeleton: React.FC<{
  variant: 'growth' | 'friends' | 'me' | 'info' | 'generic';
  label?: string;
}> = ({ variant, label = 'Preparing view' }) => {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="kq-loading-delay w-full max-w-[var(--phi-measure-focus)] mx-auto space-y-4 py-1"
    >
      {/* Quiet branded pulse header bar */}
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2.5">
          <KnowIQBrandMark size={24} className="opacity-90 animate-kq-float" />
          <span className="text-xs font-semibold text-[var(--kq-muted)]">{label}</span>
        </div>
        <div className="w-20">
          <LoadingBeam />
        </div>
      </div>

      {variant === 'growth' && (
        <div className="space-y-4">
          {/* Hero Skill Index block */}
          <div className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 flex items-center justify-between gap-4">
            <div className="space-y-2.5 flex-1">
              <ShimmerBlock className="h-3.5 w-24" rounded="rounded-md" />
              <ShimmerBlock className="h-10 w-28" rounded="rounded-lg" />
              <ShimmerBlock className="h-3 w-44" rounded="rounded-md" />
            </div>
            <ShimmerBlock className="w-20 h-20 shrink-0" rounded="rounded-full" />
          </div>
          {/* Radar/Pillars chart block */}
          <div className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 space-y-4">
            <div className="flex gap-4">
              <ShimmerBlock className="h-4 w-16" rounded="rounded-md" />
              <ShimmerBlock className="h-4 w-16" rounded="rounded-md" />
              <ShimmerBlock className="h-4 w-12" rounded="rounded-md" />
            </div>
            <ShimmerBlock className="h-52 w-full" rounded="rounded-2xl" />
          </div>
          {/* Split strengths/focus */}
          <div className="grid grid-cols-2 gap-3">
            <ShimmerBlock className="h-24" rounded="rounded-2xl" />
            <ShimmerBlock className="h-24" rounded="rounded-2xl" />
          </div>
        </div>
      )}

      {variant === 'friends' && (
        <div className="space-y-4">
          {/* League hero strip */}
          <div className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 space-y-3">
            <div className="flex items-center gap-3">
              <ShimmerBlock className="w-12 h-12 shrink-0" rounded="rounded-2xl" />
              <div className="space-y-2 flex-1">
                <ShimmerBlock className="h-4 w-36" rounded="rounded-md" />
                <ShimmerBlock className="h-3 w-24" rounded="rounded-md" />
              </div>
            </div>
            <div className="flex gap-2 overflow-hidden pt-1">
              {[0, 1, 2, 3, 4].map((i) => (
                <ShimmerBlock key={i} className="h-14 w-16 shrink-0" rounded="rounded-xl" />
              ))}
            </div>
          </div>
          {/* Leaderboard rows */}
          <div className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 space-y-2.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-3 py-1">
                <ShimmerBlock className="w-6 h-4 shrink-0" rounded="rounded-md" />
                <ShimmerBlock className="w-9 h-9 shrink-0" rounded="rounded-full" />
                <ShimmerBlock className="h-4 flex-1 max-w-[180px]" rounded="rounded-md" />
                <ShimmerBlock className="h-4 w-12 ml-auto shrink-0" rounded="rounded-md" />
              </div>
            ))}
          </div>
        </div>
      )}

      {variant === 'me' && (
        <div className="space-y-4">
          {/* Profile hero */}
          <div className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <ShimmerBlock className="w-[68px] h-[68px] shrink-0" rounded="rounded-2xl" />
              <div className="space-y-2 flex-1">
                <ShimmerBlock className="h-5 w-36" rounded="rounded-md" />
                <ShimmerBlock className="h-3.5 w-48" rounded="rounded-md" />
              </div>
            </div>
            <ShimmerBlock className="h-2 w-full" rounded="rounded-full" />
          </div>
          {/* 4 Quick stat tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <ShimmerBlock key={i} className="h-[72px]" rounded="rounded-2xl" />
            ))}
          </div>
          {/* Avatar showcase strip */}
          <div className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 space-y-3">
            <div className="flex gap-4">
              <ShimmerBlock className="h-4 w-14" rounded="rounded-md" />
              <ShimmerBlock className="h-4 w-16" rounded="rounded-md" />
              <ShimmerBlock className="h-4 w-20" rounded="rounded-md" />
            </div>
            <div className="flex gap-2.5 overflow-hidden">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <ShimmerBlock key={i} className="w-16 h-20 shrink-0" rounded="rounded-2xl" />
              ))}
            </div>
          </div>
        </div>
      )}

      {(variant === 'info' || variant === 'generic') && (
        <div className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-6 space-y-4">
          <ShimmerBlock className="h-6 w-48" rounded="rounded-lg" />
          <ShimmerBlock className="h-4 w-full" rounded="rounded-md" />
          <ShimmerBlock className="h-4 w-11/12" rounded="rounded-md" />
          <ShimmerBlock className="h-4 w-4/5" rounded="rounded-md" />
          <ShimmerBlock className="h-36 w-full mt-2" rounded="rounded-2xl" />
        </div>
      )}
    </div>
  );
};

/**
 * Branded modal loading shell for lazy modals (CloudDuelLobbyModal & Artifact3DModal).
 * Prevents blank screen flashes and preserves tactile modal entrance pacing.
 */
export const ModalLoadingShell: React.FC<{
  kind: 'duel' | 'artifact';
  title?: string;
  onClose?: () => void;
}> = ({ kind, title, onClose }) => {
  const isArtifact = kind === 'artifact';
  return (
    <div
      className="kq-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-5"
      role="status"
      aria-live="polite"
      aria-label={isArtifact ? 'Opening Relic Inspector' : 'Opening Duel Lobby'}
    >
      <div
        className={`kq-modal-panel relative w-full ${
          isArtifact
            ? 'max-w-2xl h-[70dvh] max-h-[560px] bg-[#16102B] border-white/15 text-white'
            : 'max-w-md bg-[var(--kq-surface)] border-[var(--kq-border)] text-[var(--kq-text)]'
        } rounded-2xl border shadow-2xl overflow-hidden flex flex-col`}
      >
        {/* Top bar */}
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 border-b ${
            isArtifact ? 'bg-[#120C24] border-white/10' : 'border-[var(--kq-border)]'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                isArtifact
                  ? 'bg-violet-500/20 text-violet-300'
                  : 'bg-[#6D3DF5]/12 text-[#6D3DF5] dark:text-violet-300'
              }`}
            >
              {isArtifact ? <Box className="w-4 h-4" /> : <Swords className="w-4 h-4" />}
            </span>
            <p className="text-sm font-display font-bold truncate">
              {title || (isArtifact ? 'Preparing Relic' : 'Opening Duel Room')}
            </p>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center cursor-pointer ${
                isArtifact
                  ? 'bg-white/10 hover:bg-white/20 text-white'
                  : 'hover:bg-[var(--kq-surface-tint)] text-[var(--kq-muted)]'
              }`}
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Center orbital stage */}
        <div className="flex-1 flex flex-col items-center justify-center gap-4 p-6">
          <div className="relative w-20 h-20 flex items-center justify-center">
            <span
              aria-hidden="true"
              className="kq-orbit-cw absolute inset-0 rounded-full border-2 border-dashed border-[#6D3DF5]/45"
            />
            <span
              aria-hidden="true"
              className="kq-orbit-ccw absolute inset-2.5 rounded-full border-2 border-violet-400/55 border-t-transparent"
            />
            <KnowIQBrandMark size={30} className="animate-kq-float" />
          </div>
          <div className="w-40 space-y-2 text-center">
            <LoadingBeam />
            <p className={`text-xs font-medium ${isArtifact ? 'text-white/70' : 'text-[var(--kq-muted)]'}`}>
              {isArtifact ? 'Warming up studio lights…' : 'Syncing live duel seed…'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Rich atmospheric loading stage matching Object3DPuzzleStage's exact 252px height.
 * Replaces plain spinning ring with a depth-lit orbital studio preview.
 */
export const SpatialStudioLoader: React.FC = () => (
  <div
    role="status"
    aria-live="polite"
    aria-label="Preparing Spatial Studio"
    className="relative overflow-hidden rounded-2xl border border-white/12 bg-gradient-to-b from-[#151A31] via-[#11152A] to-[#0B0E1D] h-[252px] flex flex-col items-center justify-center gap-3 text-white/90"
  >
    {/* Subtle ambient radial horizon glow */}
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none"
      style={{
        background:
          'radial-gradient(ellipse 68% 55% at 50% 52%, rgba(109, 61, 245, 0.28) 0%, rgba(109, 61, 245, 0.05) 55%, transparent 100%)',
      }}
    />
    {/* Dual counter-rotating studio rings */}
    <div className="relative z-10 w-20 h-20 flex items-center justify-center">
      <span
        aria-hidden="true"
        className="kq-orbit-cw absolute inset-0 rounded-full border border-dashed border-violet-300/45"
      />
      <span
        aria-hidden="true"
        className="kq-orbit-ccw absolute inset-2.5 rounded-full border-2 border-violet-400/75 border-t-transparent border-l-transparent"
      />
      <span
        aria-hidden="true"
        className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#6D3DF5] to-[#A78BFA] shadow-lg shadow-[#6D3DF5]/45 rotate-12 animate-kq-float"
      />
    </div>
    <div className="relative z-10 flex flex-col items-center gap-1.5 w-44">
      <p className="text-xs font-bold tracking-wide text-white/90">
        Preparing Spatial Studio
      </p>
      <LoadingBeam className="bg-white/12" />
    </div>
  </div>
);

/**
 * Exact-geometry skeleton matching CloudDuelLobbyModal while Firestore connects.
 */
export const DuelConnectingState: React.FC<{ roomCode: string }> = ({ roomCode }) => (
  <div
    role="status"
    aria-live="polite"
    aria-label={`Connecting to duel ${roomCode}`}
    className="space-y-3.5 py-1"
  >
    <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-2">
      <div className="flex justify-between items-center">
        <ShimmerBlock className="h-3 w-28" rounded="rounded-md" />
        <ShimmerBlock className="h-3 w-24" rounded="rounded-md" />
      </div>
      <ShimmerBlock className="h-9 w-full" rounded="rounded-xl" />
    </div>

    <div className="flex items-center justify-between gap-3 px-2 py-2">
      <div className="flex flex-col items-center gap-2 flex-1">
        <ShimmerBlock className="w-12 h-12" rounded="rounded-2xl" />
        <ShimmerBlock className="h-3 w-16" rounded="rounded-md" />
      </div>
      <div className="flex flex-col items-center gap-1.5">
        <span className="text-xs font-display font-bold text-[#6D3DF5] dark:text-violet-300">
          VS
        </span>
        <div className="w-12">
          <LoadingBeam />
        </div>
      </div>
      <div className="flex flex-col items-center gap-2 flex-1">
        <ShimmerBlock className="w-12 h-12" rounded="rounded-2xl" />
        <ShimmerBlock className="h-3 w-16" rounded="rounded-md" />
      </div>
    </div>

    <ShimmerBlock className="h-11 w-full" rounded="rounded-2xl" />
    <p className="text-center text-[11px] font-medium text-[var(--kq-muted)]">
      Connecting to room {roomCode}…
    </p>
  </div>
);

/**
 * Progressive image wrapper with diagonal shimmer fallback and silky fade/scale reveal.
 * Detects already-cached images synchronously so there is zero flash on repeat visits.
 */
export const SmoothImage: React.FC<
  React.ImgHTMLAttributes<HTMLImageElement> & {
    containerClassName?: string;
  }
> = ({ className = '', containerClassName = '', onLoad, onError, src, alt = '', ...rest }) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  return (
    <span className={`relative block w-full h-full overflow-hidden ${containerClassName}`}>
      {!loaded && (
        <span
          aria-hidden="true"
          className="kq-shimmer absolute inset-0 bg-[var(--kq-surface-tint)]"
        />
      )}
      <img
        {...rest}
        ref={imgRef}
        src={src}
        alt={alt}
        onLoad={(e) => {
          setLoaded(true);
          onLoad?.(e);
        }}
        onError={(e) => {
          setLoaded(true);
          onError?.(e);
        }}
        className={`${className} transition-[opacity,transform] duration-300 ease-out ${
          loaded ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.03]'
        }`}
      />
    </span>
  );
};
