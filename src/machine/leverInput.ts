import gsap from 'gsap';
import { rig } from './rig';
import { sfx, haptic } from '../audio/sfx';
import { controller } from './controller';
import { reducedMotionNow } from '../state/settings';

const NOTCHES = 9;

/**
 * Turns pointer drags, taps and the space bar into lever travel.
 * Travel follows 1 - e^(-k·d): it gives easily at first and stiffens near the bottom.
 */
export const leverInput = {
  dragging: false,
  startY: 0,
  startT: 0,
  maxDy: 0,
  notch: 0,
  stretch: 0,
  holdTween: null as gsap.core.Tween | null,
  keyHeld: false,

  canPull() {
    return controller.canPull();
  },

  tick(level: number) {
    const n = Math.floor(level * NOTCHES);
    if (n > this.notch) {
      this.notch = n;
      sfx('leverRatchet', { rate: 0.9 + n * 0.035, volume: 0.55 + n * 0.04 });
      haptic(6);
    } else if (n < this.notch) {
      this.notch = n;
    }
  },

  begin(y: number) {
    if (!this.canPull()) return;
    gsap.killTweensOf(rig, 'lever');
    this.dragging = true;
    this.startY = y;
    this.startT = performance.now();
    this.maxDy = 0;
    this.notch = Math.floor(rig.lever * NOTCHES);
    sfx('leverGrab');
    haptic(8);
    const move = (e: PointerEvent) => this.drag(e.clientY);
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      this.end();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  },

  drag(y: number) {
    if (!this.dragging) return;
    const dy = Math.max(0, y - this.startY);
    this.maxDy = Math.max(this.maxDy, dy);
    const raw = dy / (window.innerHeight * 0.3);
    const level = 1 - Math.exp(-raw * 2.1);
    rig.lever = level;
    this.stretch = -Math.min(0.2, level * 0.2); // ball squashes under the hand
    this.tick(level);
  },

  end() {
    if (!this.dragging) return;
    this.dragging = false;
    const quick = performance.now() - this.startT < 300 && this.maxDy < 8;
    if (quick) return this.autoPull();
    if (rig.lever > 0.45) return this.release();
    // not far enough: spring back without spinning
    sfx('leverReturn', { volume: 0.5 });
    gsap.to(rig, { lever: 0, duration: 0.6, ease: 'elastic.out(1, 0.35)' });
    this.stretch = 0;
  },

  autoPull() {
    if (!this.canPull()) return;
    this.notch = 0;
    sfx('leverGrab');
    const rm = reducedMotionNow();
    gsap.to(rig, {
      lever: 1,
      duration: rm ? 0.15 : 0.34,
      ease: 'power2.in',
      onUpdate: () => this.tick(rig.lever),
      onComplete: () => this.release(),
    });
  },

  release() {
    const strength = rig.lever;
    this.stretch = 0.25;
    gsap.to(this, { stretch: 0, duration: 0.7, ease: 'elastic.out(1, 0.3)' });
    controller.pull(strength);
  },

  keyDown() {
    if (this.keyHeld || this.dragging || !this.canPull()) return;
    this.keyHeld = true;
    this.notch = 0;
    sfx('leverGrab');
    this.holdTween = gsap.to(rig, {
      lever: 1,
      duration: reducedMotionNow() ? 0.15 : 0.55,
      ease: 'power1.out',
      onUpdate: () => this.tick(rig.lever),
    });
  },

  keyUp() {
    if (!this.keyHeld) return;
    this.keyHeld = false;
    this.holdTween?.kill();
    if (rig.lever >= 0.95) return this.release();
    gsap.to(rig, { lever: 1, duration: 0.1, ease: 'power2.in', onUpdate: () => this.tick(rig.lever), onComplete: () => this.release() });
  },
};
