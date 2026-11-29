import type { SoundEvent, SoundId } from '../types';
import classic from '../chrome-classic/sounds';

/**
 * Arcade 8-Bit reuses the Cherry Pop recordings, sped up and pitched higher for a brighter,
 * toy-arcade feel. Variation is tightened too, so repeats sound more mechanical.
 */
const events: Partial<Record<SoundId, SoundEvent>> = {};
for (const [id, ev] of Object.entries(classic.events) as [SoundId, SoundEvent][]) {
  const tune = ev.bus === 'sfx' || ev.bus === 'ui' ? 1.24 : ev.bus === 'music' ? 1.12 : 1.1;
  events[id] = {
    ...ev,
    layers: ev.layers.map((l) => {
      const [lo, hi] = l.rate ?? [1, 1];
      const mid = (lo + hi) / 2, half = (hi - lo) / 4;
      return { ...l, rate: [(mid - half) * tune, (mid + half) * tune] as [number, number] };
    }),
  };
}

export default { base: classic.base, events };
