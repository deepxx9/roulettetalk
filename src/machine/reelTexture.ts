import { FACES, STRIPS, type ReelId } from '../game/reels';
import type { ThemePack } from '../themes/types';

export const CELL = 256;

/** Paints a whole reel strip, cells stacked vertically: face i occupies rows [i*CELL, (i+1)*CELL). */
export function paintStrip(theme: ThemePack, reel: ReelId, cell = CELL): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = cell;
  c.height = cell * FACES;
  const ctx = c.getContext('2d')!;
  const strip = STRIPS[reel] as readonly (string | number)[];
  for (let i = 0; i < FACES; i++) {
    ctx.save();
    ctx.translate(0, i * cell);
    paintCell(ctx, theme, reel, strip[i], cell);
    ctx.restore();
  }
  return c;
}

export function paintCell(ctx: CanvasRenderingContext2D, theme: ThemePack, reel: ReelId, value: string | number, cell = CELL) {
  // paper with a faint printed tooth
  ctx.fillStyle = theme.machine.reelPaper;
  ctx.fillRect(0, 0, cell, cell);
  const rnd = mulberry(reel * 977 + String(value).length * 31);
  ctx.fillStyle = 'rgba(120,90,50,0.05)';
  for (let k = 0; k < 220; k++) ctx.fillRect(rnd() * cell, rnd() * cell, 1.2, 1.2);
  // divider between faces
  ctx.fillStyle = 'rgba(80,55,30,0.18)';
  ctx.fillRect(0, 0, cell, 2);
  ctx.save();
  const pad = cell * 0.08;
  ctx.translate(pad, pad);
  ctx.scale((cell - pad * 2) / 100, (cell - pad * 2) / 100);
  theme.symbols[reel](ctx, value);
  ctx.restore();
}

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
