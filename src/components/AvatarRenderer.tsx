import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, Shuffle, Sparkles, Upload, X } from 'lucide-react';
import { AvatarRecipe } from '../types/knowiq';
import { isSafeAvatarDataUrl } from '../utils/stateSanitizer';
import { SmoothImage } from './LoadingTransitions';

const ALLOWED_PHOTO_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_UPLOAD_PHOTO_BYTES = 5 * 1024 * 1024;

export const SKIN_TONES: [string, string][] = [
  ['tone_01', '#FFEFE6'],
  ['tone_02', '#FCE2D0'],
  ['tone_03', '#F5CFAF'],
  ['tone_04', '#EAC096'],
  ['tone_05', '#DFAD7F'],
  ['tone_06', '#D19968'],
  ['tone_07', '#BF8352'],
  ['tone_08', '#A96D41'],
  ['tone_09', '#8E5834'],
  ['tone_10', '#744427'],
  ['tone_11', '#5B331D'],
  ['tone_12', '#422313'],
];

export const HAIR_COLORS: [string, string][] = [
  ['black', '#1C1726'],
  ['dark_brown', '#3E261B'],
  ['chestnut', '#6B3E26'],
  ['auburn', '#8C3B24'],
  ['ginger', '#C96028'],
  ['honey', '#D69F4C'],
  ['blonde', '#EDD07E'],
  ['silver', '#C4C6D4'],
  ['violet', '#6D3DF5'],
  ['orchid', '#8B5CF6'],
  ['teal', '#129490'],
  ['lime', '#7DC21A'],
];

export const OUTFIT_COLORS: [string, string][] = [
  ['violet', '#6D3DF5'],
  ['orchid', '#8B5CF6'],
  ['lime', '#9DD000'],
  ['teal', '#0E9F96'],
  ['coral', '#EB6B56'],
  ['amber', '#F4A21A'],
  ['navy', '#28357A'],
  ['charcoal', '#322F42'],
];

export const EYE_COLORS: [string, string][] = [
  ['brown', '#4A2B18'],
  ['hazel', '#7E5A27'],
  ['green', '#2B7A4B'],
  ['blue', '#2B6CB0'],
  ['violet', '#6D3DF5'],
];

export const HAIR_STYLES = [
  'short_crop',
  'wavy_bob',
  'side_ponytail',
  'curly_puff',
  'braids',
  'hijab',
  'turban',
  'long_straight',
  'spiky',
  'bald',
];

export const ACCESSORIES = ['none', 'glasses_round', 'cap', 'headphones', 'grad_cap'];
export const PET_TYPES = ['none', 'dog', 'cat', 'bird', 'rabbit'];
export const BACKGROUNDS = ['gradient_violet', 'lavender_soft', 'night_lime', 'sunrise', 'sparkle'];

export interface BrandedAvatarFrame {
  id: string;
  label: string;
  persona: string;
  outerGradient: string;
  innerRim: string;
  shadow: string;
  accentColor: string;
  badgeTextColor: string;
}

export const BRANDED_3D_FRAMES: BrandedAvatarFrame[] = [
  {
    id: 'lime_ring',
    label: 'Celestial Pulse',
    persona: 'Visionary',
    outerGradient: 'conic-gradient(from 140deg, #4F46E5 0%, #7C3AED 32%, #38BDF8 62%, #A78BFA 84%, #4F46E5 100%)',
    innerRim: 'rgba(186, 230, 253, 0.55)',
    shadow: '0 6px 16px rgba(79, 70, 229, 0.42)',
    accentColor: '#38BDF8',
    badgeTextColor: '#E0F2FE',
  },
  {
    id: 'gold_star',
    label: 'Sovereign Gold',
    persona: 'Champion',
    outerGradient: 'conic-gradient(from 160deg, #92400E 0%, #D97706 24%, #FDE68A 48%, #F59E0B 72%, #FEF3C7 88%, #92400E 100%)',
    innerRim: 'rgba(254, 243, 199, 0.72)',
    shadow: '0 6px 16px rgba(217, 119, 6, 0.44)',
    accentColor: '#FBBF24',
    badgeTextColor: '#FEF3C7',
  },
  {
    id: 'violet_badge',
    label: 'Royal Amethyst',
    persona: 'Architect',
    outerGradient: 'conic-gradient(from 120deg, #3B0764 0%, #6D3DF5 36%, #E9D5FF 58%, #9333EA 80%, #3B0764 100%)',
    innerRim: 'rgba(233, 213, 255, 0.65)',
    shadow: '0 6px 16px rgba(109, 61, 245, 0.44)',
    accentColor: '#C084FC',
    badgeTextColor: '#F3E8FF',
  },
  {
    id: 'cyber_prism',
    label: 'Cyber Prism',
    persona: 'Futurist',
    outerGradient: 'conic-gradient(from 180deg, #0891B2 0%, #06B6D4 25%, #6366F1 52%, #10B981 78%, #0891B2 100%)',
    innerRim: 'rgba(165, 243, 252, 0.62)',
    shadow: '0 6px 16px rgba(6, 182, 212, 0.42)',
    accentColor: '#22D3EE',
    badgeTextColor: '#ECFEFF',
  },
  {
    id: 'emerald_aura',
    label: 'Emerald Aura',
    persona: 'Strategist',
    outerGradient: 'conic-gradient(from 150deg, #064E3B 0%, #059669 30%, #A7F3D0 56%, #14B8A6 80%, #064E3B 100%)',
    innerRim: 'rgba(167, 243, 208, 0.65)',
    shadow: '0 6px 16px rgba(16, 185, 129, 0.4)',
    accentColor: '#34D399',
    badgeTextColor: '#D1FAE5',
  },
  {
    id: 'obsidian_ember',
    label: 'Obsidian Ember',
    persona: 'Pioneer',
    outerGradient: 'conic-gradient(from 135deg, #0F172A 0%, #BE123C 34%, #FB923C 60%, #E11D48 82%, #0F172A 100%)',
    innerRim: 'rgba(254, 215, 170, 0.58)',
    shadow: '0 6px 16px rgba(225, 29, 72, 0.42)',
    accentColor: '#FB923C',
    badgeTextColor: '#FFEDD5',
  },
];

