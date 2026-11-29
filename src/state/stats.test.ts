import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useStats, liveStreak, dayKey } from './stats';

describe('streaks', () => {
  beforeEach(() => {
    useStats.setState({ streak: 0, bestStreak: 0, lastDay: '', rounds: 0, todayRounds: 0, history: [], bestBase: 0, focus: null, focusWins: 0 });
    vi.useRealTimers();
  });
  it('counts consecutive days, not rounds', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-01T10:00:00'));
    useStats.getState().record(50, null, null);
    useStats.getState().record(60, null, null);
    expect(useStats.getState().streak).toBe(1);
    expect(useStats.getState().todayRounds).toBe(2);
    vi.setSystemTime(new Date('2026-03-02T09:00:00'));
    useStats.getState().record(70, 'fillers', true);
    expect(useStats.getState().streak).toBe(2);
    expect(useStats.getState().focusWins).toBe(1);
    expect(useStats.getState().bestBase).toBe(70);
  });
  it('starts a fresh streak after a gap, without going negative', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-01T10:00:00'));
    useStats.getState().record(50, null, null);
    vi.setSystemTime(new Date('2026-03-05T10:00:00'));
    expect(liveStreak(useStats.getState())).toBe(0);
    useStats.getState().record(50, null, null);
    expect(useStats.getState().streak).toBe(1);
    expect(useStats.getState().bestStreak).toBe(1);
  });
  it('keeps only the last 20 scores', () => {
    for (let i = 0; i < 30; i++) useStats.getState().record(i, null, null);
    expect(useStats.getState().history).toHaveLength(20);
    expect(dayKey(new Date('2026-01-09T12:00:00'))).toBe('2026-01-09');
  });
});
