import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { EMPTY, onRound, onSpin, type Progress, type RoundFacts } from './logic';
import type { SpinResult } from '../game/reels';

interface AchievementStore extends Progress {
  /** Unlocks waiting to be shown as toasts, oldest first. Not persisted. */
  queue: string[];
  spun: (spin: SpinResult, jackpot: boolean) => void;
  rounded: (facts: RoundFacts) => void;
  shift: () => void;
}

const pick = (s: Progress): Progress => ({ spins: s.spins, rounds: s.rounds, jackpots: s.jackpots, langs: s.langs, streak: s.streak, unlocked: s.unlocked });

export const useAchievements = create<AchievementStore>()(
  persist<AchievementStore, [], [], Progress>(
    (set, get) => ({
      ...EMPTY,
      queue: [],
      spun: (spin, jackpot) => {
        const { next, fresh } = onSpin(pick(get()), spin, jackpot);
        set({ ...next, queue: [...get().queue, ...fresh] });
      },
      rounded: (facts) => {
        const { next, fresh } = onRound(pick(get()), facts);
        set({ ...next, queue: [...get().queue, ...fresh] });
      },
      shift: () => set({ queue: get().queue.slice(1) }),
    }),
    {
      name: 'rt-achievements',
      version: 1,
      partialize: pick,
      merge: (persisted, current) => ({ ...current, ...sanitize(persisted) }),
    },
  ),
);

/** localStorage is user-editable: keep only well-formed fields. */
function sanitize(p: unknown): Partial<Progress> {
  if (!p || typeof p !== 'object') return {};
  const o = p as Record<string, unknown>;
  const out: Partial<Progress> = {};
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : undefined);
  if (num(o.spins) !== undefined) out.spins = num(o.spins);
  if (num(o.rounds) !== undefined) out.rounds = num(o.rounds);
  if (num(o.jackpots) !== undefined) out.jackpots = num(o.jackpots);
  if (Array.isArray(o.langs)) out.langs = o.langs.filter((l): l is Progress['langs'][number] => l === 'en' || l === 'zh' || l === 'pa');
  const s = o.streak as Record<string, unknown> | undefined;
  if (s && typeof s === 'object' && typeof s.last === 'string' && /^(\d{4}-\d{2}-\d{2})?$/.test(s.last)) {
    out.streak = { days: num(s.days) ?? 0, best: num(s.best) ?? 0, last: s.last };
  }
  if (o.unlocked && typeof o.unlocked === 'object') {
    // a time of 0 would read as locked everywhere (truthiness checks), so require a positive one
    out.unlocked = Object.fromEntries(Object.entries(o.unlocked as Record<string, unknown>).filter(([, v]) => (num(v) ?? 0) > 0)) as Record<string, number>;
  }
  return out;
}

if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __ach: typeof useAchievements }).__ach = useAchievements;
