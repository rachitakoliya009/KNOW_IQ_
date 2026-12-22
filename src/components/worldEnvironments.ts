import { ChapterPathTheme } from '../types/knowiq';
import envSchoolImg from '../assets/images/env_school_morning_1797694866700.jpg';
import envJungleImg from '../assets/images/env_jungle_canopy_1797694866541.jpg';
import envAncientImg from '../assets/images/env_ancient_citadel_1797694865777.jpg';
import envOceanImg from '../assets/images/env_ocean_trench_1797694866863.jpg';
import envCityImg from '../assets/images/env_city_skyline_1797694865291.jpg';
import envCosmosImg from '../assets/images/env_cosmos_nebula_1797694867262.jpg';
import unitSkyStageImg from '../assets/images/unit_sky_stage_1797231437891.jpg';
import cloudBankImg from '../assets/images/cloud_bank_aerial_1797231439905.jpg';
import cloudVortexImg from '../assets/images/cloud_vortex_layer_1797695520246.jpg';
import unitRiverImg from '../assets/images/unit_river_canyon_1797695521033.jpg';
import unitPeaksImg from '../assets/images/unit_twin_peaks_1797695520701.jpg';
import unitCliffImg from '../assets/images/unit_cliff_rope_1797695522446.jpg';

export interface WorldEnvironmentSpec {
  theme: ChapterPathTheme;
  /** Real photorealistic panoramic environment backdrop */
  imageSrc: string;
  /** Distinct CSS color/lighting grade so all 12 worlds look unmistakable */
  imageFilter: string;
  /** Gradient sky/atmosphere wash blended over the panorama */
  atmosphereWash: string;
  /** Road/bridge deck gradient underneath the running explorer */
  roadGradient: string;
  /** Lane dash/accent highlight on the road surface */
  roadStripeColor: string;
  /** Ambient particle/motif layer flavor */
  motif:
    | 'leaves'
    | 'sunmotes'
    | 'pulse'
    | 'dust'
    | 'helix'
    | 'prism'
    | 'circuit'
    | 'matrix'
    | 'bubbles'
    | 'lights'
    | 'orbit'
    | 'stars';
  /** Short poetic label for the running road / arrival vista */
  envLabel: string;
}

