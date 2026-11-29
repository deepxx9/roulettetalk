import type { SymbolPainter } from '../types';
import { INK, circle, enamel, glint, lettering, rr } from './paint';

const DISPLAY = '"Bagel Fat One", "Nunito Variable", sans-serif';

const RED = ['#d8262f', '#ff7a66', '#7a0d16'] as const;
const GOLD = ['#e9b23b', '#fff0a8', '#93600f'] as const;
const TEAL = ['#14908c', '#7fe3d6', '#0a4a48'] as const;
const BLACK = ['#2b2522', '#7d726b', '#0a0807'] as const;
const IVORY = ['#fbf3e1', '#ffffff', '#c9b796'] as const;
const GREEN = ['#4f8f2b', '#b6e27a', '#1f4510'] as const;

function burst(ctx: CanvasRenderingContext2D, cx: number, cy: number, r1: number, r2: number, n: number, color: string) {
  const p = new Path2D();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? r1 : r2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    i ? p.lineTo(x, y) : p.moveTo(x, y);
  }
  p.closePath();
  ctx.save();
  ctx.fillStyle = color;
  ctx.fill(p);
  ctx.restore();
}

/* ---------------- Reel 1: difficulty ---------------- */

function cherries(ctx: CanvasRenderingContext2D) {
  // stems first so the fruit overlaps them
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  const stems = new Path2D();
  stems.moveTo(33, 62);
  stems.bezierCurveTo(36, 44, 46, 30, 60, 20);
  stems.moveTo(66, 66);
  stems.bezierCurveTo(66, 48, 63, 34, 60, 20);
  ctx.stroke(stems);
  ctx.strokeStyle = GREEN[0];
  ctx.lineWidth = 4;
  ctx.stroke(stems);
  ctx.restore();
  // leaf
  const leaf = new Path2D();
  leaf.moveTo(60, 21);
  leaf.bezierCurveTo(68, 8, 84, 10, 88, 16);
  leaf.bezierCurveTo(82, 26, 68, 28, 60, 21);
  enamel(ctx, leaf, { x: 60, y: 9, w: 28, h: 19 }, GREEN[0], GREEN[1], GREEN[2], { outline: 3.4 });
  ctx.save();
  ctx.strokeStyle = 'rgba(20,50,10,0.7)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(62, 21);
  ctx.quadraticCurveTo(74, 16, 85, 16);
  ctx.stroke();
  ctx.restore();
  const left = circle(32, 68, 18);
  const right = circle(66, 72, 17);
  enamel(ctx, left, { x: 14, y: 50, w: 36, h: 36 }, RED[0], RED[1], RED[2]);
  enamel(ctx, right, { x: 49, y: 55, w: 34, h: 34 }, RED[0], RED[1], RED[2]);
  glint(ctx, 25, 60, 4.2);
  glint(ctx, 60, 64, 3.8);
}

function bell(ctx: CanvasRenderingContext2D) {
  const body = new Path2D();
  body.moveTo(50, 18);
  body.bezierCurveTo(33, 18, 28, 32, 27, 48);
  body.bezierCurveTo(26, 60, 22, 66, 15, 72);
  body.bezierCurveTo(13, 76, 16, 79, 22, 79);
  body.lineTo(78, 79);
  body.bezierCurveTo(84, 79, 87, 76, 85, 72);
  body.bezierCurveTo(78, 66, 74, 60, 73, 48);
  body.bezierCurveTo(72, 32, 67, 18, 50, 18);
  body.closePath();
  const clapper = circle(50, 83, 7.5);
  enamel(ctx, clapper, { x: 42, y: 75, w: 15, h: 15 }, GOLD[0], GOLD[1], GOLD[2], { outline: 3.6 });
  const knob = circle(50, 15, 6);
  enamel(ctx, knob, { x: 44, y: 9, w: 12, h: 12 }, GOLD[0], GOLD[1], GOLD[2], { outline: 3.6, highlight: false });
  enamel(ctx, body, { x: 15, y: 18, w: 70, h: 61 }, GOLD[0], GOLD[1], GOLD[2]);
  // rim band
  const band = rr(18, 68, 64, 8, 4);
  ctx.save();
  ctx.clip(body);
  ctx.fillStyle = 'rgba(147,96,15,0.55)';
  ctx.fill(band);
  ctx.restore();
  glint(ctx, 38, 32, 4.5, -1);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(34, 44);
  ctx.quadraticCurveTo(33, 54, 30, 60);
  ctx.stroke();
  ctx.restore();
}