export interface Avatar3DPreset {
  id: string;
  label: string;
  vibe: string;
  src: string;
  genderHint: 'Male' | 'Female' | 'Other';
}

// High-quality matching 3D studio character portraits (zero flat vectors)
export const AVATAR_3D_PRESETS: Avatar3DPreset[] = [
  // Men
  {
    id: 'man_pilot',
    label: 'Rayan',
    vibe: 'Aviator',
    src: '/src/assets/images/avatar_3d_man_pilot_1797689611033.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_founder',
    label: 'Marcus',
    vibe: 'Founder',
    src: '/src/assets/images/avatar_3d_man_founder_1797689599655.jpg',
    genderHint: 'Male',
  },
  {
    id: 'male_scholar',
    label: 'Aarav',
    vibe: 'Scholar',
    src: '/src/assets/images/avatar_3d_male_scholar_1796998263072.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_streetwear',
    label: 'Zayn',
    vibe: 'Streetwear',
    src: '/src/assets/images/avatar_3d_man_streetwear_1797317167353.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_gamer',
    label: 'Kai',
    vibe: 'Pro Gamer',
    src: '/src/assets/images/avatar_3d_man_gamer_1797317171549.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_coder',
    label: 'Min-Jun',
    vibe: 'Dev Founder',
    src: '/src/assets/images/avatar_3d_man_coder_1797317174939.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_barista',
    label: 'Luca',
    vibe: 'Barista',
    src: '/src/assets/images/avatar_3d_man_barista_1797317171746.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_doctor',
    label: 'Dr. Rohan',
    vibe: 'Medic',
    src: '/src/assets/images/avatar_3d_man_doctor_1797317170482.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_skater',
    label: 'Milo',
    vibe: 'Skater',
    src: '/src/assets/images/avatar_3d_man_skater_1797317172486.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_dj',
    label: 'Devon',
    vibe: 'Music DJ',
    src: '/src/assets/images/avatar_3d_man_dj_1797317172024.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_photographer',
    label: 'Theo',
    vibe: 'Lens Craft',
    src: '/src/assets/images/avatar_3d_man_photographer_1797317173728.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_chef',
    label: 'Marco',
    vibe: 'Chef',
    src: '/src/assets/images/avatar_3d_man_chef_1797317172162.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_cyber',
    label: 'Vikram',
    vibe: 'Cyber Tech',
    src: '/src/assets/images/avatar_3d_man_cyber_1796999019436.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_cosmos',
    label: 'Kabir',
    vibe: 'Stargazer',
    src: '/src/assets/images/avatar_3d_man_cosmos_1796999020623.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_jungle',
    label: 'Leo',
    vibe: 'Explorer',
    src: '/src/assets/images/avatar_3d_man_jungle_1796999022821.jpg',
    genderHint: 'Male',
  },
  {
    id: 'hindi_mentor',
    label: 'Rishi',
    vibe: 'Mentor',
    src: '/src/assets/images/avatar_3d_hindi_mentor_1796998265733.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_classic',
    label: 'Prof. Dev',
    vibe: 'Classic',
    src: '/src/assets/images/avatar_3d_man_classic_1796999022786.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_architect',
    label: 'Arjun',
    vibe: 'Architect',
    src: '/src/assets/images/avatar_3d_man_architect.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_athlete',
    label: 'Mateo',
    vibe: 'Athlete',
    src: '/src/assets/images/avatar_3d_man_athlete.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_artist',
    label: 'Kenji',
    vibe: 'Artist',
    src: '/src/assets/images/avatar_3d_man_artist.jpg',
    genderHint: 'Male',
  },

  // Women
  {
    id: 'woman_hijab',
    label: 'Amina',
    vibe: 'Engineer',
    src: '/src/assets/images/avatar_3d_woman_hijab_1797689603959.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_pilot',
    label: 'Maya',
    vibe: 'Explorer',
    src: '/src/assets/images/avatar_3d_woman_pilot_1797689605471.jpg',
    genderHint: 'Female',
  },
  {
    id: 'female_scholar',
    label: 'Priya',
    vibe: 'Scholar',
    src: '/src/assets/images/avatar_3d_female_scholar_1796998263864.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_streetwear',
    label: 'Amara',
    vibe: 'Streetwear',
    src: '/src/assets/images/avatar_3d_woman_streetwear_1797317194795.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_gamer',
    label: 'Yuki',
    vibe: 'Pro Gamer',
    src: '/src/assets/images/avatar_3d_woman_gamer_1797317197217.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_coder',
    label: 'Hana',
    vibe: 'AI Builder',
    src: '/src/assets/images/avatar_3d_woman_coder_1797317199530.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_barista',
    label: 'Layla',
    vibe: 'Matcha Cafe',
    src: '/src/assets/images/avatar_3d_woman_barista_1797317200796.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_doctor',
    label: 'Dr. Diya',
    vibe: 'Medic',
    src: '/src/assets/images/avatar_3d_woman_doctor_1797317199846.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_dancer',
    label: 'Nia',
    vibe: 'Dancer',
    src: '/src/assets/images/avatar_3d_woman_dancer_1797317199702.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_artist',
    label: 'Clara',
    vibe: 'Illustrator',
    src: '/src/assets/images/avatar_3d_woman_artist_1797317197218.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_photographer',
    label: 'Elena',
    vibe: 'Traveler',
    src: '/src/assets/images/avatar_3d_woman_photographer_1797317199863.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_chef',
    label: 'Mei',
    vibe: 'Chef',
    src: '/src/assets/images/avatar_3d_woman_chef_1797317199543.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_science',
    label: 'Dr. Maya',
    vibe: 'Scientist',
    src: '/src/assets/images/avatar_3d_woman_science_1796999020131.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_jungle',
    label: 'Aria',
    vibe: 'Explorer',
    src: '/src/assets/images/avatar_3d_woman_jungle_1796999022669.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_cyber',
    label: 'Zara',
    vibe: 'Cyber Tech',
    src: '/src/assets/images/avatar_3d_woman_cyber_1796999021852.jpg',
    genderHint: 'Female',
  },
  {
    id: 'cosmos_pilot',
    label: 'Nova',
    vibe: 'Star Pilot',
    src: '/src/assets/images/avatar_3d_cosmos_pilot_1796998266254.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_royal',
    label: 'Ananya',
    vibe: 'Heritage',
    src: '/src/assets/images/avatar_3d_woman_royal_1796999021894.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_architect',
    label: 'Meera',
    vibe: 'Architect',
    src: '/src/assets/images/avatar_3d_woman_architect.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_musician',
    label: 'Chloe',
    vibe: 'Musician',
    src: '/src/assets/images/avatar_3d_woman_musician.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_athlete',
    label: 'Sora',
    vibe: 'Athlete',
    src: '/src/assets/images/avatar_3d_woman_athlete.jpg',
    genderHint: 'Female',
  },

  // Originals
  {
    id: 'other_otter',
    label: 'Pip',
    vibe: 'Ocean Scout',
    src: '/src/assets/images/avatar_3d_other_otter_1797689605734.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_snowleopard',
    label: 'Koda',
    vibe: 'Peak Guide',
    src: '/src/assets/images/avatar_3d_other_snowleopard_1797689612364.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_shiba',
    label: 'Cyber Shiba',
    vibe: 'Street Cyber',
    src: '/src/assets/images/avatar_3d_other_shiba_1797317223164.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_redpanda',
    label: 'Rusty Panda',
    vibe: 'Inventor',
    src: '/src/assets/images/avatar_3d_other_redpanda_1797317271448.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_axolotl',
    label: 'Star Axolotl',
    vibe: 'Cosmic Cute',
    src: '/src/assets/images/avatar_3d_other_axolotl_1797317222202.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_penguin',
    label: 'DJ Pip',
    vibe: 'Chill Beats',
    src: '/src/assets/images/avatar_3d_other_penguin_1797317224791.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_phoenix',
    label: 'Sol Phoenix',
    vibe: 'Mythic',
    src: '/src/assets/images/avatar_3d_other_phoenix_1797317225118.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_cloud',
    label: 'Nimbus',
    vibe: 'Dreamy',
    src: '/src/assets/images/avatar_3d_other_cloud_1797317226180.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_samurai_cat',
    label: 'Neko Tech',
    vibe: 'Neon Stealth',
    src: '/src/assets/images/avatar_3d_other_samurai_cat_1797317226620.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_koala',
    label: 'Prof. Koala',
    vibe: 'Bookworm',
    src: '/src/assets/images/avatar_3d_other_koala_1797317226165.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_alien',
    label: 'Zeta Star',
    vibe: 'Astro Indie',
    src: '/src/assets/images/avatar_3d_other_alien_1797317227563.jpg',
    genderHint: 'Other',
  },
  {
    id: 'explorer_neutral',
    label: 'Explorer',
    vibe: 'Adventurer',
    src: '/src/assets/images/avatar_3d_explorer_neutral_1796998263688.jpg',
    genderHint: 'Other',
  },
  {
    id: 'junior_spark',
    label: 'Spark Kid',
    vibe: 'Rising Star',
    src: '/src/assets/images/avatar_3d_junior_spark_1796998265046.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_bot',
    label: 'Bolt Bot',
    vibe: 'Mecha',
    src: '/src/assets/images/avatar_3d_other_bot.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_owl',
    label: 'Sage Owl',
    vibe: 'Wisdom',
    src: '/src/assets/images/avatar_3d_other_owl.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_fox',
    label: 'Kitsune',
    vibe: 'Spirit',
    src: '/src/assets/images/avatar_3d_other_fox.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_panda',
    label: 'Zen Panda',
    vibe: 'Calm',
    src: '/src/assets/images/avatar_3d_other_panda.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_astrocat',
    label: 'Astro Cat',
    vibe: 'Orbit',
    src: '/src/assets/images/avatar_3d_other_astrocat.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_wizard',
    label: 'Arcane',
    vibe: 'Mystic',
    src: '/src/assets/images/avatar_3d_other_wizard.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_dragon',
    label: 'Prism Drake',
    vibe: 'Legend',
    src: '/src/assets/images/avatar_3d_other_dragon.jpg',
    genderHint: 'Other',
  },
];

