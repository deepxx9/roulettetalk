import { useEffect, useRef, useState } from 'react';
import { KnobMark } from './icons';
import { sfx } from '../audio/sfx';
import { useSession } from '../state/session';
import { useGame } from '../state/game';
import { liveStreak, useStats } from '../state/stats';
import { CoinMark } from './coachKit';

function FlameMark({ size = 22 }: { size?: number }) {
  return (
    <svg className="flame" width={size} height={size * 1.2} viewBox="0 0 20 24" aria-hidden>
      <path d="M10 1.5c1.2 4 6.8 6.4 6.8 13a6.8 6.8 0 01-13.6 0c0-3.2 1.7-5.2 3.3-6.6.3 2 1.3 3.2 2.4 3.6C8.2 8.6 8.2 5 10 1.5z" fill="#ff4f6d" stroke="#1b0b33" strokeWidth="2" strokeLinejoin="round" />
      <path d="M10 12c.8 1.8 3.4 2.8 3.4 5.4a3.4 3.4 0 01-6.8 0c0-1.6 1.2-2.6 2-3.2.2 1 .6 1.4 1 1.5C9.2 14.6 9.2 13.4 10 12z" fill="#ffd23f" />
    </svg>
  );
}

/** Last ten base scores as a tiny bar chart: seeing the trend matters more than any one round. */
function Spark({ data }: { data: number[] }) {
  const d = data.slice(-10);
  if (d.length < 2) return null;
  return (
    <span className="hud-spark" aria-label={`Last ${d.length} scores: ${d.join(', ')}`}>
      {d.map((v, i) => <i key={i} style={{ '--v': Math.max(0.08, v / 100) } as React.CSSProperties} className={i === d.length - 1 ? 'is-last' : ''} />)}
    </span>
  );
}

/** Counts up to the new total and bumps when points land. */
function useRolling(target: number) {
  const [v, setV] = useState(target);
  const [bump, setBump] = useState(0);
  const from = useRef(target);
  useEffect(() => {
    if (target === from.current) return;
    const start = from.current, t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 1100);
      setV(Math.round(start + (target - start) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    const delay = window.setTimeout(() => { raf = requestAnimationFrame(step); setBump((b) => b + 1); }, 1600);
    from.current = target;
    return () => { clearTimeout(delay); cancelAnimationFrame(raf); };
  }, [target]);
  return [v, bump] as const;
}

/** Top bar: bank, streak, coach, friends and settings, plus a badge while the model downloads. */
export default function Hud({ onSettings, onFriends, onCoach }: { onSettings: () => void; onFriends: () => void; onCoach: () => void }) {
  const model = useSession((s) => s.model);
  const points = useGame((s) => s.points);
  const stats = useStats();
  const streak = liveStreak(stats);
  const [shown, bump] = useRolling(points);
  const pct = model.total ? Math.round((model.loaded / model.total) * 100) : 0;
  const size = streak >= 30 ? 'is-xl' : streak >= 7 ? 'is-lg' : streak >= 3 ? 'is-md' : '';
  return (
    <header className="hud">
      <div className="hud-left">
        <span className="hud-bank" key={bump} title={`Lifetime points. Best round: ${useGame.getState().best}`}>
          <CoinMark size={24} />
          <span className="hud-bank-num">{shown.toLocaleString()}</span>
          <Spark data={stats.history} />
        </span>
        {streak > 0 && (
          <span className={`hud-streak ${size}`} title={`${streak} day streak. Best: ${stats.bestStreak}. ${stats.todayRounds} round${stats.todayRounds === 1 ? '' : 's'} today.`}>
            <FlameMark />
            <b>{streak}</b>
            <span className="sr-only"> day streak</span>
          </span>
        )}
        {model.state === 'loading' && (
          <span className="hud-badge" title="Downloads once, then works offline. Audio never leaves your device.">
            {pct >= 99 ? 'Ears almost ready' : `Getting ears ready ${model.total ? pct + '%' : '…'}`}
          </span>
        )}
      </div>
      <div className="hud-right">
        <button className="hud-pill hud-coach" onClick={() => { sfx('uiOpen'); onCoach(); }}>Coach</button>
        <button className="hud-pill" onClick={() => { sfx('uiOpen'); onFriends(); }}>Friends</button>
        <button className="hud-knob" onClick={() => { sfx('uiOpen'); onSettings(); }} aria-label="Settings">
          <KnobMark />
        </button>
      </div>
    </header>
  );
}
