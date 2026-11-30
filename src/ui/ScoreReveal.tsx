import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useSession } from '../state/session';
import { useReducedMotion, useSettings } from '../state/settings';
import { gradeFor, GRADE_CAPTION, type Grade, type ScoreResult } from '../scoring/score';
import { sfx, haptic } from '../audio/sfx';
import { fx } from '../machine2d/fx';

/** One odometer wheel: two runs of 0-9 so it can roll past zero before landing. */
function Wheel({ digit }: { digit: number }) {
  return (
    <span className="odo-wheel" data-digit={digit}>
      <span className="odo-strip">
        {Array.from({ length: 20 }, (_, i) => <span key={i}>{i % 10}</span>)}
      </span>
    </span>
  );
}

const fmtMult = (n: number) => `×${Number.isInteger(n) ? n : n.toFixed(2).replace(/0$/, '')}`;

/**
 * The score cutscene that plays when a round is marked: the total rolls up on odometer wheels,
 * the multipliers cascade in, then a letter grade slams down with shockwaves and a shake.
 * Tap anywhere (or wait) to drop through to the full breakdown on the ticket.
 */
function Reveal({ r, onDone }: { r: ScoreResult; onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const grade: Grade = gradeFor(r.base, r.doubled);
  const digits = String(Math.max(0, Math.round(r.total))).split('').map(Number);
  const chips = [
    `${Math.round(r.base)} base`,
    `${fmtMult(r.mTier)} tier`,
    `${fmtMult(r.mLevel)} level`,
    ...(r.doubled === 'won' ? ['×2 double'] : r.doubled === 'lost' ? ['×0 bust'] : []),
  ];

  // keys: Space/Enter/Escape dismiss; everything is swallowed so Space can't pull the lever behind
  useEffect(() => {
    root.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') return;
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat && (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape')) onDone();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onDone]);

  useEffect(() => {
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const k = useSettings.getState().motionIntensity;
    const big = grade === 'S' || grade === 'A';
    // a context reverts every inline style on cleanup, so a re-run (StrictMode, new result)
    // starts from the real CSS values instead of a half-animated state
    const ctx = gsap.context(() => {
    const tl = gsap.timeline();
    tl.from(el, { opacity: 0, duration: 0.25 })
      .add(() => sfx('scoreReveal'), 0)
      .from(q('.reveal-label'), { y: -30, opacity: 0, duration: 0.35, ease: 'back.out(2)' }, 0.1);

    // odometer: wheels land right to left, each with a tick
    const wheels = q('.odo-wheel');
    wheels.forEach((w, i) => {
      const d = Number((w as HTMLElement).dataset.digit);
      const order = wheels.length - 1 - i;
      tl.fromTo(w.firstElementChild, { yPercent: 0 }, {
        yPercent: -((10 + d) / 20) * 100, duration: 0.9 + order * 0.18, ease: 'back.out(1.2)',
        onComplete: () => { sfx('scoreTick', { rate: 1 + order * 0.08 }); haptic(6); },
      }, 0.3);
    });

    // multipliers cascade in
    tl.from(q('.reveal-chip'), { y: 24, opacity: 0, scale: 0.6, duration: 0.35, ease: 'back.out(2.5)', stagger: 0.12,
      onStart: () => sfx('chipStack', { volume: 0.5 }) }, 1.25 + wheels.length * 0.18);

    // the grade stamp
    const at = '>+0.15';
    tl.fromTo(q('.reveal-grade'), { scale: 3.2, rotate: -24, opacity: 0 }, { scale: 1, rotate: -8, opacity: 1, duration: 0.32, ease: 'power4.in' }, at)
      .add(() => {
        sfx('machineThump', { volume: 1 });
        if (grade === 'BUST') sfx('teaseMiss');
        else {
          if (r.total > 0) sfx('coinSpill', { volume: Math.min(1, 0.4 + r.total / 400) });
          const stamp = el.querySelector('.reveal-stamp');
          const layer = el.querySelector<HTMLElement>('.reveal-fx');
          if (big && stamp && layer) fx.burst(layer, stamp.getBoundingClientRect(), grade === 'S' ? 90 : 50);
        }
        haptic(grade === 'BUST' ? [40, 30, 40] : [24, 20, 12]);
      })
      .fromTo(q('.reveal-ring'), { scale: 0.4, opacity: 0.9 }, { scale: 2.6, opacity: 0, duration: 0.8, ease: 'power2.out', stagger: 0.12, immediateRender: false }, '<')
      .fromTo(q('.reveal-panel'), { x: 0 }, { keyframes: { x: [14 * k, -11 * k, 8 * k, -5 * k, 2 * k, 0] }, duration: 0.42, ease: 'none' }, '<')
      .from(q('.reveal-caption'), { y: 16, opacity: 0, duration: 0.3, ease: 'back.out(2)' }, '>-0.15')
      .from(q('.reveal-hint'), { opacity: 0, duration: 0.4 }, '>+0.2')
      .call(onDone, [], '+=2.2'); // auto-dismiss; owned by the timeline so cleanup cancels it
    }, el);
    return () => ctx.revert();
  }, [r, grade, onDone]);

  return (
    <div className={`reveal grade-${grade}`} ref={root} role="dialog" aria-modal="true" tabIndex={-1}
      aria-label={`Score ${Math.round(r.total)}, grade ${grade}: ${GRADE_CAPTION[grade]}. Press Enter for the breakdown.`} onClick={onDone}>
      <div className="reveal-rays" aria-hidden />
      <div className="reveal-fx" aria-hidden />
      <div className="reveal-panel">
        <p className="reveal-label">Your score</p>
        <p className="odo" aria-hidden>{digits.map((d, i) => <Wheel key={i} digit={d} />)}</p>
        <ul className="reveal-chips" aria-hidden>{chips.map((c) => <li key={c} className="reveal-chip">{c}</li>)}</ul>
        <div className="reveal-stamp">
          <span className="reveal-ring" aria-hidden />
          <span className="reveal-ring" aria-hidden />
          <span className={`reveal-grade ${grade === 'BUST' ? 'glitch' : ''}`} data-text={grade}>{grade}</span>
        </div>
        <p className="reveal-caption">{GRADE_CAPTION[grade]}</p>
        <p className="reveal-hint">Tap for the breakdown</p>
      </div>
    </div>
  );
}

/** Plays the reveal once per new score; reduced motion goes straight to the breakdown. */
export default function ScoreReveal() {
  const result = useSession((s) => s.result);
  const step = useSession((s) => s.step);
  const reduced = useReducedMotion();
  const [shown, setShown] = useState<ScoreResult | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (step !== 'review' || !result || result === shown) return;
    // remember every result, so turning motion back on later can't replay an old one
    setShown(result);
    if (!reduced) setPlaying(true);
    else useSession.setState({ revealing: false });
  }, [step, result, shown, reduced]);
  useEffect(() => { if (step !== 'review') setPlaying(false); }, [step]);
  useEffect(() => { useSession.setState({ revealing: playing }); }, [playing]);
  const done = useCallback(() => setPlaying(false), []);
  if (!playing || !shown) return null;
  return <Reveal r={shown} onDone={done} />;
}
