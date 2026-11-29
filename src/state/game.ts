import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SpinResult } from '../game/reels';

export type Phase = 'idle' | 'pulling' | 'spinning' | 'result' | 'jackpot' | 'prep' | 'speaking' | 'scoring' | 'review';

interface GameStore {
  phase: Phase;
  result: SpinResult | null;
  balance: number;
  lastWin: number;
  spins: number;
  setPhase: (p: Phase) => void;
  setResult: (r: SpinResult | null) => void;
  addChips: (n: number) => void;
  setLastWin: (n: number) => void;
}

export const useGame = create<GameStore>()(
  persist(
    (set) => ({
      phase: 'idle',
      result: null,
      balance: 500,
      lastWin: 0,
      spins: 0,
      setPhase: (phase) => set({ phase }),
      setResult: (result) => set({ result }),
      addChips: (n) => set((s) => ({ balance: Math.max(0, Math.round(s.balance + n)) })),
      setLastWin: (lastWin) => set({ lastWin }),
    }),
    { name: 'rt-game', partialize: (s) => ({ balance: s.balance, spins: s.spins }) },
  ),
);
