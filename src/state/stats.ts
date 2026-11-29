import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FocusKind } from '../scoring/score';

/**
 * Local practice stats. Seeing progress keeps people practising (the progress principle,
 * Amabile and Kramer, 2011) and short daily sessions beat cramming (spacing effect, Cepeda et
 * al., 2006). House rule: streaks never shame. A missed day just starts a new streak; no warnings.
 */
interface StatsStore {
  streak: number;
  bestStreak: number;
  lastDay: string; // YYYY-MM-DD, local time
  rounds: number;
  todayRounds: number;
  history: number[]; // last 20 base scores (0..100)
  bestBase: number;
  /** The Focus set by the previous round, checked by the next. */
  focus: FocusKind | null;
  focusWins: number;
  record: (base: number, focus: FocusKind | null, focusMet: boolean | null) => void;
}

export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function daysBetween(a: string, b: string): number {
  const pa = new Date(`${a}T12:00:00`), pb = new Date(`${b}T12:00:00`);
  return Math.round((pb.getTime() - pa.getTime()) / 86_400_000);
}

export const useStats = create<StatsStore>()(
  persist(
    (set) => ({
      streak: 0, bestStreak: 0, lastDay: '', rounds: 0, todayRounds: 0, history: [], bestBase: 0,
      focus: null, focusWins: 0,
      record: (base, focus, met) => set((s) => {
        const today = dayKey();
        const gap = s.lastDay ? daysBetween(s.lastDay, today) : Infinity;
        const streak = gap === 0 ? Math.max(1, s.streak) : gap === 1 ? s.streak + 1 : 1;
        return {
          streak, bestStreak: Math.max(s.bestStreak, streak), lastDay: today,
          rounds: s.rounds + 1, todayRounds: gap === 0 ? s.todayRounds + 1 : 1,
          history: [...s.history, Math.round(base)].slice(-20),
          bestBase: Math.max(s.bestBase, Math.round(base)),
          focus, focusWins: s.focusWins + (met ? 1 : 0),
        };
      }),
    }),
    {
      name: 'rt-stats', version: 1,
      // localStorage is user-editable: keep only sane values
      merge: (p, cur) => {
        const o = (p ?? {}) as Partial<StatsStore>;
        const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(v, 1e6) : d);
        return {
          ...cur,
          streak: num(o.streak, 0), bestStreak: num(o.bestStreak, 0), rounds: num(o.rounds, 0),
          todayRounds: num(o.todayRounds, 0), bestBase: num(o.bestBase, 0), focusWins: num(o.focusWins, 0),
          lastDay: typeof o.lastDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.lastDay) ? o.lastDay : '',
          history: Array.isArray(o.history) ? o.history.filter((n) => typeof n === 'number' && n >= 0 && n <= 100).slice(-20) : [],
          focus: typeof o.focus === 'string' ? (o.focus as FocusKind) : null,
        };
      },
      partialize: (s) => ({
        streak: s.streak, bestStreak: s.bestStreak, lastDay: s.lastDay, rounds: s.rounds, todayRounds: s.todayRounds,
        history: s.history, bestBase: s.bestBase, focus: s.focus, focusWins: s.focusWins,
      }),
    },
  ),
);

/** Streak as shown today: it only counts if the last practice was today or yesterday. */
export function liveStreak(s: { streak: number; lastDay: string }): number {
  if (!s.lastDay) return 0;
  const gap = daysBetween(s.lastDay, dayKey());
  return gap <= 1 ? s.streak : 0;
}