export const STARTER_PRESETS: { name: string; recipe: AvatarRecipe }[] = [
  {
    name: 'Explorer',
    recipe: {
      baseId: 'N-C-01', skinToneId: 'tone_05', faceShape: 'oval', eyeShape: 'round', eyeColorId: 'brown',
      hairStyle: 'curly_puff', hairColorId: 'dark_brown', outfitTop: 'hoodie', outfitColorId: 'violet',
      accessory: 'headphones', petType: 'dog', petColorId: 'cream', backgroundId: 'gradient_violet', frameId: 'lime_ring',
      portraitMode: '3d_preset', portraitPresetId: 'explorer_neutral',
    },
  },
  {
    name: 'Aarav',
    recipe: {
      baseId: 'M-C-01', skinToneId: 'tone_07', faceShape: 'oval', eyeShape: 'round', eyeColorId: 'brown',
      hairStyle: 'short_crop', hairColorId: 'black', outfitTop: 'kurta', outfitColorId: 'amber',
      accessory: 'glasses_round', petType: 'none', petColorId: 'cream', backgroundId: 'sunrise', frameId: 'lime_ring',
      portraitMode: '3d_preset', portraitPresetId: 'male_scholar',
    },
  },
  {
    name: 'Priya',
    recipe: {
      baseId: 'F-C-01', skinToneId: 'tone_06', faceShape: 'round', eyeShape: 'bright', eyeColorId: 'brown',
      hairStyle: 'braids', hairColorId: 'black', outfitTop: 'collar', outfitColorId: 'violet',
      accessory: 'none', petType: 'none', petColorId: 'cream', backgroundId: 'lavender_soft', frameId: 'violet_badge',
      portraitMode: '3d_preset', portraitPresetId: 'female_scholar',
    },
  },
  {
    name: 'Rishi',
    recipe: {
      baseId: 'M-T-01', skinToneId: 'tone_07', faceShape: 'oval', eyeShape: 'round', eyeColorId: 'brown',
      hairStyle: 'short_crop', hairColorId: 'black', outfitTop: 'kurta', outfitColorId: 'amber',
      accessory: 'none', petType: 'none', petColorId: 'cream', backgroundId: 'sunrise', frameId: 'gold_star',
      portraitMode: '3d_preset', portraitPresetId: 'hindi_mentor',
    },
  },
  {
    name: 'Nova',
    recipe: {
      baseId: 'F-T-01', skinToneId: 'tone_05', faceShape: 'heart', eyeShape: 'almond', eyeColorId: 'hazel',
      hairStyle: 'wavy_bob', hairColorId: 'violet', outfitTop: 'hoodie', outfitColorId: 'violet',
      accessory: 'none', petType: 'none', petColorId: 'cream', backgroundId: 'night_lime', frameId: 'lime_ring',
      portraitMode: '3d_preset', portraitPresetId: 'cosmos_pilot',
    },
  },
  {
    name: 'Spark',
    recipe: {
      baseId: 'N-J-01', skinToneId: 'tone_04', faceShape: 'round', eyeShape: 'bright', eyeColorId: 'green',
      hairStyle: 'short_crop', hairColorId: 'chestnut', outfitTop: 'hoodie', outfitColorId: 'violet',
      accessory: 'cap', petType: 'none', petColorId: 'cream', backgroundId: 'sparkle', frameId: 'lime_ring',
      portraitMode: '3d_preset', portraitPresetId: 'junior_spark',
    },
  },
];

