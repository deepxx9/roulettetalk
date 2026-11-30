import type { SymbolPainter } from '../types';
import type { ReelId } from '../../game/reels';
import { chromeClassicSymbols } from '../chrome-classic/symbols';

/**
 * Neon Midnight symbols: the same hand-drawn shapes, turned into glowing stickers on a dark reel.
 * Each symbol is rendered once off screen, then drawn three times: a wide coloured glow, a crisp
 * neon outline made by stamping a tinted silhouette around it, and the symbol itself on top.
 */
const RES = 3; // offscreen pixels per symbol unit, so the outline stays sharp at retina sizes
const TUBE: Record<ReelId, string> = { 0: '#ff3fb4', 1: '#3ff3ff', 2: '#ffe14f', 3: '#a77bff' };

const cache = new Map<string, { art: HTMLCanvasElement; tint: HTMLCanvasElement; glow: HTMLCanvasElement }>();
const FONT_PROBE = '48px "Bagel Fat One"';

function layers(reel: ReelId, value: string | number) {
  const key = `${reel}:${value}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const size = 100 * RES;
  const art = document.createElement('canvas');
  art.width = art.height = size;
  const a = art.getContext('2d')!;
  a.scale(RES, RES);
  chromeClassicSymbols[reel](a, value);
  // flat silhouette in the reel's tube colour
  const tint = document.createElement('canvas');
  tint.width = tint.height = size;
  const t = tint.getContext('2d')!;
  t.drawImage(art, 0, 0);
  t.globalCompositeOperation = 'source-in';
  t.fillStyle = TUBE[reel];
  t.fillRect(0, 0, size, size);
  // bloom baked once with shadowBlur (ctx.filter isn't available everywhere), in offscreen pixels
  // so it looks the same however large the symbol is drawn later
  const glow = document.createElement('canvas');
  glow.width = glow.height = size;
  const g = glow.getContext('2d')!;
  g.shadowColor = TUBE[reel];
  g.shadowBlur = 7 * RES;
  g.globalAlpha = 0.9;
  g.drawImage(tint, 0, 0);
  g.drawImage(tint, 0, 0);
  const out = { art, tint, glow };
  // symbols with lettering would keep a fallback font forever if cached before the font arrives
  if (typeof document === 'undefined' || !document.fonts || document.fonts.check(FONT_PROBE)) cache.set(key, out);
  return out;
}

function neon(reel: ReelId): SymbolPainter {
  return (ctx, value) => {
    const { art, tint, glow } = layers(reel, value);
    // shrink a touch so the glow has room inside the cell
    const s = 0.86, o = (100 - 100 * s) / 2;
    ctx.save();
    ctx.translate(o, o);
    ctx.scale(s, s);
    // 1. soft bloom
    ctx.drawImage(glow, 0, 0, 100, 100);
    // 2. crisp outline: the silhouette stamped in a ring
    const r = 2.6;
    for (let k = 0; k < 12; k++) {
      const ang = (k / 12) * Math.PI * 2;
      ctx.drawImage(tint, Math.cos(ang) * r, Math.sin(ang) * r, 100, 100);
    }
    // 3. the symbol itself
    ctx.drawImage(art, 0, 0, 100, 100);
    ctx.restore();
  };
}

export const neonSymbols = { 0: neon(0), 1: neon(1), 2: neon(2), 3: neon(3) } as const;
