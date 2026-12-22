import { AppLanguage, QuestionItem } from '../types/knowiq';
import { REAL_WORLD_OBJECTS, RealWorldObjectId } from '../three/realWorldCatalog';
import { SeededRng } from './seededRng';

type BlockMat = 'oak' | 'walnut' | 'terracotta' | 'slate' | 'brass';

interface BlockSpec {
  x: number;
  y: number;
  z: number;
  material: BlockMat;
}

const MAT_COLORS: Record<BlockMat, string> = {
  oak: '#D6A468',
  walnut: '#6B442A',
  terracotta: '#D9633E',
  slate: '#3B4861',
  brass: '#E6BE5C',
};

function buildGravitySupportedBlocks(
  rng: SeededRng,
  difficulty: number
): BlockSpec[] {
  const cols: [number, number][] = [];
  for (let x = 0; x < 3; x++) {
    for (let z = 0; z < 3; z++) {
      cols.push([x, z]);
    }
  }
  const activeColCount = difficulty <= 1 ? 4 : difficulty <= 3 ? 5 : 6;
  const maxHeight = difficulty <= 1 ? 2 : difficulty <= 3 ? 3 : 3;

  // Always pick connected columns starting from center (1,1) so the sculpture feels architectural
  const chosen: [number, number][] = [[1, 1]];
  const candidates = cols.filter(([x, z]) => !(x === 1 && z === 1));
  const shuffled = rng.shuffled(candidates);

  while (chosen.length < activeColCount && shuffled.length > 0) {
    const idx = shuffled.findIndex(([cx, cz]) =>
      chosen.some(([ex, ez]) => Math.abs(cx - ex) + Math.abs(cz - ez) === 1)
    );
    if (idx >= 0) {
      chosen.push(shuffled.splice(idx, 1)[0]);
    } else {
      chosen.push(shuffled.shift()!);
    }
  }

  const palette: BlockMat[] = ['oak', 'walnut', 'terracotta', 'slate', 'brass'];
  const blocks: BlockSpec[] = [];
  for (let i = 0; i < chosen.length; i++) {
    const [x, z] = chosen[i];
    const h = i === 0 ? Math.min(maxHeight, 2 + (difficulty >= 2 ? 1 : 0)) : rng.nextIntRange(1, maxHeight);
    for (let y = 0; y < h; y++) {
      const material: BlockMat =
        y === h - 1 && h === maxHeight
          ? 'brass'
          : y === 0
            ? i % 2 === 0
              ? 'oak'
              : 'walnut'
            : palette[(i + y) % 4];
      blocks.push({ x, y, z, material });
    }
  }
  return blocks;
}

/**
 * 1. Interactive 3D Hardwood Block Architecture Counter
 * Users spin the real-world 3D wooden block model 360° to count hidden blocks.
 */
export function generate3DBlockCount(
  seed: number,
  difficulty: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const rng = new SeededRng(seed);
  const blocks = buildGravitySupportedBlocks(rng, difficulty);
  const total = blocks.length;

  const distractors = new Set<number>();
  const offsets = rng.shuffled([-3, -2, -1, 1, 2, 3, 4]);
  for (const off of offsets) {
    const candidate = total + off;
    if (candidate >= 3 && candidate !== total) {
      distractors.add(candidate);
    }
    if (distractors.size >= 3) break;
  }

  const numericOptions = rng.shuffled([total, ...Array.from(distractors)]);
  const correctIndex = numericOptions.indexOf(total);

  return {
    id: `obj3d_count_${seed}`,
    area: 'visual_spatial',
    scenarioCategory: 'observation',
    ageModes: ['explorer', 'teen', 'adult', 'classic', 'comfort'],
    difficultyLevel: difficulty,
    itemRating: 860 + difficulty * 85,
    language,
    type: 'OBJECT_3D_CHALLENGE',
    gameName: 'Cube Builder',
    stem: 'Spin the sculpture. How many solid blocks build it?',
    options: numericOptions.map((n) => `${n} blocks`),
    correctIndex,
    explanationSteps: [
      `Count column by column from the base up, including hidden back blocks.`,
      `Total count: ${total} hardwood blocks.`,
    ],
    hints: [
      'Drag to spin behind the tallest column.',
      'Tap Top View to spot every footprint column.',
    ],
    generatorName: 'object3d_block_count',
    generatorSeed: seed,
    variantGroup: `vg_obj3d_count_${difficulty}`,
    visualPayload: {
      kind: 'Object3DChallenge',
      mode: 'block_count',
      blocks,
    },
    choiceReason: 'Spatial rotation and hidden-volume mental counting',
  };
}

