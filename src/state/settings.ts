import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Difficulty, PrepTime, SpeakTime, Twist } from '../game/reels';
import type { FrameworkId } from '../coach/frameworks';

export type Lang = 'en' | 'zh' | 'pa';
export type Level = 'learner' | 'conversant' | 'fluent';
export type ReducedMotionPref = 'system' | 'on' | 'off';
export type ModelPref = 'auto' | 'tiny' | 'base' | 'small';

export interface Settings {
  theme: string;
  difficultyWeights: [number, number, number, number];
  tiersEnabled: Record<Difficulty, boolean>;
  timesEnabled: Record<SpeakTime, boolean>;
  prepEnabled: Record<PrepTime, boolean>;
  twistsEnabled: Record<Twist, boolean>;
  nativeLang: Lang;
  targetLang: Lang;
  level: Level;
  sfxVolume: number;
  musicVolume: number;
  ambienceVolume: number;
  muted: boolean;
  motionIntensity: number;
  reducedMotion: ReducedMotionPref;
  haptics: boolean;
  micDeviceId: string;
  whisperModel: ModelPref;
  paceMin: number;
  paceMax: number;
  autoStartSpeaking: boolean;
  showLiveTimer: boolean;
  framework: 'auto' | FrameworkId;
  showtime: boolean;
  beatGuide: boolean;
  replay: boolean;
  warmup: boolean;
  introCutscene: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'chrome-classic',
  difficultyWeights: [40, 30, 20, 10],
  tiersEnabled: { easy: true, medium: true, hard: true, philosophical: true },
  timesEnabled: { 30: true, 60: true, 120: true, 300: true },
  prepEnabled: { 0: true, 10: true, 30: true },
  twistsEnabled: { straight: true, noFiller: true, opposite: true, double: true },
  nativeLang: 'en',
  targetLang: 'en',
  level: 'learner',
  sfxVolume: 0.8,
  musicVolume: 0.5,
  ambienceVolume: 0.25,
  muted: false,
  motionIntensity: 1,
  reducedMotion: 'system',
  haptics: true,
  micDeviceId: '',
  whisperModel: 'auto',
  paceMin: 130,
  paceMax: 160,
  autoStartSpeaking: true,
  showLiveTimer: true,
  framework: 'auto',
  showtime: true,
  beatGuide: true,
  replay: true,
  warmup: true,
  introCutscene: true,
};

interface SettingsStore extends Settings {
  set: (patch: Partial<Settings>) => void;
  reset: () => void;
}

export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      set: (patch) => set(patch),
      reset: () => set(DEFAULT_SETTINGS),
    }),
    {
      name: 'rt-settings',
      version: 1,
      merge: (persisted, current) => ({ ...current, ...(sanitize(persisted) as Partial<Settings>) }),
    },
  ),
);

/** localStorage is user-editable; only accept known keys with the right primitive types. */
function sanitize(p: unknown): Partial<Settings> {
  if (!p || typeof p !== 'object') return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(p as Record<string, unknown>)) {
    const d = (DEFAULT_SETTINGS as unknown as Record<string, unknown>)[k];
    if (d === undefined) continue;
    if (typeof d !== typeof v) continue;
    if (Array.isArray(d) !== Array.isArray(v)) continue;
    out[k] = v;
  }
  return out as Partial<Settings>;
}

/** Resolve reduced motion from the setting plus the OS preference. */
export function useReducedMotion(): boolean {
  const pref = useSettings((s) => s.reducedMotion);
  if (pref === 'on') return true;
  if (pref === 'off') return false;
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function reducedMotionNow(): boolean {
  const pref = useSettings.getState().reducedMotion;
  if (pref === 'on') return true;
  if (pref === 'off') return false;
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
