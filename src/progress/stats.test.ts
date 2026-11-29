import { describe, expect, it } from 'vitest';
import { HISTORY_CAP, pushRound, summarize, type RoundRecord } from './stats';

const rec = (i: number, over: Partial<RoundRecord> = {}): RoundRecord => ({
  t: i, total: 50 + i, base: 50, grade: 'B', F: 0.5, L: 0.5, C: 0.5, V: 0.5, P: 0.5, lang: 'en', difficulty: 'easy', ...over,
});

describe('summarize', () => {
  it('handles an empty history', () => {
    const s = summarize([]);
    expect(s).toMatchObject({ rounds: 0, avgBase: 0, bestTotal: 0, bestGrade: null, weakest: null });
    expect(s.skills.every((k) => k.delta === null)).toBe(true);
  });
  it('averages the last 10 and diffs against the 10 before', () => {
    const h = [
      ...Array.from({ length: 10 }, (_, i) => rec(i, { V: 0.2 })),
      ...Array.from({ length: 10 }, (_, i) => rec(10 + i, { V: 0.5, F: 0.9 })),
    ];
    const s = summarize(h);
    const v = s.skills.find((x) => x.k === 'V')!;
    expect(v).toMatchObject({ now: 50, delta: 30 });
    expect(s.skills.find((x) => x.k === 'F')!.delta).toBe(40);
    expect(s.bestTotal).toBe(69);
  });
  it('no trend until there are 3 earlier rounds', () => {
    const h = Array.from({ length: 12 }, (_, i) => rec(i));
    expect(summarize(h).skills[0].delta).toBeNull();
  });
  it('picks the weakest skill and the best non-bust grade', () => {
    const h = [rec(1, { P: 0.1, grade: 'BUST' }), rec(2, { P: 0.2, grade: 'C' }), rec(3, { P: 0.3, grade: 'A' })];
    const s = summarize(h);
    expect(s.weakest?.k).toBe('P');
    expect(s.bestGrade).toBe('A');
  });
});

describe('pushRound', () => {
  it('caps the history, dropping the oldest', () => {
    let h: RoundRecord[] = [];
    for (let i = 0; i < HISTORY_CAP + 5; i++) h = pushRound(h, rec(i));
    expect(h).toHaveLength(HISTORY_CAP);
    expect(h[0].t).toBe(5);
  });
});
