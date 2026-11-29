import { controller } from '../machine/controller';
import { isJackpot } from '../game/reels';
import { useSession } from '../state/session';
import { useGame } from '../state/game';
import { useSettings } from '../state/settings';
import { useAchievements } from './store';

/** Feeds spins and marked rounds into the achievements store. Returns an unsubscribe. */
export function trackAchievements(): () => void {
  const offSpin = controller.onResult((r) => useAchievements.getState().spun(r, isJackpot(r)));
  const offRound = useSession.subscribe((s, prev) => {
    if (!s.result || s.result === prev.result || s.step !== 'review') return;
    const spin = useGame.getState().result;
    if (!spin) return;
    const st = s.result.stats;
    useAchievements.getState().rounded({
      spin,
      lang: useSettings.getState().targetLang,
      base: s.result.base,
      doubled: s.result.doubled,
      words: st.words,
      fillers: st.fillerCount,
      powerUsed: st.powerUsed.length,
      powerTotal: st.powerUsed.length + st.powerUnused.length,
      seconds: st.seconds,
    });
  });
  return () => { offSpin(); offRound(); };
}
