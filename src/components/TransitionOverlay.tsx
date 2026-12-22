import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { AvatarRecipe, ChapterPathTheme } from '../types/knowiq';
import { AvatarPortrait } from './AvatarRenderer';
import { World3DMedallion } from './RealWorld3DBadge';
import {
  CLOUD_BANK_SRC,
  CLOUD_VORTEX_SRC,
  UNIT_CLIFF_SRC,
  UNIT_PEAKS_SRC,
  UNIT_RIVER_SRC,
  getWorldEnvironment,
  prewarmWorldEnvironments,
} from './worldEnvironments';

// Warm environment & cloud panoramas right after boot on client devices
if (typeof window !== 'undefined') {
  prewarmWorldEnvironments();
}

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

/** Hyper-realistic layered photographic cumulus curtain that rushes in and parts smoothly. */
const VolumetricCloudBank: React.FC<{
  side: 'left' | 'right';
  accentColorHex: string;
  direction: 'forward' | 'backward';
}> = ({ side, accentColorHex, direction }) => {
  const isLeft = side === 'left';
  // Swap entrance intensity based on forward/backward world travel
  const animClass =
    direction === 'forward'
      ? isLeft
        ? 'kq-cloud-surge-left'
        : 'kq-cloud-surge-right'
      : isLeft
        ? 'kq-cloud-surge-right'
        : 'kq-cloud-surge-left';
  const fadeMask = isLeft
    ? 'linear-gradient(90deg, #000000 0%, #000000 66%, rgba(0,0,0,0.48) 84%, transparent 100%)'
    : 'linear-gradient(270deg, #000000 0%, #000000 66%, rgba(0,0,0,0.48) 84%, transparent 100%)';

  return (
    <div
      className={`${animClass} fixed top-[-8vh] ${isLeft ? 'left-[-12vw]' : 'right-[-12vw]'} w-[78vw] h-[116vh] pointer-events-none select-none overflow-hidden`}
      style={{
        maskImage: fadeMask,
        WebkitMaskImage: fadeMask,
      }}
      aria-hidden="true"
    >
      <img
        src={isLeft ? CLOUD_BANK_SRC : CLOUD_VORTEX_SRC}
        alt=""
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover"
        style={{
          transform: isLeft ? 'scale(1.06)' : 'scaleX(-1) scale(1.06)',
          filter: 'brightness(1.06) contrast(1.04) saturate(0.95)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at ${isLeft ? '28%' : '72%'} 48%, rgba(255,255,255,0.45) 0%, ${accentColorHex}22 65%, rgba(255,255,255,0.12) 100%)`,
        }}
      />
    </div>
  );
};

/** Anchored milestone marker pedestal used across all 4 unit adventure scenes. */
const UnitMilestoneMarker: React.FC<{
  emoji: string;
  label: string;
  accentColorHex: string;
  isDestination?: boolean;
  compact?: boolean;
}> = ({ emoji, label, accentColorHex, isDestination = false, compact = false }) => {
  const shortLabel = label.includes(':') ? label.split(':')[0] : label;
  return (
    <div className={`flex flex-col items-center text-center ${compact ? 'w-16' : 'w-20 sm:w-24'} shrink-0 select-none`}>
      <div
        className={`${compact ? 'w-10 h-10 rounded-xl text-lg' : 'w-11 h-11 sm:w-12 sm:h-12 rounded-2xl text-xl sm:text-2xl'} flex items-center justify-center shadow-lg border transition-transform ${
          isDestination ? 'border-white/95 scale-105' : 'border-white/55 opacity-92'
        }`}
        style={{
          background: isDestination
            ? `linear-gradient(180deg, #FFFFFF 0%, ${accentColorHex}36 100%)`
            : 'rgba(15, 23, 42, 0.72)',
          boxShadow: isDestination
            ? `0 0 22px ${accentColorHex}99, 0 8px 18px rgba(0,0,0,0.44)`
            : '0 6px 14px rgba(0,0,0,0.44)',
        }}
      >
        <span className="emoji-3d">{emoji}</span>
      </div>
      <div
        className="w-9 h-2 mt-1 rounded-full border border-white/40"
        style={{
          background: isDestination ? accentColorHex : 'rgba(255,255,255,0.4)',
          boxShadow: isDestination ? `0 0 10px ${accentColorHex}` : undefined,
        }}
        aria-hidden="true"
      />
      <p className="mt-1 text-[11px] font-bold text-white drop-shadow-[0_1px_5px_rgba(0,0,0,0.92)] truncate max-w-full">
        {shortLabel}
      </p>
    </div>
  );
};

/**
 * Biomechanically animated explorer wearing a wind-blown accent scarf
 * with the player's actual 3D avatar portrait as their head emblem.
 */