function bars(ctx: CanvasRenderingContext2D) {
  const ys = [17, 41, 65];
  ys.forEach((y, i) => {
    const w = 72 - i * 0;
    const p = rr(50 - w / 2, y, w, 19, 8);
    enamel(ctx, p, { x: 50 - w / 2, y, w, h: 19 }, BLACK[0], BLACK[1], BLACK[2], { outline: 3.4 });
    lettering(ctx, 'BAR', 50, y + 10.5, 15, GOLD[1], DISPLAY, '#5a3a08', 2.2);
  });
}

function seven(ctx: CanvasRenderingContext2D) {
  burst(ctx, 50, 52, 30, 47, 14, 'rgba(216,38,47,0.18)');
  const p = new Path2D();
  p.moveTo(20, 14);
  p.lineTo(82, 14);
  p.quadraticCurveTo(87, 14, 86, 20);
  p.lineTo(84, 32);
  p.bezierCurveTo(70, 46, 62, 64, 61, 84);
  p.quadraticCurveTo(61, 90, 55, 90);
  p.lineTo(35, 90);
  p.quadraticCurveTo(29, 90, 30, 84);
  p.bezierCurveTo(33, 64, 41, 50, 52, 37);
  p.lineTo(28, 37);
  p.quadraticCurveTo(23, 37, 22, 32);
  p.lineTo(16, 20);
  p.quadraticCurveTo(15, 14, 20, 14);
  p.closePath();
  enamel(ctx, p, { x: 15, y: 14, w: 72, h: 76 }, GOLD[0], GOLD[1], GOLD[2], { outline: 5.4 });
  // red inlay that follows the stroke, like a printed bevel
  ctx.save();
  ctx.clip(p);
  ctx.strokeStyle = RED[0];
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(24, 22);
  ctx.lineTo(76, 22);
  ctx.bezierCurveTo(60, 40, 50, 60, 47, 84);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(24, 19.5);
  ctx.lineTo(77, 19.5);
  ctx.stroke();
  ctx.restore();
  glint(ctx, 28, 19, 3.6, 0);
  // the "thinking" bubbles that make it Philosophical
  [
    [89, 46, 4.4],
    [93, 35, 3.2],
    [95, 26, 2.2],
  ].forEach(([x, y, r]) => enamel(ctx, circle(x, y, r), { x: x - r, y: y - r, w: r * 2, h: r * 2 }, IVORY[0], IVORY[1], IVORY[2], { outline: 2, shadow: false }));
}

const difficulty: SymbolPainter = (ctx, v) => {
  if (v === 'easy') cherries(ctx);
  else if (v === 'medium') bell(ctx);
  else if (v === 'hard') bars(ctx);
  else seven(ctx);
};

/* ---------------- Reel 2: speaking time (stopwatch) ---------------- */

const FRACTION: Record<number, number> = { 30: 0.1, 60: 0.2, 120: 0.4, 300: 1 };

const speakTime: SymbolPainter = (ctx, v) => {
  const n = Number(v);
  // crown and side button
  enamel(ctx, rr(43, 11, 14, 9, 3), { x: 43, y: 11, w: 14, h: 9 }, BLACK[0], BLACK[1], BLACK[2], { outline: 3, highlight: false });
  enamel(ctx, rr(46, 18, 8, 6, 2), { x: 46, y: 18, w: 8, h: 6 }, IVORY[0], IVORY[1], IVORY[2], { outline: 2.6, highlight: false, shadow: false });
  ctx.save();
  ctx.translate(74, 30);
  ctx.rotate(0.75);
  enamel(ctx, rr(-4, -5, 8, 10, 2.5), { x: -4, y: -5, w: 8, h: 10 }, BLACK[0], BLACK[1], BLACK[2], { outline: 2.6, highlight: false });
  ctx.restore();
  const cx = 50, cy = 57, r = 32;
  enamel(ctx, circle(cx, cy, r), { x: cx - r, y: cy - r, w: r * 2, h: r * 2 }, TEAL[0], TEAL[1], TEAL[2], { outline: 4.6 });
  const fr = 24.5;
  const face = circle(cx, cy, fr);
  ctx.save();
  ctx.fillStyle = IVORY[0];
  ctx.fill(face);
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = INK;
  ctx.stroke(face);
  // filled time wedge
  const f = FRACTION[n] ?? 0.2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, fr - 2.5, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2 - (f === 1 ? 0.0001 : 0));
  ctx.closePath();
  ctx.fillStyle = f === 1 ? 'rgba(216,38,47,0.32)' : 'rgba(216,38,47,0.85)';
  ctx.fill();
  // ticks
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.lineWidth = i % 3 === 0 ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(a) * (fr - 2), cy - Math.cos(a) * (fr - 2));
    ctx.lineTo(cx + Math.sin(a) * (fr - (i % 3 === 0 ? 6 : 4)), cy - Math.cos(a) * (fr - (i % 3 === 0 ? 6 : 4)));
    ctx.stroke();
  }
  ctx.restore();
  const big = n >= 120 ? String(n / 60) : String(n);
  const unit = n >= 120 ? 'min' : 'sec';
  lettering(ctx, big, cx, cy - 2, big.length > 1 ? 22 : 26, '#ffffff', DISPLAY, INK, 4.4);
  lettering(ctx, unit, cx, cy + 14, 8.5, INK, DISPLAY, IVORY[0], 2.5);
  glint(ctx, 31, 39, 3.6);
};

