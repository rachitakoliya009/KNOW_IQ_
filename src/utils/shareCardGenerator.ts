import QRCode from 'qrcode';

/**
 * Editorial 1080×1350 (4:5 universal Instagram / WhatsApp / X / LinkedIn) PNG share card engine.
 * Patterns modeled after Strava, Chess.com, Spotify Wrapped, and NYT Games:
 * - Zero nested-pill clutter: sharp Swiss hairlines, bold tabular hero metric, radial gauge / percentile bar
 * - 3 selectable collector editions: Obsidian (matte carbon + amber/emerald), Ivory (gallery paper + cobalt),
 *   and Cobalt (royal midnight + volt lime geometric horizon)
 * - Offline scannable QR code + full app details & +15 Welcome Sparks CTA for maximum conversion
 */

export type ShareCardTheme = 'obsidian' | 'ivory' | 'cobalt';

export const SHARE_CARD_THEMES: { id: ShareCardTheme; label: string; swatch: string }[] = [
  { id: 'obsidian', label: 'Obsidian', swatch: '#0B0D12' },
  { id: 'ivory', label: 'Ivory', swatch: '#F7F5F0' },
  { id: 'cobalt', label: 'Cobalt', swatch: '#0F1E54' },
];

export interface KnowIqShareCardData {
  mode: 'challenge' | 'scorecard';
  theme?: ShareCardTheme;
  nickname: string;
  avatarUrl?: string;
  subtitle: string;
  badgeText?: string;
  heroLabel: string;
  heroValue: string;
  heroSubtext?: string;
  scorePct?: number;
  percentilePct?: number;
  benchmarkLine?: string;
  starsEarned?: number;
  highlightLeft?: string;
  highlightRight?: string;
  stats: { value: string; label: string; accent?: string }[];
  streakDays: number;
  inviteCode?: string;
  shareUrl?: string;
  ctaText?: string;
  isChildSafe?: boolean;
  dateLabel?: string;
}

interface ThemePalette {
  bgStart: string;
  bgEnd: string;
  isLight: boolean;
  gridColor: string;
  frameStroke: string;
  hairline: string;
  ink: string;
  muted: string;
  accent: string;
  accentSecondary: string;
  accentSoft: string;
  arcTrack: string;
  footerBg: string;
  footerInk: string;
  footerMuted: string;
  footerBorder: string;
  codeBg: string;
  codeInk: string;
  codeBorder: string;
  qrDark: string;
  spotlight: string;
}

