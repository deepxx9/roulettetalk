import { lazy, Suspense, useEffect, useState } from 'react';
import { useSettings, useReducedMotion } from './state/settings';
import { getTheme } from './themes';
import { leverInput } from './machine/leverInput';
import { useGame } from './state/game';
import Hud from './ui/Hud';
import Ticket from './ui/Ticket';
import Settings from './ui/Settings';
import Friends from './ui/Friends';
import JackpotOverlay from './ui/JackpotOverlay';
import { controller } from './machine/controller';
import { dealTicket, useSession } from './state/session';
import { startAudio } from './audio/howlerEngine';

const Scene = lazy(() => import('./machine/Scene'));

function useFontsReady(families: string[]) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    Promise.all(families.map((f) => document.fonts.load(`48px ${f}`))).finally(() => setReady(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ready;
}

function useCompact() {
  const q = '(max-width: 720px)';
  const [c, setC] = useState(() => matchMedia(q).matches);
  useEffect(() => {
    const m = matchMedia(q);
    const on = () => setC(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return c;
}

export default function App() {
  const themeId = useSettings((s) => s.theme);
  const theme = getTheme(themeId);
  const fonts = useFontsReady(['"Bagel Fat One"', '"Nunito Variable"']);
  const compact = useCompact();
  const phase = useGame((s) => s.phase);
  const reduced = useReducedMotion();
  const ticketOpen = useSession((s) => s.step !== null) && (phase !== 'spinning' && phase !== 'jackpot');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [friendsOpen, setFriendsOpen] = useState(false);

  useEffect(() => { const off = controller.onResult((r) => { dealTicket(r); }); return () => { off(); }; }, []);

  // browsers only allow audio after a gesture: load the theme's sound pack on the first one
  useEffect(() => {
    let started = false;
    const go = () => {
      if (started) return;
      started = true;
      startAudio(theme).catch((e) => console.warn('audio', e));
    };
    window.addEventListener('pointerdown', go, { once: true });
    window.addEventListener('keydown', go, { once: true });
    return () => { window.removeEventListener('pointerdown', go); window.removeEventListener('keydown', go); };
  }, [theme]);

  useEffect(() => {
    const typing = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable || t.tagName === 'BUTTON');
    };
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || typing(e)) return;
      e.preventDefault();
      if (!e.repeat) leverInput.keyDown();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || typing(e)) return;
      e.preventDefault();
      leverInput.keyUp();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  return (
    <div className={`stage phase-${phase}`} data-theme={theme.id} data-reduced={reduced}>
      <div className="backdrop" aria-hidden />
      <div className="scene">{fonts && <Suspense fallback={null}><Scene theme={theme} compact={compact} focus={ticketOpen ? (compact ? 'top' : 'left') : 'full'} /></Suspense>}</div>
      <div className="grain" aria-hidden />
      <button className="sr-pull" onClick={() => leverInput.autoPull()}>Pull the lever</button>
      <Hud onSettings={() => setSettingsOpen(true)} onFriends={() => setFriendsOpen(true)} />
      <p className="pull-hint" aria-hidden>{compact ? 'Drag the lever down' : 'Drag the lever, or hold Space'}</p>
      <Ticket />
      <JackpotOverlay theme={theme} />
      <Settings open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <Friends open={friendsOpen} onClose={() => setFriendsOpen(false)} />
    </div>
  );
}
