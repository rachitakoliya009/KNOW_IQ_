import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

let cachedSoftwareGl: boolean | null = null;
let rectAreaInit = false;

/**
 * Detects software WebGL (SwiftShader / llvmpipe / WARP) from the GPU renderer string.
 * Cached so we only create & release a probe context once per session.
 */
export function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') {
    cachedSoftwareGl = true;
    return true;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    cachedSoftwareGl = true;
  }
  return cachedSoftwareGl;
}

export function isWebGlAvailable(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Photorealistic procedural hardwood grain CanvasTexture (sRGB color space)
 * with layered cathedral grain waves, natural pore striations, and warm satin depth.
 */
export function createWoodTexture(
  baseHex: string,
  grainHex: string,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    // Warm longitudinal wood planks & fiber tonal shifts
    for (let b = 0; b < 8; b++) {
      const y0 = b * 64;
      const g = ctx.createLinearGradient(0, y0, 0, y0 + 64);
      g.addColorStop(0, 'rgba(255,240,210,0.06)');
      g.addColorStop(0.5, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(24,10,4,0.08)');
      ctx.fillStyle = g;
      ctx.fillRect(0, y0, 512, 64);
    }

    // Organic cathedral wood ring waves & tight fiber lines
    for (let y = 0; y < 512; y += 1.5) {
      const wave =
        Math.sin(y * 0.036) * 14 +
        Math.cos(y * 0.015) * 9 +
        Math.sin(y * 0.11) * 2.4;
      ctx.strokeStyle = grainHex;
      ctx.globalAlpha = 0.09 + ((Math.floor(y) * 19) % 14) * 0.013;
      ctx.lineWidth = 0.8 + ((Math.floor(y) * 7) % 5) * 0.36;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(155, y + wave, 355, y - wave * 0.78, 512, y);
      ctx.stroke();
    }

    // Subtle micro-pores & medullary rays for macro realism
    ctx.fillStyle = grainHex;
    for (let i = 0; i < 420; i++) {
      const px = (i * 97) % 512;
      const py = (i * 173 + 29) % 512;
      const len = 6 + (i % 16);
      ctx.globalAlpha = 0.08 + (i % 5) * 0.025;
      ctx.fillRect(px, py, len, 1.1);
    }

    // Natural studio directional satin falloff
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, 'rgba(255,246,226,0.11)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(18,8,2,0.14)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(16, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-resolution linear bump/roughness relief texture for tactile wood & stone depth.
 */
export function createWoodBumpTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 2) {
      const lum = 98 + ((y * 23) % 58);
      ctx.strokeStyle = `rgb(${lum},${lum},${lum})`;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(
        170,
        y + Math.sin(y * 0.04) * 9,
        340,
        y - Math.cos(y * 0.03) * 7,
        512,
        y
      );
      ctx.stroke();
    }
    for (let i = 0; i < 360; i++) {
      const px = (i * 89) % 512;
      const py = (i * 151) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgb(64,64,64)' : 'rgb(154,154,154)';
      ctx.fillRect(px, py, 8 + (i % 10), 1.2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(16, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural travertine / Carrara marble texture with mineral clouding and crisp secondary veins.
 */
export function createMarbleTexture(
  baseHex = '#ede7dc',
  veinHex = '#b7aa97',
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle mineral mottling clouds
    for (let c = 0; c < 18; c++) {
      const cx = (c * 137) % 512;
      const cy = (c * 211) % 512;
      const r = 60 + (c % 5) * 34;
      const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      rg.addColorStop(0, veinHex);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.075;
      ctx.fillStyle = rg;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }

    // Primary & fine hairline mineral veins
    for (let i = 0; i < 32; i++) {
      const startY = (i * 23) % 512;
      ctx.strokeStyle = veinHex;
      ctx.globalAlpha = i % 3 === 0 ? 0.22 : 0.1 + (i % 4) * 0.035;
      ctx.lineWidth = i % 3 === 0 ? 1.8 : 0.7 + (i % 3) * 0.45;
      ctx.beginPath();
      ctx.moveTo(0, startY);
      ctx.bezierCurveTo(
        130,
        startY + Math.sin(i * 1.4) * 48,
        340,
        startY - Math.cos(i * 0.9) * 44,
        512,
        (startY + 56) % 512
      );
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(16, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural fine brushed metal texture for brass, steel, gold, and titanium accents.
 */
export function createBrushedMetalTexture(
  baseHex: string,
  highlightHex: string,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    // Soft anisotropic light sheen band
    const sheen = ctx.createLinearGradient(0, 0, 512, 512);
    sheen.addColorStop(0, 'rgba(255,255,255,0.12)');
    sheen.addColorStop(0.45, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.55, 'rgba(255,255,255,0.16)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.1)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 512, 512);

    // Fine CNC lathe/brushed grain hairlines
    for (let i = 0; i < 480; i++) {
      const y = (i * 512) / 480;
      ctx.strokeStyle = i % 2 === 0 ? highlightHex : '#000000';
      ctx.globalAlpha = i % 2 === 0 ? 0.13 : 0.065;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y + Math.sin(i * 0.31) * 1.4);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(16, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Linear brushed-metal roughness variation map (NoColorSpace) for real micro-specular shimmer.
 */
export function createMetalRoughnessTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#383838';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const v = 38 + ((y * 37) % 44);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, 256, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(16, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-res engraved maritime compass rose dial texture (N/E/S/W + degree ticks).
 */
export function createCompassDialTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = 256;
    const cy = 256;
    const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, 250);
    bg.addColorStop(0, '#1e3054');
    bg.addColorStop(0.7, '#111c36');
    bg.addColorStop(1, '#080e1d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Concentric brass engraving rings
    ctx.strokeStyle = '#e5bc63';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 232, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(229,188,99,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 188, 0, Math.PI * 2);
    ctx.stroke();

    // 72 precision degree ticks
    for (let i = 0; i < 72; i++) {
      const a = (i * Math.PI * 2) / 72;
      const major = i % 6 === 0;
      const r0 = major ? 202 : 216;
      const r1 = 230;
      ctx.strokeStyle = major ? '#f7d983' : 'rgba(229,188,99,0.55)';
      ctx.lineWidth = major ? 3 : 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    // 8-point compass rose star
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const len = i % 2 === 0 ? 150 : 108;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? '#f3ca6b' : '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(14, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = i % 2 === 0 ? '#9c7120' : '#475569';
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(-14, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Cardinal letters
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cardinals: [string, number, number, string][] = [
      ['N', cx, cy - 166, '#ff6b6b'],
      ['S', cx, cy + 166, '#f8e09e'],
      ['E', cx + 166, cy, '#f8e09e'],
      ['W', cx - 166, cy, '#f8e09e'],
    ];
    for (const [label, x, y, color] of cardinals) {
      ctx.fillStyle = color;
      ctx.fillText(label, x, y);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(16, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-res Swiss guilloché ivory pocket watch dial with Roman numerals & railway minute track.
 */
export function createWatchDialTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = 256;
    const cy = 256;
    const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, 252);
    bg.addColorStop(0, '#fffdf7');
    bg.addColorStop(0.78, '#f5eedc');
    bg.addColorStop(1, '#dfd2b8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Railway minute track
    ctx.strokeStyle = '#2b241d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 230, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 214, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 60; i++) {
      const a = (i * Math.PI * 2) / 60 - Math.PI / 2;
      const bold = i % 5 === 0;
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = bold ? 3.5 : 1.3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 214, cy + Math.sin(a) * 214);
      ctx.lineTo(cx + Math.cos(a) * 230, cy + Math.sin(a) * 230);
      ctx.stroke();
    }

    // Roman numerals
    const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    ctx.fillStyle = '#1a1a24';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12 - Math.PI / 2;
      ctx.fillText(romans[i], cx + Math.cos(a) * 174, cy + Math.sin(a) * 174);
    }

    // Recessed sub-seconds dial at 6 o'clock
    ctx.strokeStyle = 'rgba(43,36,29,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy + 78, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 78);
    ctx.lineTo(cx + 22, cy + 56);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(16, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Rich cartographic desk-globe texture with bathymetric oceans, landmass relief, and graticules.
 */
export function createEarthMapTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const sea = ctx.createLinearGradient(0, 0, 0, 256);
    sea.addColorStop(0, '#144c82');
    sea.addColorStop(0.5, '#1d6fb8');
    sea.addColorStop(1, '#123e6d');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, 512, 256);

    // Subtle latitude & longitude graticules
    ctx.strokeStyle = 'rgba(255,235,180,0.16)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 512; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    for (let y = 0; y <= 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Stylized sculpted continents with warm coastal shading
    const blobs: [number, number, number, number, string][] = [
      [118, 92, 54, 34, '#4ea96b'],
      [148, 168, 32, 42, '#5cb875'],
      [268, 86, 48, 28, '#53ad6f'],
      [278, 152, 34, 44, '#c4a668'],
      [356, 98, 66, 36, '#4ca368'],
      [414, 178, 30, 22, '#c89b5a'],
      [256, 20, 120, 14, '#e2eef8'],
      [256, 240, 150, 14, '#e2eef8'],
    ];
    for (const [x, y, rx, ry, col] of blobs) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(244,218,148,0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(16, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Velvety artisan espresso crema & latte art rosette texture for the ceramic coffee mug.
 */
export function createEspressoCremaTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = 128;
    const cy = 128;
    const g = ctx.createRadialGradient(cx, cy, 12, cx, cy, 126);
    g.addColorStop(0, '#c88b4b');
    g.addColorStop(0.55, '#8a4c1e');
    g.addColorStop(0.88, '#4a240d');
    g.addColorStop(1, '#2a1206');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle steamed milk heart rosette
    ctx.fillStyle = 'rgba(255,244,226,0.72)';
    ctx.beginPath();
    ctx.moveTo(cx, cy + 44);
    ctx.bezierCurveTo(cx - 56, cy + 4, cx - 44, cy - 48, cx, cy - 16);
    ctx.bezierCurveTo(cx + 44, cy - 48, cx + 56, cy + 4, cx, cy + 44);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(16, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft radial contact shadow plane texture to ground 3D objects naturally.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 122);
    grad.addColorStop(0, 'rgba(8, 5, 22, 0.68)');
    grad.addColorStop(0.45, 'rgba(10, 7, 26, 0.3)');
    grad.addColorStop(1, 'rgba(12, 8, 30, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface StudioSceneOptions {
  backgroundHex?: number;
  cameraPos?: [number, number, number];
  targetPos?: [number, number, number];
  minDistance?: number;
  maxDistance?: number;
  minPolarAngle?: number;
  maxPolarAngle?: number;
  enableZoom?: boolean;
  autoRotate?: boolean;
  autoRotateSpeed?: number;
  shadowRadius?: number;
  lightPreset?: 'studio' | 'warm' | 'cosmic';
}

export interface StudioController {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  isSoftwareGl: boolean;
  maxAnisotropy: number;
  requestRender: () => void;
  setCameraPreset: (pos: [number, number, number], target?: [number, number, number]) => void;
  setLightPreset: (preset: 'studio' | 'warm' | 'cosmic') => void;
  setAutoRotate: (enabled: boolean) => void;
  dispose: () => void;
}

const _desiredCamPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();

/**
 * Mounts a photorealistic PBR Studio Three.js scene inside a dedicated container element.
 * Implements RoomEnvironment IBL, RectAreaLight softboxes (GPU), on-demand rendering,
 * software-WebGL fence pacing, and clean full disposal.
 */
export function mountStudioScene(
  container: HTMLElement,
  options: StudioSceneOptions = {},
  onContextLost?: () => void
): StudioController {
  const isSoftwareGl = detectSoftwareGl();
  const width = Math.max(200, container.clientWidth || 320);
  const height = Math.max(180, container.clientHeight || 240);

  const scene = new THREE.Scene();
  const bgColor = options.backgroundHex ?? 0x1e1638;
  scene.background = new THREE.Color(bgColor);
  scene.fog = new THREE.FogExp2(bgColor, 0.028);

  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 80);
  const initCam = options.cameraPos ?? [4.2, 3.2, 4.6];
  const initTarget = options.targetPos ?? [0, 0.65, 0];
  camera.position.set(initCam[0], initCam[1], initCam[2]);
  camera.lookAt(initTarget[0], initTarget[1], initTarget[2]);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.touchAction = 'none';

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  // Studio Environment Reflection (RoomEnvironment via PMREM with sharper specular lobes)
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.028);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 1.12;
  pmremGenerator.dispose();

  // Balanced 3-Point Warm/Cool Studio Rig + 2048px Soft Shadows on GPU
  const hemiLight = new THREE.HemisphereLight(0xeef5ff, 0x3b2c58, 0.95);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.15);
  keyLight.position.set(4.8, 7.8, 5.4);
  keyLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    const d = 4.6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.00035;
    keyLight.shadow.normalBias = 0.018;
    keyLight.shadow.radius = 3;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xc9b4ff, 1.18);
  rimLight.position.set(-5.2, 4.4, -4.8);
  scene.add(rimLight);

  // Authentic overhead & side Studio Softboxes (RectAreaLight) on hardware GPUs
  if (!isSoftwareGl) {
    if (!rectAreaInit) {
      RectAreaLightUniformsLib.init();
      rectAreaInit = true;
    }
    const softboxTop = new THREE.RectAreaLight(0xfff8ec, 2.2, 4.4, 2.4);
    softboxTop.position.set(1.2, 5.4, 2.6);
    softboxTop.lookAt(0, 0.7, 0);
    scene.add(softboxTop);

    const softboxCool = new THREE.RectAreaLight(0xcce4ff, 1.35, 3.2, 2.2);
    softboxCool.position.set(-4.2, 2.6, 1.8);
    softboxCool.lookAt(0, 0.7, 0);
    scene.add(softboxCool);

    const softboxRim = new THREE.RectAreaLight(0xffdfba, 1.1, 2.8, 1.8);
    softboxRim.position.set(3.8, 2.2, -3.4);
    softboxRim.lookAt(0, 0.7, 0);
    scene.add(softboxRim);
  }

  // Subtle Contact Shadow Grounding Plane + Soft Satin Studio Floor Disc
  const shadowTex = createContactShadowTexture();
  const shadowRadius = options.shadowRadius ?? 3.6;
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(shadowRadius, shadowRadius),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.68,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.004;
  scene.add(shadowPlane);

  const studioStageDisc = new THREE.Mesh(
    new THREE.CircleGeometry(shadowRadius * 1.45, 64),
    new THREE.MeshPhysicalMaterial({
      color: bgColor,
      roughness: 0.56,
      metalness: 0.16,
      clearcoat: 0.25,
      clearcoatRoughness: 0.45,
    })
  );
  studioStageDisc.rotation.x = -Math.PI / 2;
  studioStageDisc.position.y = -0.22;
  studioStageDisc.receiveShadow = !isSoftwareGl;
  scene.add(studioStageDisc);

  // OrbitControls configured for smooth thumb touch ergonomics
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(initTarget[0], initTarget[1], initTarget[2]);
  controls.enablePan = false;
  controls.enableZoom = options.enableZoom ?? false;
  controls.minDistance = options.minDistance ?? 2.6;
  controls.maxDistance = options.maxDistance ?? 9.5;
  controls.minPolarAngle = options.minPolarAngle ?? 0.25;
  controls.maxPolarAngle = options.maxPolarAngle ?? Math.PI * 0.48;
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.85;
  controls.autoRotate = !isSoftwareGl && Boolean(options.autoRotate);
  controls.autoRotateSpeed = options.autoRotateSpeed ?? 1.4;
  controls.update();

  let transitionActive = false;
  let lastTs = performance.now();
  let disposed = false;
  let frameId = 0;
  let renderBusy = false;
  let renderDirty = false;
  let continuousLoop = !isSoftwareGl && Boolean(options.autoRotate);

  const afterDraw = (cb: () => void) => {
    if (disposed) return;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    } else {
      frameId = window.setTimeout(cb, 80);
    }
  };

  const requestRender = () => {
    if (disposed) return;
    if (renderBusy) {
      renderDirty = true;
      return;
    }
    renderBusy = true;
    frameId = window.requestAnimationFrame((now) => {
      if (disposed) return;
      renderDirty = false;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      if (transitionActive) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredCamPos.x, 7.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredCamPos.y, 7.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredCamPos.z, 7.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _desiredTarget.x, 7.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _desiredTarget.y, 7.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _desiredTarget.z, 7.5, dt);
        const posDist = camera.position.distanceTo(_desiredCamPos);
        const tgtDist = controls.target.distanceTo(_desiredTarget);
        if (posDist < 0.025 && tgtDist < 0.02) {
          camera.position.copy(_desiredCamPos);
          controls.target.copy(_desiredTarget);
          transitionActive = false;
        } else {
          renderDirty = true;
        }
      }

      const dampingMoved = controls.update();
      if (dampingMoved && controls.enableDamping) {
        renderDirty = true;
      }

      renderer.render(scene, camera);

      const done = () => {
        renderBusy = false;
        if (!disposed && (renderDirty || continuousLoop || transitionActive)) {
          requestRender();
        }
      };
      if (isSoftwareGl) afterDraw(done);
      else done();
    });
  };

  const onControlsStart = () => {
    transitionActive = false;
    requestRender();
  };
  const onControlsChange = () => {
    requestRender();
  };
  controls.addEventListener('start', onControlsStart);
  controls.addEventListener('change', onControlsChange);

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    onContextLost?.();
  };
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

  const resizeObserver = new ResizeObserver(() => {
    if (disposed) return;
    const w = Math.max(200, container.clientWidth || width);
    const h = Math.max(180, container.clientHeight || height);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    requestRender();
  });
  resizeObserver.observe(container);

  const setLightPreset = (preset: 'studio' | 'warm' | 'cosmic') => {
    if (preset === 'warm') {
      keyLight.color.setHex(0xffd7a8);
      keyLight.intensity = 2.15;
      hemiLight.color.setHex(0xffe9d2);
      hemiLight.groundColor.setHex(0x4a2e1d);
      rimLight.color.setHex(0xffb020);
      rimLight.intensity = 1.15;
      scene.background = new THREE.Color(0x231724);
      scene.fog = new THREE.FogExp2(0x231724, 0.028);
      (studioStageDisc.material as THREE.MeshStandardMaterial).color.setHex(0x231724);
    } else if (preset === 'cosmic') {
      keyLight.color.setHex(0xe5d8ff);
      keyLight.intensity = 2.0;
      hemiLight.color.setHex(0x7be0ff);
      hemiLight.groundColor.setHex(0x1b0b42);
      rimLight.color.setHex(0xcef818);
      rimLight.intensity = 1.3;
      scene.background = new THREE.Color(0x130b2e);
      scene.fog = new THREE.FogExp2(0x130b2e, 0.03);
      (studioStageDisc.material as THREE.MeshStandardMaterial).color.setHex(0x130b2e);
    } else {
      keyLight.color.setHex(0xfff4e0);
      keyLight.intensity = 1.95;
      hemiLight.color.setHex(0xe6f0ff);
      hemiLight.groundColor.setHex(0x3a2a55);
      rimLight.color.setHex(0xc2a8ff);
      rimLight.intensity = 1.05;
      scene.background = new THREE.Color(bgColor);
      scene.fog = new THREE.FogExp2(bgColor, 0.028);
      (studioStageDisc.material as THREE.MeshStandardMaterial).color.setHex(bgColor);
    }
    requestRender();
  };

  if (options.lightPreset) {
    setLightPreset(options.lightPreset);
  }

  const setCameraPreset = (
    pos: [number, number, number],
    target: [number, number, number] = initTarget
  ) => {
    _desiredCamPos.set(pos[0], pos[1], pos[2]);
    _desiredTarget.set(target[0], target[1], target[2]);
    if (isSoftwareGl) {
      camera.position.copy(_desiredCamPos);
      controls.target.copy(_desiredTarget);
      controls.update();
      transitionActive = false;
    } else {
      transitionActive = true;
    }
    requestRender();
  };

  const setAutoRotate = (enabled: boolean) => {
    const active = !isSoftwareGl && enabled;
    controls.autoRotate = active;
    continuousLoop = active;
    requestRender();
  };

  const dispose = () => {
    disposed = true;
    window.cancelAnimationFrame(frameId);
    window.clearTimeout(frameId);
    resizeObserver.disconnect();
    controls.removeEventListener('start', onControlsStart);
    controls.removeEventListener('change', onControlsChange);
    controls.dispose();
    renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
    disposeObject3D(scene);
    envRT.dispose();
    shadowTex.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return {
    scene,
    camera,
    renderer,
    controls,
    isSoftwareGl,
    maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
    requestRender,
    setCameraPreset,
    setLightPreset,
    setAutoRotate,
    dispose,
  };
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.bumpMap?.dispose();
        std.normalMap?.dispose();
        std.roughnessMap?.dispose();
        m.dispose();
      }
    }
  });
}
