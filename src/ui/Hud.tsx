import { KnobMark } from './icons';
import { sfx } from '../audio/sfx';
import { useSession } from '../state/session';

/** Top bar: friends, settings, and a small badge while the listening model downloads. */
export default function Hud({ onSettings, onFriends }: { onSettings: () => void; onFriends: () => void }) {
  const model = useSession((s) => s.model);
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
        <button className="hud-pill" onClick={() => { sfx('uiOpen'); onFriends(); }}>Friends</button>
        <button className="hud-knob" onClick={() => { sfx('uiOpen'); onSettings(); }} aria-label="Settings">
          <KnobMark />
        </button>
      </div>
    </header>
  );
}
