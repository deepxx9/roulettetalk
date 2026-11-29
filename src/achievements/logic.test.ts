import { describe, expect, it } from 'vitest';
import { bumpStreak, dayKey, EMPTY, liveStreak, onRound, onSpin, type RoundFacts } from './logic';

const spin = { difficulty: 'easy', time: 60, prep: 0, twist: 'straight' } as const;
const facts: RoundFacts = { spin, lang: 'en', base: 50, doubled: null, words: 20, fillers: 3, powerUsed: 1, powerTotal: 5, seconds: 60 };
const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).getTime();

describe('streaks', () => {
  it('counts consecutive local days and resets after a gap', () => {
    let s = EMPTY.streak;
    s = bumpStreak(s, '2026-11-28');
    s = bumpStreak(s, '2026-11-29');
    s = bumpStreak(s, '2026-11-29'); // same day twice
    expect(s.days).toBe(2);
    s = bumpStreak(s, '2026-12-01');
    expect(s).toEqual({ days: 1, best: 2, last: '2026-12-01' });
  });
  it('crosses month and year boundaries', () => {
    expect(bumpStreak({ days: 4, best: 4, last: '2026-12-31' }, '2027-01-01').days).toBe(5);
    expect(bumpStreak({ days: 1, best: 1, last: '2026-02-28' }, '2026-03-01').days).toBe(2);
  });
  it('shows a streak as alive only through yesterday', () => {
    const s = { days: 5, best: 5, last: '2026-11-28' };
    expect(liveStreak(s, '2026-11-29')).toBe(5);
    expect(liveStreak(s, '2026-11-30')).toBe(0);
  });
  it('dayKey uses the local calendar date', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('unlocks', () => {
  it('first pull unlocks once, pull milestones at 25', () => {
    let r = onSpin(EMPTY, spin, false, 1);
    expect(r.fresh).toEqual(['first-pull']);
    r = onSpin(r.next, spin, false, 2);
    expect(r.fresh).toEqual([]);
    let p = { ...r.next, spins: 24 };
    r = onSpin(p, spin, false, 3);
    expect(r.fresh).toEqual(['pulls-25']);
    p = r.next;
    expect(p.unlocked['first-pull']).toBe(1);
  });
  it('jackpot spin unlocks Deep Thinker', () => {
    expect(onSpin(EMPTY, { ...spin, difficulty: 'philosophical' }, true).fresh).toContain('jackpot');
  });
  it('round facts unlock the right badges', () => {
    const r = onRound(EMPTY, { ...facts, base: 90, doubled: 'won', words: 60, fillers: 0, powerUsed: 5, seconds: 296, spin: { ...spin, time: 300 } }, at(2026, 11, 29));
    expect(r.fresh.sort()).toEqual(['double-won', 'first-round', 'grade-s', 'marathon', 'no-filler', 'power-all'].sort());
  });
  it('marathon needs the 5 minutes actually spoken', () => {
    expect(onRound(EMPTY, { ...facts, spin: { ...spin, time: 300 }, seconds: 12 }).fresh).not.toContain('marathon');
  });
  it('a bust never counts as an S', () => {
    const r = onRound(EMPTY, { ...facts, base: 95, doubled: 'lost' });
    expect(r.fresh).toContain('bust');
    expect(r.fresh).not.toContain('grade-s');
  });
  it('polyglot needs two languages and streak badges follow the day count', () => {
    let p = onRound(EMPTY, facts, at(2026, 11, 27)).next;
    p = onRound(p, { ...facts, lang: 'zh' }, at(2026, 11, 28)).next;
    expect(p.unlocked.polyglot).toBeTruthy();
    const r = onRound(p, facts, at(2026, 11, 29));
    expect(r.fresh).toContain('streak-3');
  });
});
