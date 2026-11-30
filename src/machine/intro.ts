import gsap from 'gsap';
import { rig, TAU } from './rig';
import { controller } from './controller';
import { sfx, haptic } from '../audio/sfx';
import { fx } from '../machine2d/fx';

/**
 * The opening cutscene, played after the title card is dismissed:
 * the machine drops in and lands with a squash, the bulbs light up in a sweep, the marquee
 * spells itself out, the reels spin in, the lever gives a come-hither wiggle and the tagline
 * stamps on. Everything writes to the shared rig or to DOM transforms, never to React state.
 */
export interface IntroHandles {
  /** Jump to the end state immediately (skip). */
  skip: () => void;
  done: Promise<void>;
}

export function playIntro(els: { col: HTMLElement; machine: HTMLElement; tagline: HTMLElement | null }, k = 1): IntroHandles {
  const { col, machine, tagline } = els;
  const letters = Array.from(machine.querySelectorAll<HTMLElement>('.m2-ch'));
  controller.busy = true; // no pulling mid-cutscene
  rig.bulbMode = 'sweep';
  rig.bulbSweep = 0;
  for (let i = 0; i < 4; i++) { rig.reelMode[i] = 'tween'; rig.reelVel[i] = 0; }

  let finish: () => void = () => undefined;
  const done = new Promise<void>((r) => { finish = r; });
  let settled = false;
  const settle = () => {
    if (settled) return;
    settled = true;
    tl.kill();
    gsap.set(col, { clearProps: 'transform,opacity' });
    gsap.set(letters, { clearProps: 'transform,opacity' });
    if (tagline) gsap.set(tagline, { autoAlpha: 0 });
    // snap the reels to the nearest face so they read cleanly
    for (let i = 0; i < 4; i++) {
      const step = TAU / 12;
      rig.reelAngle[i] = Math.round((rig.reelAngle[i] - step / 2) / step) * step + step / 2;
      rig.reelBounce[i] = 0;
      rig.reelMode[i] = 'free';
    }
    Object.assign(rig, { squash: 0, hop: 0, wobble: 0, shake: 0, lever: 0, marqueeFlash: 0, bulbSweep: 1 });
    rig.bulbMode = 'idle';
    controller.busy = false;
    finish();
  };

  const tl = gsap.timeline({ onComplete: settle });
  const H = window.innerHeight;

  // 1. hang above the screen, then drop
  tl.set(col, { y: -H * 1.1, opacity: 1 })
    .set(letters, { opacity: 0, scale: 0.2, y: -18 })
    .to(col, { y: 0, duration: 0.5, ease: 'power3.in' }, 0.15);

  // 2. land: thump, squash, a little hop, dust sparks off each reel
  tl.add(() => {
    sfx('machineThump', { volume: 1 });
    haptic([20, 30, 12]);
    fx.glitch(0.7);
    for (let i = 0; i < 4; i++) fx.stop(i);
  }, 0.65)
    .to(rig, { squash: 0.12 * k, duration: 0.07, ease: 'power2.out' }, 0.65)
    .to(rig, { squash: -0.06 * k, hop: 0.06 * k, duration: 0.16, ease: 'power2.out' })
    .to(rig, { squash: 0, hop: 0, duration: 0.9, ease: 'elastic.out(1, 0.3)' })
    .fromTo(rig, { wobble: 0.05 * k }, { wobble: 0, duration: 1.2, ease: 'elastic.out(1.2, 0.2)', immediateRender: false }, 0.72);

  // 3. bulbs sweep on, left to right, ticking as they go
  const ticks = { n: 0 };
  tl.to(rig, {
    bulbSweep: 1, duration: 0.9, ease: 'none',
    onUpdate: () => {
      const n = Math.floor(rig.bulbSweep * 11);
      if (n > ticks.n) { ticks.n = n; sfx('teaseTick', { rate: 0.9 + n * 0.05, volume: 0.6 }); }
    },
  }, 1.05);

  // 4. the marquee spells itself out
  tl.to(letters, { opacity: 1, scale: 1, y: 0, duration: 0.42, ease: 'back.out(3)', stagger: 0.055 }, 1.2)
    .add(() => { sfx('chipClack', { volume: 0.5 }); }, 1.2)
    .add(() => { fx.glitch(0.5); sfx('winSmall', { volume: 0.7 }); rig.bulbMode = 'win'; }, 1.2 + letters.length * 0.055 + 0.2)
    .fromTo(rig, { marqueeFlash: 1 }, { marqueeFlash: 0, duration: 0.8, ease: 'power2.out', immediateRender: false }, '<');

  // 5. reels whip round once and settle on their faces, left to right
  const spinAt = 2.35;
  tl.add(() => sfx('reelStart', { volume: 0.7 }), spinAt);
  for (let i = 0; i < 4; i++) {
    tl.to(rig.reelAngle, { [i]: `+=${TAU * (1.5 + i * 0.25)}`, duration: 0.7 + i * 0.12, ease: 'back.out(1.4)' }, spinAt + i * 0.08)
      .add(() => sfx(`reelStop${i}` as 'reelStop0', { volume: 0.6 }), spinAt + i * 0.08 + 0.55 + i * 0.1);
  }

  // 6. lever wiggle: "pull me"
  tl.add(() => { rig.bulbMode = 'idle'; sfx('leverRatchet', { volume: 0.6 }); }, 3.3)
    .to(rig, { lever: 0.32, duration: 0.22, ease: 'power2.out' }, 3.3)
    .add(() => sfx('leverSpring', { volume: 0.6 }))
    .to(rig, { lever: 0, duration: 0.8, ease: 'elastic.out(1.2, 0.3)' });

  // 7. tagline stamps on, holds, and leaves
  if (tagline) {
    tl.fromTo(tagline, { autoAlpha: 0, scale: 2.2, rotate: -8 }, { autoAlpha: 1, scale: 1, rotate: -3, duration: 0.35, ease: 'back.out(2.2)' }, 3.45)
      .add(() => { sfx('ticketPrint', { volume: 0.5 }); haptic(10); }, 3.6)
      .to(tagline, { autoAlpha: 0, y: 12, duration: 0.4, ease: 'power2.in' }, 5.1);
  }

  return { skip: settle, done };
}
