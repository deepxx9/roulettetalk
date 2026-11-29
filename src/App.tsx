import { lazy, Suspense, useEffect, useState } from 'react';
import { useSettings } from './state/settings';
import { getTheme } from './themes';
import { leverInput } from './machine/leverInput';
import { useGame } from './state/game';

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
  const balance = useGame((s) => s.balance);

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
    <div className="stage" data-theme={theme.id}>
      <div className="backdrop" aria-hidden />
      <div className="scene">{fonts && <Suspense fallback={null}><Scene theme={theme} compact={compact} /></Suspense>}</div>
      <div className="grain" aria-hidden />
      <button className="sr-pull" onClick={() => leverInput.autoPull()}>Pull the lever</button>
      <div className="hud-balance" aria-live="polite">{balance}</div>
    </div>
  );
}
