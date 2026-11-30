import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SpinResult } from '../game/reels';

export type Phase = 'idle' | 'pulling' | 'spinning' | 'result' | 'jackpot' | 'prep' | 'speaking' | 'scoring' | 'review';

interface GameStore {
  phase: Phase;
  result: SpinResult | null;
  points: number;
  best: number;
  spins: number;
  setPhase: (p: Phase) => void;
  setResult: (r: SpinResult | null) => void;
  addPoints: (n: number) => void;
}

export const useGame = create<GameStore>()(
  persist(
    (set) => ({
      phase: 'idle',
      result: null,
      points: 0,
      best: 0,
      spins: 0,
      setPhase: (phase) => set({ phase }),
      setResult: (result) => set({ result }),
      addPoints: (n) => set((s) => ({ points: s.points + Math.round(n), best: Math.max(s.best, Math.round(n)) })),
    }),
    { name: 'rt-game', version: 2, partialize: (s) => ({ points: s.points, best: s.best, spins: s.spins }) },
  ),
);

if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __game: typeof useGame }).__game = useGame;