export const WORLD_ENVIRONMENTS: Record<ChapterPathTheme, WorldEnvironmentSpec> = {
  school: {
    theme: 'school',
    imageSrc: envSchoolImg,
    imageFilter: 'brightness(1.04) saturate(1.06) contrast(1.02)',
    atmosphereWash: 'linear-gradient(180deg, rgba(245,158,11,0.18) 0%, rgba(16,12,32,0.18) 52%, rgba(16,12,32,0.78) 100%)',
    roadGradient: 'linear-gradient(180deg, #9CA3AF 0%, #4B5563 55%, #1F2937 100%)',
    roadStripeColor: '#FDE68A',
    motif: 'sunmotes',
    envLabel: 'Morning Campus Walk',
  },
  jungle: {
    theme: 'jungle',
    imageSrc: envJungleImg,
    imageFilter: 'brightness(0.98) saturate(1.16) contrast(1.04)',
    atmosphereWash: 'linear-gradient(180deg, rgba(18,184,134,0.22) 0%, rgba(8,32,24,0.20) 52%, rgba(6,20,16,0.84) 100%)',
    roadGradient: 'linear-gradient(180deg, #65A30D 0%, #3F6212 36%, #292524 100%)',
    roadStripeColor: '#A7F3D0',
    motif: 'leaves',
    envLabel: 'Canopy Stone Trail',
  },
  hospital: {
    theme: 'hospital',
    imageSrc: envCityImg,
    imageFilter: 'brightness(1.26) saturate(0.75) hue-rotate(120deg) contrast(0.95)',
    atmosphereWash: 'linear-gradient(180deg, rgba(225,29,72,0.24) 0%, rgba(255,241,242,0.14) 44%, rgba(30,12,24,0.82) 100%)',
    roadGradient: 'linear-gradient(180deg, #F8FAFC 0%, #CBD5E1 48%, #475569 100%)',
    roadStripeColor: '#FB7185',
    motif: 'pulse',
    envLabel: 'Care Atrium Walkway',
  },
  ancient: {
    theme: 'ancient',
    imageSrc: envAncientImg,
    imageFilter: 'brightness(1.02) saturate(1.12) contrast(1.04)',
    atmosphereWash: 'linear-gradient(180deg, rgba(217,119,6,0.22) 0%, rgba(38,22,8,0.18) 50%, rgba(28,16,6,0.86) 100%)',
    roadGradient: 'linear-gradient(180deg, #E7C88B 0%, #B48341 55%, #5C3D18 100%)',
    roadStripeColor: '#FEF08A',
    motif: 'dust',
    envLabel: 'Sunstone Causeway',
  },
  anatomy: {
    theme: 'anatomy',
    imageSrc: envCosmosImg,
    imageFilter: 'brightness(1.05) saturate(1.3) hue-rotate(55deg) contrast(1.06)',
    atmosphereWash: 'linear-gradient(180deg, rgba(219,39,119,0.28) 0%, rgba(44,10,36,0.24) 50%, rgba(26,8,24,0.88) 100%)',
    roadGradient: 'linear-gradient(180deg, #F472B6 0%, #9D174D 45%, #3B0764 100%)',
    roadStripeColor: '#FBCFE8',
    motif: 'helix',
    envLabel: 'Neural Helix Bridge',
  },
  science: {
    theme: 'science',
    imageSrc: envOceanImg,
    imageFilter: 'brightness(1.12) saturate(1.08) hue-rotate(-14deg) contrast(1.05)',
    atmosphereWash: 'linear-gradient(180deg, rgba(8,145,178,0.26) 0%, rgba(6,36,52,0.20) 50%, rgba(4,18,28,0.86) 100%)',
    roadGradient: 'linear-gradient(180deg, #A5F3FC 0%, #0E7490 52%, #082F49 100%)',
    roadStripeColor: '#E0F2FE',
    motif: 'prism',
    envLabel: 'Prism Optics Deck',
  },
  computer: {
    theme: 'computer',
    imageSrc: envCityImg,
    imageFilter: 'brightness(0.95) saturate(1.22) hue-rotate(28deg) contrast(1.08)',
    atmosphereWash: 'linear-gradient(180deg, rgba(79,70,229,0.34) 0%, rgba(18,16,52,0.28) 50%, rgba(10,10,34,0.88) 100%)',
    roadGradient: 'linear-gradient(180deg, #818CF8 0%, #3730A3 48%, #1E1B4B 100%)',
    roadStripeColor: '#C7D2FE',
    motif: 'circuit',
    envLabel: 'Circuit Fiber Lane',
  },
  cyber: {
    theme: 'cyber',
    imageSrc: envCityImg,
    imageFilter: 'brightness(0.84) saturate(1.18) hue-rotate(-68deg) contrast(1.12)',
    atmosphereWash: 'linear-gradient(180deg, rgba(16,185,129,0.28) 0%, rgba(4,28,24,0.32) 52%, rgba(2,16,14,0.90) 100%)',
    roadGradient: 'linear-gradient(180deg, #34D399 0%, #065F46 48%, #022C22 100%)',
    roadStripeColor: '#A7F3D0',
    motif: 'matrix',
    envLabel: 'Encrypted Vault Track',
  },
  ocean: {
    theme: 'ocean',
    imageSrc: envOceanImg,
    imageFilter: 'brightness(1.02) saturate(1.14) contrast(1.04)',
    atmosphereWash: 'linear-gradient(180deg, rgba(2,132,199,0.24) 0%, rgba(4,32,56,0.22) 50%, rgba(2,18,36,0.86) 100%)',
    roadGradient: 'linear-gradient(180deg, #38BDF8 0%, #0369A1 50%, #0C4A6E 100%)',
    roadStripeColor: '#BAE6FD',
    motif: 'bubbles',
    envLabel: 'Coral Canyon Ridge',
  },
  architecture: {
    theme: 'architecture',
    imageSrc: envCityImg,
    imageFilter: 'brightness(1.0) saturate(1.06) contrast(1.04)',
    atmosphereWash: 'linear-gradient(180deg, rgba(99,102,241,0.22) 0%, rgba(16,20,46,0.22) 52%, rgba(10,12,30,0.86) 100%)',
    roadGradient: 'linear-gradient(180deg, #CBD5E1 0%, #475569 52%, #1E293B 100%)',
    roadStripeColor: '#E0E7FF',
    motif: 'lights',
    envLabel: 'Skyline Bridge Deck',
  },
  solar: {
    theme: 'solar',
    imageSrc: unitSkyStageImg,
    imageFilter: 'brightness(0.96) saturate(1.28) hue-rotate(-14deg) contrast(1.08)',
    atmosphereWash: 'linear-gradient(180deg, rgba(234,88,12,0.30) 0%, rgba(48,18,8,0.22) 50%, rgba(24,10,8,0.88) 100%)',
    roadGradient: 'linear-gradient(180deg, #FB923C 0%, #C2410C 50%, #431407 100%)',
    roadStripeColor: '#FED7AA',
    motif: 'orbit',
    envLabel: 'Helios Orbital Deck',
  },
  cosmos: {
    theme: 'cosmos',
    imageSrc: envCosmosImg,
    imageFilter: 'brightness(1.02) saturate(1.16) contrast(1.05)',
    atmosphereWash: 'linear-gradient(180deg, rgba(124,58,237,0.26) 0%, rgba(14,10,36,0.24) 50%, rgba(8,6,24,0.88) 100%)',
    roadGradient: 'linear-gradient(180deg, #A78BFA 0%, #5B21B6 48%, #1E1B4B 100%)',
    roadStripeColor: '#E9D5FF',
    motif: 'stars',
    envLabel: 'Starlight Nebula Bridge',
  },
};

export const CLOUD_BANK_SRC = cloudBankImg;
export const CLOUD_VORTEX_SRC = cloudVortexImg;
export const UNIT_RIVER_SRC = unitRiverImg;
export const UNIT_PEAKS_SRC = unitPeaksImg;
export const UNIT_CLIFF_SRC = unitCliffImg;

export function getWorldEnvironment(theme?: ChapterPathTheme): WorldEnvironmentSpec {
  if (theme && WORLD_ENVIRONMENTS[theme]) return WORLD_ENVIRONMENTS[theme];
  return WORLD_ENVIRONMENTS.school;
}

// Pre-warm environment & cloud assets gently after client boot so first world/unit transition has zero blank flash
let prewarmed = false;
export function prewarmWorldEnvironments(): void {
  if (prewarmed || typeof window === 'undefined') return;
  prewarmed = true;
  const uniqueSrcs = Array.from(
    new Set([
      cloudBankImg,
      cloudVortexImg,
      unitRiverImg,
      unitPeaksImg,
      unitCliffImg,
      unitSkyStageImg,
      envSchoolImg,
      envJungleImg,
      envAncientImg,
      envOceanImg,
      envCityImg,
      envCosmosImg,
    ])
  );
  uniqueSrcs.forEach((src) => {
    const img = new window.Image();
    img.decoding = 'async';
    img.src = src;
  });
}
