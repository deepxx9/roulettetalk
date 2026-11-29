import { KnobMark } from './icons';
import { sfx } from '../audio/sfx';
import { useSession } from '../state/session';
import { useAchievements } from '../achievements/store';
import { ACHIEVEMENTS } from '../achievements/logic';

/** Top bar: friends, settings, and a small badge while the listening model downloads. */
export default function Hud({ onSettings, onFriends, onTrophies }: { onSettings: () => void; onFriends: () => void; onTrophies: () => void }) {
  const model = useSession((s) => s.model);
  const got = useAchievements((s) => ACHIEVEMENTS.filter((a) => s.unlocked[a.id]).length);
  const pct = model.total ? Math.round((model.loaded / model.total) * 100) : 0;
  return (
    <header className="hud">
      <div className="hud-left">
        {model.state === 'loading' && (
          <span className="hud-badge" title="Downloads once, then works offline. Audio never leaves your device.">
            {pct >= 99 ? 'Ears almost ready' : `Getting ears ready ${model.total ? pct + '%' : '…'}`}
          </span>
        )}
      </div>
      <div className="hud-right">
        <button className="hud-pill hud-trophy" onClick={() => { sfx('uiOpen'); onTrophies(); }} aria-label={`Trophies, ${got} unlocked`}>
          Trophies{got > 0 && <span className="hud-count" aria-hidden>{got}</span>}
        </button>
        <button className="hud-pill" onClick={() => { sfx('uiOpen'); onFriends(); }}>Friends</button>
        <button className="hud-knob" onClick={() => { sfx('uiOpen'); onSettings(); }} aria-label="Settings">
          <KnobMark />
        </button>
      </div>
    </header>
  );
}