const RunningExplorer: React.FC<{
  avatarRecipe: AvatarRecipe;
  xp: number;
  accentColorHex: string;
}> = ({ avatarRecipe, xp, accentColorHex }) => {
  return (
    <div className="kq-run-bob relative flex flex-col items-center select-none pointer-events-none">
      <div
        className="relative z-20 -mb-2.5 rotate-[7deg] rounded-full p-[2px]"
        style={{
          background: `linear-gradient(135deg, #FFFFFF 0%, ${accentColorHex} 100%)`,
          boxShadow: `0 6px 14px rgba(0,0,0,0.48), 0 0 12px ${accentColorHex}66`,
        }}
      >
        <AvatarPortrait recipe={avatarRecipe} size={38} xp={xp} />
      </div>

      <svg
        width="64"
        height="58"
        viewBox="0 0 64 58"
        fill="none"
        className="relative z-10 overflow-visible"
        style={{ filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.45))' }}
        aria-hidden="true"
      >
        <path
          className="kq-scarf-wave"
          style={{ transformOrigin: '26px 8px' }}
          d="M28 7 C20 5, 13 11, 4 9 C9 14, 18 16, 28 11 Z"
          fill={accentColorHex}
          fillOpacity="0.95"
        />
        <g className="kq-arm-back" style={{ transformOrigin: '32px 13px' }}>
          <path d="M32 13 L25 22 L31 27" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <g className="kq-leg-back" style={{ transformOrigin: '29px 29px' }}>
          <path d="M29 29 L21 41 L14 48" stroke="#1E293B" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M11 49 L19 47 L20 51 L10 52 Z" fill="#F8FAFC" stroke={accentColorHex} strokeWidth="1.4" />
        </g>
        <path d="M28 7 L38 10 L35 30 L24 28 Z" fill="#FFFFFF" stroke="rgba(15,23,42,0.22)" strokeWidth="1" />
        <path d="M31 9 L37 11 L35 28 L29 27 Z" fill={accentColorHex} />
        <g className="kq-leg-front" style={{ transformOrigin: '31px 29px' }}>
          <path d="M31 29 L42 36 L40 48" stroke="#0F172A" strokeWidth="6.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M38 48 L47 48 L48 52 L37 52 Z" fill="#FFFFFF" stroke={accentColorHex} strokeWidth="1.5" />
        </g>
        <g className="kq-arm-front" style={{ transformOrigin: '34px 13px' }}>
          <path d="M34 13 L43 20 L49 16" stroke="#F1F5F9" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>

      <div className="absolute bottom-1 -left-2 flex items-end gap-1" aria-hidden="true">
        <span className="kq-dust-puff w-3.5 h-3.5 rounded-full bg-white/55 blur-[1px]" />
        <span
          className="kq-dust-puff w-2.5 h-2.5 rounded-full bg-white/40 blur-[1px]"
          style={{ animationDelay: '180ms' }}
        />
      </div>
    </div>
  );
};

