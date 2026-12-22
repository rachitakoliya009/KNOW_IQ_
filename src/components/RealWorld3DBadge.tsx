import React from 'react';

export type World3DEmblemKind =
  | 'school'
  | 'jungle'
  | 'hospital'
  | 'ancient'
  | 'anatomy'
  | 'science'
  | 'computer'
  | 'cyber'
  | 'ocean'
  | 'architecture'
  | 'solar'
  | 'cosmos';

const WORLD_THEMES_BY_NUMBER: World3DEmblemKind[] = [
  'school',
  'jungle',
  'hospital',
  'ancient',
  'anatomy',
  'science',
  'computer',
  'cyber',
  'ocean',
  'architecture',
  'solar',
  'cosmos',
];

const MEDALLION_PALETTES: Record<
  World3DEmblemKind,
  { rimTop: string; rimBot: string; faceTop: string; faceBot: string; glow: string }
> = {
  school: { rimTop: '#FDE68A', rimBot: '#B45309', faceTop: '#452408', faceBot: '#1E1106', glow: '#F59E0B' },
  jungle: { rimTop: '#A7F3D0', rimBot: '#047857', faceTop: '#0E3B2B', faceBot: '#071E17', glow: '#12B886' },
  hospital: { rimTop: '#FECDD3', rimBot: '#BE123C', faceTop: '#471022', faceBot: '#210711', glow: '#FB7185' },
  ancient: { rimTop: '#FDE08D', rimBot: '#92400E', faceTop: '#472B0D', faceBot: '#1E1206', glow: '#D97706' },
  anatomy: { rimTop: '#FBCFE8', rimBot: '#9D174D', faceTop: '#441231', faceBot: '#1F0818', glow: '#EC4899' },
  science: { rimTop: '#A5F3FC', rimBot: '#0E7490', faceTop: '#0C3644', faceBot: '#061B24', glow: '#06B6D4' },
  computer: { rimTop: '#C7D2FE', rimBot: '#3730A3', faceTop: '#1A1C4B', faceBot: '#0D0E29', glow: '#6366F1' },
  cyber: { rimTop: '#A7F3D0', rimBot: '#065F46', faceTop: '#0B2F2B', faceBot: '#051718', glow: '#10B981' },
  ocean: { rimTop: '#BAE6FD', rimBot: '#0369A1', faceTop: '#0B2C47', faceBot: '#051526', glow: '#0EA5E9' },
  architecture: { rimTop: '#E2E8F0', rimBot: '#4338CA', faceTop: '#24294A', faceBot: '#121529', glow: '#818CF8' },
  solar: { rimTop: '#FED7AA', rimBot: '#C2410C', faceTop: '#47200B', faceBot: '#1F0D05', glow: '#F97316' },
  cosmos: { rimTop: '#E2E8F0', rimBot: '#475569', faceTop: '#1E293B', faceBot: '#0F172A', glow: '#38BDF8' },
};

/**
 * Photorealistic layered metallic/glass 3D Medallion representing each KnowIQ World Trophy.
 * Uses calibrated multi-stop specular bevels & cast shadows with zero WebGL context overhead.
 */