/* ---------------- Reel 3: prep time (fuse) ---------------- */

function spark(ctx: CanvasRenderingContext2D, x: number, y: number, s = 1) {
  burst(ctx, x, y, 3.5 * s, 9 * s, 8, '#ffb43d');
  burst(ctx, x, y, 2 * s, 5.5 * s, 8, '#fff6c4');
}

function bomb(ctx: CanvasRenderingContext2D, fuse: Path2D, end: [number, number], label: string) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.stroke(fuse);
  ctx.strokeStyle = '#d9b98a';
  ctx.lineWidth = 3;
  ctx.setLineDash([3, 2.5]);
  ctx.stroke(fuse);
  ctx.restore();
  enamel(ctx, rr(52, 29, 14, 11, 3), { x: 52, y: 29, w: 14, h: 11 }, BLACK[0], BLACK[1], BLACK[2], { outline: 3, highlight: false });
  const b = circle(44, 61, 27);
  enamel(ctx, b, { x: 17, y: 34, w: 54, h: 54 }, BLACK[0], BLACK[1], BLACK[2], { outline: 4.6 });
  glint(ctx, 33, 48, 5, -0.7);
  lettering(ctx, label, 46, 66, 21, IVORY[0], DISPLAY, INK, 4);
  spark(ctx, end[0], end[1]);
}

const prep: SymbolPainter = (ctx, v) => {
  const n = Number(v);
  if (n === 0) {
    // instant: a chunky lightning bolt
    const p = new Path2D();
    p.moveTo(58, 9);
    p.lineTo(24, 54);
    p.lineTo(46, 54);
    p.lineTo(36, 92);
    p.lineTo(77, 40);
    p.lineTo(55, 40);
    p.lineTo(66, 9);
    p.closePath();
    burst(ctx, 50, 50, 24, 40, 10, 'rgba(255,180,61,0.25)');
    enamel(ctx, p, { x: 24, y: 9, w: 53, h: 83 }, '#ffb43d', '#fff3b8', '#b4560c', { outline: 4.6 });
    glint(ctx, 50, 24, 3);
    return;
  }
  const fuse = new Path2D();
  if (n === 10) {
    fuse.moveTo(60, 32);
    fuse.quadraticCurveTo(66, 20, 76, 18);
    bomb(ctx, fuse, [78, 17], '10');
  } else {
    fuse.moveTo(60, 32);
    fuse.bezierCurveTo(64, 18, 80, 24, 78, 33);
    fuse.bezierCurveTo(76, 42, 88, 42, 88, 30);
    fuse.bezierCurveTo(88, 18, 80, 10, 90, 7);
    bomb(ctx, fuse, [90, 8], '30');
  }
};

/* ---------------- Reel 4: twist ---------------- */