/** Unit Adventure #1: River Rapids Flow — Wooden skiff gliding across sunlit emerald rapids. */
const RiverRapidsScene: React.FC<{
  avatarRecipe: AvatarRecipe;
  xp: number;
  accentColorHex: string;
  fromUnitLabel: string;
  fromEmoji: string;
  toUnitLabel: string;
  toEmoji: string;
}> = ({ avatarRecipe, xp, accentColorHex, fromUnitLabel, fromEmoji, toUnitLabel, toEmoji }) => (
  <div className="relative h-full w-full overflow-hidden flex flex-col justify-end bg-cyan-950">
    <img
      src={UNIT_RIVER_SRC}
      alt="Emerald mountain river rapids"
      referrerPolicy="no-referrer"
      className="kq-river-camera absolute inset-0 w-full h-full object-cover"
    />
    <div
      className="absolute inset-0 pointer-events-none"
      style={{
        background:
          'linear-gradient(180deg, rgba(8,47,73,0.42) 0%, rgba(12,74,110,0.12) 48%, rgba(4,47,46,0.72) 100%)',
      }}
    />

    {/* Flowing translucent whitewater current ribbons */}
    <div className="pointer-events-none absolute inset-x-0 bottom-[16%] h-40 overflow-hidden" aria-hidden="true">
      {[12, 30, 50, 68, 84, 94].map((topPct, i) => (
        <span
          key={topPct}
          className="kq-water-streak absolute left-0 h-[3px] rounded-full bg-gradient-to-r from-transparent via-white/80 to-transparent"
          style={{
            top: `${topPct}%`,
            width: i % 2 === 0 ? '140px' : '92px',
            animationDelay: `${i * 180}ms`,
          }}
        />
      ))}
    </div>

    {/* Scene title positioned safely below status bars & notches */}
    <div className="absolute top-0 inset-x-0 kq-safe-top-pad text-center px-4 z-20">
      <div className="pt-4 inline-flex flex-col items-center gap-1">
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-100/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
          Unit Transition
        </span>
        <p className="text-base sm:text-lg font-display font-bold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
          Emerald River Crossing
        </p>
      </div>
    </div>

    {/* Centered full-screen stage layer cleared above floating bottom crest */}
    <div className="relative z-20 mx-auto w-full max-w-2xl flex-1 pointer-events-none">
      {/* River dock milestones */}
      <div className="absolute inset-x-6 sm:inset-x-10 bottom-[calc(8.75rem+var(--kq-safe-bottom))] flex items-end justify-between">
        <UnitMilestoneMarker emoji={fromEmoji} label={fromUnitLabel} accentColorHex={accentColorHex} />
        <UnitMilestoneMarker
          emoji={toEmoji}
          label={toUnitLabel}
          accentColorHex={accentColorHex}
          isDestination
        />
      </div>

      {/* Raft & Explorer surfing downstream */}
      <div className="kq-raft-travel absolute bottom-[calc(10.5rem+var(--kq-safe-bottom))] left-1/2 -translate-x-1/2 z-30">
        <div className="kq-raft-bob relative flex flex-col items-center scale-110 sm:scale-125">
          {/* Player's avatar leaning forward on the raft */}
          <div
            className="relative z-20 -mb-2 rotate-[4deg] rounded-full p-[2px]"
            style={{
              background: `linear-gradient(135deg, #FFFFFF 0%, ${accentColorHex} 100%)`,
              boxShadow: `0 5px 12px rgba(0,0,0,0.45), 0 0 10px ${accentColorHex}66`,
            }}
          >
            <AvatarPortrait recipe={avatarRecipe} size={40} xp={xp} />
          </div>

          {/* Sculpted wooden river skiff + pumping paddle oar + trailing scarf */}
          <svg width="88" height="44" viewBox="0 0 88 44" fill="none" className="overflow-visible" aria-hidden="true">
            <path
              className="kq-scarf-wave"
              style={{ transformOrigin: '38px 6px' }}
              d="M40 5 C30 2, 20 8, 12 6 C17 11, 28 13, 40 9 Z"
              fill={accentColorHex}
            />
            {/* Jacket torso */}
            <path d="M36 4 L49 5 L47 22 L34 22 Z" fill="#FFFFFF" stroke="rgba(15,23,42,0.25)" strokeWidth="1" />
            <path d="M39 6 L48 7 L47 21 L38 21 Z" fill={accentColorHex} />
            {/* Wooden skiff hull */}
            <path
              d="M8 22 L80 20 L70 36 C60 39, 26 39, 16 36 Z"
              fill="#92400E"
              stroke="#FEF3C7"
              strokeWidth="1.6"
            />
            <path d="M13 24 L75 23 L71 29 L16 29 Z" fill="#D97706" fillOpacity="0.85" />
            <line x1="19" y1="32" x2="66" y2="32" stroke="#451A03" strokeWidth="1.5" strokeOpacity="0.6" />
            {/* Pumping wooden paddle oar */}
            <g className="kq-oar-stroke" style={{ transformOrigin: '46px 15px' }}>
              <line x1="46" y1="15" x2="29" y2="39" stroke="#FDE68A" strokeWidth="3.2" strokeLinecap="round" />
              <ellipse cx="27" cy="40" rx="5" ry="2.8" transform="rotate(-32 27 40)" fill="#B45309" stroke="#FEF3C7" strokeWidth="1" />
            </g>
          </svg>

          {/* Whitewater splash spray behind skiff */}
          <div className="absolute bottom-1 left-0 flex items-end gap-1" aria-hidden="true">
            <span className="kq-spray-puff w-4 h-4 rounded-full bg-white/75 blur-[1px]" />
            <span
              className="kq-spray-puff w-3 h-3 rounded-full bg-cyan-100/80 blur-[1px]"
              style={{ animationDelay: '180ms' }}
            />
            <span
              className="kq-spray-puff w-2.5 h-2.5 rounded-full bg-white/65"
              style={{ animationDelay: '340ms' }}
            />
          </div>
        </div>
      </div>
    </div>
  </div>
);