export const World3DMedallion: React.FC<{
  worldNumber?: number;
  theme?: World3DEmblemKind;
  size?: number;
  locked?: boolean;
  className?: string;
}> = ({ worldNumber = 1, theme, size = 44, locked = false, className = '' }) => {
  const kind: World3DEmblemKind =
    theme ?? WORLD_THEMES_BY_NUMBER[(Math.max(1, worldNumber) - 1) % 12];
  const p = MEDALLION_PALETTES[kind] ?? MEDALLION_PALETTES[WORLD_THEMES_BY_NUMBER[0]];
  const uid = `w3d_${kind}_${size}_${locked ? 'l' : 'u'}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 ${locked ? 'opacity-55 grayscale-[65%]' : ''} ${className}`}
      style={{ filter: locked ? undefined : 'drop-shadow(0 5px 7px rgba(18, 10, 44, 0.34))' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}_rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.rimTop} />
          <stop offset="48%" stopColor={p.glow} />
          <stop offset="100%" stopColor={p.rimBot} />
        </linearGradient>
        <radialGradient id={`${uid}_face`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor={p.faceTop} />
          <stop offset="100%" stopColor={p.faceBot} />
        </radialGradient>
        <linearGradient id={`${uid}_sheen`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.42" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}_gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF6CC" />
          <stop offset="50%" stopColor="#F4C14F" />
          <stop offset="100%" stopColor="#9A6414" />
        </linearGradient>
      </defs>

      {/* Beveled 3D Outer Coin Rim */}
      <circle cx="32" cy="34" r="28" fill="#0B061C" opacity="0.32" />
      <circle cx="32" cy="32" r="28" fill={`url(#${uid}_rim)`} />
      <circle cx="32" cy="32" r="23.5" fill={`url(#${uid}_face)`} />
      <circle cx="32" cy="32" r="23.5" fill="none" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1" />

      {/* Sculpted World-Matched 3D Object Silhouette */}
      {kind === 'school' && (
        <g>
          {/* Brass Desk Globe */}
          <ellipse cx="32" cy="46" rx="10" ry="3" fill={`url(#${uid}_gold)`} />
          <rect x="30" y="38" width="4" height="8" fill={`url(#${uid}_gold)`} />
          <path d="M 22 22 A 13 13 0 0 0 40 39" fill="none" stroke={`url(#${uid}_gold)`} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="32" cy="27" r="10.5" fill="#1D6FA5" />
          <path d="M 26 24 C 29 21 35 21 37 25 C 34 29 29 29 26 24 Z" fill="#4ADE80" opacity="0.9" />
          <path d="M 33 31 C 36 29 39 30 39 33 C 37 35 33 34 33 31 Z" fill="#4ADE80" opacity="0.85" />
          <circle cx="28.5" cy="23" r="3" fill="#FFFFFF" opacity="0.32" />
        </g>
      )}

      {kind === 'jungle' && (
        <g>
          {/* Explorer Emerald Brass Compass */}
          <circle cx="32" cy="32" r="14" fill={`url(#${uid}_gold)`} />
          <circle cx="32" cy="32" r="11" fill="#F8F3E6" />
          <polygon points="32,20 35.5,32 32,34 28.5,32" fill="#059669" />
          <polygon points="32,44 35.5,32 32,30 28.5,32" fill="#DC2626" />
          <circle cx="32" cy="32" r="2.4" fill={`url(#${uid}_gold)`} />
        </g>
      )}

      {kind === 'hospital' && (
        <g>
          {/* Crystal Vitality Vial */}
          <rect x="28" y="16" width="8" height="4" rx="1.5" fill={`url(#${uid}_gold)`} />
          <path d="M 29 20 L 35 20 L 36 26 L 42 36 A 10 10 0 0 1 32 47 A 10 10 0 0 1 22 36 L 28 26 Z" fill="#FDA4AF" fillOpacity="0.32" stroke="#FFE4E6" strokeWidth="1.5" />
          <path d="M 24.5 36.5 L 39.5 36.5 A 8.2 8.2 0 0 1 32 45 A 8.2 8.2 0 0 1 24.5 36.5 Z" fill="#F43F5E" />
          <path d="M 29 35 L 35 35 M 32 32 L 32 38" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {kind === 'ancient' && (
        <g>
          {/* Golden Stepped Sunstone Pyramid */}
          <rect x="16" y="40" width="32" height="5" rx="1" fill="#B45309" />
          <rect x="20" y="34.5" width="24" height="5.5" rx="1" fill="#D97706" />
          <rect x="24" y="29" width="16" height="5.5" rx="1" fill="#F59E0B" />
          <polygon points="32,17 40,29 24,29" fill={`url(#${uid}_gold)`} />
          <polygon points="32,17 32,29 40,29" fill="#FFF7CC" opacity="0.45" />
        </g>
      )}

      {kind === 'anatomy' && (
        <g>
          {/* Bioluminescent DNA Helix */}
          <path d="M 24 18 C 40 24, 24 38, 40 46" fill="none" stroke="#F472B6" strokeWidth="3" strokeLinecap="round" />
          <path d="M 40 18 C 24 24, 40 38, 24 46" fill="none" stroke={`url(#${uid}_gold)`} strokeWidth="3" strokeLinecap="round" />
          <line x1="27" y1="23" x2="37" y2="23" stroke="#FFFFFF" strokeWidth="1.8" strokeOpacity="0.85" />
          <line x1="28" y1="32" x2="36" y2="32" stroke="#FFFFFF" strokeWidth="1.8" strokeOpacity="0.85" />
          <line x1="27" y1="41" x2="37" y2="41" stroke="#FFFFFF" strokeWidth="1.8" strokeOpacity="0.85" />
        </g>
      )}

      {kind === 'science' && (
        <g>
          {/* Optical Glass Prism */}
          <line x1="15" y1="34" x2="26" y2="31" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <line x1="38" y1="29" x2="49" y2="25" stroke="#38BDF8" strokeWidth="1.8" />
          <line x1="39" y1="32" x2="50" y2="32" stroke="#8B5CF6" strokeWidth="1.8" />
          <line x1="38" y1="35" x2="49" y2="39" stroke="#F472B6" strokeWidth="1.8" />
          <polygon points="32,17 44,42 20,42" fill="#67E8F9" fillOpacity="0.45" stroke="#CFFAFE" strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="32,17 32,42 44,42" fill="#FFFFFF" opacity="0.22" />
        </g>
      )}

      {kind === 'computer' && (
        <g>
          {/* Isometric Quantum Silicon Cube */}
          <polygon points="32,17 45,24.5 32,32 19,24.5" fill="#A5B4FC" />
          <polygon points="19,24.5 32,32 32,47 19,39.5" fill="#4F46E5" />
          <polygon points="45,24.5 32,32 32,47 45,39.5" fill="#312E81" />
          <circle cx="32" cy="32" r="4.2" fill="#8B5CF6" />
          <circle cx="32" cy="32" r="2" fill="#FFFFFF" />
        </g>
      )}

      {kind === 'cyber' && (
        <g>
          {/* Obsidian Vault Shield & Lock */}
          <path d="M 32 16 L 45 21.5 V 33 C 45 41 39 46 32 49 C 25 46 19 41 19 33 V 21.5 Z" fill="#0F172A" stroke={`url(#${uid}_gold)`} strokeWidth="2.2" />
          <circle cx="32" cy="32" r="6.5" fill="none" stroke="#10B981" strokeWidth="2.4" />
          <circle cx="32" cy="32" r="2.5" fill="#8B5CF6" />
        </g>
      )}

      {kind === 'ocean' && (
        <g>
          {/* Brass Diving Lantern & Pearl */}
          <rect x="24" y="18" width="16" height="4" rx="2" fill={`url(#${uid}_gold)`} />
          <rect x="23" y="42" width="18" height="4.5" rx="2" fill={`url(#${uid}_gold)`} />
          <rect x="25" y="22" width="14" height="20" rx="3" fill="#38BDF8" fillOpacity="0.35" stroke="#BAE6FD" strokeWidth="1.4" />
          <circle cx="32" cy="32" r="5.5" fill="#E0F2FE" />
          <circle cx="30" cy="30" r="2" fill="#FFFFFF" />
          <line x1="25" y1="22" x2="25" y2="42" stroke={`url(#${uid}_gold)`} strokeWidth="2" />
          <line x1="39" y1="22" x2="39" y2="42" stroke={`url(#${uid}_gold)`} strokeWidth="2" />
        </g>
      )}

      {kind === 'architecture' && (
        <g>
          {/* Marble Keystone Triumphal Arch */}
          <rect x="17" y="42" width="30" height="4" rx="1" fill="#CBD5E1" />
          <path d="M 20 42 V 23 H 44 V 42 H 37 V 33 A 5 5 0 0 0 27 33 V 42 Z" fill="#F1F5F9" />
          <rect x="18" y="19" width="28" height="4" rx="1" fill="#E2E8F0" />
          <polygon points="30,22 34,22 33,28 31,28" fill={`url(#${uid}_gold)`} />
        </g>
      )}

      {kind === 'solar' && (
        <g>
          {/* Helios Brass Astrolabe */}
          <ellipse cx="32" cy="32" rx="16" ry="6.5" transform="rotate(-24 32 32)" fill="none" stroke={`url(#${uid}_gold)`} strokeWidth="2.5" />
          <circle cx="32" cy="32" r="8.5" fill="#F97316" />
          <circle cx="29.5" cy="29.5" r="3" fill="#FDE68A" opacity="0.7" />
          <ellipse cx="32" cy="32" rx="16" ry="6.5" transform="rotate(34 32 32)" fill="none" stroke="#FED7AA" strokeWidth="1.6" strokeOpacity="0.85" />
        </g>
      )}

      {kind === 'cosmos' && (
        <g>
          {/* Infinity Starlight Sovereign Crown */}
          <path d="M 18 42 L 16 24 L 25 32 L 32 18 L 39 32 L 48 24 L 46 42 Z" fill={`url(#${uid}_gold)`} stroke="#FEF08A" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="18" y="40" width="28" height="4.5" rx="2" fill="#B45309" />
          <circle cx="32" cy="24" r="2.8" fill="#8B5CF6" />
          <circle cx="24" cy="34" r="2" fill="#38BDF8" />
          <circle cx="40" cy="34" r="2" fill="#38BDF8" />
        </g>
      )}

      {/* Top Curved Specular Glass Highlight */}
      <path d="M 12 24 A 22 22 0 0 1 52 24 C 44 17 20 17 12 24 Z" fill={`url(#${uid}_sheen)`} />
    </svg>
  );
};

/**
 * Photorealistic Jeweled 3D Metallic League Shield for all 9 KnowIQ Leagues.
 */
export const League3DShield: React.FC<{
  tier: number;
  size?: number;
  locked?: boolean;
  active?: boolean;
}> = ({ tier, size = 56, locked = false, active = false }) => {
  const styles: Record<
    number,
    {
      rim1: string;
      rim2: string;
      rim3: string;
      body1: string;
      body2: string;
      gem: string;
      gem2: string;
      glow: string;
    }
  > = {
    // 1. Spark (Polished Bronze & Sprout)
    1: {
      rim1: '#FCD9B6',
      rim2: '#C2783C',
      rim3: '#6B3410',
      body1: '#8D5524',
      body2: '#3E200B',
      gem: '#8B5CF6',
      gem2: '#84CC16',
      glow: '#D97706',
    },
    // 2. Pulse (Brushed Silver & Bolt)
    2: {
      rim1: '#FFFFFF',
      rim2: '#CBD5E1',
      rim3: '#64748B',
      body1: '#64748B',
      body2: '#1E293B',
      gem: '#38BDF8',
      gem2: '#0284C7',
      glow: '#38BDF8',
    },
    // 3. Amber (Burnished Gold & Sun)
    3: {
      rim1: '#FEF9C3',
      rim2: '#F59E0B',
      rim3: '#92400E',
      body1: '#D97706',
      body2: '#5C2409',
      gem: '#FEF08A',
      gem2: '#F59E0B',
      glow: '#FBBF24',
    },
    // 4. Emerald (Verdant Jade & Prism)
    4: {
      rim1: '#D1FAE5',
      rim2: '#10B981',
      rim3: '#065F46',
      body1: '#059669',
      body2: '#022C22',
      gem: '#A7F3D0',
      gem2: '#34D399',
      glow: '#10B981',
    },
    // 5. Sapphire (Cobalt Crystal & Star)
    5: {
      rim1: '#E0F2FE',
      rim2: '#0EA5E9',
      rim3: '#1E3A8A',
      body1: '#2563EB',
      body2: '#0F172A',
      gem: '#7DD3FC',
      gem2: '#38BDF8',
      glow: '#0EA5E9',
    },
    // 6. Ruby (Crimson Forge & Flame)
    6: {
      rim1: '#FFE4E6',
      rim2: '#F43F5E',
      rim3: '#881337',
      body1: '#E11D48',
      body2: '#4C0519',
      gem: '#FDE047',
      gem2: '#FB7185',
      glow: '#F43F5E',
    },
    // 7. Orbit (Royal Amethyst & Rings)
    7: {
      rim1: '#F3E8FF',
      rim2: '#A855F7',
      rim3: '#581C87',
      body1: '#6D3DF5',
      body2: '#2E1065',
      gem: '#F472B6',
      gem2: '#E879F9',
      glow: '#A855F7',
    },
    // 8. Nova (Obsidian & Plasma Gold)
    8: {
      rim1: '#FEF08A',
      rim2: '#B45309',
      rim3: '#1E1B4B',
      body1: '#312E81',
      body2: '#09090B',
      gem: '#8B5CF6',
      gem2: '#22D3EE',
      glow: '#8B5CF6',
    },
    // 9. Apex Crown (Iridescent Diamond Sovereign)
    9: {
      rim1: '#FFFFFF',
      rim2: '#FDE047',
      rim3: '#6D3DF5',
      body1: '#1E1B4B',
      body2: '#0B061D',
      gem: '#FEF08A',
      gem2: '#38BDF8',
      glow: '#FACC15',
    },
  };
  const s = styles[tier] ?? styles[1];
  const uid = `lg3d_${tier}_${size}_${locked ? 'l' : 'u'}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 68"
      className={`shrink-0 transition-transform ${locked ? 'opacity-45 grayscale-[78%]' : ''} ${active ? 'scale-105' : ''}`}
      style={{
        filter: active
          ? `drop-shadow(0 8px 14px rgba(14, 8, 38, 0.48)) drop-shadow(0 0 12px ${s.glow}66)`
          : 'drop-shadow(0 4px 7px rgba(14, 8, 38, 0.3))',
      }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}_rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={s.rim1} />
          <stop offset="48%" stopColor={s.rim2} />
          <stop offset="100%" stopColor={s.rim3} />
        </linearGradient>
        <linearGradient id={`${uid}_body`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor={s.body1} />
          <stop offset="100%" stopColor={s.body2} />
        </linearGradient>
        <linearGradient id={`${uid}_gem`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="35%" stopColor={s.gem} />
          <stop offset="100%" stopColor={s.gem2} />
        </linearGradient>
      </defs>

      {/* Outer Cast Depth & Beveled Metallic Shield */}
      <path
        d="M 32 5 L 57 14 V 33 C 57 48 46 58.5 32 65 C 18 58.5 7 48 7 33 V 14 Z"
        fill="#080514"
        opacity="0.34"
      />
      <path
        d="M 32 3.5 L 56.5 12.5 V 31.5 C 56.5 46.8 45.8 57.5 32 64 C 18.2 57.5 7.5 46.8 7.5 31.5 V 12.5 Z"
        fill={`url(#${uid}_rim)`}
      />
      {/* Recessed Inner Enamel Face */}
      <path
        d="M 32 8.5 L 51.5 16 V 31.5 C 51.5 44 42.8 52.8 32 58.2 C 21.2 52.8 12.5 44 12.5 31.5 V 16 Z"
        fill={`url(#${uid}_body)`}
      />
      {/* Left Facet Specular Highlight & Rim Catchlight */}
      <path
        d="M 32 8.5 L 12.5 16 V 31.5 C 12.5 44 21.2 52.8 32 58.2 Z"
        fill="#FFFFFF"
        opacity="0.16"
      />
      <path
        d="M 32 8.5 L 51.5 16 V 31.5 C 51.5 44 42.8 52.8 32 58.2 C 21.2 52.8 12.5 44 12.5 31.5 V 16 Z"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.26"
        strokeWidth="1"
      />

      {/* 9 Distinct Sculpted Centerpiece Emblems */}
      {tier === 1 && (
        <path d="M 32 20 C 39 24 40 32 35 39 L 32 45 L 29 39 C 24 32 25 24 32 20 Z" fill={`url(#${uid}_gem)`} />
      )}
      {tier === 2 && (
        <polygon points="35,18 22,35 31,35 28,48 42,30 33,30" fill={`url(#${uid}_gem)`} />
      )}
      {tier === 3 && (
        <g>
          <circle cx="32" cy="33" r="8" fill={`url(#${uid}_gem)`} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="32"
              y1="21"
              x2="32"
              y2="17"
              stroke="#FEF08A"
              strokeWidth="2.4"
              strokeLinecap="round"
              transform={`rotate(${deg} 32 33)`}
            />
          ))}
        </g>
      )}
      {tier === 4 && (
        <g>
          <polygon points="32,17 44,33 32,49 20,33" fill={`url(#${uid}_gem)`} />
          <polygon points="32,17 44,33 32,33" fill="#FFFFFF" opacity="0.32" />
        </g>
      )}
      {tier === 5 && (
        <g>
          <polygon points="32,17 43,25 40,42 32,48 24,42 21,25" fill={`url(#${uid}_gem)`} />
          <polygon points="32,17 32,48 24,42 21,25" fill="#FFFFFF" opacity="0.22" />
        </g>
      )}
      {tier === 6 && (
        <path
          d="M 32 17 C 39 24 44 30 41 39 C 39 45 35 48 32 48 C 28 48 23 44 23 37 C 23 31 27 28 29 25 C 29 29 32 29 32 17 Z"
          fill={`url(#${uid}_gem)`}
        />
      )}
      {tier === 7 && (
        <g>
          <ellipse cx="32" cy="33" rx="15" ry="5.5" transform="rotate(-22 32 33)" fill="none" stroke={`url(#${uid}_gem)`} strokeWidth="2.8" />
          <circle cx="32" cy="33" r="7.2" fill="#FFFFFF" fillOpacity="0.92" />
          <circle cx="30" cy="31" r="2.2" fill={s.gem} />
        </g>
      )}
      {tier === 8 && (
        <polygon
          points="32,17 36,27.5 47,29 38.5,36 41,46.5 32,40.5 23,46.5 25.5,36 17,29 28,27.5"
          fill={`url(#${uid}_gem)`}
        />
      )}
      {tier === 9 && (
        <g>
          <path d="M 18 42 L 16 24 L 25 31 L 32 18 L 39 31 L 48 24 L 46 42 Z" fill={`url(#${uid}_gem)`} stroke="#FFFFFF" strokeWidth="0.9" strokeLinejoin="round" />
          <rect x="18" y="40.5" width="28" height="4" rx="1.8" fill="#F59E0B" />
          <circle cx="32" cy="27" r="3" fill="#38BDF8" />
          <circle cx="23.5" cy="35" r="2.1" fill="#8B5CF6" />
          <circle cx="40.5" cy="35" r="2.1" fill="#8B5CF6" />
        </g>
      )}
    </svg>
  );
};

