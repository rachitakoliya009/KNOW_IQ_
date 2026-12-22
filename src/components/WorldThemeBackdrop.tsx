import React from 'react';
import { AppThemeMode, ChapterPathTheme } from '../types/knowiq';
import { getWorldEnvironment } from './worldEnvironments';

/**
 * Rich, readable per-world ambient environment backdrop.
 * Blends each world's real photorealistic panorama softly along the upper vista
 * and gracefully dissolves into pure neutral surface below so every card stays
 * crisp, calm, and high-contrast in both Light and Dark themes.
 */
export const WorldThemeBackdrop: React.FC<{
  pathTheme: ChapterPathTheme;
  accentColorHex: string;
  themeMode: AppThemeMode;
  gradientBg?: string;
}> = ({ pathTheme, accentColorHex, themeMode }) => {
  const isDark = themeMode === 'DARK';
  const env = getWorldEnvironment(pathTheme);

  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
      aria-hidden="true"
    >
      {/* Cross-fading photorealistic world vista along top horizon */}
      <div
        key={`vista_${pathTheme}_${themeMode}`}
        className="kq-backdrop-crossfade fixed inset-x-0 top-0 h-[46vh] min-h-[300px] overflow-hidden"
        style={{
          maskImage:
            'linear-gradient(180deg, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.42) 48%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage:
            'linear-gradient(180deg, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.42) 48%, rgba(0,0,0,0) 100%)',
        }}
      >
        <img
          src={env.imageSrc}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center scale-[1.03]"
          style={{
            filter: env.imageFilter,
            opacity: isDark ? 0.28 : 0.22,
          }}
        />
        {/* Soft world-colored veil keeping readability effortless */}
        <div
          className="absolute inset-0"
          style={{
            background: isDark
              ? `linear-gradient(180deg, ${accentColorHex}26 0%, var(--kq-bg) 96%)`
              : `linear-gradient(180deg, ${accentColorHex}1A 0%, var(--kq-bg) 96%)`,
          }}
        />
      </div>

      {/* Whisper-quiet top accent wash */}
      <div
        key={`atm_${pathTheme}_${themeMode}`}
        className="kq-backdrop-crossfade fixed inset-0"
        style={{
          background: isDark
            ? `radial-gradient(ellipse 80% 32% at 50% 0%, ${accentColorHex}22 0%, transparent 72%)`
            : `radial-gradient(ellipse 80% 32% at 50% 0%, ${accentColorHex}16 0%, transparent 72%)`,
        }}
      />

      {/* World-specific subtle atmospheric motif layer */}
      <svg
        className="relative w-full h-full"
        viewBox="0 0 1200 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern
            id={`kq-dots-${pathTheme}`}
            x="0"
            y="0"
            width="52"
            height="52"
            patternUnits="userSpaceOnUse"
          >
            <circle
              cx="1.5"
              cy="1.5"
              r="0.9"
              fill={isDark ? '#FFFFFF' : '#111318'}
              fillOpacity={isDark ? 0.032 : 0.024}
            />
          </pattern>
        </defs>
        <rect width="1200" height="900" fill={`url(#kq-dots-${pathTheme})`} />

        {/* Subtle world signature skyline accents */}
        {env.motif === 'stars' && (
          <g fill={isDark ? '#E9D5FF' : accentColorHex} fillOpacity={isDark ? 0.45 : 0.25}>
            <circle cx="140" cy="95" r="1.6" />
            <circle cx="290" cy="60" r="1.2" />
            <circle cx="480" cy="110" r="1.8" />
            <circle cx="760" cy="70" r="1.3" />
            <circle cx="940" cy="120" r="1.8" />
            <circle cx="1090" cy="82" r="1.4" />
          </g>
        )}
        {env.motif === 'bubbles' && (
          <g fill="none" stroke={isDark ? '#BAE6FD' : accentColorHex} strokeOpacity={isDark ? 0.3 : 0.2} strokeWidth="1.2">
            <circle cx="160" cy="160" r="10" />
            <circle cx="210" cy="110" r="5" />
            <circle cx="980" cy="175" r="12" />
            <circle cx="1040" cy="125" r="6" />
          </g>
        )}
        {env.motif === 'orbit' && (
          <ellipse
            cx="1020"
            cy="120"
            rx="150"
            ry="32"
            transform="rotate(-14 1020 120)"
            fill="none"
            stroke={accentColorHex}
            strokeOpacity={isDark ? 0.24 : 0.16}
            strokeWidth="1.4"
            strokeDasharray="6 8"
          />
        )}
        {env.motif === 'circuit' && (
          <g stroke={accentColorHex} strokeOpacity={isDark ? 0.2 : 0.12} strokeWidth="1.2" fill="none">
            <path d="M0 130 H180 L215 95 H310" />
            <path d="M1200 140 H1020 L985 105 H890" />
            <circle cx="310" cy="95" r="3" />
            <circle cx="890" cy="105" r="3" />
          </g>
        )}
        {env.motif === 'pulse' && (
          <path
            d="M0 135 H180 L205 110 L225 155 L248 92 L268 145 L285 135 H460"
            fill="none"
            stroke={accentColorHex}
            strokeOpacity={isDark ? 0.24 : 0.16}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {env.motif === 'matrix' && (
          <g stroke={accentColorHex} strokeOpacity={isDark ? 0.22 : 0.14} strokeWidth="1">
            <line x1="120" y1="0" x2="120" y2="190" strokeDasharray="3 7" />
            <line x1="190" y1="0" x2="190" y2="140" strokeDasharray="2 5" />
            <line x1="1010" y1="0" x2="1010" y2="170" strokeDasharray="3 7" />
            <line x1="1080" y1="0" x2="1080" y2="120" strokeDasharray="2 6" />
          </g>
        )}
      </svg>
    </div>
  );
};
