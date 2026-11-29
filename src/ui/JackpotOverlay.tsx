import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import type { ThemePack } from '../themes/types';
import { useGame } from '../state/game';
import { useReducedMotion, useSettings } from '../state/settings';
import { isMegaJackpot, TIER_MULTIPLIER } from '../game/reels';

const JackpotScene = lazy(() => import('../fx/JackpotScene'));

function StillLife({ theme }: { theme: ThemePack }) {
  // Reduced motion: a composed, static arrangement instead of a tumbling storm.
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const draw = (reel: 0 | 3, v: string) => {
      const c = document.createElement('canvas');
      c.width = c.height = 200;
      const ctx = c.getContext('2d')!;
      ctx.scale(2, 2);
      theme.symbols[reel](ctx, v);
      return c.toDataURL();
    };
    setUrls([draw(0, 'philosophical'), draw(3, 'double')]);
  }, [theme]);
  const spots = [
    [12, 20, 120, -10, 0], [78, 14, 90, 20, 1], [20, 70, 150, 8, 1], [82, 66, 130, -18, 0], [55, 82, 70, 30, 0],
  ];
  return (
    <div className="still-life" aria-hidden>
      {urls.length > 0 && spots.map(([x, y, s, r, i], k) => (
        <img key={k} src={urls[i]} alt="" style={{ left: `${x}%`, top: `${y}%`, width: s, transform: `translate(-50%,-50%) rotate(${r}deg)` }} />
      ))}
    </div>
  );
}

export default function JackpotOverlay({ theme }: { theme: ThemePack }) {
  const phase = useGame((s) => s.phase);
  const result = useGame((s) => s.result);
  const intensity = useSettings((s) => s.motionIntensity);
  const reduced = useReducedMotion();
  const [leaving, setLeaving] = useState(false);
  const done = useCallback(() => {
    setLeaving(true);
    setTimeout(() => {
      setLeaving(false);
      useGame.getState().setPhase('result');
    }, reduced ? 10 : 450);
  }, [reduced]);

  useEffect(() => {
    if (phase !== 'jackpot' || !reduced) return;
    const t = setTimeout(done, 2600);
    return () => clearTimeout(t);
  }, [phase, reduced, done]);

  if (phase !== 'jackpot' || !result) return null;
  const mega = isMegaJackpot(result);
  return (
    <div className={`jackpot ${leaving ? 'is-leaving' : ''} ${reduced ? 'is-still' : ''}`} role="dialog" aria-label="Jackpot" onClick={done}>
      {reduced ? <StillLife theme={theme} /> : (
        <Suspense fallback={null}>
          <JackpotScene theme={theme} intensity={intensity} mega={mega} onDone={done} />
        </Suspense>
      )}
      <div className="jackpot-title">
        <span className="jackpot-word">Philosophical</span>
        <span className="jackpot-mult">×{TIER_MULTIPLIER.philosophical * (mega ? 2 : 1)}</span>
        {mega && <span className="jackpot-sub">Double or nothing on top</span>}
      </div>
      <p className="jackpot-hint">Tap to continue</p>
    </div>
  );
}
