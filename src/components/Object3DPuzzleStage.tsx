import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Box, Eye, RotateCcw } from 'lucide-react';
import { QuestionItem } from '../types/knowiq';
import {
  Block3DCell,
  RealWorldObjectId,
  buildBlockStructureGroup,
  buildRealWorldObject,
} from '../three/realWorldObjects';
import {
  StudioController,
  createWoodBumpTexture,
  createWoodTexture,
  disposeObject3D,
  isWebGlAvailable,
  mountStudioScene,
} from '../three/studioEngine';

const BlueprintMiniGrid: React.FC<{
  gridSize: number;
  cells: { x: number; z: number; colorHex: string; height: number }[];
}> = ({ gridSize, cells }) => {
  const cellMap = new Map(cells.map((c) => [`${c.x},${c.z}`, c]));
  return (
    <div
      className="grid gap-1 mx-auto w-[76px] h-[76px] p-1.5 rounded-xl bg-[#1E1638] border border-white/10"
      style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: gridSize * gridSize }, (_, i) => {
        const x = i % gridSize;
        const z = Math.floor(i / gridSize);
        const cell = cellMap.get(`${x},${z}`);
        return (
          <div
            key={i}
            className="rounded-sm flex items-center justify-center text-[11px] font-bold tabular-nums"
            style={{
              backgroundColor: cell ? cell.colorHex : 'rgba(255,255,255,0.06)',
              color: cell ? '#111318' : 'transparent',
            }}
          >
            {cell ? cell.height : ''}
          </div>
        );
      })}
    </div>
  );
};

