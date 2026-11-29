import { useEffect, useRef, useState } from 'react';
import { useSession, beginRound, finishSpeaking, cancelRound, closeReview, micLevel } from '../state/session';
import { useGame } from '../state/game';
import { useSettings, useReducedMotion, type Lang } from '../state/settings';
import { LABELS, TIER_MULTIPLIER } from '../game/reels';
import { LEVEL_MULTIPLIER } from '../scoring/score';
import { leverInput } from '../machine/leverInput';
import { sfx } from '../audio/sfx';
import { CloseMark, MicMark } from './icons';

const scriptClass = (l: Lang) => (l === 'pa' ? 'script-pa' : l === 'zh' ? 'script-zh' : '');
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const LANG_NAME: Record<Lang, string> = { en: 'English', zh: 'Mandarin', pa: 'Punjabi' };

/** Tap a power word to flip between script and meaning. */
function PowerWords() {
  const words = useSession((s) => s.powerWords);
  const target = useSettings((s) => s.targetLang);
  const level = useSettings((s) => s.level);
  const [open, setOpen] = useState<number | null>(level === 'learner' ? -1 : null);
  if (!words.length) return null;
  return (
    <section className="power">
      <h3 className="power-title">Power words in {LANG_NAME[target]}</h3>
      <ul className="power-list">
        {words.map((w, i) => {
          const reveal = open === -1 || open === i;
          return (
            <li key={w.script}>
              <button className="power-word" aria-expanded={reveal} onClick={() => { sfx('cardFlick', { volume: 0.4 }); setOpen(open === i ? null : i); }}>
                <span className={`pw-script ${scriptClass(target)}`}>{w.script}</span>
                {w.translit && <span className="pw-translit">{w.translit}</span>}
                <span className={`pw-meaning ${reveal ? 'is-open' : ''}`}>{reveal ? w.meaning : 'tap for meaning'}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {level === 'learner' && (
        <p className="power-tip">
          Drop one into your first sentence, one in the middle, and close with the last. Mixing languages is fine.
        </p>
      )}
    </section>
  );
}

function PromptText() {
  const prompt = useSession((s) => s.prompt);
  const shown = useSession((s) => s.shownLang);
  const native = useSettings((s) => s.nativeLang);
  const level = useSettings((s) => s.level);
  const [gloss, setGloss] = useState(false);
  useEffect(() => setGloss(false), [prompt]);
  if (!prompt) return null;
  return (
    <div className="prompt">
      <p className={`prompt-text ${scriptClass(shown)}`} lang={shown}>{prompt.text[shown]}</p>
      {level === 'conversant' && shown !== native && (
        <button className="gloss" onClick={() => setGloss(!gloss)} aria-expanded={gloss}>
          {gloss ? <span className={scriptClass(native)} lang={native}>{prompt.text[native]}</span> : 'Tap to reveal the translation'}
        </button>
      )}
    </div>
  );
}

function Meter() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const l = micLevel();
      ref.current?.style.setProperty('--level', String(l));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="meter" ref={ref} aria-hidden>
      {Array.from({ length: 14 }, (_, i) => <span key={i} style={{ '--i': i } as React.CSSProperties} />)}
    </div>
  );
}

function Ring({ left, total, label }: { left: number; total: number; label: string }) {
  const r = 52, c = 2 * Math.PI * r;
  return (
    <div className="ring" role="timer" aria-label={`${label}: ${left} seconds left`}>
      <svg viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={r} className="ring-track" />
        <circle cx="60" cy="60" r={r} className="ring-fill" strokeDasharray={c} strokeDashoffset={c * (1 - left / Math.max(1, total))} />
      </svg>
      <span className="ring-num">{total >= 60 ? fmt(left) : left}</span>
      <span className="ring-label">{label}</span>
    </div>
  );
}

function Bar({ name, value, hint }: { name: string; value: number; hint: string }) {
  return (
    <div className="bar" title={hint}>
      <span className="bar-name">{name}</span>
      <span className="bar-track"><span className="bar-fill" style={{ '--v': value } as React.CSSProperties} /></span>
      <span className="bar-val">{Math.round(value * 100)}</span>
    </div>
  );
}

function Review() {
  const r = useSession((s) => s.result)!;
  const chips = useSession((s) => s.chipsWon);
  const transcript = useSession((s) => s.transcript);
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? r.total : 0);
  useEffect(() => {
    if (reduced) return;
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 1300);
      setShown(Math.round(r.total * (1 - Math.pow(1 - k, 4))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [r.total, reduced]);
  return (
    <div className="review">
      <div className="review-head">
        <span className="review-score">{shown}</span>
        <span className="review-sum">
          {Math.round(r.base)} × {r.mTier} tier × {r.mLevel} level{r.doubled === 'won' ? ' × 2' : ''}
        </span>
      </div>
      {r.doubled === 'lost' && <p className="review-lost">Double or nothing: you needed 60 before multipliers. This one pays nothing.</p>}
      <p className="review-chips">{chips > 0 ? `+${chips} chips` : 'No chips this round'}</p>
      <div className="bars">
        <Bar name="Fluency" value={r.F} hint={`${r.stats.wpm} words per minute, ${r.stats.longPauses} long pauses`} />
        <Bar name="Range" value={r.L} hint={`${r.stats.unique} different words`} />
        <Bar name="On topic" value={r.C} hint={`Hit: ${r.stats.keywordsHit.join(', ') || 'none'}`} />
        <Bar name="Power words" value={r.V} hint={`${r.stats.powerUsed.length} used`} />
        <Bar name="No fillers" value={r.P} hint={`${r.stats.fillerCount} fillers`} />
      </div>
      <ol className="tips">
        {r.tips.map((t) => <li key={t}>{t}</li>)}
      </ol>
      <details className="transcript">
        <summary>What we heard</summary>
        <p>{transcript || '(nothing)'}</p>
      </details>
    </div>
  );
}

export default function Ticket() {
  const step = useSession((s) => s.step);
  const countdown = useSession((s) => s.countdown);
  const modelProgress = useSession((s) => s.modelProgress);
  const modelReady = useSession((s) => s.modelReady);
  const error = useSession((s) => s.error);
  const result = useGame((s) => s.result);
  const phase = useGame((s) => s.phase);
  const stake = useSettings((s) => s.stake);
  const level = useSettings((s) => s.level);
  const prompt = useSession((s) => s.prompt);
  if (!step || !result || phase === 'jackpot' || phase === 'spinning') return null;
  const mult = TIER_MULTIPLIER[result.difficulty] * LEVEL_MULTIPLIER[level];

  return (
    <aside className={`ticket step-${step}`} aria-live="polite" aria-label="Your challenge">
      <div className="ticket-edge" aria-hidden />
      <div className="ticket-body">
        <header className="ticket-head">
          <span className={`tier tier-${result.difficulty}`}>{LABELS.difficulty[result.difficulty]}</span>
          <span className="ticket-terms">
            {LABELS.time[result.time]}, {LABELS.prep[result.prep].toLowerCase()}
          </span>
          {step !== 'speaking' && step !== 'transcribing' && (
            <button className="ticket-close" onClick={() => { sfx('uiClose'); step === 'review' ? closeReview() : cancelRound(); }} aria-label="Put the ticket away">
              <CloseMark />
            </button>
          )}
        </header>
        {result.twist !== 'straight' && <p className={`twist twist-${result.twist}`}>{LABELS.twist[result.twist]}</p>}

        {step !== 'review' && prompt && <PromptText />}
        {(step === 'ticket' || step === 'prep' || step === 'speaking') && <PowerWords />}

        {step === 'ticket' && (
          <div className="ticket-actions">
            <p className="payout">Pays up to {Math.round(stake * mult * (result.twist === 'double' ? 2 : 1))} chips at a perfect score</p>
            <button className="btn-go" onClick={() => { sfx('uiClick'); beginRound(); }}>
              <MicMark /> {result.prep ? 'Start prep' : 'Start speaking'}
            </button>
            <button className="btn-quiet" onClick={() => { sfx('uiClick'); cancelRound(); leverInput.autoPull(); }}>
              Pull again for {stake} chips
            </button>
            {!modelReady && modelProgress > 0 && modelProgress < 1 && (
              <p className="model-note">Getting the listening model ready: {Math.round(modelProgress * 100)}%. It stays on this device.</p>
            )}
          </div>
        )}
        {step === 'prep' && (
          <div className="stage-row">
            <Ring left={countdown} total={result.prep} label="Think" />
            <button className="btn-quiet" onClick={() => { useSession.setState({ countdown: 1 }); }}>I'm ready</button>
          </div>
        )}
        {step === 'speaking' && (
          <div className="stage-row">
            <Ring left={countdown} total={result.time} label="Talk" />
            <div className="stage-side">
              <Meter />
              <button className="btn-go" onClick={() => finishSpeaking()}>Done</button>
            </div>
          </div>
        )}
        {step === 'transcribing' && (
          <div className="listening">
            <span className="listening-dots" aria-hidden><i /><i /><i /></span>
            <p>{modelReady ? 'Listening back to you, on this device' : `Downloading the listening model: ${Math.round(modelProgress * 100)}%`}</p>
          </div>
        )}
        {step === 'review' && <Review />}
        {step === 'error' && (
          <div className="ticket-error">
            <p>{error}</p>
            <button className="btn-go" onClick={() => beginRound()}>Try again</button>
          </div>
        )}
      </div>
      <div className="ticket-edge is-bottom" aria-hidden />
    </aside>
  );
}
