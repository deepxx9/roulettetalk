import type { ThemePack } from './types';
import { chromeClassic } from './chrome-classic';

/**
 * Theme registry. A new theme is a folder exporting a ThemePack; register it here.
 * Heavy parts (sounds) load on demand through ThemePack.sounds().
 */
export const THEMES: Record<string, ThemePack> = {
  [chromeClassic.id]: chromeClassic,
};

export function getTheme(id: string): ThemePack {
  return THEMES[id] ?? chromeClassic;
}
