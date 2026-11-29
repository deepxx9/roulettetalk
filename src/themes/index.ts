import type { ThemePack } from './types';
import { chromeClassic } from './chrome-classic';
import { neonMidnight } from './neon-midnight';
import { arcade8bit } from './arcade-8bit';

/**
 * Theme registry. A new theme is a folder exporting a ThemePack; register it here.
 * Heavy parts (sounds) load on demand through ThemePack.sounds().
 */
export const THEMES: Record<string, ThemePack> = {
  [chromeClassic.id]: chromeClassic,
  [neonMidnight.id]: neonMidnight,
  [arcade8bit.id]: arcade8bit,
};

export function getTheme(id: string): ThemePack {
  return THEMES[id] ?? chromeClassic;
}