function findColor(list: [string, string][], id: string, fallback: string): string {
  return list.find(([k]) => k === id)?.[1] ?? fallback;
}

export function getProgressRank(xp: number): { level: number; title: string; ringClass: string } {
  const level = Math.floor(Math.max(0, xp) / 60) + 1;
  if (level >= 8) return { level, title: 'Legend', ringClass: 'ring-[3px] ring-violet-400 shadow-[0_0_16px_rgba(206,248,24,0.55)]' };
  if (level >= 5) return { level, title: 'Master', ringClass: 'ring-[3px] ring-[#FFB020] shadow-[0_0_14px_rgba(255,176,32,0.45)]' };
  if (level >= 3) return { level, title: 'Scholar', ringClass: 'ring-[3px] ring-[#12B886] shadow-[0_0_12px_rgba(18,184,134,0.4)]' };
  return { level, title: 'Rising', ringClass: 'ring-[2.5px] ring-[#6D3DF5] shadow-[0_4px_12px_rgba(92,17,237,0.28)]' };
}

export function resolveAvatarShareUrl(recipe: AvatarRecipe): string | undefined {
  if (recipe.portraitMode === 'custom_photo' && isSafeAvatarDataUrl(recipe.customPhotoDataUrl)) {
    return recipe.customPhotoDataUrl;
  }
  const preset = AVATAR_3D_PRESETS.find((p) => p.id === (recipe.portraitPresetId || 'male_scholar'));
  return preset?.src;
}