function extractTopViewCells(blocks: BlockSpec[]) {
  const topMap = new Map<string, { x: number; z: number; colorHex: string; height: number }>();
  for (const b of blocks) {
    const key = `${b.x},${b.z}`;
    const prev = topMap.get(key);
    if (!prev || b.y + 1 > prev.height) {
      topMap.set(key, {
        x: b.x,
        z: b.z,
        colorHex: MAT_COLORS[b.material],
        height: b.y + 1,
      });
    }
  }
  return Array.from(topMap.values());
}

function mutateFootprint(
  cells: { x: number; z: number; colorHex: string; height: number }[],
  variantIdx: number
): { x: number; z: number; colorHex: string; height: number }[] {
  if (variantIdx === 0) {
    // Mirror horizontally (classic spatial distractor)
    return cells.map((c) => ({ ...c, x: 2 - c.x }));
  }
  if (variantIdx === 1) {
    // Rotate 90 degrees clockwise
    return cells.map((c) => ({ ...c, x: 2 - c.z, z: c.x }));
  }
  // Shift or swap one empty cell
  const occupied = new Set(cells.map((c) => `${c.x},${c.z}`));
  const cloned = cells.map((c) => ({ ...c }));
  for (let x = 0; x < 3; x++) {
    for (let z = 0; z < 3; z++) {
      if (!occupied.has(`${x},${z}`)) {
        if (cloned.length > 1) {
          cloned[cloned.length - 1] = {
            ...cloned[cloned.length - 1],
            x,
            z,
          };
          return cloned;
        }
      }
    }
  }
  return cloned.map((c) => ({ ...c, z: 2 - c.z }));
}

function footprintSignature(cells: { x: number; z: number; colorHex: string }[]): string {
  return [...cells]
    .sort((a, b) => a.x - b.x || a.z - b.z)
    .map((c) => `${c.x}:${c.z}:${c.colorHex}`)
    .join('|');
}

/**
 * 2. Interactive 3D Architectural Perspective ("Top-Down Blueprint")
 * Inspect a real-world 3D block sculpture and pick its exact top-down blueprint.
 */
export function generate3DTopView(
  seed: number,
  difficulty: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const rng = new SeededRng(seed);
  // Ensure asymmetric footprint so mirrored/rotated distractors are genuinely distinct
  let blocks = buildGravitySupportedBlocks(rng, Math.max(2, difficulty));
  const trueCells = extractTopViewCells(blocks);
  const trueSig = footprintSignature(trueCells);

  const optionCellsList: { x: number; z: number; colorHex: string; height: number }[][] = [
    trueCells,
  ];
  const seenSigs = new Set<string>([trueSig]);

  for (let v = 0; v < 6 && optionCellsList.length < 4; v++) {
    const mutated =
      v < 3
        ? mutateFootprint(trueCells, v)
        : trueCells.map((c, idx) =>
            idx === 0
              ? { ...c, x: (c.x + v) % 3, z: (c.z + 1) % 3 }
              : { ...c }
          );
    // Deduplicate overlapping coordinates inside mutated option
    const dedup = new Map<string, { x: number; z: number; colorHex: string; height: number }>();
    for (const m of mutated) dedup.set(`${m.x},${m.z}`, m);
    const cleaned = Array.from(dedup.values());
    const sig = footprintSignature(cleaned);
    if (!seenSigs.has(sig) && cleaned.length >= 2) {
      seenSigs.add(sig);
      optionCellsList.push(cleaned);
    }
  }

  // Fallback unique distractor if symmetric
  while (optionCellsList.length < 4) {
    const fallback = trueCells.slice(0, Math.max(2, trueCells.length - 1));
    optionCellsList.push(fallback);
  }

  const order = rng.shuffled([0, 1, 2, 3]);
  const shuffledViews = order.map((idx) => ({
    gridSize: 3,
    cells: optionCellsList[idx],
  }));
  const correctIndex = order.indexOf(0);
  const labels = ['Blueprint A', 'Blueprint B', 'Blueprint C', 'Blueprint D'];

  return {
    id: `obj3d_topview_${seed}`,
    area: 'visual_spatial',
    scenarioCategory: 'problem_solving',
    ageModes: ['explorer', 'teen', 'adult', 'classic', 'comfort'],
    difficultyLevel: difficulty,
    itemRating: 890 + difficulty * 90,
    language,
    type: 'OBJECT_3D_CHALLENGE',
    gameName: 'Shadow Detective',
    stem: 'Which top-down blueprint matches this sculpture?',
    options: labels,
    correctIndex,
    explanationSteps: [
      'Align the front edge toward the bottom of the blueprint.',
      `Matching each colored top cap reveals ${labels[correctIndex]}.`,
    ],
    hints: [
      'Track where the brass cap sits relative to oak and walnut blocks.',
      'Rotate slightly left and right to see which side juts out.',
    ],
    generatorName: 'object3d_top_view',
    generatorSeed: seed,
    variantGroup: `vg_obj3d_topview_${difficulty}`,
    visualPayload: {
      kind: 'Object3DChallenge',
      mode: 'top_view',
      blocks,
      topViewOptions: shuffledViews,
    },
    choiceReason: 'Orthographic perspective projection and spatial mapping',
  };
}

