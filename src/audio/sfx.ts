import type { SoundId } from '../themes/types';
import { engine } from './engine';

export interface PlayOpts { rate?: number; volume?: number; pan?: number }

/** Fire-and-forget sound trigger used across the app. Silently ignored until audio is ready. */
export function sfx(id: SoundId, opts: PlayOpts = {}) {
  engine.play(id, opts);
}

export function haptic(pattern: number | number[]) {
  engine.haptic(pattern);
}
