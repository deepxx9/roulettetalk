import { useEffect, useRef } from 'react';
import { Application, Container, Sprite, Texture } from 'pixi.js';
import type { ThemePack } from '../themes/types';
import { paintCardBack, paintCardFace, softened } from './chipArt';
import { sfx } from '../audio/sfx';

interface Bit {
  s: Sprite;
  kind: 'chip' | 'card';
  frames?: Texture[][]; // [blurLevel][frame]
  face?: Texture[];
  back?: Texture[];
  z: number;
  x: number; y: number; vx: number; vy: number;
  rot: number; vr: number;
  tumble: number; vt: number;
  blur: number;
}

const FRAMES = 12;

/** Builds every texture up front so the celebration itself never stalls. */
function buildTextures(theme: ThemePack) {
  // the reel symbols themselves burst out: golden 7s, cherries, bells, dice, mics, bombs
  const picks: [0 | 1 | 2 | 3, string | number][] = [[0, 'philosophical'], [0, 'philosophical'], [0, 'easy'], [0, 'medium'], [3, 'double'], [3, 'straight'], [2, 10], [1, 60]];
  const chipSets = picks.map(([reel, v]) => {
    const c = document.createElement('canvas');
    c.width = c.height = 160;
    const ctx = c.getContext('2d')!;
    ctx.translate(8, 8);
    ctx.scale(1.44, 1.44);
    theme.symbols[reel](ctx, v);
    // one texture per blur level; tumbling is a y-flip, so every "frame" is the same image
    return [c, softened(c, 4), softened(c, 9)].map((lvl) => Array.from({ length: FRAMES }, () => Texture.from(lvl)));
  });
  // paper confetti
  const confetti = theme.particles.confetti.map((col) => {
    const c = document.createElement('canvas');
    c.width = 40; c.height = 60;
    const ctx = c.getContext('2d')!;
    // same outline colour as the machine's own confetti
    ctx.fillStyle = col; ctx.strokeStyle = theme.skin['--m-ink'] ?? theme.machine.reelInk; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(4, 4, 32, 52, 4); ctx.fill(); ctx.stroke();
    return [c, softened(c, 3), softened(c, 6)].map((lvl) => Array.from({ length: FRAMES }, () => Texture.from(lvl)));
  });
  chipSets.push(...confetti, ...confetti);
  const ranks: [string, boolean][] = [['A', true], ['7', false], ['K', true], ['Q', false], ['A', false]];
  const faces = ranks.map(([r, red]) => {
    const f = paintCardFace(theme, r, red);
    return [f, softened(f, 4), softened(f, 9)].map((c) => Texture.from(c));
  });
  const backC = paintCardBack(theme);
  const back = [backC, softened(backC, 4), softened(backC, 9)].map((c) => Texture.from(c));
  return { chipSets, faces, back };
}

export interface JackpotProps {
  theme: ThemePack;
  intensity: number; // 0..1.5, from the motion setting
  mega: boolean;
  onDone: () => void;
}

/**
 * The jackpot cut: black void, clay chips and cards tumbling past the lens.
 * Depth of field is faked per sprite: far and very near bits use pre-softened textures.
 */
