import { useEffect, useState } from 'react';
import { useSettings, useReducedMotion } from './state/settings';
import { getTheme } from './themes';
import { leverInput } from './machine/leverInput';
import { useGame } from './state/game';
import Hud from './ui/Hud';
import Ticket from './ui/Ticket';
import Settings from './ui/Settings';
import Friends from './ui/Friends';
import JackpotOverlay from './ui/JackpotOverlay';
import Intro from './ui/Intro';
import ScoreReveal from './ui/ScoreReveal';
import AchievementToast from './achievements/Toast';
import Cabinet from './achievements/Cabinet';
import { trackAchievements } from './achievements/track';
import Coach from './ui/CoachCorner';
import Backdrop from './ui/Backdrop';
import { Showtime } from './ui/coachKit';
import Machine2D from './machine2d/Machine2D';
import { controller } from './machine/controller';
import { dealTicket, preloadModel, useSession } from './state/session';
import { audioStarted, startAudio } from './audio/howlerEngine';

/** A gesture has happened, so audio may start; set before the first pack finishes loading. */
let gestured = false;

function useFontsReady(families: string[]) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    Promise.all(families.map((f) => document.fonts.load(`48px ${f}`))).finally(() => setReady(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ready;
}

export default function App() {
  const themeId = useSettings((s) => s.theme);
  const theme = getTheme(themeId);
  const fonts = useFontsReady(['"Bagel Fat One"', '"Nunito Variable"', '"Press Start 2P"']);
  const phase = useGame((s) => s.phase);
  const reduced = useReducedMotion();
  const step = useSession((s) => s.step);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [trophiesOpen, setTrophiesOpen] = useState(false);

  useEffect(() => trackAchievements(), []);

  // the page behind the stage (overscroll, safe areas) matches the theme backdrop
  useEffect(() => {
    document.body.style.backgroundColor = theme.skin['--m-bg'] ?? '';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.skin['--m-bg'] ?? '#3a1670');
  }, [theme]);
  const [coachOpen, setCoachOpen] = useState(false);

  useEffect(() => {
    const off = controller.onResult((r) => { dealTicket(r); });
    return () => { off(); };
  }, []);

  // Browsers only allow audio after a gesture. The first one also starts fetching the speech
  // model, so it's usually ready long before the first answer ends.
  useEffect(() => {
    if (audioStarted || gestured) {
      startAudio(theme).catch((e) => console.warn('audio', e));
      return;
    }
    let started = false;
    const go = () => {
      if (started) return;
      started = true;
      gestured = true;
      startAudio(theme).catch((e) => console.warn('audio', e));
      preloadModel().catch(() => undefined);
    };
    // capture phase: the intro card stops its key events from bubbling, but they still count
    window.addEventListener('pointerdown', go, { once: true, capture: true });
    window.addEventListener('keydown', go, { once: true, capture: true });
    return () => { window.removeEventListener('pointerdown', go, true); window.removeEventListener('keydown', go, true); };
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

  const showTicket = !!step && phase !== 'spinning' && phase !== 'jackpot';
  // the last five seconds heat the machine up, unless motion is reduced or turned right down
  const calm = useSettings((s) => s.motionIntensity <= 0.3);
  const final = useSession((s) => s.step === 'speaking' && s.countdown <= 5) && !reduced && !calm;
  return (
    <div className={`stage phase-${phase} ${showTicket ? 'has-ticket' : ''} ${final ? 'is-final' : ''}`} data-theme={theme.id} data-reduced={reduced}
      style={theme.skin as React.CSSProperties}>
      <Backdrop />
      <Hud onSettings={() => setSettingsOpen(true)} onFriends={() => setFriendsOpen(true)} onCoach={() => setCoachOpen(true)} onTrophies={() => setTrophiesOpen(true)} />
      <main className="layout">
        <section className="machine-col" aria-label="Slot machine">
          {fonts && <Machine2D theme={theme} />}
          <p className="pull-hint">
            <span className="hint-desktop">Drag the lever or hold <kbd>Space</kbd></span>
            <span className="hint-touch">Drag the lever down</span>
          </p>
          <button className="sr-pull" onClick={() => leverInput.autoPull()}>Pull the lever</button>
        </section>
        <Ticket />
      </main>
      <JackpotOverlay theme={theme} />
      <Intro />
      <ScoreReveal />
      <AchievementToast />
      <Cabinet open={trophiesOpen} onClose={() => setTrophiesOpen(false)} />
      <Settings open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <Friends open={friendsOpen} onClose={() => setFriendsOpen(false)} />
      <Coach open={coachOpen} onClose={() => setCoachOpen(false)} />
      <Showtime />
    </div>
  );
}
