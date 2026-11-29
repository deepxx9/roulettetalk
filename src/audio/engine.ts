import type { SoundId } from '../themes/types';
import type { PlayOpts } from './sfx';

/** Placeholder engine, replaced by the Howler engine once the theme sound pack is loaded. */
export const engine = {
  impl: null as null | { play: (id: SoundId, o: PlayOpts) => void; stop: (id: SoundId) => void },
  hapticsOn: true,
  play(id: SoundId, o: PlayOpts) {
    this.impl?.play(id, o);
  },
  stop(id: SoundId) {
    this.impl?.stop(id);
  },
  haptic(p: number | number[]) {
    if (this.hapticsOn && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(p); } catch { /* unsupported */ }
    }
  },
};