/**
 * Glossy 3D studio stat icons for Streak, XP, Hearts, and Hints on the Me dashboard.
 */
export const Stat3DIcon: React.FC<{
  kind: 'streak' | 'xp' | 'hearts' | 'hints';
  size?: number;
}> = ({ kind, size = 40 }) => {
  const uid = `st3d_${kind}_${size}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className="shrink-0"
      style={{ filter: 'drop-shadow(0 4px 6px rgba(18, 10, 44, 0.24))' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}_bg`} x1="0" y1="0" x2="1" y2="1">
          {kind === 'streak' && (
            <>
              <stop offset="0%" stopColor="#FFF7ED" />
              <stop offset="100%" stopColor="#FED7AA" />
            </>
          )}
          {kind === 'xp' && (
            <>
              <stop offset="0%" stopColor="#F5F3FF" />
              <stop offset="100%" stopColor="#DDD6FE" />
            </>
          )}
          {kind === 'hearts' && (
            <>
              <stop offset="0%" stopColor="#FFF1F2" />
              <stop offset="100%" stopColor="#FECDD3" />
            </>
          )}
          {kind === 'hints' && (
            <>
              <stop offset="0%" stopColor="#FEFCE8" />
              <stop offset="100%" stopColor="#FDE68A" />
            </>
          )}
        </linearGradient>
        <linearGradient id={`${uid}_main`} x1="0.15" y1="0" x2="0.85" y2="1">
          {kind === 'streak' && (
            <>
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="50%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#DC2626" />
            </>
          )}
          {kind === 'xp' && (
            <>
              <stop offset="0%" stopColor="#8B5CF6" />
              <stop offset="45%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#4C1D95" />
            </>
          )}
          {kind === 'hearts' && (
            <>
              <stop offset="0%" stopColor="#FDA4AF" />
              <stop offset="45%" stopColor="#F43F5E" />
              <stop offset="100%" stopColor="#9F1239" />
            </>
          )}
          {kind === 'hints' && (
            <>
              <stop offset="0%" stopColor="#FEF9C3" />
              <stop offset="55%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#D97706" />
            </>
          )}
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="44" height="44" rx="14" fill={`url(#${uid}_bg)`} />
      <rect x="2.5" y="2.5" width="43" height="43" rx="13.5" fill="none" stroke="#FFFFFF" strokeOpacity="0.8" />

      {kind === 'streak' && (
        <g>
          <path
            d="M25.5 9 C32 16 36 22.5 34.5 30 C33.5 35.5 29.2 39 24 39 C18.2 39 14 34.8 14 29 C14 23.5 17.5 19.5 19.5 16.5 C19.5 20 21.5 21.5 22.5 21.5 C21.5 17 23.5 12.5 25.5 9 Z"
            fill={`url(#${uid}_main)`}
          />
          <path
            d="M24.2 23.5 C27 26.5 28.5 29.5 27.6 33 C27 35.4 25.6 36.6 24 36.6 C21.8 36.6 20.3 34.8 20.5 32.3 C20.7 29.6 22.8 26.5 24.2 23.5 Z"
            fill="#FEF08A"
          />
        </g>
      )}

      {kind === 'xp' && (
        <g>
          <polygon points="26,9 14,26 23,26 21,39 34,21 25,21" fill={`url(#${uid}_main)`} />
          <polygon points="26,9 14,26 23,26 25,21" fill="#FFFFFF" opacity="0.28" />
        </g>
      )}

      {kind === 'hearts' && (
        <g>
          <path
            d="M24 37.5 C24 37.5 11.5 29.8 11.5 20.5 C11.5 15.6 15.2 12 19.5 12 C21.8 12 23.3 13.3 24 14.7 C24.7 13.3 26.2 12 28.5 12 C32.8 12 36.5 15.6 36.5 20.5 C36.5 29.8 24 37.5 24 37.5 Z"
            fill={`url(#${uid}_main)`}
          />
          <ellipse cx="18.2" cy="18.2" rx="3.2" ry="2.1" transform="rotate(-28 18.2 18.2)" fill="#FFFFFF" opacity="0.52" />
        </g>
      )}

      {kind === 'hints' && (
        <g>
          <path
            d="M24 10 C17.8 10 13.5 14.5 13.5 20.2 C13.5 24 15.8 26.8 17.8 29 C18.7 30 19.2 31.2 19.3 32.5 H28.7 C28.8 31.2 29.3 30 30.2 29 C32.2 26.8 34.5 24 34.5 20.2 C34.5 14.5 30.2 10 24 10 Z"
            fill={`url(#${uid}_main)`}
          />
          <rect x="19.5" y="33.5" width="9" height="2.4" rx="1.2" fill="#64748B" />
          <rect x="20.8" y="36.8" width="6.4" height="2.2" rx="1.1" fill="#475569" />
          <ellipse cx="20" cy="16.8" rx="3.2" ry="2" transform="rotate(-25 20 16.8)" fill="#FFFFFF" opacity="0.6" />
        </g>
      )}
    </svg>
  );
};

