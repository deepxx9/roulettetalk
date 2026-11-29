import { describe, expect, it } from 'vitest';
import { activeBeat, checkStructure, suggestFramework, FRAMEWORKS } from './frameworks';
import { score, focusMet } from '../scoring/score';

describe('suggestFramework', () => {
  it('gives opinions PREP, experiences STAR and descriptions a story', () => {
    expect(suggestFramework('Should homework be banned?', 'hard')).toBe('prep');
    expect(suggestFramework('Tell us about a time you failed.', 'medium')).toBe('star');
    expect(suggestFramework('Describe your favourite breakfast.', 'easy')).toBe('arc');
    expect(suggestFramework('What makes a life meaningful?', 'philosophical')).toBe('wsn');
  });
});

describe('checkStructure', () => {
  it('hears every PREP beat in a signposted answer', () => {
    const t = 'I think yes, because people need rest. For example, last year I worked every weekend and got sick. So rest makes you better.';
    expect(checkStructure('prep', t, 'en').map((c) => c.heard)).toEqual([true, true, true, true]);
  });
  it('does not count a "so" in the middle as the close', () => {
    const t = 'I think so many people work too hard and it is really a problem for everyone in the whole country today honestly and the end.';
    const r = checkStructure('prep', t, 'en');
    expect(r[3].heard).toBe(false);
  });
  it('works on unspaced Mandarin', () => {
    const t = '我认为应该休息，因为人需要放松。比如去年我每个周末都工作。所以休息很重要。';
    expect(checkStructure('prep', t, 'zh').every((c) => c.heard)).toBe(true);
  });
  it('finds Gurmukhi markers', () => {
    const t = 'ਮੈਨੂੰ ਲੱਗਦਾ ਹੈ ਕਿ ਆਰਾਮ ਜ਼ਰੂਰੀ ਹੈ ਕਿਉਂਕਿ ਥਕਾਵਟ ਬੁਰੀ ਹੈ। ਜਿਵੇਂ ਪਿਛਲੇ ਸਾਲ ਮੈਂ ਥੱਕ ਗਿਆ। ਇਸ ਲਈ ਆਰਾਮ ਕਰੋ।';
    expect(checkStructure('prep', t, 'pa').filter((c) => c.heard).length).toBeGreaterThanOrEqual(3);
  });
});

describe('activeBeat', () => {
  it('walks through the beats as time passes and never overflows', () => {
    const n = FRAMEWORKS.prep.beats.length;
    expect(activeBeat('prep', 0)).toBe(0);
    expect(activeBeat('prep', 0.5)).toBe(2);
    expect(activeBeat('prep', 1)).toBe(n - 1);
  });
});

describe('hedges and focus', () => {
  const base = {
    lang: 'en' as const, target: 'en' as const, level: 'learner' as const, difficulty: 'easy' as const, twist: 'straight' as const,
    allotted: 30, spoken: 28, pauses: [], keywords: ['tea'], topicWords: [], powerWords: [],
  };
  it('counts hedges and makes them a tip when they pile up', () => {
    const r = score({ ...base, transcript: 'Maybe tea is good, I guess, probably, perhaps I am not sure but maybe tea is nice and warm in the morning.' });
    expect(r.stats.hedgeCount).toBeGreaterThanOrEqual(3);
    expect(r.tips.some((t) => t.includes('hedges'))).toBe(true);
  });
  it('returns one focus, the top tip', () => {
    const r = score({ ...base, spoken: 4, allotted: 5, transcript: 'um um um um tea is um nice' });
    expect(r.focus?.text).toBe(r.tips[0]);
    expect(r.focus?.kind).toBe('fillers');
  });
  it('checks a filler focus against the next round', () => {
    const clean = score({ ...base, transcript: 'Tea is calm, warm and simple. I drink it every morning with my family before work.' });
    expect(focusMet('fillers', clean, { ...base })).toBe(true);
    const messy = score({ ...base, transcript: 'um tea um is um nice um yes' });
    expect(focusMet('fillers', messy, { ...base })).toBe(false);
  });
});
