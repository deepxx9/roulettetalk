import type { SoundEvent, SoundId } from '../types';
import classic from '../chrome-classic/sounds';

/**
 * Neon Midnight reuses the Cherry Pop recordings, retuned: effects play lower and slower for a
 * darker, synthier feel, and the room ambience is slowed into a low late-night murmur.
 */
const DETUNE = 0.86;

const events: Partial<Record<SoundId, SoundEvent>> = {};
for (const [id, ev] of Object.entries(classic.events) as [SoundId, SoundEvent][]) {
  const tune = ev.bus === 'sfx' || ev.bus === 'ui' ? DETUNE : id === 'musicLounge' ? 0.94 : id === 'ambienceRoom' ? 0.8 : 1;
  events[id] = {
    ...ev,
    layers: ev.layers.map((l) => {
      const [lo, hi] = l.rate ?? [1, 1];
      return { ...l, rate: [lo * tune, hi * tune] as [number, number] };
    }),
  };
}

export default { base: classic.base, events };
