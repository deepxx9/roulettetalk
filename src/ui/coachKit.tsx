import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FRAMEWORKS, FRAMEWORK_ORDER, activeBeat, type BeatCheck, type FrameworkId } from '../coach/frameworks';
import { setFramework, useSession } from '../state/session';
import { useReducedMotion, useSettings, type Lang } from '../state/settings';
import { sfx } from '../audio/sfx';

/* ---------------- framework picker (ticket) ---------------- */

export function FrameworkPicker() {
  const fw = useSession((s) => s.framework);
  const shown = useSession((s) => s.shownLang);
  const f = FRAMEWORKS[fw];
  return (
    <section className="fw">
      <div className="fw-head">
        <h3 className="fw-title">Your game plan</h3>
        <span className="fw-best">{f.bestFor}</span>
      </div>
      <div className="fw-tabs" role="radiogroup" aria-label="Speech framework">
        {FRAMEWORK_ORDER.map((id) => (
          <button key={id} role="radio" aria-checked={id === fw} className={`fw-tab ${id === fw ? 'is-on' : ''}`}
            onClick={() => { sfx('cardFlick', { volume: 0.5 }); setFramework(id); }}>
            {id === 'wsn' ? 'So what?' : FRAMEWORKS[id].name}
          </button>
        ))}
      </div>
      <ol className="fw-beats" key={fw}>
        {f.beats.map((b, i) => (
          <li key={i} className="fw-beat" style={{ '--i': i } as React.CSSProperties}>
            <span className="fw-letter">{b.letter}</span>
            <span><b>{b.name}</b><small>{b.hint}</small></span>
          </li>
        ))}
      </ol>
      <Starter fw={fw} lang={shown} />
    </section>
  );
}

function Starter({ fw, lang }: { fw: FrameworkId; lang: Lang }) {
  return (
    <p className="fw-starter">
      <span className="fw-starter-tag">First line</span>
      <span lang={lang} className={lang === 'pa' ? 'script-pa' : lang === 'zh' ? 'script-zh' : ''}>{FRAMEWORKS[fw].starter[lang]}</span>
    </p>
  );
}

/* ---------------- beat guide (prep and speaking) ---------------- */

/** Lights the beat you should be on as the clock runs: an external cue so you don't lose the thread. */
export function BeatGuide({ progress, compact = false }: { progress: number; compact?: boolean }) {
  const fw = useSession((s) => s.framework);
  const on = useSettings((s) => s.beatGuide);
  if (!on) return null;
  const f = FRAMEWORKS[fw];
  const active = activeBeat(fw, progress);
  if (compact) {
    return (
      <ol className="beat-strip" aria-label={`${f.name}: now ${f.beats[active].name}`}>
        {f.beats.map((b, i) => (
          <li key={i} className={i === active ? 'is-now' : i < active ? 'is-done' : ''}>
            <span className="fw-letter">{b.letter}</span>
            {i === active && <span className="beat-strip-name">{b.name}</span>}
          </li>
        ))}
      </ol>
    );
  }
  return (
    <ol className="beat-guide">
      {f.beats.map((b, i) => (
        <li key={i} className={i === active ? 'is-now' : i < active ? 'is-done' : ''}>
          <span className="fw-letter">{b.letter}</span>
          <span><b>{b.name}</b>{i === active && <small>{b.hint}</small>}</span>
        </li>
      ))}
    </ol>
  );
}

/* ---------------- structure check (review) ---------------- */

