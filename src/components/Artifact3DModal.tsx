import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Pause, Play, RotateCcw, Sparkles, X } from 'lucide-react';
import { WORLD_ARTIFACTS, WorldArtifactSpec, buildWorldArtifactGroup } from '../three/realWorldObjects';
import { StudioController, isWebGlAvailable, mountStudioScene } from '../three/studioEngine';

export const Artifact3DModal: React.FC<{
  artifact: WorldArtifactSpec;
  onClose: () => void;
}> = ({ artifact, onClose }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const studioRef = useRef<StudioController | null>(null);
  const [webglFailed, setWebglFailed] = useState<boolean>(() => !isWebGlAvailable());
  const [sceneReady, setSceneReady] = useState(false);
  const [lightPreset, setLightPreset] = useState<'studio' | 'warm' | 'cosmic'>('studio');
  const [autoSpin, setAutoSpin] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'h' || e.key === 'H') setDockCollapsed((c) => !c);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (webglFailed || !mountRef.current) return;
    try {
      const studio = mountStudioScene(
        mountRef.current,
        {
          backgroundHex: 0x16102b,
          cameraPos: [2.8, 2.2, 3.4],
          targetPos: [0, 0.95, 0],
          minDistance: 2.1,
          maxDistance: 6.2,
          enableZoom: true,
          autoRotate: true,
          autoRotateSpeed: 1.8,
          shadowRadius: 3.4,
        },
        () => setWebglFailed(true)
      );
      const meshGroup = buildWorldArtifactGroup(
        artifact.worldNumber,
        studio.isSoftwareGl,
        studio.maxAnisotropy
      );
      studio.scene.add(meshGroup);
      studio.requestRender();
      studioRef.current = studio;
      const rafId = window.requestAnimationFrame(() => setSceneReady(true));

      return () => {
        window.cancelAnimationFrame(rafId);
        studio.dispose();
        studioRef.current = null;
      };
    } catch {
      setWebglFailed(true);
      return undefined;
    }
  }, [artifact.worldNumber, webglFailed]);

  const handleLight = (preset: 'studio' | 'warm' | 'cosmic') => {
    setLightPreset(preset);
    studioRef.current?.setLightPreset(preset);
  };

  const handleToggleSpin = () => {
    const next = !autoSpin;
    setAutoSpin(next);
    studioRef.current?.setAutoRotate(next);
  };

  const handleReset = () => {
    studioRef.current?.setCameraPreset([2.8, 2.2, 3.4], [0, 0.95, 0]);
  };

  return (
    <div
      className="kq-modal-backdrop fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`${artifact.name} Artifact Inspector`}
    >
      <div className="kq-modal-panel relative w-full max-w-2xl h-[80dvh] max-h-[640px] rounded-2xl overflow-hidden bg-[#16102B] border border-white/15 shadow-2xl flex flex-col">
        {/* Minimal Top Header */}
        <div className="relative z-10 flex items-center justify-between gap-3 px-4 py-3 bg-[#120C24] border-b border-white/10">
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-violet-300 truncate">
              {artifact.eraTag}
            </p>
            <h3 className="text-base sm:text-lg font-display font-bold text-white truncate">
              {artifact.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            aria-label="Close Artifact Inspector"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 100% Unobstructed Central 3D Viewport */}
        <div className="relative flex-1 min-h-0">
          {webglFailed ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-white/80 space-y-2">
              <Sparkles className="w-10 h-10 text-violet-300" />
              <p className="text-sm font-bold">{artifact.name}</p>
              <p className="text-xs text-white/60 max-w-xs">{artifact.description}</p>
            </div>
          ) : (
            <>
              <div
                ref={mountRef}
                className={`w-full h-full cursor-grab active:cursor-grabbing select-none transition-opacity duration-500 ${
                  sceneReady ? 'opacity-100' : 'opacity-0'
                }`}
              />
              {!sceneReady && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#16102B]"
                >
                  <div className="relative w-16 h-16 flex items-center justify-center">
                    <span className="kq-orbit-cw absolute inset-0 rounded-full border border-dashed border-violet-300/45" />
                    <span className="kq-orbit-ccw absolute inset-2 rounded-full border-2 border-violet-400/75 border-t-transparent" />
                    <Sparkles className="w-5 h-5 text-violet-300 animate-kq-float" />
                  </div>
                </div>
              )}
            </>
          )}

          {/* Collapsible Bottom Control Dock (solid dark surface, zero backdrop-blur over WebGL) */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(94%,520px)] flex flex-col items-center z-10 pointer-events-none">
            <button
              type="button"
              onClick={() => setDockCollapsed((c) => !c)}
              className="pointer-events-auto mb-1.5 px-3 py-1 rounded-t-xl rounded-b-lg bg-[#120C24]/95 border border-white/15 text-[11px] font-bold text-white/85 inline-flex items-center gap-1 cursor-pointer"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" /> Show Controls
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" /> Hide Controls
                </>
              )}
            </button>

            {!dockCollapsed && (
              <div className="pointer-events-auto w-full rounded-2xl bg-[#120C24]/95 border border-white/15 px-3.5 py-3 space-y-2.5 shadow-xl">
                <p className="text-xs text-white/80 text-center leading-snug">
                  {artifact.description}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: 'studio', label: 'Studio' },
                        { id: 'warm', label: 'Warm Gold' },
                        { id: 'cosmic', label: 'Cosmic' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleLight(m.id)}
                        className={`min-h-[34px] px-2.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                          lightPreset === m.id
                            ? 'bg-[#6D3DF5] text-white'
                            : 'bg-white/10 text-white/80 hover:bg-white/15'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleToggleSpin}
                      className="min-h-[34px] px-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      {autoSpin ? (
                        <>
                          <Pause className="w-3.5 h-3.5" /> Pause
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" /> Spin
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="min-h-[34px] min-w-[34px] rounded-xl bg-white/10 hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
                      aria-label="Reset view"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export { WORLD_ARTIFACTS };
