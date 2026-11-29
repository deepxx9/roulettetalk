import { useEffect, useRef, useState } from 'react';
import type { ThemePack } from '../themes/types';
import { FACES, LABELS, resultValue, type ReelId } from '../game/reels';
import { paintStrip, CELL, CELL_ASPECT } from '../machine/reelTexture';
import { rig, TAU } from '../machine/rig';
import { leverInput } from '../machine/leverInput';
import { useGame } from '../state/game';
import { fx } from './fx';

const BULBS = 22;

function label(reel: ReelId, v: string | number): string {
  const table = [LABELS.difficulty, LABELS.time, LABELS.prep, LABELS.twist][reel] as Record<string | number, string>;
  return table[v] ?? '';
}

/**
 * One reel: a canvas that scrolls a pre-painted strip. Fast spins stack offset copies of the strip
 * for motion blur, and each stop gives the strip a little vertical jolt.
 */
function Reel({ theme, reel }: { theme: ThemePack; reel: ReelId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const strip = paintStrip(theme, reel, CELL);
    const stripH = strip.height;
    let last = rig.reelAngle[reel];
    let lastT = performance.now();
    let raf = 0;
    const draw = (now: number) => {
      const dt = Math.max(1 / 240, (now - lastT) / 1000);
      lastT = now;
      if (rig.reelMode[reel] === 'free') rig.reelAngle[reel] += rig.reelVel[reel] * dt;
      const a = rig.reelAngle[reel];
      const vel = Math.abs(a - last) / dt;
      last = a;
      // fit canvas to its CSS size once per change
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const dpr = Math.min(2, devicePixelRatio || 1);
      if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      const scale = canvas.width / CELL;
      const sH = stripH * scale;
      const t = ((a / TAU) % 1 + 1) % 1;
      const jolt = rig.reelBounce[reel] * 6 * dpr;
      const base = canvas.height / 2 - (1 - t) * sH + jolt;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const blur = Math.min(26, vel * 0.9) * dpr;
      const copies = blur > 2 ? 5 : 1;
      for (let c = 0; c < copies; c++) {
        const off = copies > 1 ? (c / (copies - 1) - 0.5) * blur : 0;
        ctx.globalAlpha = copies > 1 ? 1 / copies + 0.12 : 1;
        let y = (((base + off) % sH) + sH) % sH - sH;
        for (; y < canvas.height; y += sH) ctx.drawImage(strip, 0, y, canvas.width, sH);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [theme, reel]);
  return <canvas ref={ref} className="m2-reel" style={{ aspectRatio: `1 / ${CELL_ASPECT * 2.55}` }} aria-hidden />;
}

/** Bulbs, squash, wobble and lever travel are driven from the shared rig every frame. */
function useRigLoop(root: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    let raf = 0;
    const loop = (now: number) => {
      const el = root.current;
      if (el) {
        const t = now / 1000;
        const s = rig.squash;
        el.style.setProperty('--sx', String(1 + s * 0.6));
        el.style.setProperty('--sy', String(1 - s));
        el.style.setProperty('--rot', `${rig.wobble * 57.3}deg`);
        el.style.setProperty('--hop', `${-rig.hop * 120}px`);
        el.style.setProperty('--shake-x', `${(Math.random() - 0.5) * rig.shake * 14}px`);
        el.style.setProperty('--shake-y', `${(Math.random() - 0.5) * rig.shake * 10}px`);
        el.style.setProperty('--lever', String(rig.lever));
        el.style.setProperty('--arm', String(Math.cos(rig.lever * 2.55)));
        el.style.setProperty('--ball', String(1 + rig.lever * 0.4 + rig.leverHover * 0.05));
        el.style.setProperty('--flash', String(rig.marqueeFlash));
        el.style.setProperty('--push', String(rig.camPush));
        const bulbs = el.querySelectorAll<HTMLElement>('.m2-bulb');
        bulbs.forEach((b, i) => {
          let on = 0;
          switch (rig.bulbMode) {
            case 'idle': on = Math.sin(t * 2.4 - i * 0.6) > 0.2 ? 1 : 0; break;
            case 'spin': on = (Math.floor(t * 14) + i) % 3 === 0 ? 1 : 0; break;
            case 'tease': on = (Math.floor(t * 22) + i) % 2 === 0 ? 1 : 0; break;
            case 'win': on = Math.floor(t * 8) % 2 === i % 2 ? 1 : 0; break;
            case 'jackpot': on = Math.floor(t * 16) % 2 === 0 ? 1 : 0; break;
            case 'sweep': on = ((i % (BULBS / 2)) + 0.5) / (BULBS / 2) <= rig.bulbSweep ? 1 : 0; break;
            default: on = 0;
          }
          b.dataset.on = on ? '1' : '0';
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [root]);
}

function Plates() {
  const result = useGame((s) => s.result);
  const [shown, setShown] = useState([false, false, false, false]);
  useEffect(() => {
    if (!result) { setShown([false, false, false, false]); return; }
    let raf = 0;
    const poll = () => {
      setShown(rig.plates.map((p) => p === 1));
      if (rig.plates.some((p) => p !== 1)) raf = requestAnimationFrame(poll);
    };
    poll();
    return () => cancelAnimationFrame(raf);
  }, [result]);
  return (
    <div className="m2-plates" aria-live="polite">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={`m2-plate ${shown[i] && result ? 'is-on' : ''}`}>
          <span>{result ? label(i as ReelId, resultValue(result, i as ReelId)) : ''}</span>
        </div>
      ))}
    </div>
  );
}

export default function Machine2D({ theme }: { theme: ThemePack }) {
  const root = useRef<HTMLDivElement>(null);
  useRigLoop(root);
  useEffect(() => fx.attach(root.current!), []);
  useEffect(() => fx.palette(theme.particles.confetti), [theme]);
  const title = theme.lettering.marqueeText;
  return (
    <div className="m2" ref={root} data-faces={FACES}>
      <div className="m2-spot" aria-hidden />
      <div className="m2-shadow" aria-hidden />
      <div className="m2-squash">
        <div className="m2-marquee">
          {Array.from({ length: BULBS }, (_, i) => {
            const row = i < BULBS / 2 ? 0 : 1;
            const k = i % (BULBS / 2);
            return <i key={i} className="m2-bulb" style={{ left: `${((k + 0.5) / (BULBS / 2)) * 100}%`, top: row ? 'calc(100% - 8px)' : '8px' }} />;
          })}
          <h1 className="m2-title glitch" data-text={title} aria-label={title}>
            {/* one span per letter so the intro can pop them in one by one */}
            {[...title].map((ch, i) => <span key={i} className="m2-ch" style={{ '--i': i } as React.CSSProperties} aria-hidden>{ch}</span>)}
          </h1>
        </div>
        <div className="m2-body">
          <div className="m2-window">
            <div className="m2-reels">
              {[0, 1, 2, 3].map((i) => <Reel key={i} theme={theme} reel={i as ReelId} />)}
            </div>
            <div className="m2-glass" aria-hidden />
            <span className="m2-payline is-left" aria-hidden />
            <span className="m2-payline is-right" aria-hidden />
          </div>
          <Plates />
          <div className="m2-foot" aria-hidden />
        </div>
        <div className="m2-lever"
          onPointerDown={(e) => { e.preventDefault(); leverInput.begin(e.clientY); }}
          role="button" tabIndex={-1} aria-label="Lever: drag down to pull">
          <span className="m2-hub" />
          <span className="m2-arm" />
          <span className="m2-ball" />
        </div>
      </div>
      <div className="m2-fx" aria-hidden />
    </div>
  );
}
