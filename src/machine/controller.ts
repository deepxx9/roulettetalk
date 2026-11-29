import gsap from 'gsap';
import { rig, TAU, faceAngle } from './rig';

import { FACES, STRIPS, faceFor, isJackpot, resultValue, spin, TIER_MULTIPLIER, type ReelId, type SpinResult } from '../game/reels';
import { cryptoRandom } from '../game/rng';
import { useSettings, reducedMotionNow } from '../state/settings';
import { useGame } from '../state/game';
import { sfx, haptic } from '../audio/sfx';
import { engine } from '../audio/engine';
import { fx } from '../machine2d/fx';

const CRUISE = 24; // rad/s at full spin
type Listener = (r: SpinResult) => void;

/** Nearest angle >= from that shows `face` at the front of the window. */
function angleForFace(face: number, from: number, minTravel: number): number {
  const base = faceAngle(face);
  let a = base + Math.ceil((from + minTravel - base) / TAU) * TAU;
  if (a < from + minTravel) a += TAU;
  return a;
}

function currentFace(angle: number): number {
  const t = ((angle / TAU) % 1 + 1) % 1;
  return ((Math.round((1 - t) * FACES - 0.5) % FACES) + FACES) % FACES;
}

export const controller = {
  busy: false,
  forced: null as SpinResult | null,
  rnd: cryptoRandom(),
  listeners: new Set<Listener>(),

  onResult(fn: Listener) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  },

  canPull() {
    const phase = useGame.getState().phase;
    return !this.busy && (phase === 'idle' || phase === 'result' || phase === 'review');
  },

  /** Daily Table and tests can pre-seed the next result. */
  force(r: SpinResult | null) {
    this.forced = r;
  },

  pull(strength: number) {
    if (!this.canPull()) {
      gsap.to(rig, { lever: 0, duration: 0.5, ease: 'elastic.out(1, 0.4)' });
      return;
    }
    this.busy = true;
    const settings = useSettings.getState();
    const game = useGame.getState();
    const result = this.forced ?? spin(settings, this.rnd);
    this.forced = null;
    game.setResult(null);
    game.setPhase('spinning');
    useGame.setState((s) => ({ spins: s.spins + 1 }));

    const rm = reducedMotionNow();
    const k = rm ? 0 : settings.motionIntensity;
    rig.plates = [0, 0, 0, 0];

    // 1. lever snaps back, machine absorbs the hit
    sfx('leverRelease');
    sfx('leverSpring', { volume: 0.7 });
    haptic([12, 30, 20]);
    gsap.to(rig, { lever: 0, duration: rm ? 0.2 : 1.1, ease: rm ? 'power2.out' : 'elastic.out(1.1, 0.28)' });
    if (k > 0) {
      sfx('machineThump', { volume: 0.4 + strength * 0.4 });
      const tl = gsap.timeline();
      tl.to(rig, { squash: 0.075 * k, duration: 0.07, ease: 'power2.in' })
        .to(rig, { squash: -0.035 * k, hop: 0.05 * k, duration: 0.14, ease: 'power2.out' })
        .to(rig, { squash: 0, hop: 0, duration: 0.9, ease: 'elastic.out(1, 0.3)' });
      gsap.fromTo(rig, { wobble: 0.045 * k }, { wobble: 0, duration: 1.4, ease: 'elastic.out(1.2, 0.18)' });
      gsap.fromTo(rig, { tilt: -0.03 * k }, { tilt: 0, duration: 1.1, ease: 'elastic.out(1, 0.25)' });
    }

    fx.glitch(0.45);
    // 2. reels spin up with a little backwards kick (anticipation)
    rig.bulbMode = 'spin';
    sfx('reelStart');
    sfx('reelLoop');
    for (let i = 0; i < 4; i++) {
      rig.reelMode[i] = 'free';
      gsap.killTweensOf(rig.reelVel);
      if (k > 0) {
        gsap.timeline({ delay: 0.05 + i * 0.06 })
          .to(rig.reelVel, { [i]: -3, duration: 0.09, ease: 'power1.out' })
          .to(rig.reelVel, { [i]: CRUISE * (0.94 + i * 0.03), duration: 0.35, ease: 'power2.in' });
      } else {
        rig.reelVel[i] = CRUISE;
      }
    }

    // 3. stop left to right; tease the last reel when the jackpot is still alive
    const jackpot = isJackpot(result);
    const tease = jackpot && k > 0;
    const stopAt = (i: number) => (rm ? 0.25 + i * 0.12 : 1.05 + i * 0.42 + (tease && i === 3 ? 1.5 : 0));
    const stops: Promise<void>[] = [];
    for (let i = 0; i < 4; i++) {
      stops.push(
        new Promise<void>((done) => {
          gsap.delayedCall(stopAt(i), () => this.stopReel(i as ReelId, result, rm, k, tease && i === 3, done));
        }),
      );
    }
    if (tease) {
      // after reel 3 lands, slow reel 4 down to a crawl so you can watch it pass
      gsap.delayedCall(stopAt(2) + 0.35, () => {
        rig.bulbMode = 'tease';
        engine.stop('reelLoop');
        gsap.to(rig.reelVel, { 3: 5.2, duration: 1.1, ease: 'power2.out' });
        gsap.to(rig, { camPush: 1, duration: 1.6, ease: 'power2.inOut' });
        this.teaseTicks(stopAt(3) - stopAt(2) - 0.35);
      });
    }

    Promise.all(stops).then(() => this.finish(result, rm, k));
  },

  teaseTicks(duration: number) {
    let last = currentFace(rig.reelAngle[3]);
    const start = performance.now();
    const poll = () => {
      const f = currentFace(rig.reelAngle[3]);
      if (f !== last) {
        last = f;
        sfx('teaseTick', { rate: 0.9 + Math.random() * 0.2 });
        haptic(4);
      }
      if (performance.now() - start < duration * 1000 + 900) requestAnimationFrame(poll);
    };
    requestAnimationFrame(poll);
  },

  stopReel(i: ReelId, result: SpinResult, rm: boolean, k: number, teased: boolean, done: () => void) {
    const value = resultValue(result, i);
    const from = rig.reelAngle[i];
    const vel = Math.max(4, rig.reelVel[i]);
    const face = faceFor(i, value, currentFace(from), this.rnd);
    if (rm) {
      // reduced motion: land directly, no overshoot or bounce
      rig.reelMode[i] = 'tween';
      rig.reelVel[i] = 0;
      const target = angleForFace(face, from, 0.6);
      gsap.to(rig.reelAngle, {
        [i]: target,
        duration: 0.22,
        ease: 'power1.out',
        onComplete: () => {
          sfx(`reelStop${i}` as 'reelStop0', { volume: 0.7 });
          rig.plates[i] = 1;
          fx.stop(i);
          done();
        },
      });
      return;
    }
    const travel = teased ? vel * 0.55 : vel * 0.24;
    const target = angleForFace(face, from, travel);
    const over = (teased ? 0.16 : 0.24) * Math.min(1.4, k);
    const dist = target + over - from;
    // power2.out starts at 2·d/T; match that to the current speed so there's no hitch
    const T = Math.min(teased ? 1.6 : 0.9, (2 * dist) / vel);
    rig.reelMode[i] = 'tween';
    rig.reelVel[i] = 0;
    const tl = gsap.timeline({ onComplete: done });
    tl.to(rig.reelAngle, { [i]: target + over, duration: T, ease: teased ? 'power3.out' : 'power2.out' });
    tl.add(() => {
      sfx(`reelStop${i}` as 'reelStop0', { rate: 0.96 + i * 0.03 });
      haptic(18);
      fx.stop(i);
      if (i === 3) fx.glitch(0.3);
      gsap.fromTo(rig.reelBounce, { [i]: 1 * k }, { [i]: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
      gsap.fromTo(rig, { squash: 0.012 * k }, { squash: 0, duration: 0.35, ease: 'elastic.out(1, 0.4)' });
      rig.plates[i] = 1;
    });
    tl.to(rig.reelAngle, { [i]: target, duration: 0.55, ease: 'elastic.out(1.15, 0.32)' });

    if (teased) {
      // the near miss: if the dice landed just short, nudge toward them and fall back
      const strip = STRIPS[3] as readonly string[];
      const next = (face - 1 + FACES) % FACES;
      if (result.twist !== 'double' && strip[next] === 'double') {
        tl.add(() => sfx('teaseNudge'));
        tl.to(rig.reelAngle, { [i]: target + 0.22, duration: 0.18, ease: 'power2.out' }, '+=0.15');
        tl.to(rig.reelAngle, { [i]: target, duration: 0.5, ease: 'bounce.out' });
        tl.add(() => sfx('teaseMiss'));
      } else if (result.twist === 'double') {
        tl.add(() => sfx('teaseNudge', { rate: 1.2 }));
      }
    }
  },

  finish(result: SpinResult, rm: boolean, k: number) {
    engine.stop('reelLoop');
    gsap.to(rig, { camPush: 0, duration: 0.8, ease: 'power2.inOut' });
    const tier = TIER_MULTIPLIER[result.difficulty];
    const big = isJackpot(result);
    rig.bulbMode = big ? 'jackpot' : 'win';
    if (k > 0) {
      gsap.fromTo(rig, { marqueeFlash: 1 }, { marqueeFlash: 0, duration: big ? 2.2 : 0.9, ease: 'power2.out', repeat: big ? 2 : 0 });
      if (big) gsap.fromTo(rig, { shake: 1 * k }, { shake: 0, duration: 0.9, ease: 'power2.out' });
    }
    fx.confetti(big ? 90 : tier >= 3 ? 50 : 24);
    fx.glitch(big ? 1 : 0.5);
    if (big) {
      sfx('jackpotFanfare');
      sfx('coinSpill', { volume: 0.9 });
      haptic([30, 40, 30, 40, 80]);
    } else {
      sfx(tier >= 3 ? 'winBig' : 'winSmall');
      sfx('chipStack', { volume: 0.6 });
    }
    const game = useGame.getState();
    game.setResult(result);
    game.setPhase(big ? 'jackpot' : 'result');
    gsap.delayedCall(rm ? 0.2 : 1.2, () => {
      if (rig.bulbMode !== 'off') rig.bulbMode = 'idle';
    });
    this.busy = false;
    this.listeners.forEach((fn) => fn(result));
  },
};

if (import.meta.env.DEV) (window as unknown as { __controller: typeof controller }).__controller = controller;
