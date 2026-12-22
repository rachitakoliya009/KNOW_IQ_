import React, { useId } from 'react';

export interface StreakFlameProps {
  /** Current streak length in days — adjusts heat tier color palette (0 = resting, 1+ = solar, 7+ = blaze, 30+ = supernova). */
  days?: number;
  /** Width & height in pixels. */
  size?: number;
  /** Whether today's streak task is lit (enables lively warm ember animation). */
  lit?: boolean;
  /** Optional extra class names. */
  className?: string;
}

/**
 * Custom sculpted, cross-platform animated Streak Flame icon.
 * Replaces inconsistent OS fire emojis and flat monochrome outlines with a
 * layered gradient flame that evolves as a learner's streak grows.
 */
export const StreakFlame: React.FC<StreakFlameProps> = ({
  days = 0,
  size = 18,
  lit = days > 0,
  className = '',
}) => {
  const rawId = useId();
  const uid = `sf_${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const tier: 'rest' | 'solar' | 'blaze' | 'supernova' =
    days <= 0 ? 'rest' : days >= 30 ? 'supernova' : days >= 7 ? 'blaze' : 'solar';

  const outerStops = {
    rest: ['#CBD5E1', '#94A3B8', '#64748B'],
    solar: ['#FDE047', '#FB923C', '#EA580C'],
    blaze: ['#FDBA74', '#F97316', '#DC2626'],
    supernova: ['#F9A8D4', '#A855F7', '#6D3DF5'],
  }[tier];

  const innerStops = {
    rest: ['#F1F5F9', '#E2E8F0'],
    solar: ['#FFFBEB', '#FDE047'],
    blaze: ['#FFF7ED', '#FDE047'],
    supernova: ['#FEFCE8', '#FDE047'],
  }[tier];

  const glowColor = {
    rest: 'rgba(100, 116, 139, 0.14)',
    solar: 'rgba(249, 115, 22, 0.36)',
    blaze: 'rgba(239, 68, 68, 0.44)',
    supernova: 'rgba(139, 92, 246, 0.5)',
  }[tier];

  const isActive = lit && days > 0;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 inline-block select-none ${isActive ? 'kq-flame-flicker' : ''} ${className}`}
      style={{
        transformOrigin: '50% 88%',
        filter: days > 0 ? `drop-shadow(0 1px 4px ${glowColor})` : undefined,
      }}
    >
      <defs>
        <linearGradient id={`${uid}_outer`} x1="16" y1="3" x2="16" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={outerStops[0]} />
          <stop offset="48%" stopColor={outerStops[1]} />
          <stop offset="100%" stopColor={outerStops[2]} />
        </linearGradient>
        <linearGradient id={`${uid}_inner`} x1="16" y1="12" x2="16" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={innerStops[0]} />
          <stop offset="100%" stopColor={innerStops[1]} />
        </linearGradient>
      </defs>

      {/* Outer sculpted teardrop flame silhouette */}
      <path
        d="M17.2 2.8C17.2 2.8 20.6 7.4 20.2 11.4C20.9 10.6 22 9.2 22.4 7.9C25.3 11.1 26.8 14.9 26.2 19C25.5 24.4 21.1 28.4 15.8 28.4C10.1 28.4 5.6 24.1 5.6 18.6C5.6 14 8.5 10.2 11.4 7.4C11.4 9.7 12.2 11.1 13.3 11.9C13 7.8 14.8 4.8 17.2 2.8Z"
        fill={`url(#${uid}_outer)`}
      />

      {/* Mid sunlit ribbon highlight */}
      <path
        d="M16.1 8.4C18.2 11.4 21.4 14.4 21.2 19.1C21 23 18.4 25.8 15.4 25.8C12 25.8 9.6 23.2 9.6 19.5C9.6 16.5 11.3 14.2 13.1 12.1C13.3 13.5 14 14.5 14.8 15C14.7 12.6 15.1 10.4 16.1 8.4Z"
        fill={tier === 'rest' ? '#CBD5E1' : '#FFFFFF'}
        fillOpacity={tier === 'rest' ? 0.35 : 0.18}
      />

      {/* White-hot glowing inner core */}
      <path
        className={isActive ? 'kq-flame-core' : undefined}
        style={{ transformOrigin: '50% 85%' }}
        d="M16 14.2C18.2 16.8 20.1 19.2 19.8 22.2C19.5 24.9 17.8 26.6 15.6 26.6C13.4 26.6 11.8 24.8 11.9 22.2C12 19.6 14 17 16 14.2Z"
        fill={`url(#${uid}_inner)`}
      />

      {/* Crisp glossy specular dot */}
      <ellipse
        cx="13.8"
        cy="20.4"
        rx="1.2"
        ry="2.2"
        transform="rotate(14 13.8 20.4)"
        fill="#FFFFFF"
        fillOpacity={tier === 'rest' ? 0.4 : 0.65}
      />

      {/* Tiny rising spark ember for lit streaks */}
      {isActive && (
        <circle
          cx="22.8"
          cy="5.8"
          r="1.15"
          fill={tier === 'supernova' ? '#E9D5FF' : '#FDE047'}
          className="kq-flame-ember"
        />
      )}
    </svg>
  );
};