/**
 * High-quality sculpted 3D hexagonal/shield badge for Units, matching the exact
 * layered metallic bevel, inner jewel face, specular sheen, and drop shadow of World3DMedallion.
 */
export const Unit3DBadge: React.FC<{
  unitNumber: number;
  theme?: World3DEmblemKind;
  size?: number;
  active?: boolean;
  completed?: boolean;
  locked?: boolean;
  className?: string;
}> = ({
  unitNumber,
  theme = 'school',
  size = 38,
  active = false,
  completed = false,
  locked = false,
  className = '',
}) => {
  const p = MEDALLION_PALETTES[theme] ?? MEDALLION_PALETTES.school;
  const uid = `u3d_${theme}_${unitNumber}_${size}_${locked ? 'l' : completed ? 'c' : active ? 'a' : 'n'}`;
  const rimTop = locked ? '#CBD5E1' : completed ? '#FDE68A' : p.rimTop;
  const rimMid = locked ? '#94A3B8' : completed ? '#F59E0B' : p.glow;
  const rimBot = locked ? '#475569' : completed ? '#B45309' : p.rimBot;
  const faceTop = locked ? '#334155' : completed ? '#452408' : p.faceTop;
  const faceBot = locked ? '#0F172A' : completed ? '#1E1106' : p.faceBot;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 ${locked ? 'opacity-65 grayscale-[55%]' : ''} ${className}`}
      style={{
        filter: locked
          ? undefined
          : active
            ? `drop-shadow(0 5px 8px rgba(109, 61, 245, 0.36))`
            : `drop-shadow(0 4px 6px rgba(18, 10, 44, 0.28))`,
      }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}_rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={rimTop} />
          <stop offset="48%" stopColor={rimMid} />
          <stop offset="100%" stopColor={rimBot} />
        </linearGradient>
        <radialGradient id={`${uid}_face`} cx="35%" cy="24%" r="76%">
          <stop offset="0%" stopColor={faceTop} />
          <stop offset="100%" stopColor={faceBot} />
        </radialGradient>
        <linearGradient id={`${uid}_sheen`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
          <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Extruded 3D bottom lip */}
      <path
        d="M 16 11 L 48 11 C 53 11 56 14 56 19 L 56 41 C 56 49 41 56 32 59 C 23 56 8 49 8 41 L 8 19 C 8 14 11 11 16 11 Z"
        fill="#0B061C"
        opacity="0.34"
        transform="translate(0 3)"
      />
      {/* Beveled metallic shield outer body */}
      <path
        d="M 16 10 L 48 10 C 53 10 56 13 56 18 L 56 40 C 56 48 41 55 32 58 C 23 55 8 48 8 40 L 8 18 C 8 13 11 10 16 10 Z"
        fill={`url(#${uid}_rim)`}
      />
      {/* Recessed jewel face */}
      <path
        d="M 18.5 14.5 L 45.5 14.5 C 49 14.5 51.5 16.5 51.5 20 L 51.5 38.5 C 51.5 44.8 39 50.8 32 53.2 C 25 50.8 12.5 44.8 12.5 38.5 L 12.5 20 C 12.5 16.5 15 14.5 18.5 14.5 Z"
        fill={`url(#${uid}_face)`}
        stroke="#FFFFFF"
        strokeOpacity="0.26"
        strokeWidth="1"
      />
      {/* Top specular glass sheen */}
      <path
        d="M 16 15.5 L 48 15.5 C 50 15.5 51 17 51 19 L 51 30 C 40 25 24 25 13 30 L 13 19 C 13 17 14 15.5 16 15.5 Z"
        fill={`url(#${uid}_sheen)`}
      />

      {locked ? (
        <g transform="translate(22 21)" fill="none" stroke="#E2E8F0" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="9" width="16" height="12" rx="3" fill="#CBD5E1" fillOpacity="0.22" />
          <path d="M 6 9 V 6 A 4 4 0 0 1 14 6 V 9" />
        </g>
      ) : completed ? (
        <g>
          <path
            d="M 22 33 L 29 40 L 43 24"
            fill="none"
            stroke="#FDE68A"
            strokeWidth="5.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="46" cy="18" r="2.2" fill="#FEF08A" />
        </g>
      ) : (
        <text
          x="32"
          y="39"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="22"
          fontWeight="800"
          fontFamily="'Bricolage Grotesque', 'Plus Jakarta Sans', system-ui, sans-serif"
          style={{ paintOrder: 'stroke', stroke: 'rgba(15,23,42,0.45)', strokeWidth: 2 }}
        >
          {unitNumber}
        </text>
      )}
    </svg>
  );
};

