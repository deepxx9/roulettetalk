import { useEffect, useRef, useState } from 'react';
import { useGame } from '../state/game';
import { ChipMark, KnobMark } from './icons';
import { sfx } from '../audio/sfx';
import { useReducedMotion } from '../state/settings';

/** Balance counter that rolls toward its new value like a mechanical counter. */
function useRolling(target: number, reduced: boolean) {
  const [shown, setShown] = useState(target);
  const raf = useRef(0);
  useEffect(() => {
    if (reduced) { setShown(target); return; }
    const from = shown;
    const t0 = performance.now();
    const dur = Math.min(1400, 300 + Math.abs(target - from) * 8);
    let lastTick = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      const v = Math.round(from + (target - from) * e);
      setShown(v);
      if (t - lastTick > 60 && v !== target) { lastTick = t; sfx('scoreTick', { volume: 0.3 }); }
      if (k < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, reduced]);
  return shown;
}

export default function Hud({ onSettings, onFriends }: { onSettings: () => void; onFriends: () => void }) {
  const balance = useGame((s) => s.balance);
  const reduced = useReducedMotion();
  const shown = useRolling(balance, reduced);
  return (
    <header className="hud">
      <div className="hud-chips" aria-label={`${balance} play chips`}>
        <span className="hud-stack" aria-hidden>
          <ChipMark size={30} base="#11807f" />
          <ChipMark size={30} />
        </span>
        <span className="hud-count">{shown.toLocaleString()}</span>
      </div>
      <div className="hud-right">
      <button className="hud-pill" onClick={() => { sfx('uiOpen'); onFriends(); }}>Friends</button>
      <button className="hud-knob" onClick={() => { sfx('uiOpen'); onSettings(); }} aria-label="Settings">
        <KnobMark />
      </button>
      </div>
    </header>
  );
}
