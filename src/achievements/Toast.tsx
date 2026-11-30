import { useEffect, useState } from 'react';
import { useAchievements } from './store';
import { ACHIEVEMENTS } from './logic';
import { Badge } from './Badge';
import { useGame } from '../state/game';
import { useSession } from '../state/session';
import { sfx, haptic } from '../audio/sfx';

const BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));
const HOLD_MS = 3400;

/**
 * Unlock toasts, one at a time. They wait while a cutscene (intro, jackpot or score reveal)
 * owns the screen, so a badge never lands on top of a bigger moment.
 */
export default function AchievementToast() {
  const queue = useAchievements((s) => s.queue);
  const phase = useGame((s) => s.phase);
  const revealing = useSession((s) => s.revealing);
  const [current, setCurrent] = useState<string | null>(null);
  const [intro, setIntro] = useState(() => document.body.classList.contains('intro-on'));

  // the intro marks the body; watch it rather than coupling the two components
  useEffect(() => {
    const mo = new MutationObserver(() => setIntro(document.body.classList.contains('intro-on')));
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    setIntro(document.body.classList.contains('intro-on')); // the intro may have marked it before we watched
    return () => mo.disconnect();
  }, []);

  const busy = phase === 'jackpot' || phase === 'spinning' || revealing || intro;
  useEffect(() => {
    if (current || busy || !queue.length) return;
    const id = queue[0];
    useAchievements.getState().shift();
    if (!BY_ID[id]) return;
    setCurrent(id);
    sfx('chipStack', { volume: 0.7 });
    sfx('winSmall', { volume: 0.55 });
    haptic([10, 40, 10]);
  }, [queue, busy, current]);

  useEffect(() => {
    if (!current) return;
    const t = setTimeout(() => setCurrent(null), HOLD_MS);
    return () => clearTimeout(t);
  }, [current]);

  if (!current) return null;
  const a = BY_ID[current];
  return (
    <div className="ach-toast" role="status" aria-live="polite" key={current} onClick={() => setCurrent(null)}>
      <span className="ach-toast-badge"><Badge glyph={a.glyph} color={a.color} size={56} /></span>
      <span className="ach-toast-text">
        <small>Trophy unlocked</small>
        <b>{a.name}</b>
        <span>{a.how}</span>
      </span>
      <span className="ach-toast-shine" aria-hidden />
    </div>
  );
}