const THEME_PALETTES: Record<ShareCardTheme, ThemePalette> = {
  obsidian: {
    bgStart: '#0B0D12',
    bgEnd: '#121621',
    isLight: false,
    gridColor: 'rgba(255, 255, 255, 0.04)',
    frameStroke: 'rgba(255, 255, 255, 0.14)',
    hairline: 'rgba(255, 255, 255, 0.14)',
    ink: '#FFFFFF',
    muted: '#A1A8B8',
    accent: '#F5B700',
    accentSecondary: '#34D399',
    accentSoft: 'rgba(245, 183, 0, 0.16)',
    arcTrack: 'rgba(255, 255, 255, 0.13)',
    footerBg: '#171B26',
    footerInk: '#FFFFFF',
    footerMuted: '#B4BCCB',
    footerBorder: 'rgba(245, 183, 0, 0.38)',
    codeBg: '#0B0D12',
    codeInk: '#FDE047',
    codeBorder: 'rgba(245, 183, 0, 0.7)',
    qrDark: '#0B0D12',
    spotlight: 'rgba(245, 183, 0, 0.14)',
  },
  ivory: {
    bgStart: '#F9F7F2',
    bgEnd: '#EFECE3',
    isLight: true,
    gridColor: 'rgba(15, 23, 42, 0.045)',
    frameStroke: 'rgba(15, 23, 42, 0.16)',
    hairline: 'rgba(15, 23, 42, 0.14)',
    ink: '#0F131A',
    muted: '#535C6D',
    accent: '#2B21B8',
    accentSecondary: '#0D9488',
    accentSoft: 'rgba(43, 33, 184, 0.09)',
    arcTrack: 'rgba(15, 23, 42, 0.1)',
    footerBg: '#0F131A',
    footerInk: '#FFFFFF',
    footerMuted: '#CBD5E1',
    footerBorder: 'rgba(15, 23, 42, 0.9)',
    codeBg: '#2B21B8',
    codeInk: '#FFFFFF',
    codeBorder: 'rgba(255, 255, 255, 0.3)',
    qrDark: '#0F131A',
    spotlight: 'rgba(43, 33, 184, 0.08)',
  },
  cobalt: {
    bgStart: '#0D1C52',
    bgEnd: '#191243',
    isLight: false,
    gridColor: 'rgba(255, 255, 255, 0.05)',
    frameStroke: 'rgba(200, 241, 53, 0.28)',
    hairline: 'rgba(255, 255, 255, 0.18)',
    ink: '#FFFFFF',
    muted: '#C3CBE4',
    accent: '#C8F135',
    accentSecondary: '#38BDF8',
    accentSoft: 'rgba(200, 241, 53, 0.14)',
    arcTrack: 'rgba(255, 255, 255, 0.16)',
    footerBg: '#081236',
    footerInk: '#FFFFFF',
    footerMuted: '#CBD5E1',
    footerBorder: 'rgba(200, 241, 53, 0.48)',
    codeBg: '#C8F135',
    codeInk: '#081236',
    codeBorder: '#C8F135',
    qrDark: '#0D1C52',
    spotlight: 'rgba(56, 189, 248, 0.18)',
  },
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const timer = window.setTimeout(() => resolve(null), 1800);
      img.onload = () => {
        window.clearTimeout(timer);
        resolve(img);
      };
      img.onerror = () => {
        window.clearTimeout(timer);
        resolve(null);
      };
      img.src = src;
    } catch {
      resolve(null);
    }
  });
}

function drawKnowIqMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  accent: string,
  secondary: string,
  isLight: boolean
) {
  drawRoundedRect(ctx, x, y, size, size, size * 0.26);
  const g = ctx.createLinearGradient(x, y, x + size, y + size);
  g.addColorStop(0, isLight ? '#2B21B8' : '#5B3CF5');
  g.addColorStop(1, secondary);
  ctx.fillStyle = g;
  ctx.fill();

  const cx = x + size / 2;
  const cy = y + size / 2;
  const r = size * 0.28;
  ctx.fillStyle = isLight ? '#FFFFFF' : '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 1.12);
  ctx.quadraticCurveTo(cx + r * 0.22, cy - r * 0.22, cx + r * 1.12, cy);
  ctx.quadraticCurveTo(cx + r * 0.22, cy + r * 0.22, cx, cy + r * 1.12);
  ctx.quadraticCurveTo(cx - r * 0.22, cy + r * 0.22, cx - r * 1.12, cy);
  ctx.quadraticCurveTo(cx - r * 0.22, cy - r * 0.22, cx, cy - r * 1.12);
  ctx.closePath();
  ctx.fill();

  // Tiny crisp crown dot offset inside bottom-right for distinctive emblem silhouette
  ctx.beginPath();
  ctx.arc(cx + r * 0.78, cy - r * 0.78, r * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  filled: boolean,
  fillHex: string,
  emptyHex: string
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? fillHex : emptyHex;
  ctx.fill();
}

function parseTopPercentile(label?: string): number | null {
  if (!label) return null;
  const match = label.match(/(\d{1,2})\s*%/);
  if (!match) return null;
  const num = Number(match[1]);
  if (!Number.isFinite(num)) return null;
  return Math.max(1, Math.min(99, num));
}

function formatShortDate(): string {
  try {
    return new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  } catch {
    return '2026';
  }
}

async function generateQrCanvas(url: string, size: number, darkColor: string): Promise<HTMLCanvasElement | null> {
  try {
    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, url, {
      width: size,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: darkColor,
        light: '#FFFFFF',
      },
    });
    return qrCanvas;
  } catch {
    return null;
  }
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2
): number {
  const words = text.split(/\s+/).filter(Boolean);
  let line = '';
  let drawn = 0;
  let currY = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      drawn += 1;
      if (drawn >= maxLines) {
        ctx.fillText(line.slice(0, Math.max(1, line.length - 1)) + '…', x, currY);
        return currY + lineHeight;
      }
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
    currY += lineHeight;
  }
  return currY;
}