/**
 * 3. Interactive 3D Real-World Memory Shelf
 * Memorize authentic real-world 3D items (Brass Compass, Coffee Mug, Vintage Key, Desk Lamp, etc.)
 * on a wooden study shelf, then spot which real-world 3D object disappeared!
 */
export function generate3DMemoryShelf(
  seed: number,
  difficulty: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const rng = new SeededRng(seed);
  const itemCount = difficulty <= 1 ? 4 : 5;
  const picked = rng.shuffled([...REAL_WORLD_OBJECTS]).slice(0, itemCount);
  const missingIndex = rng.nextIntRange(0, picked.length - 1);
  const missingObj = picked[missingIndex];

  // Build 4 answer options: missing object + 3 other objects (mix of shelf items & distractors)
  const otherPicked = picked.filter((o) => o.id !== missingObj.id);
  const decoyPool = rng.shuffled(otherPicked).slice(0, 3);
  const optionObjects = rng.shuffled([missingObj, ...decoyPool]);
  const correctIndex = optionObjects.findIndex((o) => o.id === missingObj.id);
  const flashMillis = difficulty <= 1 ? 5200 : difficulty <= 3 ? 4200 : 3500;

  return {
    id: `obj3d_shelf_${seed}`,
    area: 'short_term',
    scenarioCategory: 'observation',
    ageModes: ['little', 'explorer', 'teen', 'adult', 'classic', 'comfort'],
    difficultyLevel: difficulty,
    itemRating: 850 + difficulty * 85,
    language,
    type: 'OBJECT_3D_CHALLENGE',
    gameName: 'Remember the Objects',
    stem: 'Memorize the desk objects. Which one vanished?',
    options: optionObjects.map((o) => o.name),
    correctIndex,
    explanationSteps: [
      `Shelf held: ${picked.map((p) => p.shortLabel).join(', ')}.`,
      `Removed: ${missingObj.name} (${missingObj.materialNote}).`,
    ],
    hints: [
      'Scan the shelf left-to-right before the flash ends.',
      'Check the glowing ring where the missing item sat.',
    ],
    generatorName: 'object3d_memory_shelf',
    generatorSeed: seed,
    variantGroup: `vg_obj3d_shelf_${difficulty}`,
    visualPayload: {
      kind: 'Object3DChallenge',
      mode: 'memory_shelf',
      shelfObjectIds: picked.map((p) => p.id as RealWorldObjectId),
      missingObjectId: missingObj.id,
      flashMillis,
    },
    choiceReason: 'Real-world object spatial working-memory recall',
  };
}

/**
 * Builds a complete 5-puzzle Real-World 3D Mind Lab session mixing all 3 interactive 3D modes.
 */
export function build3DMindLabQuestions(
  seed: number,
  baseDifficulty = 2,
  language: AppLanguage = 'en'
): QuestionItem[] {
  const d1 = Math.max(1, baseDifficulty - 1);
  const d2 = Math.max(1, Math.min(5, baseDifficulty));
  const d3 = Math.max(2, Math.min(5, baseDifficulty + 1));

  return [
    generate3DBlockCount(seed + 11, d1, language),
    generate3DMemoryShelf(seed + 29, d2, language),
    generate3DTopView(seed + 47, d2, language),
    generate3DBlockCount(seed + 71, d3, language),
    generate3DMemoryShelf(seed + 97, d3, language),
  ];
}
