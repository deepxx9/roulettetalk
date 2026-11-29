import type { ThemePack } from '../themes/types';

type Chip = ThemePack['chips'][number];

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/** The top face of a clay chip: rim inserts, inlaid ring and a tiny die in the middle. */
export function paintChipFace(chip: Chip, size = 256): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const r = size / 2;
  ctx.translate(r, r);
  // body
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
  g.addColorStop(0, shade(chip.base, 0.25));
  g.addColorStop(0.6, chip.base);
  g.addColorStop(1, shade(chip.base, -0.25));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r - 2, 0, Math.PI * 2);
  ctx.fill();
  // edge inserts
  ctx.fillStyle = chip.insert;
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i / 6) * Math.PI * 2);
    ctx.beginPath();
    ctx.roundRect(-r * 0.14, -r + 3, r * 0.28, r * 0.2, r * 0.04);
    ctx.fill();
    ctx.restore();
  }
  // inlaid ring with stitch dashes
  ctx.strokeStyle = chip.insert;
  ctx.lineWidth = r * 0.035;
  ctx.setLineDash([r * 0.06, r * 0.05]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // centre plaque
  const pg = ctx.createRadialGradient(-r * 0.12, -r * 0.15, 0, 0, 0, r * 0.55);
  pg.addColorStop(0, '#ffffff');
  pg.addColorStop(1, shade(chip.insert, -0.12));
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
  ctx.fill();
  // tiny die
  ctx.save();
  ctx.rotate(-0.35);
  const d = r * 0.42;
  ctx.fillStyle = chip.base;
  ctx.beginPath();
  ctx.roundRect(-d / 2, -d / 2, d, d, d * 0.24);
  ctx.fill();
  ctx.fillStyle = chip.insert;
  const p = d * 0.25;
  for (const [x, y] of [[-p, -p], [p, p], [0, 0], [p, -p], [-p, p]]) {
    ctx.beginPath();
    ctx.arc(x, y, d * 0.085, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // clay sheen
  ctx.globalCompositeOperation = 'screen';
  const sh = ctx.createLinearGradient(-r, -r, r * 0.3, r * 0.3);
  sh.addColorStop(0, 'rgba(255,255,255,0.35)');
  sh.addColorStop(0.5, 'rgba(255,255,255,0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(0, 0, r - 2, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

/**
 * Pre-rendered tumbling frames: tilt goes from face-on (0) to edge-on (π/2).
 * Sprites flip their y-scale to show the other half of the rotation.
 */
export function paintChipFrames(chip: Chip, frames = 12, size = 160): HTMLCanvasElement[] {
  const face = paintChipFace(chip, 256);
  const out: HTMLCanvasElement[] = [];
  const r = size * 0.42;
  const thick = size * 0.1;
  for (let f = 0; f < frames; f++) {
    const tilt = (f / (frames - 1)) * (Math.PI / 2) * 0.97;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d')!;
    ctx.translate(size / 2, size / 2);
    const ry = Math.max(1, r * Math.cos(tilt));
    const t = thick * Math.sin(tilt);
    // edge band
    ctx.fillStyle = shade(chip.base, -0.3);
    ctx.beginPath();
    ctx.ellipse(0, t / 2, r, ry, 0, 0, Math.PI);
    ctx.lineTo(-r, -t / 2);
    ctx.ellipse(0, -t / 2, r, ry, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    // stripes on the edge where the inserts wrap around
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, t / 2, r, ry, 0, 0, Math.PI);
    ctx.lineTo(-r, -t / 2);
    ctx.ellipse(0, -t / 2, r, ry, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = chip.insert;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI + 0.25;
      const x = Math.cos(a) * r;
      ctx.fillRect(x - r * 0.08, -t, r * 0.16 * Math.abs(Math.sin(a)) + 1, t * 2 + ry);
    }
    // occlusion at the bottom of the band
    const og = ctx.createLinearGradient(0, -t / 2, 0, t / 2 + ry);
    og.addColorStop(0, 'rgba(0,0,0,0)');
    og.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = og;
    ctx.fillRect(-r, -t, r * 2, t * 2 + ry * 2);
    ctx.restore();
    // top face
    ctx.save();
    ctx.translate(0, -t / 2);
    ctx.scale(1, ry / r);
    ctx.drawImage(face, -r, -r, r * 2, r * 2);
    ctx.restore();
    out.push(c);
  }
  return out;
}

/** Cheap, portable blur: shrink and scale back up with smoothing (Safari lacks ctx.filter). */
export function softened(src: HTMLCanvasElement, factor: number): HTMLCanvasElement {
  const small = document.createElement('canvas');
  small.width = Math.max(2, Math.round(src.width / factor));
  small.height = Math.max(2, Math.round(src.height / factor));
  const sctx = small.getContext('2d')!;
  sctx.imageSmoothingQuality = 'high';
  sctx.drawImage(src, 0, 0, small.width, small.height);
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const octx = out.getContext('2d')!;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(small, 0, 0, out.width, out.height);
  return out;
}

export function paintCardFace(theme: ThemePack, rank: string, red: boolean, w = 180, h = 252): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = theme.cards.face;
  ctx.beginPath();
  ctx.roundRect(1, 1, w - 2, h - 2, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();
  const ink = red ? theme.cards.red : theme.cards.black;
  ctx.fillStyle = ink;
  ctx.font = `46px ${theme.lettering.display}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(rank, 28, 34);
  ctx.save();
  ctx.translate(w - 28, h - 34);
  ctx.rotate(Math.PI);
  ctx.fillText(rank, 0, 0);
  ctx.restore();
  // a custom suit: a fat teardrop "speech bubble" pip, the game's own mark
  const pip = (x: number, y: number, s: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.bezierCurveTo(16, -20, 24, -8, 22, 4);
    ctx.bezierCurveTo(20, 14, 10, 18, 2, 18);
    ctx.lineTo(-10, 28);
    ctx.lineTo(-7, 15);
    ctx.bezierCurveTo(-18, 10, -23, 2, -22, -6);
    ctx.bezierCurveTo(-20, -16, -12, -20, 0, -20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  pip(28, 72, 0.7);
  pip(w / 2, h / 2, 2.1);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.ellipse(w / 2 - 14, h / 2 - 14, 10, 6, -0.6, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

export function paintCardBack(theme: ThemePack, w = 180, h = 252): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = theme.cards.backTrim;
  ctx.beginPath();
  ctx.roundRect(1, 1, w - 2, h - 2, 16);
  ctx.fill();
  ctx.fillStyle = theme.cards.back;
  ctx.beginPath();
  ctx.roundRect(12, 12, w - 24, h - 24, 10);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  for (let i = -h; i < w + h; i += 18) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + h, h);
    ctx.moveTo(i + h, 0);
    ctx.lineTo(i, h);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = theme.cards.backTrim;
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2, 34, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = theme.cards.back;
  ctx.font = `40px ${theme.lettering.display}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('7', w / 2, h / 2 + 2);
  return c;
}
