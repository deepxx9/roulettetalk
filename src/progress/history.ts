import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { HISTORY_CAP, pushRound, type RoundRecord } from './stats';

interface HistoryStore {
  rounds: RoundRecord[];
  add: (r: RoundRecord) => void;
}

const GRADES = ['S', 'A', 'B', 'C', 'D', 'BUST'];
const LANGS = ['en', 'zh', 'pa'];
const DIFFS = ['easy', 'medium', 'hard', 'philosophical'];

/** localStorage is user-editable: keep only well-formed rows. */
function valid(r: unknown): r is RoundRecord {
  if (!r || typeof r !== 'object') return false;
  const o = r as Record<string, unknown>;
  const n = (v: unknown, max = Infinity) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max;
  return n(o.t) && n(o.total) && n(o.base, 100) && ['F', 'L', 'C', 'V', 'P'].every((k) => n(o[k], 1))
    && GRADES.includes(o.grade as string) && LANGS.includes(o.lang as string) && DIFFS.includes(o.difficulty as string);
}

export const useHistory = create<HistoryStore>()(
  persist(
    (set) => ({
      rounds: [],
      add: (r) => set((s) => ({ rounds: pushRound(s.rounds, r) })),
    }),
    {
      name: 'rt-history',
      version: 1,
      partialize: (s) => ({ rounds: s.rounds }),
      merge: (p, current) => {
        const rows = (p as { rounds?: unknown })?.rounds;
        return { ...current, rounds: Array.isArray(rows) ? rows.filter(valid).slice(-HISTORY_CAP) : [] };
      },
    },
  ),
);

if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __history: typeof useHistory }).__history = useHistory;