/** Unit Adventure #2: Peak-to-Peak Mountain Jump — Soaring leap across twin golden-hour summits. */
const MountainJumpScene: React.FC<{
  avatarRecipe: AvatarRecipe;
  xp: number;
  accentColorHex: string;
  fromUnitLabel: string;
  fromEmoji: string;
  toUnitLabel: string;
  toEmoji: string;
}> = ({ avatarRecipe, xp, accentColorHex, fromUnitLabel, fromEmoji, toUnitLabel, toEmoji }) => (
  <div className="relative h-full w-full overflow-hidden flex flex-col justify-end bg-slate-900">
    <img
      src={UNIT_PEAKS_SRC}
      alt="Twin alpine mountain summits above golden clouds"
      referrerPolicy="no-referrer"
      className="kq-peaks-camera absolute inset-0 w-full h-full object-cover"
    />
    <div
      className="absolute inset-0 pointer-events-none"
      style={{
        background:
          'linear-gradient(180deg, rgba(15,23,42,0.34) 0%, rgba(15,23,42,0.08) 50%, rgba(15,23,42,0.68) 100%)',
      }}
    />

    {/* Drifting valley mist ribbon in chasm */}
    <div
      className="kq-peak-mist-drift pointer-events-none absolute inset-x-[-10%] bottom-0 h-56"
      style={{
        background:
          'radial-gradient(ellipse 65% 75% at 50% 80%, rgba(255,255,255,0.62) 0%, rgba(255,244,224,0.22) 55%, transparent 82%)',
      }}
      aria-hidden="true"
    />

    {/* Scene title positioned safely below status bars & notches */}
    <div className="absolute top-0 inset-x-0 kq-safe-top-pad text-center px-4 z-20">
      <div className="pt-4 inline-flex flex-col items-center gap-1">
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-100/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
          Unit Transition
        </span>
        <p className="text-base sm:text-lg font-display font-bold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
          Summit-to-Summit Leap
        </p>
      </div>
    </div>

    {/* Centered leap stage so arc, peaks, and explorer stay aligned on every aspect ratio */}
    <div className="relative z-20 mx-auto w-full max-w-xl h-[340px] sm:h-[400px] mb-[calc(7.5rem+var(--kq-safe-bottom))] pointer-events-none">
      {/* Dashed golden leap arc connecting the two summits */}
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full z-10"
        viewBox="0 0 512 340"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M 104 238 Q 256 36 408 206"
          fill="none"
          stroke="rgba(255,255,255,0.78)"
          strokeWidth="2.8"
          strokeDasharray="7 9"
          strokeLinecap="round"
        />
      </svg>

      {/* Left Peak & Right Peak unit markers */}
      <div className="absolute left-6 sm:left-10 bottom-[42px] z-20">
        <UnitMilestoneMarker emoji={fromEmoji} label={fromUnitLabel} accentColorHex={accentColorHex} />
      </div>
      <div className="absolute right-6 sm:right-10 bottom-[72px] z-20">
        <UnitMilestoneMarker
          emoji={toEmoji}
          label={toUnitLabel}
          accentColorHex={accentColorHex}
          isDestination
        />
      </div>

      {/* Launch dust puff on Peak A */}
      <div
        className="kq-peak-launch-puff absolute left-[92px] sm:left-[122px] bottom-[96px] w-12 h-12 rounded-full bg-white/75 blur-[2px] z-20"
        aria-hidden="true"
      />

      {/* Landing impact ring on Peak B */}
      <div
        className="animate-kq-land-ring absolute right-[58px] sm:right-[76px] bottom-[120px] w-20 h-7 rounded-full border-2 z-20"
        style={{
          borderColor: '#FFFFFF',
          boxShadow: `0 0 20px ${accentColorHex}`,
        }}
        aria-hidden="true"
      />

      {/* Soaring explorer jumping from Peak A to Peak B */}
      <div className="kq-peak-jump-x absolute bottom-[126px] left-1/2 -translate-x-1/2 z-30">
        <div className="kq-peak-jump-y">
          <div className="kq-peak-tuck flex flex-col items-center scale-110 sm:scale-125">
            <div
              className="relative z-20 -mb-2.5 rounded-full p-[2px]"
              style={{
                background: `linear-gradient(135deg, #FFFFFF 0%, ${accentColorHex} 100%)`,
                boxShadow: `0 8px 18px rgba(0,0,0,0.48), 0 0 16px ${accentColorHex}88`,
              }}
            >
              <AvatarPortrait recipe={avatarRecipe} size={42} xp={xp} />
            </div>
            <svg width="62" height="50" viewBox="0 0 62 50" fill="none" className="overflow-visible" aria-hidden="true">
              <path
                className="kq-scarf-wave"
                style={{ transformOrigin: '24px 8px' }}
                d="M27 7 C17 3, 9 11, 2 8 C8 14, 18 16, 27 11 Z"
                fill={accentColorHex}
              />
              <path d="M27 6 L37 10 L33 27 L22 25 Z" fill="#FFFFFF" stroke="rgba(15,23,42,0.2)" strokeWidth="1" />
              <path d="M30 8 L36 11 L33 26 L27 24 Z" fill={accentColorHex} />
              {/* Heroic tucked mid-air leap legs & forward reach arms */}
              <path d="M34 11 L47 5 L53 10" stroke="#F8FAFC" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M26 11 L15 16" stroke="#CBD5E1" strokeWidth="4.6" strokeLinecap="round" />
              <path d="M29 26 L42 30 L38 42" stroke="#0F172A" strokeWidth="5.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M25 25 L16 34 L8 31" stroke="#1E293B" strokeWidth="5.6" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M36 41 L44 41 L45 45 L35 45 Z" fill="#FFFFFF" stroke={accentColorHex} strokeWidth="1.4" />
              <path d="M4 29 L11 28 L12 32 L5 33 Z" fill="#F8FAFC" stroke={accentColorHex} strokeWidth="1.3" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  </div>
);

