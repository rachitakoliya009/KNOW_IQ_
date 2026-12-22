export type RealWorldObjectId =
  | 'coffee_mug'
  | 'brass_compass'
  | 'vintage_key'
  | 'desk_lamp'
  | 'pocket_watch'
  | 'chess_crown'
  | 'hourglass'
  | 'crystal_globe';

export interface RealWorldObjectMeta {
  id: RealWorldObjectId;
  name: string;
  shortLabel: string;
  materialNote: string;
}

export const REAL_WORLD_OBJECTS: RealWorldObjectMeta[] = [
  { id: 'coffee_mug', name: 'Ceramic Coffee Mug', shortLabel: 'Coffee Mug', materialNote: 'Glazed terracotta & espresso' },
  { id: 'brass_compass', name: 'Brass Compass', shortLabel: 'Brass Compass', materialNote: 'Machined brass & sapphire glass' },
  { id: 'vintage_key', name: 'Antique Brass Key', shortLabel: 'Brass Key', materialNote: 'Cast antique bronze' },
  { id: 'desk_lamp', name: 'Studio Desk Lamp', shortLabel: 'Desk Lamp', materialNote: 'Slate base & warm brass shade' },
  { id: 'pocket_watch', name: 'Silver Pocket Watch', shortLabel: 'Pocket Watch', materialNote: 'Brushed steel & ivory dial' },
  { id: 'chess_crown', name: 'Walnut Chess King', shortLabel: 'Chess King', materialNote: 'Turned walnut & gold finial' },
  { id: 'hourglass', name: 'Brass Hourglass', shortLabel: 'Hourglass', materialNote: 'Oak frame & golden sand' },
  { id: 'crystal_globe', name: 'Meridian Desk Globe', shortLabel: 'Desk Globe', materialNote: 'Bronze arc & cobalt sphere' },
];

export interface Block3DCell {
  x: number;
  y: number;
  z: number;
  material: 'oak' | 'walnut' | 'terracotta' | 'slate' | 'brass';
}

export interface WorldArtifactSpec {
  worldNumber: number;
  worldId: string;
  name: string;
  eraTag: string;
  description: string;
  accentHex: string;
}

export const WORLD_ARTIFACTS: WorldArtifactSpec[] = [
  {
    worldNumber: 1,
    worldId: 'C01',
    name: 'Scholar Brass Globe',
    eraTag: 'World 1 · Bright Schoolhouse',
    description: 'Brushed bronze meridian globe with inlaid continents.',
    accentHex: '#F59E0B',
  },
  {
    worldNumber: 2,
    worldId: 'C02',
    name: 'Emerald Relic Compass',
    eraTag: 'World 2 · Emerald Jungle',
    description: 'Explorer brass compass with glowing emerald needle.',
    accentHex: '#12B886',
  },
  {
    worldNumber: 3,
    worldId: 'C03',
    name: 'Vitality Crystal Vial',
    eraTag: 'World 3 · Care Hospital',
    description: 'Optical glass vial cradling a luminous pulse core.',
    accentHex: '#E11D48',
  },
  {
    worldNumber: 4,
    worldId: 'C04',
    name: 'Sunstone Stepped Pyramid',
    eraTag: 'World 4 · Ancient Era Citadel',
    description: 'Stepped sandstone monument topped with a golden apex.',
    accentHex: '#D97706',
  },
  {
    worldNumber: 5,
    worldId: 'C05',
    name: 'Synapse DNA Helix',
    eraTag: 'World 5 · Anatomy & Life Lab',
    description: 'Twin luminous helices linked by brushed brass rungs.',
    accentHex: '#DB2777',
  },
  {
    worldNumber: 6,
    worldId: 'C06',
    name: 'Optical Refraction Prism',
    eraTag: 'World 6 · Pulse Science Lab',
    description: 'Crystal refraction prism mounted on a brass tripod.',
    accentHex: '#0891B2',
  },
  {
    worldNumber: 7,
    worldId: 'C07',
    name: 'Quantum Silicon Cube',
    eraTag: 'World 7 · Computer Lab',
    description: 'Titanium logic cube framing a glowing processor core.',
    accentHex: '#4F46E5',
  },
  {
    worldNumber: 8,
    worldId: 'C08',
    name: 'Obsidian Cipher Shield',
    eraTag: 'World 8 · Cyber Security Lab',
    description: 'Anodized vault crest guarded by twin encryption rings.',
    accentHex: '#10B981',
  },
  {
    worldNumber: 9,
    worldId: 'C09',
    name: 'Abyssal Diving Lantern',
    eraTag: 'World 9 · Deep Ocean Trench',
    description: 'Brass marine lantern enclosing a deep-sea pearl.',
    accentHex: '#0284C7',
  },
  {
    worldNumber: 10,
    worldId: 'C10',
    name: 'Marble Triumphal Arch',
    eraTag: 'World 10 · City Architecture',
    description: 'Carrara marble arch inlaid with a brushed gold keystone.',
    accentHex: '#6366F1',
  },
  {
    worldNumber: 11,
    worldId: 'C11',
    name: 'Helios Brass Astrolabe',
    eraTag: 'World 11 · Solar System Station',
    description: 'Triple-gimbal astrolabe orbiting a radiant solar core.',
    accentHex: '#EA580C',
  },
  {
    worldNumber: 12,
    worldId: 'C12',
    name: 'Starlight Polymath Crown',
    eraTag: 'World 12 · Cosmos & Universe',
    description: 'Six-spire sovereign crown studded with starlight gems.',
    accentHex: '#7C3AED',
  },
];
