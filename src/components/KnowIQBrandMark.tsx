import React from 'react';

export const KNOWIQ_LOGO_SRC =
  '/assets/aistudio/ChatGPT_Image_Dec_3__2026__11_03_27_AM_c1c790f5.png';

/**
 * Official KnowIQ brand mark using the custom mascot emblem.
 * Clipped to an iOS-style superellipse with a slight zoom crop so the outer
 * black corner padding is completely hidden on both light and dark surfaces.
 */
export const KnowIQBrandMark: React.FC<{ size?: number; className?: string }> = ({
  size = 30,
  className = '',
}) => (
  <span
    className={`relative inline-flex items-center justify-center shrink-0 rounded-[24%] overflow-hidden bg-[#6D3DF5] ring-1 ring-black/10 dark:ring-white/15 transition-transform duration-150 ${className}`}
    style={{ width: size, height: size }}
  >
    <img
      src={KNOWIQ_LOGO_SRC}
      alt="KnowIQ"
      width={size}
      height={size}
      loading="eager"
      decoding="async"
      className="w-full h-full object-cover scale-[1.12] select-none pointer-events-none"
    />
  </span>
);