/**
 * Tactile 3D pill/tag button representing a Unit (matching the 3D World Medallion visual quality).
 * Shows locked, active, or completed depth states clearly with minimal text.
 */
export const Unit3DTag: React.FC<{
  unitNumber: number;
  label: string;
  theme?: World3DEmblemKind;
  active?: boolean;
  completed?: boolean;
  locked?: boolean;
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
}> = ({
  unitNumber,
  label,
  theme = 'school',
  active = false,
  completed = false,
  locked = false,
  onClick,
  className = '',
  ariaLabel,
}) => {
  const stateClasses = locked
    ? 'bg-[var(--kq-surface-tint)] border-[var(--kq-border)] border-b-[3px] border-b-[var(--kq-border)] text-[var(--kq-muted)] opacity-80 hover:opacity-100 hover:border-[var(--kq-accent)]/40 cursor-pointer active:translate-y-[1px]'
    : active
      ? 'bg-gradient-to-b from-[#7B4EFF] to-[#6332EB] border-[#5223C9] border-b-[4px] border-b-[#4318B3] text-white shadow-[0_6px_14px_-4px_rgba(99,50,235,0.45)] cursor-pointer active:translate-y-[1px] active:border-b-[2px]'
      : completed
        ? 'bg-gradient-to-b from-amber-50 to-amber-100/90 dark:from-amber-950/50 dark:to-amber-900/35 border-amber-400/70 dark:border-amber-600/60 border-b-[3px] border-b-amber-500/80 text-[var(--kq-text)] cursor-pointer active:translate-y-[1px]'
        : 'bg-[var(--kq-surface)] border-[var(--kq-border)] border-b-[3px] border-b-[var(--kq-border)] text-[var(--kq-text)] hover:border-[var(--kq-accent)]/60 cursor-pointer active:translate-y-[1px]';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel ?? (locked ? `${label} (Locked)` : label)}
      aria-current={active ? 'step' : undefined}
      className={`min-h-[42px] pl-1.5 pr-3 py-1 rounded-2xl border inline-flex items-center gap-2 text-xs font-bold whitespace-nowrap transition-all shrink-0 ${stateClasses} ${className}`}
    >
      <Unit3DBadge
        unitNumber={unitNumber}
        theme={theme}
        size={28}
        active={active}
        completed={completed}
        locked={locked}
      />
      <span className="truncate max-w-[116px]">{label}</span>
    </button>
  );
};
