/**
 * Lightweight countdown and duration formatting helpers extracted from
 * SessionScreen so Home and Friends do not pull the full session bundle
 * into the initial cold-start chunk.
 */
export function formatCountdown(targetMs: number | null, nowMs: number): string {
  if (!targetMs || targetMs <= nowMs) return 'Ready';
  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

export function formatDurationShort(ms: number): string {
  const sec = Math.max(1, Math.round(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
