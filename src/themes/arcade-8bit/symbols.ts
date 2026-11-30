import type { SymbolPainter } from '../types';
import type { ReelId } from '../../game/reels';
import { chromeClassicSymbols } from '../chrome-classic/symbols';

/**
 * Arcade 8-Bit symbols: the hand-drawn shapes re-rendered as pixel art. Each symbol is painted
 * small, every pixel is snapped to a 16-colour palette (alpha becomes on/off), a one-pixel ink
 * outline is traced around the silhouette, and the result is scaled up with no smoothing.
 */
const GRID = 36; // pixels across one symbol

// an original 16-colour palette: warm darks, saturated primaries, two skin-ish tones
const PALETTE: [number, number, number][] = [
  [13, 13, 26], [42, 40, 96], [61, 59, 214], [41, 173, 255], [112, 232, 214], [36, 160, 84],
  [168, 230, 64], [255, 236, 64], [255, 170, 34], [232, 67, 46], [176, 32, 72], [255, 120, 170],
  [255, 214, 170], [146, 98, 64], [176, 176, 196], [255, 250, 236],
];
const INK = PALETTE[0];

function nearest(r: number, g: number, b: number): [number, number, number] {
  let best = PALETTE[0], bd = Infinity;
  for (const p of PALETTE) {
    const d = (p[0] - r) ** 2 * 0.3 + (p[1] - g) ** 2 * 0.59 + (p[2] - b) ** 2 * 0.11;
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

const cache = new Map<string, HTMLCanvasElement>();
const FONT_PROBE = '48px "Bagel Fat One"';

function pixelArt(reel: ReelId, value: string | number): HTMLCanvasElement {
  const key = `${reel}:${value}`;
  const hit = cache.get(key);
  if (hit) return hit;
  // paint at 4x, then let the browser box-filter down to the grid so thin lines survive
  const big = document.createElement('canvas');
  big.width = big.height = GRID * 4;
  const b = big.getContext('2d')!;
  b.scale((GRID * 4) / 100, (GRID * 4) / 100);
  chromeClassicSymbols[reel](b, value);
  const small = document.createElement('canvas');
  small.width = small.height = GRID;
  const s = small.getContext('2d', { willReadFrequently: true })!;
  s.imageSmoothingQuality = 'high';
  s.drawImage(big, 0, 0, GRID, GRID);
  const img = s.getImageData(0, 0, GRID, GRID);
  const d = img.data;
  const solid = new Uint8Array(GRID * GRID);
  for (let i = 0; i < GRID * GRID; i++) {
    const a = d[i * 4 + 3];
    if (a < 110) { d[i * 4 + 3] = 0; continue; }
    solid[i] = 1;
    // getImageData is already un-premultiplied, so edge pixels keep their true colour
    const [r, g, bl] = nearest(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
    d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = bl; d[i * 4 + 3] = 255;
  }
  // one-pixel outline: any empty pixel touching a solid one becomes ink
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const i = y * GRID + x;
      if (solid[i]) continue;
      const touch = (x > 0 && solid[i - 1]) || (x < GRID - 1 && solid[i + 1]) || (y > 0 && solid[i - GRID]) || (y < GRID - 1 && solid[i + GRID]);
      if (touch) { d[i * 4] = INK[0]; d[i * 4 + 1] = INK[1]; d[i * 4 + 2] = INK[2]; d[i * 4 + 3] = 255; }
    }
  }
  s.putImageData(img, 0, 0);
  if (!document.fonts || document.fonts.check(FONT_PROBE)) cache.set(key, small);
  return small;
}

function pixel(reel: ReelId): SymbolPainter {
  return (ctx, value) => {
    const art = pixelArt(reel, value);
    // snap to a whole number of device pixels per art pixel, so every pixel is the same size
    const unit = Math.abs(ctx.getTransform().a) || 1; // device px per symbol unit
    const n = Math.max(1, Math.floor((92 * unit) / GRID));
    const size = (GRID * n) / unit;
    const o = (100 - size) / 2;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(art, o, o, size, size);
    ctx.restore();
  };
}

export const pixelSymbols = { 0: pixel(0), 1: pixel(1), 2: pixel(2), 3: pixel(3) } as const;
