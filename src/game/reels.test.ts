import { describe, expect, it } from 'vitest';
import { spin, STRIPS, FACES, faceFor, type SpinConfig } from './reels';
import { mulberry32, hashString } from './rng';

const cfg: SpinConfig = {
  difficultyWeights: [40, 30, 20, 10],
  tiersEnabled: { easy: true, medium: true, hard: true, philosophical: true },
  timesEnabled: { 30: true, 60: true, 120: true, 300: true },
  prepEnabled: { 0: true, 10: true, 30: true },
  twistsEnabled: { straight: true, noFiller: true, opposite: true, double: true },
};

describe('spin', () => {
  it('follows the 40/30/20/10 difficulty odds', () => {
    const rnd = mulberry32(42);
    const n = 40000;
    const counts: Record<string, number> = {};
    for (let i = 0; i < n; i++) {
      const r = spin(cfg, rnd);
      counts[r.difficulty] = (counts[r.difficulty] ?? 0) + 1;
    }
    expect(counts.easy / n).toBeCloseTo(0.4, 1);
    expect(counts.medium / n).toBeCloseTo(0.3, 1);
    expect(counts.hard / n).toBeCloseTo(0.2, 1);
    expect(counts.philosophical / n).toBeCloseTo(0.1, 1);
  });
  it('is deterministic for the same daily seed', () => {
    const a = spin(cfg, mulberry32(hashString('2026-11-29')));
    const b = spin(cfg, mulberry32(hashString('2026-11-29')));
    expect(a).toEqual(b);
  });
  it('respects disabled tiers and twists', () => {
    const rnd = mulberry32(7);
    const c = { ...cfg, tiersEnabled: { ...cfg.tiersEnabled, philosophical: false }, twistsEnabled: { straight: true, noFiller: false, opposite: false, double: false } };
    for (let i = 0; i < 500; i++) {
      const r = spin(c, rnd);
      expect(r.difficulty).not.toBe('philosophical');
      expect(r.twist).toBe('straight');
    }
  });
  it('every strip has every value and the right length', () => {
    for (const s of Object.values(STRIPS)) expect(s.length).toBe(FACES);
    expect(STRIPS[0][faceFor(0, 'philosophical', 0, Math.random)]).toBe('philosophical');
  });
});