export async function renderKnowIqShareCardBlob(
  data: KnowIqShareCardData
): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;

  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const theme: ShareCardTheme = data.theme ?? 'obsidian';
  const pal = THEME_PALETTES[theme];
  const isChallenge = data.mode === 'challenge';
  const displayFont = '"Bricolage Grotesque", "Plus Jakarta Sans", system-ui, sans-serif';
  const bodyFont = '"Plus Jakarta Sans", system-ui, sans-serif';

  // 1. Matte Collector Poster Background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, pal.bgStart);
  bg.addColorStop(1, pal.bgEnd);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural grid lines (editorial poster texture)
  ctx.strokeStyle = pal.gridColor;
  ctx.lineWidth = 1;
  for (let gx = 72; gx < W; gx += 120) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 72; gy < H; gy += 120) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // Sculptural geometric horizon ring in background (inspired by Spotify Wrapped / Strava posters)
  const spot = ctx.createRadialGradient(W * 0.78, 360, 40, W * 0.78, 360, 520);
  spot.addColorStop(0, pal.spotlight);
  spot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.strokeStyle = pal.isLight ? 'rgba(43, 33, 184, 0.06)' : 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(W - 140, 290, 270, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W - 140, 290, 360, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Outer Editorial Hairline Frame
  const mx = 64;
  const my = 60;
  const cw = W - mx * 2;
  drawRoundedRect(ctx, 34, 34, W - 68, H - 68, 36);
  ctx.strokeStyle = pal.frameStroke;
  ctx.lineWidth = 2;
  ctx.stroke();

  // 2. Top Brand Header (Single-line clean typography — zero pill clutter)
  drawKnowIqMark(ctx, mx, my + 8, 56, pal.accent, pal.accentSecondary, pal.isLight);

  ctx.textAlign = 'left';
  ctx.fillStyle = pal.ink;
  ctx.font = `800 38px ${displayFont}`;
  ctx.fillText('KnowIQ', mx + 74, my + 48);

  ctx.fillStyle = pal.muted;
  ctx.font = `600 22px ${bodyFont}`;
  ctx.fillText('Visual · Math · Memory', mx + 230, my + 46);

  // Right editorial kicker + date stamp
  ctx.textAlign = 'right';
  ctx.fillStyle = pal.accent;
  ctx.font = `800 21px ${bodyFont}`;
  const headerTag = data.badgeText
    ? data.badgeText
    : isChallenge
      ? 'Brain Challenge'
      : 'Brain Scorecard';
  ctx.fillText(headerTag.toUpperCase(), W - mx, my + 34);
  ctx.fillStyle = pal.muted;
  ctx.font = `600 20px ${bodyFont}`;
  ctx.fillText(data.dateLabel || formatShortDate(), W - mx, my + 62);
  ctx.textAlign = 'left';

  // Hairline rule 1
  ctx.fillStyle = pal.hairline;
  ctx.fillRect(mx, my + 94, cw, 1.5);

  // 3. Player Identity Row (Avatar + Name + Unboxed Context + Streak anchor)
  const idY = my + 128;
  const avatarSize = 104;
  const avatarImg = data.avatarUrl ? await loadImageSafe(data.avatarUrl) : null;

  ctx.save();
  drawRoundedRect(ctx, mx - 4, idY - 4, avatarSize + 8, avatarSize + 8, 30);
  ctx.fillStyle = pal.accent;
  ctx.fill();

  drawRoundedRect(ctx, mx, idY, avatarSize, avatarSize, 26);
  ctx.clip();
  if (avatarImg) {
    ctx.drawImage(avatarImg, mx, idY, avatarSize, avatarSize);
  } else {
    const mg = ctx.createLinearGradient(mx, idY, mx + avatarSize, idY + avatarSize);
    mg.addColorStop(0, '#5B3CF5');
    mg.addColorStop(1, pal.accentSecondary);
    ctx.fillStyle = mg;
    ctx.fillRect(mx, idY, avatarSize, avatarSize);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 48px ${displayFont}`;
    ctx.textAlign = 'center';
    ctx.fillText((data.nickname.trim()[0] || 'K').toUpperCase(), mx + avatarSize / 2, idY + 69);
  }
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.fillStyle = pal.ink;
  ctx.font = `800 48px ${displayFont}`;
  ctx.fillText(data.nickname.slice(0, 18), mx + avatarSize + 28, idY + 48);

  ctx.fillStyle = pal.muted;
  ctx.font = `600 25px ${bodyFont}`;
  ctx.fillText(data.subtitle.slice(0, 42), mx + avatarSize + 28, idY + 88);

  // Right quiet streak anchor
  ctx.textAlign = 'right';
  ctx.fillStyle = pal.accent;
  ctx.font = `800 40px ${displayFont}`;
  ctx.fillText(`${data.streakDays}d`, W - mx, idY + 46);
  ctx.fillStyle = pal.muted;
  ctx.font = `700 20px ${bodyFont}`;
  ctx.fillText('STREAK', W - mx, idY + 78);
  ctx.textAlign = 'left';

  // Hairline rule 2
  const heroTop = idY + avatarSize + 38;
  ctx.fillStyle = pal.hairline;
  ctx.fillRect(mx, heroTop, cw, 1.5);

  // 4. Centerpiece Hero Visual (Radial Precision Arc for Challenge | Giant Skill Index + Percentile Bar for Scorecard)
  const heroY = heroTop + 42;
  if (isChallenge) {
    const parsedScore =
      data.scorePct !== undefined
        ? Math.max(0, Math.min(100, data.scorePct))
        : Number((data.heroValue || '0').replace(/[^0-9]/g, '')) || 0;

    // Radial precision gauge on left
    const cx = mx + 158;
    const cy = heroY + 156;
    const radius = 132;
    const strokeW = 24;

    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = pal.arcTrack;
    ctx.lineWidth = strokeW;
    ctx.stroke();

    const startAngle = -Math.PI / 2;
    const sweep = (Math.max(4, parsedScore) / 100) * Math.PI * 2;
    const arcGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
    arcGrad.addColorStop(0, pal.accent);
    arcGrad.addColorStop(1, pal.accentSecondary);
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAngle, startAngle + sweep);
    ctx.strokeStyle = arcGrad;
    ctx.lineWidth = strokeW;
    ctx.stroke();

    // Giant score numeral inside ring
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.ink;
    ctx.font = `800 84px ${displayFont}`;
    ctx.fillText(data.heroValue, cx, cy + 20);

    // Stars or label below numeral
    if (data.starsEarned !== undefined) {
      for (let s = 0; s < 3; s++) {
        drawStar(
          ctx,
          cx + (s - 1) * 38,
          cy + 62,
          14,
          6.5,
          s < data.starsEarned,
          pal.accent,
          pal.arcTrack
        );
      }
    } else {
      ctx.fillStyle = pal.muted;
      ctx.font = `700 20px ${bodyFont}`;
      ctx.fillText('ACCURACY', cx, cy + 56);
    }

    // Editorial rivalry copy on right side
    const rx = mx + 356;
    const rw = cw - 356;
    ctx.textAlign = 'left';

    ctx.fillStyle = pal.accentSecondary;
    ctx.font = `800 22px ${bodyFont}`;
    ctx.fillText(
      parsedScore >= 100
        ? 'PERFECT RUN'
        : parsedScore >= 80
          ? 'SHARP MIND'
          : 'DAILY BRAIN RUN',
      rx,
      heroY + 56
    );

    ctx.fillStyle = pal.ink;
    ctx.font = `800 56px ${displayFont}`;
    const headline =
      parsedScore >= 100
        ? 'Can you match a 100% run?'
        : parsedScore >= 80
          ? 'Think you can beat my score?'
          : 'Ready to beat this run?';
    const afterHeadY = drawWrappedText(ctx, headline, rx, heroY + 122, rw, 62, 2);

    ctx.fillStyle = pal.muted;
    ctx.font = `600 26px ${bodyFont}`;
    if (data.highlightLeft) {
      ctx.fillText(data.highlightLeft.slice(0, 32), rx, afterHeadY + 18);
    }
    ctx.fillStyle = pal.accent;
    ctx.font = `700 24px ${bodyFont}`;
    ctx.fillText(
      data.benchmarkLine || 'Visual · Math · Memory Challenge',
      rx,
      afterHeadY + 58
    );
  } else {
    // Scorecard Mode: Chess.com / Apple Fitness / NYT Games editorial layout
    ctx.textAlign = 'left';
    ctx.fillStyle = pal.accent;
    ctx.font = `800 22px ${bodyFont}`;
    ctx.fillText(data.heroLabel.toUpperCase(), mx, heroY + 26);

    // Giant hero Skill Index numeral
    ctx.fillStyle = pal.ink;
    const bigSize = data.heroValue.length > 5 ? 116 : 162;
    ctx.font = `800 ${bigSize}px ${displayFont}`;
    ctx.fillText(data.heroValue, mx, heroY + 178);

    // Vertical divider separating hero index from standing summary
    const splitX = mx + 364;
    ctx.fillStyle = pal.hairline;
    ctx.fillRect(splitX, heroY + 18, 1.5, 198);

    const sx = splitX + 40;
    const sw = W - mx - sx;

    const topPct =
      data.percentilePct ?? parseTopPercentile(data.highlightRight);
    const barRatio = topPct !== null ? Math.max(0.14, Math.min(0.96, (100 - topPct) / 100)) : 0.62;

    ctx.fillStyle = pal.muted;
    ctx.font = `700 20px ${bodyFont}`;
    ctx.fillText('STRONGEST DOMAIN', sx, heroY + 42);

    ctx.fillStyle = pal.ink;
    ctx.font = `800 38px ${displayFont}`;
    const skillName = (data.highlightLeft || 'Spatial & Logic').replace(/^Strongest:\s*/i, '');
    ctx.fillText(skillName.slice(0, 22), sx, heroY + 90);

    // Global percentile standing line + sleek progress track
    ctx.fillStyle = pal.accentSecondary;
    ctx.font = `800 24px ${bodyFont}`;
    ctx.fillText(
      data.highlightRight || (topPct ? `Top ${topPct}% Globally` : 'Rising Explorer'),
      sx,
      heroY + 134
    );

    const barY = heroY + 158;
    const barH = 18;
    drawRoundedRect(ctx, sx, barY, sw, barH, 9);
    ctx.fillStyle = pal.arcTrack;
    ctx.fill();

    drawRoundedRect(ctx, sx, barY, Math.max(36, sw * barRatio), barH, 9);
    const barGrad = ctx.createLinearGradient(sx, barY, sx + sw, barY);
    barGrad.addColorStop(0, pal.accent);
    barGrad.addColorStop(1, pal.accentSecondary);
    ctx.fillStyle = barGrad;
    ctx.fill();

    ctx.fillStyle = pal.muted;
    ctx.font = `600 22px ${bodyFont}`;
    ctx.fillText(
      (data.heroSubtext || 'Personal Cognitive Progress · Adaptive Daily Puzzles').slice(0, 44),
      sx,
      heroY + 216
    );

    // Editorial tagline directly below index
    ctx.fillStyle = pal.muted;
    ctx.font = `600 25px ${bodyFont}`;
    ctx.fillText('What’s your real Skill Index? Test yourself in 2 minutes.', mx, heroY + 286);
  }

  // Hairline rule 3
  const metricsRuleY = heroY + 328;
  ctx.fillStyle = pal.hairline;
  ctx.fillRect(mx, metricsRuleY, cw, 1.5);

  // 5. Crisp 3-Column Editorial Stat Strip (Zero Nested Boxes — Vertical Hairlines!)
  const visibleStats = data.stats.slice(0, 3);
  const colW = cw / Math.max(1, visibleStats.length);
  const statY = metricsRuleY + 24;

  visibleStats.forEach((st, idx) => {
    const cx = mx + idx * colW + colW / 2;
    if (idx > 0) {
      ctx.fillStyle = pal.hairline;
      ctx.fillRect(mx + idx * colW, statY + 16, 1.5, 92);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = idx === 0 ? pal.accent : idx === 1 ? pal.accentSecondary : pal.ink;
    ctx.font = `800 58px ${displayFont}`;
    ctx.fillText(st.value, cx, statY + 68);

    ctx.fillStyle = pal.muted;
    ctx.font = `700 21px ${bodyFont}`;
    ctx.fillText(st.label.toUpperCase(), cx, statY + 108);
  });
  ctx.textAlign = 'left';

  // Hairline rule 4
  const appBandY = statY + 148;
  ctx.fillStyle = pal.hairline;
  ctx.fillRect(mx, appBandY, cw, 1.5);

  // 6. Why People Love KnowIQ — Value Strip (Encourages downloads!)
  const pitchY = appBandY + 46;
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.ink;
  ctx.font = `700 27px ${bodyFont}`;
  ctx.fillText(
    data.isChildSafe
      ? 'Personal Explorer Keepsake · Safe, Private & Ad-Free Brain Play'
      : 'Free daily visual, math & memory puzzles · Built to sharpen real focus',
    W / 2,
    pitchY
  );
  ctx.textAlign = 'left';

  // 7. Bottom High-Conversion App Details + Download + Scannable QR Code Card
  const footerY = pitchY + 34;
  const footerH = H - 64 - footerY;

  if (!data.isChildSafe && data.inviteCode) {
    drawRoundedRect(ctx, mx, footerY, cw, footerH, 30);
    ctx.fillStyle = pal.footerBg;
    ctx.fill();
    ctx.strokeStyle = pal.footerBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Right QR Code Dock
    const qrFrameSize = Math.min(204, footerH - 46);
    const qrX = mx + cw - qrFrameSize - 28;
    const qrY = footerY + (footerH - qrFrameSize - 24) / 2;

    drawRoundedRect(ctx, qrX, qrY, qrFrameSize, qrFrameSize, 20);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    const qrTargetUrl = data.shareUrl || `https://knowiq.app/invite/${data.inviteCode.toUpperCase()}`;
    const qrCanvas = await generateQrCanvas(qrTargetUrl, qrFrameSize - 20, pal.qrDark);
    if (qrCanvas) {
      ctx.drawImage(qrCanvas, qrX + 10, qrY + 10, qrFrameSize - 20, qrFrameSize - 20);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = pal.footerMuted;
    ctx.font = `700 18px ${bodyFont}`;
    ctx.fillText('SCAN TO PLAY FREE', qrX + qrFrameSize / 2, qrY + qrFrameSize + 24);
    ctx.textAlign = 'left';

    // Left App Details & Download Info
    const lx = mx + 36;
    const lw = qrX - lx - 28;

    drawKnowIqMark(ctx, lx, footerY + 32, 46, pal.accent, pal.accentSecondary, false);
    ctx.fillStyle = pal.footerInk;
    ctx.font = `800 34px ${displayFont}`;
    ctx.fillText('Get KnowIQ Free', lx + 60, footerY + 67);

    ctx.fillStyle = pal.footerMuted;
    ctx.font = `600 22px ${bodyFont}`;
    ctx.fillText('Web & Android · Works Offline · 15 Languages', lx, footerY + 114);

    // Bold +15 Sparks invite reward line
    ctx.fillStyle = pal.accent === '#2B21B8' ? '#FDE047' : pal.accent;
    ctx.font = `800 22px ${bodyFont}`;
    ctx.fillText(
      (data.ctaText || 'USE CODE FOR +15 WELCOME SPARKS').slice(0, 42),
      lx,
      footerY + 158
    );

    // Crisp Invite Code Ticket + Clean Short URL
    const ticketW = 248;
    const ticketH = 56;
    const ticketY = footerY + 180;
    drawRoundedRect(ctx, lx, ticketY, ticketW, ticketH, 14);
    ctx.fillStyle = pal.codeBg;
    ctx.fill();
    ctx.strokeStyle = pal.codeBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = pal.codeInk;
    ctx.font = `800 24px ${displayFont}`;
    ctx.textAlign = 'center';
    ctx.fillText(`CODE · ${data.inviteCode.toUpperCase()}`, lx + ticketW / 2, ticketY + 36);
    ctx.textAlign = 'left';

    const shortLink = qrTargetUrl.replace(/^https?:\/\//, '');
    ctx.fillStyle = pal.footerInk;
    ctx.font = `600 21px ${bodyFont}`;
    ctx.fillText(shortLink.slice(0, 28), lx + ticketW + 18, ticketY + 35, Math.max(80, lw - ticketW - 18));

    // Tiny subtle brand footnote
    ctx.fillStyle = pal.footerMuted;
    ctx.font = `500 18px ${bodyFont}`;
    ctx.fillText('2-minute daily cognitive workout · Personal progress tracking', lx, footerY + footerH - 22);
  } else {
    drawRoundedRect(ctx, mx, footerY + 24, cw, Math.max(120, footerH - 48), 26);
    ctx.fillStyle = pal.footerBg;
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.footerInk;
    ctx.font = `800 30px ${displayFont}`;
    ctx.fillText('KnowIQ Explorer Keepsake', W / 2, footerY + 94);
    ctx.fillStyle = pal.footerMuted;
    ctx.font = `600 22px ${bodyFont}`;
    ctx.fillText(`${data.streakDays}d Streak · Visual, Math & Memory Puzzles`, W / 2, footerY + 134);
    ctx.textAlign = 'left';
  }

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png', 0.96));
}

export function buildViralChallengeMessage(params: {
  scorePct: number;
  inviteCode?: string;
  taskTitle?: string;
}): string {
  const cleanCode = (params.inviteCode ?? '').trim().toUpperCase();
  const taskPart = params.taskTitle ? ` on "${params.taskTitle}"` : '';
  const line1 = `I just scored ${params.scorePct}%${taskPart} on KnowIQ! Can you beat me?`;
  const line2 =
    'KnowIQ — Free 2-minute daily visual, math & memory brain puzzles (Web & Android, works offline).';
  const line3 = cleanCode
    ? `Play free & get +15 Welcome Sparks with code ${cleanCode}:`
    : 'Try KnowIQ free right now:';
  return `${line1}\n\n${line2}\n${line3}`;
}

export function buildViralScorecardMessage(params: {
  nickname: string;
  iqIndex?: number;
  knowledgeLevel?: number;
  tasksCompleted?: number;
  topSkill?: string;
  percentileLabel?: string;
  xp: number;
  streakDays: number;
  leagueName?: string;
  inviteCode?: string;
  isChildSafe?: boolean;
}): string {
  const hasTasks = params.tasksCompleted !== undefined && params.tasksCompleted > 0;
  const stats = [
    params.iqIndex !== undefined ? `Skill Index ${params.iqIndex}` : null,
    params.topSkill
      ? `Strongest: ${params.topSkill}${params.percentileLabel ? ` (${params.percentileLabel})` : ''}`
      : null,
    hasTasks ? `${params.tasksCompleted} Tasks` : null,
    `${params.xp} XP`,
    `${params.streakDays}d Streak`,
    params.leagueName ?? null,
  ]
    .filter(Boolean)
    .join(' · ');

  if (params.isChildSafe) {
    return `KnowIQ — ${params.nickname}: ${stats}!`;
  }

  const cleanCode = (params.inviteCode ?? '').trim().toUpperCase();
  const line1 = `My KnowIQ Brain Scorecard — ${stats}!`;
  const line2 =
    'KnowIQ — Free 2-minute daily visual, math & memory brain puzzles. Works offline on Web & Android in 15 languages.';
  const line3 = cleanCode
    ? `Download / play free & claim +15 Welcome Sparks with code ${cleanCode}:`
    : 'Play free & discover your Skill Index:';
  return `${line1}\n\n${line2}\n${line3}`;
}

export function downloadBlobAsPng(blob: Blob, filename: string): void {
  if (typeof document === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1800);
}

export async function copyImageBlobToClipboard(blob: Blob): Promise<boolean> {
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.write === 'function' &&
      typeof ClipboardItem !== 'undefined'
    ) {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      return true;
    }
  } catch {
    return false;
  }
  return false;
}
