import { useEffect, useRef, useState } from 'react';
import { useSettings, useReducedMotion } from '../state/settings';
import { whenAudioReady } from '../audio/howlerEngine';
import { playIntro, type IntroHandles } from '../machine/intro';
import { controller } from '../machine/controller';

const SEEN = 'rt-intro-seen';

function seenThisVisit(): boolean {
  try { return sessionStorage.getItem(SEEN) === '1'; } catch { return false; }
}
function markSeen() {
  try { sessionStorage.setItem(SEEN, '1'); } catch { /* private mode */ }
}

function waitFor(selector: string, maxMs: number): Promise<HTMLElement | null> {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const poll = () => {
      const el = document.querySelector<HTMLElement>(selector);
      if (el || performance.now() - t0 > maxMs) resolve(el);
      else requestAnimationFrame(poll);
    };
    poll();
  });
}

/**
 * Arcade title card, then the machine's entrance. The card exists for a reason: browsers only
 * allow sound after a gesture, so "press to start" is what lets the cutscene be heard.
 */
export default function Intro() {
  const enabled = useSettings((s) => s.introCutscene);
  const reduced = useReducedMotion();
  // decided once on mount: changing the setting later shouldn't pop the card back up
  const [stage, setStage] = useState<'card' | 'playing' | 'gone'>(() => (enabled && !reduced && !seenThisVisit() ? 'card' : 'gone'));
  // the machine stays hidden until the cutscene takes it over
  const [hold, setHold] = useState(true);
  const tagline = useRef<HTMLParagraphElement>(null);
  const handles = useRef<IntroHandles | null>(null);
  const skipped = useRef(false);
  const card = useRef<HTMLDivElement>(null);

  // the card takes focus so a key press starts it without reaching the lever behind
  useEffect(() => { if (stage === 'card') card.current?.focus(); }, [stage]);

  const skip = () => {
    if (handles.current) handles.current.skip();
    else skipped.current = true; // still waiting on fonts or audio: don't play at all
  };

  const start = async () => {
    if (stage !== 'card') return;
    // lock the lever straight away; the wait below can take up to a few seconds
    controller.busy = true;
    setStage('playing');
    const machine = await waitFor('.m2', 3000); // Machine2D mounts once its fonts are in
    const col = document.querySelector<HTMLElement>('.machine-col');
    // the same gesture unlocks audio in App; give the pack a moment to arrive
    await whenAudioReady();
    if (!col || !machine || skipped.current) {
      controller.busy = false;
      if (machine) markSeen(); // skipped on purpose: don't bring the card back this visit
      setStage('gone');
      return;
    }
    markSeen();
    const k = useSettings.getState().motionIntensity;
    handles.current = playIntro({ col, machine, tagline: tagline.current }, k);
    setHold(false);
    await handles.current.done;
    setStage('gone');
  };

  // keys skip the cutscene once it's running; taps land on the catcher overlay below
  useEffect(() => {
    if (stage !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      // swallow everything so Space can't reach the lever mid-cutscene; held keys don't skip
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) skip();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [stage]);

  useEffect(() => {
    document.body.classList.toggle('intro-on', stage !== 'gone');
    document.body.classList.toggle('intro-hold', stage !== 'gone' && hold);
    return () => document.body.classList.remove('intro-on', 'intro-hold');
  }, [stage, hold]);

  // never leave the machine locked if this unmounts mid-cutscene
  useEffect(() => {
    skipped.current = false; // StrictMode remounts once in development
    return () => {
      if (handles.current) handles.current.skip();
      else { skipped.current = true; controller.busy = false; }
    };
  }, []);

  if (stage === 'gone') return null;
  return (
    <>
      {stage === 'card' && (
        <div className="intro-card" ref={card} role="button" tabIndex={0} aria-label="Start RouletteTalk"
          onClick={start}
          onKeyDown={(e) => {
            if (e.key === 'Tab' || e.metaKey || e.ctrlKey || e.altKey || ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
            e.preventDefault();
            e.stopPropagation();
            start();
          }}>
          <div className="intro-rays" aria-hidden />
          <div className="intro-logo">
            <span className="intro-word glitch" data-text="Roulette">Roulette</span>
            <span className="intro-word is-talk glitch" data-text="Talk">Talk</span>
          </div>
          <p className="intro-sub">Pull the lever. Get a challenge. Talk your way up.</p>
          <p className="intro-cta"><span className="hint-desktop">Press any key</span><span className="hint-touch">Tap</span> to start</p>
        </div>
      )}
      {stage === 'playing' && (
        // catches the skip tap so it can't also press a HUD button or the lever underneath
        <div className="intro-catch" onPointerDown={(e) => { e.preventDefault(); skip(); }}>
          <p className="intro-skip" aria-hidden>Tap to skip</p>
        </div>
      )}
      <p className="intro-tagline" ref={tagline} aria-hidden>Pull. Talk. Level up.</p>
    </>
  );
}
