/** Shared canvas helpers for glossy, toy-like enamel symbols. */

export const INK = '#1b0b33';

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
 * Flat cartoon fill: thick ink outline, flat base colour, one hard-edged shade on the lower
 * right and one hard highlight on the upper left. No gradients.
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
  const { outline = 4.6, highlight = true } = opts;
  ctx.save();
  ctx.fillStyle = base;
  ctx.fill(path);
  ctx.save();
  ctx.clip(path);
  // cel shade: the same shape nudged up-left, cut out of the body, leaves a crisp lower-right band
  ctx.fillStyle = dark;
  ctx.globalAlpha = 0.55;
  ctx.fillRect(b.x - 10, b.y - 10, b.w + 20, b.h + 20);
  ctx.globalAlpha = 1;
  ctx.translate(-Math.max(2.4, b.w * 0.07), -Math.max(2.4, b.h * 0.08));
  ctx.fillStyle = base;
  ctx.fill(path);
  ctx.restore();
  if (highlight) {
    ctx.save();
    ctx.clip(path);
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.ellipse(b.x + b.w * 0.3, b.y + b.h * 0.24, Math.max(2, b.w * 0.14), Math.max(1.4, b.h * 0.08), -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = outline;
  ctx.strokeStyle = INK;
  ctx.stroke(path);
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
