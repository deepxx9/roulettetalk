import { reducedMotionNow, useSettings } from '../state/settings';

/**
 * Cartoon effects layered on the 2D machine: RGB-split glitches, impact sparks on reel stops,
 * and confetti. Everything is skipped under reduced motion.
 */
let COLORS = ['#ffd23f', '#ff4f6d', '#23c9b6', '#fff4dc', '#b388ff'];

let root: HTMLElement | null = null;

function on() {
  return !!root && !reducedMotionNow() && useSettings.getState().motionIntensity > 0.3;
}

function layer(): HTMLElement | null {
  return root?.querySelector('.m2-fx') ?? null;
}

export const fx = {
  /** Sparks and confetti follow the active theme. */
  palette(colors: string[]) {
    if (colors.length) COLORS = colors;
  },

  attach(el: HTMLElement) {
    root = el;
    // an idle flicker every so often keeps the sign alive
    const id = window.setInterval(() => { if (Math.random() < 0.5) fx.glitch(0.25); }, 5200);
    return () => { clearInterval(id); root = null; };
  },

  /** strength 0..1: 0.25 is a flicker, 1 is a full tear across the whole machine. */
  glitch(strength = 0.5) {
    if (!on() || !root) return;
    const ms = 140 + strength * 520;
    root.style.setProperty('--glitch', String(strength));
    root.classList.remove('is-glitching');
    void root.offsetWidth; // restart the animation
    root.classList.add('is-glitching');
    if (strength >= 0.8) root.classList.add('is-tearing');
    window.setTimeout(() => root?.classList.remove('is-glitching', 'is-tearing'), ms);
  },

  /** Comic "pow" sparks at the bottom of reel i when it slams to a stop. */
  stop(i: number) {
    const l = layer();
    const reel = root?.querySelectorAll<HTMLElement>('.m2-reel')[i];
    if (!on() || !l || !reel) return;
    const lr = l.getBoundingClientRect();
    const r = reel.getBoundingClientRect();
    const cx = r.left + r.width / 2 - lr.left;
    const cy = r.top + r.height / 2 - lr.top;
    const k = useSettings.getState().motionIntensity;
    for (let n = 0; n < 7; n++) {
      const s = document.createElement('i');
      s.className = 'spark';
      const a = (n / 7) * Math.PI * 2 + Math.random() * 0.5;
      const d = (r.width * 0.55 + Math.random() * 18) * k;
      s.style.cssText = `left:${cx}px;top:${cy}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d * 1.2}px;--c:${COLORS[n % COLORS.length]};--rot:${a}rad`;
      l.appendChild(s);
      window.setTimeout(() => s.remove(), 600);
    }
    reel.classList.remove('is-thud');
    void reel.offsetWidth;
    reel.classList.add('is-thud');
  },

  /** Paper confetti bursting out of the marquee. */
  confetti(amount = 40) {
    const l = layer();
    const m = root?.querySelector<HTMLElement>('.m2-marquee');
    if (!l || !m) return;
    fx.burst(l, m.getBoundingClientRect(), amount);
  },

  /** Confetti from the top part of `from` (screen coordinates), drawn into any `layer`. */
  burst(l: HTMLElement, from: DOMRect, amount = 40) {
    if (!on()) return;
    const lr = l.getBoundingClientRect();
    const n = Math.round(amount * useSettings.getState().motionIntensity);
    for (let k = 0; k < n; k++) {
      const c = document.createElement('i');
      c.className = 'confetti';
      const x = from.left - lr.left + Math.random() * from.width;
      const y = from.top - lr.top + from.height * 0.4;
      const dx = (Math.random() - 0.5) * 520;
      const dy = -(160 + Math.random() * 260);
      c.style.cssText = `left:${x}px;top:${y}px;--dx:${dx}px;--dy:${dy}px;--c:${COLORS[k % COLORS.length]};--spin:${(Math.random() - 0.5) * 1440}deg;--d:${900 + Math.random() * 700}ms`;
      l.appendChild(c);
      window.setTimeout(() => c.remove(), 1700);
    }
  },
};
