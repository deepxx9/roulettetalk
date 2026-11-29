/** Shared canvas helpers for glossy, toy-like enamel symbols. */

export const INK = '#231a14';

export function rr(x: number, y: number, w: number, h: number, r: number): Path2D {
  const p = new Path2D();
  const k = Math.min(r, w / 2, h / 2);
  p.moveTo(x + k, y);
  p.arcTo(x + w, y, x + w, y + h, k);
  p.arcTo(x + w, y + h, x, y + h, k);
  p.arcTo(x, y + h, x, y, k);
  p.arcTo(x, y, x + w, y, k);
  p.closePath();
  return p;
}

export function circle(cx: number, cy: number, r: number): Path2D {
  const p = new Path2D();
  p.arc(cx, cy, r, 0, Math.PI * 2);
  return p;
}

interface Bounds { x: number; y: number; w: number; h: number }

/**
 * Fill a path like glossy enamel: thick ink outline, base colour, soft body shading,
 * a crescent of bounce light at the bottom and a crisp specular highlight at the top left.
 */
export function enamel(
  ctx: CanvasRenderingContext2D,
  path: Path2D,
  b: Bounds,
  base: string,
  light: string,
  dark: string,
  opts: { outline?: number; highlight?: boolean; shadow?: boolean } = {},
) {
  const { outline = 4.2, highlight = true, shadow = true } = opts;
  ctx.save();
  if (shadow) {
    ctx.save();
    ctx.translate(1.6, 2.6);
    ctx.fillStyle = 'rgba(60,35,20,0.28)';
    ctx.fill(path);
    ctx.restore();
  }
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = outline;
  ctx.strokeStyle = INK;
  ctx.stroke(path);

  ctx.save();
  ctx.clip(path);
  const g = ctx.createRadialGradient(b.x + b.w * 0.35, b.y + b.h * 0.3, 0, b.x + b.w * 0.5, b.y + b.h * 0.55, Math.max(b.w, b.h) * 0.75);
  g.addColorStop(0, light);
  g.addColorStop(0.45, base);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.fill(path);
  // bounce light crescent
  const bl = ctx.createLinearGradient(0, b.y + b.h * 0.7, 0, b.y + b.h);
  bl.addColorStop(0, 'rgba(255,220,180,0)');
  bl.addColorStop(1, 'rgba(255,214,170,0.35)');
  ctx.fillStyle = bl;
  ctx.fill(path);
  if (highlight) {
    ctx.globalCompositeOperation = 'screen';
    const hx = b.x + b.w * 0.32;
    const hy = b.y + b.h * 0.24;
    const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, Math.max(4, Math.min(b.w, b.h) * 0.32));
    hg.addColorStop(0, 'rgba(255,255,255,0.95)');
    hg.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    hg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.ellipse(hx, hy, b.w * 0.3, b.h * 0.2, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // inner rim light for the "clay" thickness
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.save();
  ctx.clip(path);
  ctx.translate(-0.8, -0.8);
  ctx.stroke(path);
  ctx.restore();
  ctx.restore();
}

/** Small hard specular dot, the "toy plastic" glint. */
export function glint(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot = -0.6) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.55, rot, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function lettering(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  font: string,
  outline = INK,
  outlineW = 3,
) {
  ctx.save();
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = outlineW;
  ctx.strokeStyle = outline;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}