export const AvatarPortrait: React.FC<{
  recipe: AvatarRecipe;
  size?: number;
  roundedSquare?: boolean;
  xp?: number;
  showLevelBadge?: boolean;
}> = ({ recipe, size = 56, roundedSquare = false, xp, showLevelBadge = false }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [recipe.customPhotoDataUrl, recipe.portraitPresetId, recipe.portraitMode]);

  const skin = findColor(SKIN_TONES, recipe.skinToneId, '#D19968');
  const hair = findColor(HAIR_COLORS, recipe.hairColorId, '#3E261B');
  const outfit = findColor(OUTFIT_COLORS, recipe.outfitColorId, '#6D3DF5');
  const eye = findColor(EYE_COLORS, recipe.eyeColorId, '#4A2B18');

  const preset = AVATAR_3D_PRESETS.find((p) => p.id === (recipe.portraitPresetId || 'male_scholar')) ?? AVATAR_3D_PRESETS[0];
  const mode = recipe.portraitMode ?? '3d_preset';
  const safeCustomPhotoUrl = isSafeAvatarDataUrl(recipe.customPhotoDataUrl)
    ? recipe.customPhotoDataUrl
    : undefined;
  const showCustomPhoto = mode === 'custom_photo' && Boolean(safeCustomPhotoUrl) && !imgError;
  const show3DPreset = !showCustomPhoto && !imgError;

  const rank = xp !== undefined ? getProgressRank(xp) : null;
  const brandedFrame =
    BRANDED_3D_FRAMES.find((f) => f.id === recipe.frameId) ?? BRANDED_3D_FRAMES[0];

  const bgGradient = (() => {
    switch (recipe.backgroundId) {
      case 'lavender_soft':
        return 'from-[#F5F0FF] to-[#DFD0FF]';
      case 'night_lime':
        return 'from-[#111318] to-[#2E1E6B]';
      case 'sunrise':
        return 'from-[#FFF3DC] to-[#FFD59E]';
      case 'sparkle':
        return 'from-[#5E2FE0] to-[#8B5CF6]';
      default:
        return 'from-[#6D3DF5] to-[#9333EA]';
    }
  })();

  const frameClass = rank
    ? rank.ringClass
    : recipe.frameId === 'lime_ring'
      ? 'ring-2 ring-violet-400'
      : recipe.frameId === 'violet_badge'
        ? 'ring-2 ring-[#6D3DF5]'
        : recipe.frameId === 'gold_star'
          ? 'ring-2 ring-[#FFB020]'
          : 'ring-1 ring-white/40';

  if (showCustomPhoto) {
    const outerRadius = roundedSquare ? 'rounded-2xl' : 'rounded-full';
    const innerRadius = roundedSquare ? 'rounded-[13px]' : 'rounded-full';
    const bezelPad = size >= 64 ? 4 : 3;

    return (
      <div className="relative inline-block shrink-0" style={{ width: size, height: size }}>
        {/* Prestige Branded Outer Frame */}
        <div
          className={`w-full h-full ${outerRadius} relative`}
          style={{
            padding: `${bezelPad}px`,
            background: brandedFrame.outerGradient,
            boxShadow: `${brandedFrame.shadow}, inset 0 1.5px 2.5px rgba(255,255,255,0.58), inset 0 -2px 4px rgba(15,23,42,0.55)`,
          }}
        >
          <div
            className={`w-full h-full overflow-hidden relative bg-[#111318] ${innerRadius}`}
            style={{ boxShadow: `inset 0 0 0 1px ${brandedFrame.innerRim}` }}
          >
            <img
              src={safeCustomPhotoUrl}
              alt="Your KnowIQ avatar"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover contrast-[1.06] saturate-[1.12] brightness-[1.03]"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(155deg, rgba(255,255,255,0.24) 0%, rgba(255,255,255,0.02) 40%, rgba(15,23,42,0.22) 100%)',
              }}
            />
          </div>
        </div>

        {showLevelBadge && rank && size >= 44 && (
          <span
            className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-lg bg-[#0F172A] border text-[11px] font-bold leading-none whitespace-nowrap shadow-md tabular-nums"
            style={{ borderColor: brandedFrame.accentColor, color: brandedFrame.badgeTextColor }}
          >
            Lv.{rank.level}
          </span>
        )}
      </div>
    );
  }

  const outerRadius = roundedSquare ? 'rounded-2xl' : 'rounded-full';
  const innerRadius = roundedSquare ? 'rounded-[13px]' : 'rounded-full';
  const bezelPad = size >= 64 ? 4 : size >= 44 ? 3 : 2;
  const hasExplicitFrame = BRANDED_3D_FRAMES.some((f) => f.id === recipe.frameId);
  const useBrandedBezel = hasExplicitFrame;

  return (
    <div className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      <div
        className={`w-full h-full ${outerRadius} ${useBrandedBezel ? '' : frameClass}`}
        style={
          useBrandedBezel
            ? {
                padding: `${bezelPad}px`,
                background: brandedFrame.outerGradient,
                boxShadow: `${brandedFrame.shadow}, inset 0 1.5px 2px rgba(255,255,255,0.52), inset 0 -2px 3px rgba(15,23,42,0.45)`,
              }
            : undefined
        }
      >
        <div
          className={`w-full h-full overflow-hidden bg-gradient-to-br ${bgGradient} ${innerRadius}`}
          style={
            useBrandedBezel
              ? { boxShadow: `inset 0 0 0 1px ${brandedFrame.innerRim}` }
              : undefined
          }
        >
        {show3DPreset ? (
          <img
            src={preset.src}
            alt={preset.label}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <defs>
              <radialGradient id="skin3d" cx="40%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.14" />
              </radialGradient>
            </defs>
            <path d="M18,100 C18,74 82,74 82,100 Z" fill={outfit} />
            <rect x="43" y="64" width="14" height="14" rx="5" fill={skin} />
            <ellipse
              cx="50"
              cy="47"
              rx={recipe.faceShape === 'round' ? 23 : 20}
              ry={recipe.faceShape === 'square' ? 22 : 24}
              fill={skin}
            />
            <ellipse
              cx="50"
              cy="47"
              rx={recipe.faceShape === 'round' ? 23 : 20}
              ry={recipe.faceShape === 'square' ? 22 : 24}
              fill="url(#skin3d)"
            />
            <circle cx="41" cy="46" r={3.5} fill={eye} />
            <circle cx="59" cy="46" r={3.5} fill={eye} />
            <circle cx="42" cy="44.8" r="1.2" fill="#FFFFFF" />
            <circle cx="60" cy="44.8" r="1.2" fill="#FFFFFF" />
            <path d="M42,56 Q50,63 58,56" fill="none" stroke="#5E2D1B" strokeWidth="2.4" strokeLinecap="round" />
            {recipe.hairStyle !== 'bald' && (
              <path d="M29,40 C29,20 71,20 71,40 C65,30 35,30 29,40 Z" fill={hair} />
            )}
            {recipe.accessory === 'glasses_round' && (
              <g stroke="#111318" strokeWidth="2" fill="none">
                <circle cx="41" cy="46" r="7" />
                <circle cx="59" cy="46" r="7" />
                <line x1="48" y1="46" x2="52" y2="46" />
              </g>
            )}
          </svg>
        )}
        </div>
      </div>

      {showLevelBadge && rank && size >= 44 && (
        <span
          className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-lg bg-[#0F172A] border text-[11px] font-bold leading-none whitespace-nowrap shadow-md tabular-nums"
          style={
            useBrandedBezel
              ? { borderColor: brandedFrame.accentColor, color: brandedFrame.badgeTextColor }
              : { borderColor: '#A78BFA', color: '#DDD6FE' }
          }
        >
          Lv.{rank.level}
        </span>
      )}
    </div>
  );
};