export function StructureCheck({ checks }: { checks: BeatCheck[] }) {
  const fw = useSession((s) => s.framework);
  const heard = checks.filter((c) => c.heard).length;
  return (
    <section className="structure">
      <h3 className="structure-title">
        Structure <span>{heard} of {checks.length} beats heard · {FRAMEWORKS[fw].name}</span>
      </h3>
      <ul className="structure-list">
        {checks.map((c, i) => (
          <li key={i} className={c.heard ? 'is-heard' : ''} style={{ '--i': i } as React.CSSProperties}
            title={c.heard ? `Heard “${c.marker}”` : `No signpost for ${c.beat.name}. ${c.beat.hint}`}>
            <span className="fw-letter">{c.beat.letter}</span>
            <span className="structure-name">{c.beat.name}</span>
            <span className="structure-mark" aria-label={c.heard ? 'heard' : 'missed'}>{c.heard ? <TickMark /> : <MissMark />}</span>
          </li>
        ))}
      </ul>
      <p className="structure-note">We listen for signpost phrases like “because”, “for example” and “so”. Not scored, just a mirror.</p>
    </section>
  );
}

function TickMark() {
  return <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function MissMark() {
  return <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden><path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>;
}

/* ---------------- showtime countdown ---------------- */

export function Showtime() {
  const step = useSession((s) => s.step);
  const n = useSession((s) => s.countdown);
  const [go, setGo] = useState(false);
  const reduced = useReducedMotion();
  const prev = useRef(step);
  useEffect(() => {
    if (prev.current === 'showtime' && step === 'speaking') {
      setGo(true);
      const t = window.setTimeout(() => setGo(false), 650);
      prev.current = step;
      return () => clearTimeout(t);
    }
    prev.current = step;
  }, [step]);
  if (step !== 'showtime' && !go) return null;
  return createPortal(
    <div className={`showtime ${go ? 'is-go' : ''} ${reduced ? 'is-still' : ''}`} aria-live="assertive">
      <div className="showtime-rays" aria-hidden />
      <div className="showtime-card" key={go ? 'go' : n}>
        <span className="showtime-num">{go ? 'GO!' : n}</span>
        {!go && <span className="showtime-sub">Showtime in</span>}
      </div>
    </div>,
    document.body,
  );
}

/* ---------------- warm-up breath ---------------- */

/**
 * One cyclic sigh: two inhales through the nose, then a long slow exhale. Cyclic sighing lowered
 * breathing rate and improved mood in Balban et al., 2023 (Cell Reports Medicine), at 5 minutes a
 * day; this is a much smaller dose, so we only promise it can help you settle. Then a reappraisal
 * line: calling the jitters excitement helped speakers in Brooks, 2014.
 */
const BREATH = [
  { at: 0, text: 'Breathe in through your nose' },
  { at: 2200, text: 'One more sip of air' },
  { at: 3200, text: 'Long, slow sigh out' },
  { at: 8000, text: 'Now say it out loud: “I’m excited.”' },
];

export function Breath({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    const ts = BREATH.slice(1).map((b, k) => window.setTimeout(() => setI(k + 1), b.at));
    ts.push(window.setTimeout(onDone, 10600));
    return () => ts.forEach(clearTimeout);
  }, [onDone]);
  return createPortal(
    <div className={`breath ${reduced ? 'is-still' : ''}`} role="dialog" aria-label="Warm-up breath" onClick={onDone}>
      <div className={`breath-orb ${reduced ? 'is-still' : ''}`} aria-hidden><i /><i /><i /></div>
      <p className="breath-text" key={i} aria-live="polite">{BREATH[i].text}</p>
      {i === 3 && <p className="breath-sub">Nerves and excitement feel the same in the body. Call it excitement and use the energy.</p>}
      <span className="breath-bar" aria-hidden><span /></span>
      <button className="btn-quiet breath-skip" onClick={(e) => { e.stopPropagation(); onDone(); }}>Skip</button>
    </div>,
    document.body,
  );
}

/* ---------------- payout stamp and coins ---------------- */

export function stampFor(base: number): { label: string; cls: string } {
  if (base >= 90) return { label: 'Jackpot!', cls: 'stamp-jackpot' };
  if (base >= 75) return { label: 'Mega win', cls: 'stamp-mega' };
  if (base >= 60) return { label: 'Big win', cls: 'stamp-big' };
  if (base >= 40) return { label: 'Nice!', cls: 'stamp-nice' };
  return { label: 'Keep spinning', cls: 'stamp-keep' };
}