function microphone(ctx: CanvasRenderingContext2D) {
  // stand yoke
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.arc(50, 44, 25, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.strokeStyle = '#c9ced2';
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.restore();
  enamel(ctx, rr(45, 66, 10, 16, 3), { x: 45, y: 66, w: 10, h: 16 }, '#cfd3d6', '#ffffff', '#6d7378', { outline: 3.4, highlight: false });
  enamel(ctx, rr(30, 80, 40, 10, 5), { x: 30, y: 80, w: 40, h: 10 }, BLACK[0], BLACK[1], BLACK[2], { outline: 3.6 });
  // capsule head
  const head = rr(31, 8, 38, 58, 19);
  enamel(ctx, head, { x: 31, y: 8, w: 38, h: 58 }, '#cfd3d6', '#ffffff', '#5d6368', { outline: 4.6 });
  ctx.save();
  ctx.clip(head);
  ctx.strokeStyle = 'rgba(35,26,20,0.55)';
  ctx.lineWidth = 1.3;
  for (let y = 14; y < 64; y += 4.2) {
    ctx.beginPath();
    ctx.moveTo(30, y);
    ctx.lineTo(70, y);
    ctx.stroke();
  }
  ctx.fillStyle = RED[0];
  ctx.fillRect(30, 34, 40, 7);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(29, 34, 42, 7);
  ctx.restore();
  ctx.lineWidth = 4.6;
  ctx.strokeStyle = INK;
  ctx.stroke(head);
  glint(ctx, 40, 18, 4, -0.9);
}

function zippedLips(ctx: CanvasRenderingContext2D) {
  const p = new Path2D();
  p.moveTo(8, 50);
  p.bezierCurveTo(18, 30, 34, 26, 42, 32);
  p.quadraticCurveTo(50, 37, 58, 32);
  p.bezierCurveTo(66, 26, 82, 30, 92, 50);
  p.bezierCurveTo(80, 74, 64, 80, 50, 80);
  p.bezierCurveTo(36, 80, 20, 74, 8, 50);
  p.closePath();
  enamel(ctx, p, { x: 8, y: 26, w: 84, h: 54 }, RED[0], RED[1], RED[2], { outline: 4.6 });
  // zipper track
  ctx.save();
  ctx.clip(p);
  ctx.fillStyle = '#5c0911';
  ctx.fillRect(0, 47, 100, 7);
  ctx.restore();
  ctx.save();
  for (let x = 14; x <= 86; x += 5) {
    const t = rr(x - 1.6, 46.5 + ((x / 5) % 2 ? 0 : 2.4), 3.2, 5.6, 1);
    ctx.fillStyle = '#e8e2d8';
    ctx.fill(t);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.8;
    ctx.stroke(t);
  }
  ctx.restore();
  // pull tab
  const tab = rr(72, 47, 11, 20, 4);
  enamel(ctx, tab, { x: 72, y: 47, w: 11, h: 20 }, '#cfd3d6', '#ffffff', '#6d7378', { outline: 3 });
  ctx.save();
  ctx.fillStyle = INK;
  ctx.fill(rr(75.5, 56, 4, 7, 2));
  ctx.restore();
  glint(ctx, 26, 38, 3.4, -0.3);
}

function swapArrows(ctx: CanvasRenderingContext2D) {
  const arc = (rot: number, colors: readonly string[]) => {
    ctx.save();
    ctx.translate(50, 50);
    ctx.rotate(rot);
    const p = new Path2D();
    // a fat curved arrow sweeping across the top half
    p.moveTo(-34, 2);
    p.bezierCurveTo(-32, -26, 10, -40, 28, -20);
    p.lineTo(34, -27);
    p.quadraticCurveTo(38, -30, 39, -25);
    p.lineTo(40, -2);
    p.quadraticCurveTo(40, 2, 36, 2);
    p.lineTo(14, 2);
    p.quadraticCurveTo(9, 1, 12, -3);
    p.lineTo(17, -9);
    p.bezierCurveTo(4, -22, -18, -14, -20, 2);
    p.quadraticCurveTo(-21, 6, -26, 6);
    p.lineTo(-30, 6);
    p.quadraticCurveTo(-34, 6, -34, 2);
    p.closePath();
    enamel(ctx, p, { x: -34, y: -40, w: 74, h: 46 }, colors[0], colors[1], colors[2], { outline: 4.2 });
    ctx.restore();
  };
  arc(0, RED);
  arc(Math.PI, TEAL);
  glint(ctx, 30, 26, 3.2, -0.3);
}

function die(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const p = rr(-s / 2, -s / 2, s, s, s * 0.22);
  enamel(ctx, p, { x: -s / 2, y: -s / 2, w: s, h: s }, IVORY[0], IVORY[1], IVORY[2], { outline: 4 });
  const d = s * 0.25;
  const pips = [
    [-d, -d], [-d, 0], [-d, d],
    [d, -d], [d, 0], [d, d],
  ];
  pips.forEach(([px, py]) => {
    const pip = circle(px, py, s * 0.085);
    ctx.fillStyle = RED[0];
    ctx.fill(pip);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fill(circle(px + 0.5, py + 0.8, s * 0.05));
  });
  ctx.restore();
}

const twist: SymbolPainter = (ctx, v) => {
  if (v === 'straight') microphone(ctx);
  else if (v === 'noFiller') zippedLips(ctx);
  else if (v === 'opposite') swapArrows(ctx);
  else {
    burst(ctx, 50, 52, 26, 44, 12, 'rgba(216,38,47,0.14)');
    die(ctx, 34, 56, 38, -0.28);
    die(ctx, 66, 46, 38, 0.22);
  }
};

export const chromeClassicSymbols = { 0: difficulty, 1: speakTime, 2: prep, 3: twist } as const;