export const AvatarBuilderModal: React.FC<{
  initialRecipe: AvatarRecipe;
  xp?: number;
  initialCategory?: 'Male' | 'Female' | 'Other';
  onSave: (recipe: AvatarRecipe) => void;
  onClose: () => void;
}> = ({ initialRecipe, xp = 25, initialCategory, onSave, onClose }) => {
  const [recipe, setRecipe] = useState<AvatarRecipe>({
    ...initialRecipe,
    portraitMode: initialRecipe.portraitMode === 'custom_photo' ? 'custom_photo' : '3d_preset',
    portraitPresetId: initialRecipe.portraitPresetId ?? 'man_pilot',
  });
  const [genderFilter, setGenderFilter] = useState<'Male' | 'Female' | 'Other'>(() => {
    if (initialCategory) return initialCategory;
    const cur = AVATAR_3D_PRESETS.find((p) => p.id === (initialRecipe.portraitPresetId ?? 'man_pilot'));
    return cur?.genderHint ?? 'Male';
  });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const rank = getProgressRank(xp);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const activeTab = recipe.portraitMode === 'custom_photo' ? 'custom_photo' : '3d_preset';
  const filteredPresets = AVATAR_3D_PRESETS.filter((p) => p.genderHint === genderFilter);
  const selectedPreset =
    AVATAR_3D_PRESETS.find((p) => p.id === (recipe.portraitPresetId ?? 'man_pilot')) ??
    AVATAR_3D_PRESETS[0];

  const handleSpotlightMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 16, ry: x * 18 });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    if (!ALLOWED_PHOTO_TYPES.has(file.type)) {
      setUploadError('Please choose a PNG, JPG, or WebP photo.');
      return;
    }
    if (file.size > MAX_UPLOAD_PHOTO_BYTES) {
      setUploadError('Photo is too large. Please pick an image under 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      setUploadError('Could not read the selected photo. Please try another image.');
    };
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => {
        setUploadError('Could not decode that image file. Please try a standard PNG or JPG.');
      };
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 280;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.filter = 'contrast(1.06) saturate(1.1) brightness(1.02)';
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        ctx.filter = 'none';

        // Soft studio purple/dark radial vignette around edge for 3D medallion depth
        const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.34, size / 2, size / 2, size * 0.56);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(30,11,92,0.32)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
        if (!isSafeAvatarDataUrl(dataUrl)) {
          setUploadError('Processed photo exceeded size limit. Please try another image.');
          return;
        }
        setRecipe((prev) => ({
          ...prev,
          portraitMode: 'custom_photo',
          frameId: prev.frameId || 'lime_ring',
          customPhotoDataUrl: dataUrl,
        }));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const randomize = () => {
    const pool = filteredPresets.length > 0 ? filteredPresets : AVATAR_3D_PRESETS;
    const randPreset = pool[Math.floor(Math.random() * pool.length)];
    setRecipe((prev) => ({
      ...prev,
      portraitMode: '3d_preset',
      portraitPresetId: randPreset.id,
      skinToneId: SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)][0],
      hairStyle: HAIR_STYLES[Math.floor(Math.random() * HAIR_STYLES.length)],
      hairColorId: HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)][0],
      outfitColorId: OUTFIT_COLORS[Math.floor(Math.random() * OUTFIT_COLORS.length)][0],
    }));
  };

  return (
    <div
      className="kq-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/50  p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Progress Avatar"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="kq-modal-panel w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-bold text-[var(--kq-text)]">Progress Avatar</h2>
          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive Spotlight Preview */}
        <div
          onPointerMove={handleSpotlightMove}
          onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
          className="relative overflow-hidden flex items-center gap-4 p-4 rounded-2xl bg-gradient-to-br from-[#6D3DF5]/12 via-[var(--kq-surface-tint)] to-[#8B5CF6]/10 border border-[#6D3DF5]/20"
        >
          <div
            className="shrink-0 transition-transform duration-150 ease-out"
            style={{
              transform: `perspective(600px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            }}
          >
            <AvatarPortrait recipe={recipe} size={92} roundedSquare xp={xp} showLevelBadge />
          </div>
          <div className="space-y-1 min-w-0">
            <p className="text-base font-display font-bold text-[var(--kq-text)] truncate">
              {activeTab === 'custom_photo' && recipe.customPhotoDataUrl
                ? 'Your Studio Photo'
                : selectedPreset.label}
            </p>
            <p className="text-xs font-semibold text-[#6D3DF5] dark:text-violet-300">
              {activeTab === 'custom_photo' && recipe.customPhotoDataUrl
                ? `Branded Frame · Lv.${rank.level}`
                : `${selectedPreset.vibe} · ${rank.title} Aura`}
            </p>
            <p className="text-[11px] text-[var(--kq-muted)]">
              {activeTab === 'custom_photo'
                ? 'Pick a frame below ✨'
                : 'Tap any portrait to preview'}
            </p>
          </div>
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)]">
          {[
            { id: '3d_preset' as const, label: '✨ Characters' },
            { id: 'custom_photo' as const, label: '📸 Your Photo' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setRecipe((prev) => ({ ...prev, portraitMode: t.id }))}
              className={`min-h-[38px] rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === t.id
                  ? 'bg-[#6D3DF5] text-white shadow-sm'
                  : 'text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === '3d_preset' && (
          <div key={`preset_${genderFilter}`} className="kq-panel-fade space-y-3">
            {/* Category Filter Tabs */}
            <div className="grid grid-cols-3 gap-1.5">
              {([
                { id: 'Male', label: '👨 Men' },
                { id: 'Female', label: '👩 Women' },
                { id: 'Other', label: '✨ Originals' },
              ] as const).map((g) => (
                <button
                  key={g.id}
                  onClick={() => setGenderFilter(g.id)}
                  className={`min-h-[36px] rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    genderFilter === g.id
                      ? 'border-[#6D3DF5] bg-[#6D3DF5]/15 text-[#6D3DF5] dark:text-violet-300 shadow-xs'
                      : 'border-[var(--kq-border)] bg-[var(--kq-bg)] text-[var(--kq-muted)] hover:text-[var(--kq-text)] hover:border-[#6D3DF5]/35'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 max-h-[390px] overflow-y-auto pr-0.5 pb-1">
              {filteredPresets.map((preset) => {
                const selected = (recipe.portraitPresetId ?? 'man_pilot') === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() =>
                      setRecipe((prev) => ({
                        ...prev,
                        portraitMode: '3d_preset',
                        portraitPresetId: preset.id,
                      }))
                    }
                    className={`group relative p-1.5 rounded-2xl border-2 text-center space-y-1.5 transition-all duration-200 cursor-pointer hover:-translate-y-0.5 ${
                      selected
                        ? 'border-[#6D3DF5] bg-[#6D3DF5]/10 scale-[1.02] shadow-lg shadow-[#6D3DF5]/15'
                        : 'border-[var(--kq-border)] bg-[var(--kq-bg)] hover:border-[#6D3DF5]/50 hover:shadow-md'
                    }`}
                  >
                    <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-[var(--kq-surface-tint)]">
                      <SmoothImage
                        src={preset.src}
                        alt={preset.label}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div
                        className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                        style={{
                          background:
                            'linear-gradient(145deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 45%, rgba(109,61,245,0.12) 100%)',
                        }}
                      />
                      {selected && (
                        <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#6D3DF5] text-white flex items-center justify-center shadow-md ring-2 ring-white">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div className="px-0.5">
                      <p className="text-[11px] font-bold text-[var(--kq-text)] truncate leading-tight">
                        {preset.label}
                      </p>
                      <p className="text-[11px] font-medium text-[var(--kq-muted)] truncate leading-tight">
                        {preset.vibe}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'custom_photo' && (
          <div className="p-4 sm:p-5 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] text-center space-y-4">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handlePhotoUpload}
              className="hidden"
            />
            <div className="space-y-1.5">
              <div className="w-12 h-12 rounded-2xl bg-[#6D3DF5]/10 text-[#6D3DF5] dark:text-violet-300 flex items-center justify-center mx-auto">
                <Camera className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-[var(--kq-text)]">
                Your Face in KnowIQ Branding
              </p>
              <button
                onClick={() => fileRef.current?.click()}
                className="min-h-[44px] px-5 rounded-xl bg-[#6D3DF5] text-white text-xs font-bold inline-flex items-center gap-2"
              >
                <Upload className="w-4 h-4" />
                {recipe.customPhotoDataUrl ? 'Change Face Photo' : 'Upload Face Photo'}
              </button>
              {uploadError && (
                <p className="text-xs font-semibold text-rose-500 pt-1">{uploadError}</p>
              )}
            </div>
          </div>
        )}

        {/* Branded Outer Frame Picker (6 Signature Personality Frames) */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[var(--kq-text)]">
              Branded Outer Frame
            </p>
            <span className="text-[11px] font-semibold text-[var(--kq-muted)]">
              {(BRANDED_3D_FRAMES.find((f) => f.id === (recipe.frameId || 'lime_ring')) ?? BRANDED_3D_FRAMES[0]).persona}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {BRANDED_3D_FRAMES.map((frame) => {
              const selected = (recipe.frameId || 'lime_ring') === frame.id;
              return (
                <button
                  key={frame.id}
                  type="button"
                  onClick={() =>
                    setRecipe((prev) => ({
                      ...prev,
                      frameId: frame.id,
                    }))
                  }
                  aria-pressed={selected}
                  className={`p-2.5 rounded-xl border-2 flex items-center gap-2.5 text-left transition-all cursor-pointer ${
                    selected
                      ? 'bg-[var(--kq-surface)] shadow-sm scale-[1.02]'
                      : 'border-[var(--kq-border)] bg-[var(--kq-surface)]/70 hover:bg-[var(--kq-surface)]'
                  }`}
                  style={
                    selected
                      ? { borderColor: frame.accentColor, boxShadow: frame.shadow }
                      : undefined
                  }
                >
                  <span
                    className="relative w-8 h-8 rounded-full p-[3px] shrink-0 flex items-center justify-center"
                    style={{
                      background: frame.outerGradient,
                      boxShadow: `0 2px 8px rgba(15,23,42,0.18), inset 0 1px 1.5px rgba(255,255,255,0.5)`,
                    }}
                  >
                    <span
                      className="w-full h-full rounded-full bg-[var(--kq-surface)] flex items-center justify-center"
                      style={{ boxShadow: `inset 0 0 0 1px ${frame.innerRim}` }}
                    >
                      {selected && (
                        <Check
                          className="w-3 h-3 stroke-[3]"
                          style={{ color: frame.accentColor }}
                        />
                      )}
                    </span>
                  </span>
                  <div className="min-w-0 leading-tight">
                    <p className="text-[11px] font-bold text-[var(--kq-text)] truncate">
                      {frame.label}
                    </p>
                    <p className="text-[10px] font-semibold text-[var(--kq-muted)] truncate">
                      {frame.persona}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>



        <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--kq-border)]">
          <button
            onClick={randomize}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-text)] flex items-center gap-1.5 hover:bg-[var(--kq-surface-tint)]"
          >
            <Shuffle className="w-4 h-4" /> Random
          </button>
          <button
            onClick={() => onSave(recipe)}
            className="min-h-[44px] px-6 py-2 rounded-xl bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white border-b-[3px] border-[#5223C9] active:translate-y-[1px] active:border-b text-sm font-bold flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4 text-violet-300" /> Save Avatar
          </button>
        </div>
      </div>
    </div>
  );
};