/** Unit Adventure #3: Alpine Rope Climb — Hand-over-hand ascent up a sunlit granite cliffside. */
const RopeClimbScene: React.FC<{
  avatarRecipe: AvatarRecipe;
  xp: number;
  accentColorHex: string;
  fromUnitLabel: string;
  fromEmoji: string;
  toUnitLabel: string;
  toEmoji: string;
}> = ({ avatarRecipe, xp, accentColorHex, fromUnitLabel, fromEmoji, toUnitLabel, toEmoji }) => (
  <div className="relative h-full w-full overflow-hidden flex flex-col justify-end bg-stone-900">
    <img
      src={UNIT_CLIFF_SRC}
      alt="Sunlit granite mountain cliff face"
      referrerPolicy="no-referrer"
      className="kq-cliff-camera absolute inset-0 w-full h-full object-cover"
    />
    <div
      className="absolute inset-0 pointer-events-none"
      style={{
        background:
          'linear-gradient(180deg, rgba(15,23,42,0.36) 0%, rgba(15,23,42,0.12) 48%, rgba(15,23,42,0.72) 100%)',
      }}
    />

    {/* Scene title positioned safely below status bars & notches */}
    <div className="absolute top-0 inset-x-0 kq-safe-top-pad text-center px-4 z-20">
      <div className="pt-4 inline-flex flex-col items-center gap-1">
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-100/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
          Unit Transition
        </span>
        <p className="text-base sm:text-lg font-display font-bold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
          Alpine Rope Ascent
        </p>
      </div>
    </div>

    {/* Centered cliff stage keeps the taut rope & climbing explorer aligned across screen sizes */}
    <div className="relative z-20 mx-auto my-auto w-full max-w-lg h-[340px] sm:h-[400px] pt-10 pb-16 pointer-events-none">
      {/* Taut braided climbing rope anchored from lower-left ledge to upper-right summit */}
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full z-10"
        viewBox="0 0 512 340"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {/* Subtle drop shadow behind rope */}
        <line x1="168" y1="286" x2="346" y2="62" stroke="rgba(0,0,0,0.48)" strokeWidth="8" strokeLinecap="round" />
        {/* Base braided hemp rope */}
        <line x1="164" y1="284" x2="342" y2="60" stroke="#F59E0B" strokeWidth="5.2" strokeLinecap="round" />
        <line
          x1="164"
          y1="284"
          x2="342"
          y2="60"
          stroke="#FEF3C7"
          strokeWidth="2.6"
          strokeDasharray="7 7"
          strokeLinecap="round"
        />
        {/* Steel anchor ring at top ledge */}
        <circle cx="342" cy="60" r="8" fill="none" stroke="#E2E8F0" strokeWidth="2.8" />
      </svg>

      {/* Glinting carabiner highlight on summit anchor */}
      <div
        className="kq-carabiner-glint absolute left-[64.5%] top-[14%] w-6 h-6 rounded-full z-20"
        style={{
          background: 'radial-gradient(circle, #FFFFFF 0%, rgba(254,240,138,0.85) 38%, transparent 72%)',
        }}
        aria-hidden="true"
      />

      {/* Lower ledge (Unit A) & Summit ledge (Unit B) markers */}
      <div className="absolute left-[10%] sm:left-[15%] bottom-[22px] z-20">
        <UnitMilestoneMarker emoji={fromEmoji} label={fromUnitLabel} accentColorHex={accentColorHex} />
      </div>
      <div className="absolute right-[8%] sm:right-[13%] top-[24px] z-20">
        <UnitMilestoneMarker
          emoji={toEmoji}
          label={toUnitLabel}
          accentColorHex={accentColorHex}
          isDestination
        />
      </div>

      {/* Explorer climbing hand-over-hand up the braided rope */}
      <div className="kq-rope-climb-pos absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-30">
        <div className="relative flex flex-col items-center scale-110 sm:scale-125">
          <div
            className="relative z-20 -mb-2.5 rotate-[-6deg] rounded-full p-[2px]"
            style={{
              background: `linear-gradient(135deg, #FFFFFF 0%, ${accentColorHex} 100%)`,
              boxShadow: `0 6px 14px rgba(0,0,0,0.48), 0 0 12px ${accentColorHex}77`,
            }}
          >
            <AvatarPortrait recipe={avatarRecipe} size={40} xp={xp} />
          </div>
          <svg width="60" height="58" viewBox="0 0 60 58" fill="none" className="overflow-visible" aria-hidden="true">
            {/* Reaching Arm A */}
            <g className="kq-climb-arm-a" style={{ transformOrigin: '30px 14px' }}>
              <path d="M30 14 L39 4 L43 -4" stroke="#F8FAFC" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            {/* Pulling Arm B */}
            <g className="kq-climb-arm-b" style={{ transformOrigin: '28px 15px' }}>
              <path d="M28 15 L36 12 L40 6" stroke="#CBD5E1" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            {/* Backpack + climbing torso */}
            <rect x="17" y="10" width="9" height="17" rx="3.5" fill="#475569" stroke="#CBD5E1" strokeWidth="1" />
            <path d="M25 8 L35 8 L34 29 L24 29 Z" fill="#FFFFFF" stroke="rgba(15,23,42,0.22)" strokeWidth="1" />
            <path d="M27 10 L34 10 L33 27 L27 27 Z" fill={accentColorHex} />
            {/* Driving Climbing Legs */}
            <g className="kq-climb-leg-a" style={{ transformOrigin: '28px 28px' }}>
              <path d="M28 28 L38 35 L33 47" stroke="#0F172A" strokeWidth="5.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M30 46 L39 45 L40 49 L29 49 Z" fill="#FFFFFF" stroke={accentColorHex} strokeWidth="1.4" />
            </g>
            <g className="kq-climb-leg-b" style={{ transformOrigin: '26px 28px' }}>
              <path d="M26 28 L18 37 L24 46" stroke="#1E293B" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M22 45 L30 45 L31 48 L21 48 Z" fill="#F8FAFC" stroke={accentColorHex} strokeWidth="1.3" />
            </g>
          </svg>
          {/* Climbing chalk puffs floating down from hands */}
          <div className="absolute top-6 right-1 flex flex-col gap-1" aria-hidden="true">
            <span className="kq-chalk-puff w-3 h-3 rounded-full bg-white/75 blur-[1px]" />
            <span
              className="kq-chalk-puff w-2.5 h-2.5 rounded-full bg-white/55 blur-[1px]"
              style={{ animationDelay: '240ms' }}
            />
          </div>
        </div>
      </div>
    </div>
  </div>
);

