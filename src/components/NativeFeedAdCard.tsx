import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Info, Sparkles, X } from 'lucide-react';
import { getAdConfig } from '../ads/adConfig';
import {
  areAdsAllowed,
  ensureAdSenseScriptLoaded,
  loadAdConsent,
  NativePlacementId,
} from '../ads/adManager';

const PLACEMENT_CREATIVES: Record<
  NativePlacementId,
  { title: string; subtitle: string; cta: string; category: string }
> = {
  home_feed: {
    category: 'Brain & Focus',
    title: 'Sponsored Partner Slot · Home Feed',
    subtitle: 'Native in-feed card placed below the World Map path for smooth scrolling.',
    cta: 'Learn More',
  },
  practice_feed: {
    category: 'Daily Practice',
    title: 'Sponsored Partner Slot · Practice Hub',
    subtitle: 'Contextual native card placed cleanly between Daily Modes and Skill Drills.',
    cta: 'Explore',
  },
  growth_feed: {
    category: 'Learning Tools',
    title: 'Sponsored Partner Slot · Growth Insights',
    subtitle: 'Contextual native ad unit aligned between Skill Scores and Activity History.',
    cta: 'Explore',
  },
  friends_feed: {
    category: 'Puzzle & Strategy',
    title: 'Sponsored Partner Slot · Social Hub',
    subtitle: 'Non-intrusive native card placed between Weekly Leagues and Invite Rewards.',
    cta: 'View Offer',
  },
  me_feed: {
    category: 'Partner Preview',
    title: 'Native Feed Ad Preview · Profile',
    subtitle: 'Automatically switches to your live AdMob / AdSense native unit once real IDs are set.',
    cta: 'Learn More',
  },
};

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export const NativeFeedAdCard: React.FC<{
  placement: NativePlacementId;
  isChildSafe: boolean;
  adFree?: boolean;
}> = ({ placement, isChildSafe, adFree = false }) => {
  const [hidden, setHidden] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const adsensePushedRef = useRef(false);

  const config = getAdConfig();
  const allowed = areAdsAllowed({ isChildSafe, adFree }, config);
  const useLiveAdSense = Boolean(config.adsenseClientId && config.adsenseNativeSlotId);
  const isNonPersonalized = loadAdConsent() === 'non_personalized';

  useEffect(() => {
    if (!allowed || hidden || !useLiveAdSense || adsensePushedRef.current) return;
    const loaded = ensureAdSenseScriptLoaded(config.adsenseClientId, isChildSafe);
    if (!loaded) return;
    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
      adsensePushedRef.current = true;
    } catch {
      // AdSense script not loaded yet in preview; silent fallback
    }
  }, [allowed, hidden, useLiveAdSense, config.adsenseClientId, isChildSafe]);

  if (!allowed || hidden) return null;

  const sample = PLACEMENT_CREATIVES[placement];

  return (
    <aside
      aria-label="Sponsored content"
      data-ad-placement={placement}
      data-admob-native-unit={config.admobNativeUnitId}
      data-ad-npa={isNonPersonalized ? '1' : '0'}
      className="kq-card min-h-[88px] px-4 sm:px-5 py-4 transition-colors"
      style={{
        backgroundImage:
          'radial-gradient(ellipse at 4% 12%, rgba(109, 61, 245, 0.08) 0%, transparent 55%)',
      }}
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 rounded-full bg-amber-500/14 text-amber-700 dark:text-amber-300 text-[10.5px] font-bold shrink-0">
            Ad
          </span>
          <span className="text-[11px] font-semibold text-[var(--kq-muted)] truncate">
            Sponsored · {sample.category}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowInfo((v) => !v)}
            className="w-7 h-7 rounded-full hover:bg-[var(--kq-surface-tint)]/75 text-[var(--kq-muted)] flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Why am I seeing this ad?"
            title="Ad information"
          >
            <Info className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setHidden(true)}
            className="w-7 h-7 rounded-full hover:bg-[var(--kq-surface-tint)]/75 text-[var(--kq-muted)] flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Hide this ad"
            title="Hide ad"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {showInfo && (
        <p className="mb-3 text-[11px] text-[var(--kq-muted)] bg-[var(--kq-surface-tint)]/55 rounded-xl px-3 py-2">
          Ads help keep KnowIQ&apos;s 12 cognitive worlds free. Ads are never shown in Under-13 Safe
          Explorer Mode or during active puzzles.
        </p>
      )}

      {useLiveAdSense ? (
        <div className="overflow-hidden rounded-2xl">
          <ins
            className="adsbygoogle block"
            style={{ display: 'block' }}
            data-ad-format="fluid"
            data-ad-client={config.adsenseClientId}
            data-ad-slot={config.adsenseNativeSlotId}
            data-npa={isNonPersonalized ? '1' : undefined}
          />
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#7C4DFF]/18 to-[#06B6D4]/14 text-[#6D3DF5] dark:text-violet-300 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-[var(--kq-text)] truncate">
                {sample.title}
              </p>
              <p className="text-[11px] text-[var(--kq-muted)] line-clamp-2">{sample.subtitle}</p>
            </div>
          </div>

          <span className="min-h-[36px] px-4 rounded-full bg-[#6D3DF5]/12 hover:bg-[#6D3DF5]/18 text-xs font-bold text-[#6D3DF5] dark:text-violet-300 inline-flex items-center justify-center gap-1.5 shrink-0 self-start sm:self-center transition-colors">
            <span>{sample.cta}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </span>
        </div>
      )}
    </aside>
  );
};