export const Object3DPuzzleStage: React.FC<{
  question: QuestionItem;
  selectedIndex: number | null;
  onSelect: (index: number) => void;
  disabled: boolean;
}> = ({ question, selectedIndex, onSelect, disabled }) => {
  const payload =
    question.visualPayload?.kind === 'Object3DChallenge' ? question.visualPayload : null;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const studioRef = useRef<StudioController | null>(null);
  const contentGroupRef = useRef<THREE.Group | null>(null);
  const [webglFailed, setWebglFailed] = useState<boolean>(() => !isWebGlAvailable());
  const [cameraView, setCameraView] = useState<'angle' | 'top' | 'side'>('angle');

  // Memory shelf flash state
  const isMemoryShelf = payload?.mode === 'memory_shelf';
  const [shelfPhase, setShelfPhase] = useState<'memorize' | 'recall'>('memorize');
  const [flashRemainingPct, setFlashRemainingPct] = useState(100);
  const [peeksLeft, setPeeksLeft] = useState(1);

  useEffect(() => {
    setCameraView('angle');
    setPeeksLeft(1);
    if (!isMemoryShelf) {
      setShelfPhase('recall');
      return;
    }
    setShelfPhase('memorize');
    setFlashRemainingPct(100);
    const duration = payload?.flashMillis ?? 4500;
    const started = Date.now();
    const interval = window.setInterval(() => {
      const elapsed = Date.now() - started;
      const pct = Math.max(0, Math.round(((duration - elapsed) / duration) * 100));
      setFlashRemainingPct(pct);
      if (elapsed >= duration) {
        window.clearInterval(interval);
        setShelfPhase('recall');
      }
    }, 60);
    return () => window.clearInterval(interval);
  }, [question.id, isMemoryShelf, payload?.flashMillis]);

  const handlePeekShelf = () => {
    if (!isMemoryShelf || peeksLeft <= 0 || disabled) return;
    setPeeksLeft((p) => p - 1);
    setShelfPhase('memorize');
    setFlashRemainingPct(100);
    const duration = 2600;
    const started = Date.now();
    const interval = window.setInterval(() => {
      const elapsed = Date.now() - started;
      const pct = Math.max(0, Math.round(((duration - elapsed) / duration) * 100));
      setFlashRemainingPct(pct);
      if (elapsed >= duration) {
        window.clearInterval(interval);
        setShelfPhase('recall');
      }
    }, 60);
  };

  // Mount WebGL studio once per component lifecycle
  useEffect(() => {
    if (webglFailed || !mountRef.current) return;
    try {
      const studio = mountStudioScene(
        mountRef.current,
        {
          backgroundHex: 0x1b1433,
          cameraPos: [4.2, 3.1, 4.4],
          targetPos: [0, 0.75, 0],
          minDistance: 2.8,
          maxDistance: 8.5,
          enableZoom: false,
          autoRotate: false,
          shadowRadius: 5.5,
        },
        () => setWebglFailed(true)
      );
      studioRef.current = studio;
      return () => {
        studio.dispose();
        studioRef.current = null;
      };
    } catch {
      setWebglFailed(true);
      return undefined;
    }
  }, [webglFailed]);

  // Populate / update the 3D scene whenever the question or shelf phase changes
  useEffect(() => {
    const studio = studioRef.current;
    if (!studio || !payload) return;

    if (contentGroupRef.current) {
      studio.scene.remove(contentGroupRef.current);
      disposeObject3D(contentGroupRef.current);
      contentGroupRef.current = null;
    }

    const holder = new THREE.Group();

    if ((payload.mode === 'block_count' || payload.mode === 'top_view') && payload.blocks) {
      const blocks = payload.blocks as Block3DCell[];
      const sculpture = buildBlockStructureGroup(blocks, studio.isSoftwareGl, studio.maxAnisotropy);
      holder.add(sculpture);
      studio.setCameraPreset([4.2, 3.3, 4.3], [0, 0.85, 0]);
      studio.controls.maxPolarAngle = Math.PI * 0.48;
      studio.controls.minPolarAngle = payload.mode === 'top_view' ? 0.55 : 0.14;
    } else if (payload.mode === 'memory_shelf' && payload.shelfObjectIds) {
      const ids = payload.shelfObjectIds as RealWorldObjectId[];
      const woodTex = createWoodTexture('#8a5a32', '#4a2a12', studio.maxAnisotropy);
      const woodBump = createWoodBumpTexture(studio.maxAnisotropy);
      const shelfMat = new THREE.MeshStandardMaterial({
        map: woodTex,
        bumpMap: woodBump,
        bumpScale: 0.018,
        roughness: 0.54,
        metalness: 0.06,
      });
      const brassTrimMat = new THREE.MeshStandardMaterial({
        color: 0xe2b652,
        roughness: 0.25,
        metalness: 0.88,
      });

      const shelfWidth = Math.max(5.6, ids.length * 1.48);
      const board = new THREE.Mesh(new THREE.BoxGeometry(shelfWidth, 0.18, 1.55), shelfMat);
      board.position.y = -0.09;
      board.receiveShadow = !studio.isSoftwareGl;
      holder.add(board);

      const frontTrim = new THREE.Mesh(
        new THREE.BoxGeometry(shelfWidth + 0.04, 0.04, 0.05),
        brassTrimMat
      );
      frontTrim.position.set(0, 0.0, 0.77);
      holder.add(frontTrim);

      const spacing = 1.38;
      const startX = -((ids.length - 1) * spacing) / 2;

      ids.forEach((objId, idx) => {
        const shouldHide =
          shelfPhase === 'recall' && !disabled && objId === payload.missingObjectId;
        if (shouldHide) {
          // Subtle recessed spot indicator where the missing object once rested
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.24, 0.32, 24),
            new THREE.MeshBasicMaterial({
              color: 0xcef818,
              transparent: true,
              opacity: 0.35,
              side: THREE.DoubleSide,
            })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(startX + idx * spacing, 0.015, 0);
          holder.add(ring);
          return;
        }
        const obj = buildRealWorldObject(objId, studio.isSoftwareGl, studio.maxAnisotropy);
        obj.position.set(startX + idx * spacing, 0.01, 0);
        obj.scale.setScalar(0.82);
        // Gently orient items slightly toward viewer
        obj.rotation.y = (idx - (ids.length - 1) / 2) * -0.14;
        holder.add(obj);
      });

      studio.setCameraPreset([0, 2.3, 6.2], [0, 0.55, 0]);
      studio.controls.minPolarAngle = 0.5;
      studio.controls.maxPolarAngle = Math.PI * 0.46;
    }

    contentGroupRef.current = holder;
    studio.scene.add(holder);
    studio.requestRender();
  }, [payload, shelfPhase, disabled]);

  const applyCameraPreset = (preset: 'angle' | 'top' | 'side') => {
    setCameraView(preset);
    const studio = studioRef.current;
    if (!studio || !payload) return;
    if (payload.mode === 'memory_shelf') {
      if (preset === 'angle') studio.setCameraPreset([0, 2.3, 6.2], [0, 0.55, 0]);
      else if (preset === 'top') studio.setCameraPreset([0, 5.2, 2.4], [0, 0.4, 0]);
      else studio.setCameraPreset([3.8, 2.1, 5.2], [0, 0.55, 0]);
      return;
    }
    if (preset === 'angle') {
      studio.setCameraPreset([4.2, 3.3, 4.3], [0, 0.85, 0]);
    } else if (preset === 'top') {
      // For top_view quiz, keep an angled elevated peek so we don't spoil the exact orthographic answer while still helping inspect
      const y = payload.mode === 'top_view' ? 4.4 : 6.1;
      const z = payload.mode === 'top_view' ? 3.2 : 0.65;
      studio.setCameraPreset([0.2, y, z], [0, 0.7, 0]);
    } else {
      studio.setCameraPreset([5.2, 1.55, 0.4], [0, 0.85, 0]);
    }
  };

  if (!payload) return null;

  return (
    <div className="space-y-4">
      {/* Interactive Real-World 3D Viewport */}
      <div className="kq-studio-frame relative rounded-2xl overflow-hidden border border-[var(--kq-border)] bg-[#1B1433]">
        {webglFailed ? (
          <div className="h-56 flex flex-col items-center justify-center p-5 text-center text-white/80 space-y-2">
            <Box className="w-8 h-8 text-violet-300" />
            <p className="text-xs font-bold">Interactive preview unavailable on this device.</p>
            <p className="text-[11px] text-white/80">Select an answer below to continue.</p>
          </div>
        ) : (
          <div
            ref={mountRef}
            className="w-full h-56 sm:h-64 cursor-grab active:cursor-grabbing select-none"
            aria-label="Interactive real-world object viewer — drag to rotate"
          />
        )}

        {/* Minimal top-left hint (no backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-[#140E29]/85 border border-white/12 text-[11px] font-bold text-white/90">
          {isMemoryShelf
            ? shelfPhase === 'memorize'
              ? 'Memorize objects on shelf…'
              : '1 object vanished — spot it!'
            : 'Drag to rotate'}
        </div>

        {/* Memory shelf countdown bar */}
        {isMemoryShelf && shelfPhase === 'memorize' && (
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-white/15">
            <div
              className="h-full bg-[#6D3DF5] transition-all duration-75"
              style={{ width: `${flashRemainingPct}%` }}
            />
          </div>
        )}

        {/* Compact Bottom Control Bar (solid dark backing, zero backdrop-filter) */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#140E29] border-t border-white/10">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'angle', label: 'Angle' },
                { id: 'top', label: payload.mode === 'top_view' ? 'High Angle' : 'Top View' },
                { id: 'side', label: 'Side' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => applyCameraPreset(btn.id)}
                aria-pressed={cameraView === btn.id}
                className={`min-h-[44px] px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  cameraView === btn.id
                    ? 'bg-[#6D3DF5] text-white'
                    : 'bg-white/10 text-white/80 hover:bg-white/15'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {isMemoryShelf && shelfPhase === 'recall' && !disabled && (
              <button
                type="button"
                disabled={peeksLeft <= 0}
                onClick={handlePeekShelf}
                className="min-h-[44px] px-2.5 rounded-lg bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white border-b-[3px] border-[#5223C9] active:translate-y-[1px] active:border-b disabled:opacity-40 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" /> Peek ({peeksLeft})
              </button>
            )}
            <button
              type="button"
              onClick={() => applyCameraPreset('angle')}
              className="min-h-[44px] min-w-[44px] rounded-lg bg-white/10 text-white/80 hover:bg-white/15 flex items-center justify-center cursor-pointer"
              aria-label="Reset camera view"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Answer Choices */}
      {payload.mode === 'top_view' && payload.topViewOptions ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {payload.topViewOptions.map((viewOpt, idx) => {
            const active = selectedIndex === idx;
            const isCorrectOpt = disabled && idx === question.correctIndex;
            const isWrongSelected = disabled && active && idx !== question.correctIndex;
            return (
              <button
                key={idx}
                type="button"
                disabled={disabled}
                onClick={() => onSelect(idx)}
                className={`p-2.5 rounded-2xl border-2 space-y-2 transition-all cursor-pointer ${
                  isCorrectOpt
                    ? 'border-emerald-500 bg-emerald-500/12'
                    : isWrongSelected
                      ? 'border-rose-500 bg-rose-500/12'
                      : active
                        ? 'border-[#6D3DF5] bg-[#6D3DF5]/12'
                        : 'border-[var(--kq-border)] bg-[var(--kq-bg)] hover:border-[#6D3DF5]/50'
                }`}
              >
                <BlueprintMiniGrid gridSize={viewOpt.gridSize} cells={viewOpt.cells} />
                <p className="text-xs font-bold text-center text-[var(--kq-text)]">
                  {question.options[idx]}
                </p>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          {question.options.map((opt, idx) => {
            const active = selectedIndex === idx;
            const lockedMemorize = isMemoryShelf && shelfPhase === 'memorize' && !disabled;
            const isCorrectOpt = disabled && idx === question.correctIndex;
            const isWrongSelected = disabled && active && idx !== question.correctIndex;
            return (
              <button
                key={idx}
                type="button"
                disabled={disabled || lockedMemorize}
                onClick={() => onSelect(idx)}
                className={`min-h-[52px] px-3.5 py-2.5 rounded-2xl border-2 text-left font-bold text-sm transition-all cursor-pointer disabled:cursor-default ${
                  isCorrectOpt
                    ? 'border-emerald-500 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : isWrongSelected
                      ? 'border-rose-500 bg-rose-500/12 text-rose-700 dark:text-rose-300'
                      : active
                        ? 'border-[#6D3DF5] bg-[#6D3DF5]/12 text-[#6D3DF5] dark:text-violet-300'
                        : 'border-[var(--kq-border)] bg-[var(--kq-bg)] text-[var(--kq-text)] hover:border-[#6D3DF5]/50 disabled:opacity-50'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