export default function JackpotScene({ theme, intensity, mega, onDone }: JackpotProps) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let disposed = false;
    const app = new Application();
    let raf = 0;
    let initDone: Promise<unknown> = Promise.resolve();
    (async () => {
      initDone = app.init({ preference: 'webgl', resizeTo: host.current!, backgroundAlpha: 0, antialias: true, resolution: Math.min(2, devicePixelRatio), autoDensity: true });
      await initDone;
      if (disposed) return;
      host.current!.appendChild(app.canvas);
      const tex = buildTextures(theme);
      const world = new Container();
      app.stage.addChild(world);
      const W = () => app.screen.width;
      const H = () => app.screen.height;
      const bits: Bit[] = [];
      const count = Math.round((mega ? 120 : 80) * Math.max(0.4, intensity));

      const spawn = (fromBelow: boolean) => {
        const z = Math.random();
        const isCard = Math.random() < 0.22;
        const blur = z < 0.28 ? 2 : z > 0.9 ? 1 : 0;
        let s: Sprite;
        let b: Bit;
        const base = { z, rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 5, tumble: Math.random() * Math.PI * 2, vt: (Math.random() * 4 + 2) * (Math.random() < 0.5 ? -1 : 1), blur };
        const x = fromBelow ? W() * (0.3 + Math.random() * 0.4) : Math.random() * W();
        const y = fromBelow ? H() + 60 : -80 - Math.random() * H() * 0.6;
        const speed = 0.6 + z * 0.9;
        const vx = fromBelow ? (Math.random() - 0.5) * W() * 1.4 : (Math.random() - 0.5) * 120;
        const vy = fromBelow ? -(H() * (1.4 + Math.random() * 0.9)) * speed : 80 + Math.random() * 160;
        if (isCard) {
          const face = tex.faces[Math.floor(Math.random() * tex.faces.length)];
          s = new Sprite(face[blur]);
          b = { s, kind: 'card', face, back: tex.back, x, y, vx, vy, ...base };
        } else {
          const set = tex.chipSets[Math.floor(Math.random() * tex.chipSets.length)];
          s = new Sprite(set[blur][0]);
          b = { s, kind: 'chip', frames: set, x, y, vx, vy, ...base };
        }
        s.anchor.set(0.5);
        const scale = (0.35 + z * z * 1.6) * (Math.min(W(), H()) / 700);
        s.scale.set(scale);
        s.alpha = 0.55 + z * 0.45;
        (s as Sprite & { baseScale: number }).baseScale = scale;
        bits.push(b);
      };

      for (let i = 0; i < count * 0.65; i++) spawn(true);
      for (let i = 0; i < count * 0.35; i++) spawn(false);
      // far to near so near bits draw on top
      bits.sort((a, b) => a.z - b.z).forEach((b) => world.addChild(b.s));

      let t = 0;
      let lastClack = 0;
      const g = 1500;
      app.ticker.add((tk) => {
        const dt = Math.min(0.05, tk.deltaMS / 1000);
        t += dt;
        for (const b of bits) {
          const k = 0.4 + b.z * 0.8; // parallax: near things move faster
          b.vy += g * dt * k;
          b.vx *= 1 - 0.6 * dt;
          b.vy *= 1 - (b.kind === 'card' ? 1.6 : 0.4) * dt; // cards flutter
          if (b.kind === 'card') b.vx += Math.sin(t * 3 + b.rot) * 90 * dt;
          b.x += b.vx * dt * k;
          b.y += b.vy * dt * k;
          b.rot += b.vr * dt;
          b.tumble += b.vt * dt;
          const s = b.s;
          s.position.set(b.x, b.y);
          s.rotation = b.rot;
          const base = (s as Sprite & { baseScale: number }).baseScale;
          const c = Math.cos(b.tumble);
          if (b.kind === 'chip' && b.frames) {
            s.texture = b.frames[b.blur][0];
            // flat cartoon tumble: squash through the flip like a coin
            s.scale.set(base * Math.max(0.12, Math.abs(c)), base);
          } else if (b.face && b.back) {
            s.texture = c >= 0 ? b.face[b.blur] : b.back[b.blur];
            s.scale.set(base * Math.max(0.04, Math.abs(c)), base);
          }
        }
        if (t - lastClack > 0.12 && t < 2.6) {
          lastClack = t;
          sfx(Math.random() < 0.7 ? 'chipClack' : 'cardFlick', { volume: 0.35 + Math.random() * 0.3, pan: Math.random() * 1.6 - 0.8 });
        }
      });
      raf = window.setTimeout(() => { if (!disposed) onDone(); }, mega ? 5200 : 4300);
    })();
    return () => {
      disposed = true;
      clearTimeout(raf);
      // never destroy mid-init: Pixi shares init state between apps and the next one would hang
      initDone.then(() => app.destroy(true, { children: true, texture: true })).catch(() => undefined);
    };
  }, [theme, intensity, mega, onDone]);
  return <div ref={host} className="jackpot-canvas" />;
}