/** Unit Adventure #4: World Road Sprint — Runner dashing across the world's own road/bridge deck. */
const WorldRoadSprintScene: React.FC<{
  env: ReturnType<typeof getWorldEnvironment>;
  avatarRecipe: AvatarRecipe;
  xp: number;
  accentColorHex: string;
  fromUnitLabel: string;
  fromEmoji: string;
  toUnitLabel: string;
  toEmoji: string;
}> = ({ env, avatarRecipe, xp, accentColorHex, fromUnitLabel, fromEmoji, toUnitLabel, toEmoji }) => (
  <div className="relative h-full w-full overflow-hidden flex flex-col justify-end">
    <img
      src={env.imageSrc}
      alt=""
      referrerPolicy="no-referrer"
      className="animate-kq-stage-camera absolute inset-0 w-full h-full object-cover"
      style={{ filter: env.imageFilter }}
    />
    <div className="absolute inset-0 pointer-events-none" style={{ background: env.atmosphereWash }} />

    <div className="pointer-events-none absolute inset-x-0 top-[20%] bottom-[34%] overflow-hidden" aria-hidden="true">
      <span className="kq-speed-line absolute top-[18%] left-0 h-[2px] w-24 bg-white/45 rounded-full" />
      <span
        className="kq-speed-line absolute top-[46%] left-0 h-[1.5px] w-36 bg-white/30 rounded-full"
        style={{ animationDelay: '220ms' }}
      />
      <span
        className="kq-speed-line absolute top-[72%] left-0 h-[2px] w-20 bg-white/40 rounded-full"
        style={{ animationDelay: '410ms' }}
      />
    </div>

    {/* Scene title positioned safely below status bars & notches */}
    <div className="absolute top-0 inset-x-0 kq-safe-top-pad text-center px-4 z-20">
      <div className="pt-4 inline-flex flex-col items-center gap-1">
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
          Unit Transition
        </span>
        <p className="text-base sm:text-lg font-display font-bold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
          {env.envLabel}
        </p>
      </div>
    </div>

    {/* Full-bleed road deck positioned cleanly behind the floating destination crest */}
    <div
      className="relative z-10 w-full h-[calc(11.5rem+var(--kq-safe-bottom))] border-t border-white/35 overflow-hidden"
      style={{ background: env.roadGradient }}
    >
      <div
        className="kq-road-scroll absolute top-[28%] left-0 w-[200%] h-2 flex gap-12"
        aria-hidden="true"
      >
        {Array.from({ length: 20 }).map((_, i) => (
          <span
            key={i}
            className="block h-full w-12 rounded-full opacity-55 shrink-0"
            style={{ backgroundColor: env.roadStripeColor }}
          />
        ))}
      </div>
      <div
        className="kq-progress-fill-unit absolute top-0 inset-x-0 h-[3px]"
        style={{
          backgroundColor: accentColorHex,
          boxShadow: `0 0 12px ${accentColorHex}`,
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'linear-gradient(180deg, rgba(255,255,255,0.12) 0%, transparent 28%, rgba(0,0,0,0.52) 100%)',
        }}
      />
    </div>

    {/* Centered sprint track so explorer and milestones line up cleanly on wide and narrow screens */}
    <div className="pointer-events-none absolute inset-x-0 bottom-[calc(8.75rem+var(--kq-safe-bottom))] z-20">
      <div className="relative mx-auto w-full max-w-xl h-28">
        <div className="absolute inset-x-5 sm:inset-x-8 bottom-0 flex items-end justify-between">
          <UnitMilestoneMarker emoji={fromEmoji} label={fromUnitLabel} accentColorHex={accentColorHex} />
          <UnitMilestoneMarker
            emoji={toEmoji}
            label={toUnitLabel}
            accentColorHex={accentColorHex}
            isDestination
          />
        </div>

        <div
          className="animate-kq-land-ring absolute bottom-[22px] left-1/2 -translate-x-1/2 w-20 h-7 rounded-full border-2 z-10"
          style={{
            borderColor: '#FFFFFF',
            boxShadow: `0 0 18px ${accentColorHex}`,
          }}
          aria-hidden="true"
        />

        <div
          className="kq-shadow-run absolute bottom-[16px] left-1/2 -translate-x-1/2 w-16 h-4 rounded-full bg-black/55 blur-[3px] z-20"
          aria-hidden="true"
        />

        <div className="kq-run-x absolute bottom-[18px] left-1/2 -translate-x-1/2 z-30">
          <div className="scale-110 sm:scale-125 origin-bottom">
            <RunningExplorer avatarRecipe={avatarRecipe} xp={xp} accentColorHex={accentColorHex} />
          </div>
        </div>
      </div>
    </div>
  </div>
);

