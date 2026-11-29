import { useEffect, useState } from 'react';
import ProgressTab from '../progress/ProgressTab';
import { useAchievements } from './store';
import { ACHIEVEMENTS, dayKey, liveStreak } from './logic';
import { Badge } from './Badge';
import { CloseMark } from '../ui/icons';
import { sfx } from '../audio/sfx';

/** The trophy cabinet: streak up top, then every badge, earned or not. */
export default function Cabinet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const unlocked = useAchievements((s) => s.unlocked);
  const streak = useAchievements((s) => s.streak);
  const spins = useAchievements((s) => s.spins);
  const rounds = useAchievements((s) => s.rounds);
  const [tab, setTab] = useState<'trophies' | 'progress'>('trophies');
  useEffect(() => { if (open) setTab('trophies'); }, [open]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open, onClose]);
  if (!open) return null;
  const days = liveStreak(streak, dayKey(new Date()));
  const today = streak.last === dayKey(new Date());
  const got = ACHIEVEMENTS.filter((a) => unlocked[a.id]).length;
  return (
    <div className="settings-scrim" onClick={onClose}>
      <section className="settings cabinet" role="dialog" aria-modal="true" aria-label="Trophies and progress" onClick={(e) => e.stopPropagation()}>
        <header className="settings-head">
          <h2>{tab === 'trophies' ? 'Trophies' : 'Progress'}</h2>
          <button className="settings-close" onClick={() => { sfx('uiClose'); onClose(); }} aria-label="Close"><CloseMark /></button>
        </header>
        <div className="seg cabinet-tabs" role="group" aria-label="View">
          {(['trophies', 'progress'] as const).map((t) => (
            <button key={t} aria-pressed={tab === t} className={tab === t ? 'is-on' : ''}
              onClick={() => { sfx('uiClick'); setTab(t); }}>{t === 'trophies' ? 'Trophies' : 'Progress'}</button>
          ))}
        </div>
        {tab === 'progress' ? <ProgressTab /> : <>

        <div className={`streak ${days ? 'is-live' : ''}`}>
          <span className="streak-flame"><Badge glyph="flame" color={days ? '#ff9f43' : '#5b5470'} size={72} locked={!days} /></span>
          <div className="streak-text">
            <b>{days} day streak</b>
            <span>{days === 0 ? 'Finish a round today to start one.' : today ? 'Done for today. Come back tomorrow to keep it going.' : 'Finish a round today to keep it alive.'}</span>
            <small>Best {streak.best} {streak.best === 1 ? 'day' : 'days'} · {spins} pulls · {rounds} rounds</small>
          </div>
        </div>

        <p className="cabinet-count">{got} of {ACHIEVEMENTS.length} unlocked</p>
        <span className="cabinet-meter" aria-hidden><span style={{ '--v': got / ACHIEVEMENTS.length } as React.CSSProperties} /></span>

        <ul className="cabinet-grid">
          {ACHIEVEMENTS.map((a) => {
            const on = !!unlocked[a.id];
            const hide = a.secret && !on;
            return (
              <li key={a.id} className={on ? 'is-on' : ''}>
                <Badge glyph={a.glyph} color={a.color} size={52} locked={!on} />
                <b>{hide ? 'Secret' : a.name}</b>
                <span>{hide ? 'Keep playing to find this one.' : a.how}</span>
                {on && <small>{new Date(unlocked[a.id]).toLocaleDateString()}</small>}
              </li>
            );
          })}
        </ul>
        </>}
      </section>
    </div>
  );
}