export function Stamp({ base, delay = 1300 }: { base: number; delay?: number }) {
  const s = stampFor(base);
  return <span className={`stamp ${s.cls}`} style={{ animationDelay: `${delay}ms` }}>{s.label}</span>;
}

export function CoinMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="13" r="10" fill="#1b0b33" />
      <circle cx="12" cy="11.5" r="10" fill="#ffd23f" stroke="#1b0b33" strokeWidth="2" />
      <circle cx="12" cy="11.5" r="6.2" fill="none" stroke="#e0a400" strokeWidth="1.8" />
      <path d="M12 7.6v7.8M9.6 9.6h3.6a1.6 1.6 0 010 3.2h-2.4a1.6 1.6 0 000 3.2" fill="none" stroke="#b07b14" strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="8.6" cy="7.4" rx="2.2" ry="1" fill="#fff" opacity="0.7" transform="rotate(-30 8.6 7.4)" />
    </svg>
  );
}

/** A fountain of coins out of the score. Count scales with the payout; nothing under reduced motion. */
export function CoinBurst({ amount }: { amount: number }) {
  const reduced = useReducedMotion();
  const k = useSettings((s) => s.motionIntensity);
  const [coins] = useState(() => {
    const n = Math.round(Math.min(26, 6 + amount / 12) * Math.min(1.5, k));
    return Array.from({ length: n }, (_, i) => ({
      dx: (Math.random() - 0.5) * 340, dy: -(120 + Math.random() * 200), spin: (Math.random() - 0.5) * 900,
      d: 900 + Math.random() * 600, delay: 1200 + i * 35, s: 16 + Math.random() * 12,
    }));
  });
  if (reduced || amount <= 0) return null;
  return (
    <span className="coin-burst" aria-hidden>
      {coins.map((c, i) => (
        <i key={i} style={{ '--dx': `${c.dx}px`, '--dy': `${c.dy}px`, '--spin': `${c.spin}deg`, '--d': `${c.d}ms`, animationDelay: `${c.delay}ms`, width: c.s, height: c.s } as React.CSSProperties}>
          <CoinMark size={c.s} />
        </i>
      ))}
    </span>
  );
}

/* ---------------- instant replay ---------------- */

/**
 * Hearing yourself closes the gap between how you think you sound and how you sound
 * (video feedback and self-impression: Harvey, Clark, Ehlers and Rapee, 2000).
 */
export function Replay({ url }: { url: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  return (
    <div className="replay">
      <button className={`replay-btn ${playing ? 'is-playing' : ''}`} onClick={() => {
        const a = ref.current;
        if (!a) return;
        sfx('uiClick');
        if (a.paused) a.play().catch(() => undefined); else a.pause();
      }} aria-label={playing ? 'Pause replay' : 'Play your answer back'}>
        {playing
          ? <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden><rect x="4" y="3" width="4" height="14" rx="1.5" fill="currentColor" /><rect x="12" y="3" width="4" height="14" rx="1.5" fill="currentColor" /></svg>
          : <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden><path d="M5 3.5v13l11-6.5z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>}
      </button>
      <span className="replay-text">
        <b>Hear yourself</b>
        <small>Listen once for pace and pauses, not your accent.</small>
      </span>
      <span className="replay-wave" aria-hidden style={{ '--t': t } as React.CSSProperties}>
        {Array.from({ length: 18 }, (_, i) => <i key={i} style={{ '--h': 0.3 + Math.abs(Math.sin(i * 1.7)) * 0.7 } as React.CSSProperties} />)}
      </span>
      <audio ref={ref} src={url} preload="auto"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); setT(0); }}
        onTimeUpdate={(e) => { const a = e.currentTarget; setT(a.duration ? a.currentTime / a.duration : 0); }} />
    </div>
  );
}