export const TransitionOverlay: React.FC<{
  transition: ActiveTransitionState;
  avatarRecipe: AvatarRecipe;
  xp: number;
  onFinish: () => void;
}> = ({ transition, avatarRecipe, xp, onFinish }) => {
  const onCommitRef = useRef(transition.onCommit);
  const onFinishRef = useRef(onFinish);
  onCommitRef.current = transition.onCommit;
  onFinishRef.current = onFinish;

  const env = getWorldEnvironment(transition.pathTheme);

  useEffect(() => {
    // Commit destination chapter/unit precisely at peak cloud cover / arrival beat
    const commitDelay = transition.kind === 'CHAPTER_CLOUD_WIPE' ? 1180 : 1480;
    const endDelay = transition.kind === 'CHAPTER_CLOUD_WIPE' ? 2550 : 2350;

    let committed = false;
    const commitTimer = window.setTimeout(() => {
      if (!committed) {
        committed = true;
        onCommitRef.current();
      }
    }, commitDelay);

    const endTimer = window.setTimeout(() => {
      if (!committed) {
        committed = true;
        onCommitRef.current();
      }
      onFinishRef.current();
    }, endDelay);

    return () => {
      clearTimeout(commitTimer);
      clearTimeout(endTimer);
    };
  }, [transition.id, transition.kind]);

  const renderOverlay = (node: React.ReactElement) =>
    typeof document !== 'undefined' ? createPortal(node, document.body) : node;

  if (transition.kind === 'CHAPTER_CLOUD_WIPE') {
    const dir = transition.direction ?? 'forward';
    const isBackward = dir === 'backward';
    const vortexClass = isBackward ? 'kq-cloud-vortex-bwd' : 'kq-cloud-vortex-fwd';

    return renderOverlay(
      <div
        data-transition-kind="CHAPTER_CLOUD_WIPE"
        data-transition-direction={dir}
        className="kq-overlay-soft-fade fixed inset-0 z-[9999] pointer-events-none flex items-center justify-center overflow-hidden"
        style={{ zIndex: 9999 }}
        aria-live="polite"
      >
        {/* Seamless dense mist backdrop holding full cover during chapter swap */}
        <div
          className="kq-cloud-cover-veil fixed inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(ellipse 90% 85% at 50% 48%, #F8FAFC 0%, #E2E8F0 52%, ${transition.accentColorHex}38 100%)`,
          }}
          aria-hidden="true"
        />

        {/* Layer 1: Destination World Panorama blooming gently as the clouds unwind & part */}
        <div className="kq-env-reveal fixed inset-0 pointer-events-none overflow-hidden">
          <img
            src={env.imageSrc}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
            style={{ filter: env.imageFilter }}
          />
          <div className="absolute inset-0" style={{ background: env.atmosphereWash }} />
        </div>

        {/* Layer 2: Dedicated cloud depth wrapper + swirling vortex child (no CSS animation collision) */}
        <div className="animate-kq-cloud-depth fixed inset-[-14%] pointer-events-none overflow-hidden">
          <div className={`${vortexClass} w-full h-full relative`}>
            <img
              src={CLOUD_VORTEX_SRC}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              style={{ filter: 'brightness(1.08) contrast(1.05)' }}
            />
            <div
              className="absolute inset-0"
              style={{
                background: `radial-gradient(circle at 50% 44%, rgba(255,255,255,0.34) 0%, ${transition.accentColorHex}30 62%, rgba(15,23,42,0.42) 100%)`,
              }}
            />
          </div>
        </div>

        {/* Layer 3: Dual Sweeping Photographic Cumulus Banks (wind up together, then rush open) */}
        <VolumetricCloudBank side="left" direction={dir} accentColorHex={transition.accentColorHex} />
        <VolumetricCloudBank side="right" direction={dir} accentColorHex={transition.accentColorHex} />

        {/* Layer 4: Luminous Center Cloud Mist Veil (mix-blend-screen sunlight scattering) */}
        <div
          className="kq-mist-surge fixed inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 78% 62% at 50% 50%, rgba(255,255,255,0.88) 0%, rgba(235,244,255,0.48) 50%, transparent 84%)',
            mixBlendMode: 'screen',
          }}
          aria-hidden="true"
        />

        {/* Layer 5: Diagonal Golden Crepuscular Sunbeams clearing the sky */}
        <div
          className="animate-kq-sunbeam fixed -top-24 right-[-10vw] w-[72vw] h-[145vh] pointer-events-none"
          style={{
            background:
              'linear-gradient(105deg, transparent 0%, rgba(255,252,235,0.52) 38%, rgba(255,255,255,0.2) 58%, transparent 84%)',
          }}
          aria-hidden="true"
        />

        {/* Layer 6: Upcoming Chapter Showcase Crest (single clean 3-act animation curve) */}
        <div className="kq-crest-showcase relative z-10 w-[min(92vw,340px)] rounded-2xl bg-[var(--kq-surface)]/95 border border-white/60 shadow-2xl overflow-hidden">
          {/* Destination World Vista Strip */}
          <div className="relative h-24 w-full overflow-hidden">
            <img
              src={env.imageSrc}
              alt={transition.toTitle}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              style={{ filter: env.imageFilter }}
            />
            <div
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(180deg, rgba(15,23,42,0.12) 0%, rgba(15,23,42,0.58) 100%)',
              }}
            />
            <div className="absolute top-2.5 inset-x-3 flex items-center justify-between text-[11px] font-semibold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
              <span className="flex items-center gap-1">
                {isBackward ? <ArrowLeft className="w-3.5 h-3.5" /> : null}
                <span>{isBackward ? 'Previous World' : 'Upcoming World'}</span>
                {!isBackward ? <ArrowRight className="w-3.5 h-3.5" /> : null}
              </span>
              {transition.worldNumber ? <span>World {transition.worldNumber}</span> : null}
            </div>
          </div>

          <div className="relative -mt-9 px-6 pb-5 flex flex-col items-center text-center space-y-1.5">
            <div
              className="w-18 h-18 rounded-2xl flex items-center justify-center shadow-xl border-2 border-white/90"
              style={{
                background: `radial-gradient(circle at 32% 28%, #FFFFFF, ${transition.accentColorHex}38)`,
              }}
            >
              {transition.worldNumber ? (
                <World3DMedallion
                  worldNumber={transition.worldNumber}
                  theme={transition.pathTheme}
                  size={56}
                />
              ) : (
                <span className="emoji-3d text-4xl">{transition.toEmoji}</span>
              )}
            </div>
            <p className="text-xs font-bold tracking-wide pt-1" style={{ color: transition.accentColorHex }}>
              {transition.worldNumber ? `World ${transition.worldNumber} · ` : ''}
              {transition.planetName}
            </p>
            <h2 className="text-xl font-display font-bold text-[var(--kq-text)] leading-tight">
              {transition.toTitle}
            </h2>
            <p className="text-xs font-medium text-[var(--kq-muted)]">{env.envLabel}</p>
            <div className="w-36 h-[3px] mt-2 rounded-full bg-[var(--kq-border)]/70 overflow-hidden" aria-hidden="true">
              <div
                className="kq-progress-fill-cloud h-full w-full rounded-full"
                style={{ backgroundColor: transition.accentColorHex }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // UNIT_AVATAR_JUMP: Randomly chosen hyper-realistic adventure scene (river / mountain / rope / sprint)
  const variant: UnitTransitionVariant = transition.unitVariant ?? 'sprint';

  return renderOverlay(
    <div
      data-transition-kind="UNIT_AVATAR_JUMP"
      data-transition-variant={variant}
      className="kq-overlay-soft-fade-unit fixed inset-0 z-[9999] pointer-events-none flex flex-col w-screen h-[100dvh] overflow-hidden bg-slate-950"
      style={{ zIndex: 9999 }}
      aria-live="polite"
    >
      {/* Full-bleed edge-to-edge unit adventure scene */}
      <div className="absolute inset-0">
        {variant === 'river' ? (
          <RiverRapidsScene
            avatarRecipe={avatarRecipe}
            xp={xp}
            accentColorHex={transition.accentColorHex}
            fromUnitLabel={transition.fromUnitLabel}
            fromEmoji={transition.fromEmoji}
            toUnitLabel={transition.toUnitLabel}
            toEmoji={transition.toEmoji}
          />
        ) : variant === 'mountain' ? (
          <MountainJumpScene
            avatarRecipe={avatarRecipe}
            xp={xp}
            accentColorHex={transition.accentColorHex}
            fromUnitLabel={transition.fromUnitLabel}
            fromEmoji={transition.fromEmoji}
            toUnitLabel={transition.toUnitLabel}
            toEmoji={transition.toEmoji}
          />
        ) : variant === 'rope' ? (
          <RopeClimbScene
            avatarRecipe={avatarRecipe}
            xp={xp}
            accentColorHex={transition.accentColorHex}
            fromUnitLabel={transition.fromUnitLabel}
            fromEmoji={transition.fromEmoji}
            toUnitLabel={transition.toUnitLabel}
            toEmoji={transition.toEmoji}
          />
        ) : (
          <WorldRoadSprintScene
            env={env}
            avatarRecipe={avatarRecipe}
            xp={xp}
            accentColorHex={transition.accentColorHex}
            fromUnitLabel={transition.fromUnitLabel}
            fromEmoji={transition.fromEmoji}
            toUnitLabel={transition.toUnitLabel}
            toEmoji={transition.toEmoji}
          />
        )}
      </div>

      {/* Floating bottom destination crest with safe-area bottom inset & synced progress rail */}
      <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(1rem+var(--kq-safe-bottom))] pointer-events-none">
        <div className="kq-modal-panel mx-auto w-full max-w-md rounded-2xl bg-[var(--kq-surface)]/95 border border-white/40 shadow-2xl overflow-hidden">
          <div className="px-5 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center border border-white/60 shrink-0 shadow-xs"
                style={{
                  background: `radial-gradient(circle at 32% 28%, #FFFFFF, ${transition.accentColorHex}36)`,
                }}
                aria-hidden="true"
              >
                <span className="emoji-3d text-xl">{transition.toEmoji}</span>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[var(--kq-muted)] truncate">
                  From {transition.fromUnitLabel}
                </p>
                <h3 className="text-sm sm:text-base font-display font-bold text-[var(--kq-text)] truncate">
                  {transition.toUnitLabel}
                </h3>
              </div>
            </div>
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
              style={{ backgroundColor: transition.accentColorHex }}
              aria-hidden="true"
            >
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>
          <div className="h-[3px] w-full bg-[var(--kq-border)]/50 overflow-hidden" aria-hidden="true">
            <div
              className="kq-progress-fill-unit h-full w-full"
              style={{ backgroundColor: transition.accentColorHex }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
