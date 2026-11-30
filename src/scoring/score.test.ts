import { describe, expect, it } from 'vitest';
import { findPhrase, gradeFor, mattr, powerWordUsed, score, tokenize, type ScoreInput } from './score';

const base: ScoreInput = {
  transcript: '', lang: 'en', target: 'en', level: 'learner', difficulty: 'easy', twist: 'straight',
  allotted: 60, spoken: 60, pauses: [], keywords: ['breakfast', 'eat', 'morning'], topicWords: [], powerWords: [],
};

describe('tokenize', () => {
  it('segments Chinese into words with Intl.Segmenter', () => {
    const t = tokenize('我喜欢吃早餐', 'zh');
    expect(t.length).toBeGreaterThan(2);
    expect(t.join('')).toBe('我喜欢吃早餐');
  });
  it('splits English and drops punctuation', () => {
    expect(tokenize('Hello, world! It’s fine.', 'en')).toEqual(['hello', 'world', 'it’s', 'fine']);
  });
});

describe('fuzzy matching', () => {
  it('matches inflected English', () => {
    const text = 'I really savoured every bite';
    expect(findPhrase('savour', text, tokenize(text, 'en'))).toBe(true);
  });
  it('matches Hanzi by substring', () => {
    expect(findPhrase('传统', '我觉得这个传统很好', [])).toBe(true);
  });
  it('accepts a romanised Punjabi power word', () => {
    const text = 'mela vich bahut raunak si';
    expect(powerWordUsed({ script: 'ਰੌਣਕ', translit: 'raunak', meaning: 'lively atmosphere' }, text, tokenize(text, 'pa'))).toBe(true);
  });
  it('accepts tone-less pinyin', () => {
    const text = 'wo juede chuantong hen zhongyao';
    expect(powerWordUsed({ script: '传统', translit: 'chuántǒng', meaning: 'tradition' }, text, tokenize(text, 'en'))).toBe(true);
  });
  it('does not match unrelated words', () => {
    const text = 'the weather is nice';
    expect(findPhrase('breakfast', text, tokenize(text, 'en'))).toBe(false);
  });
});

describe('score', () => {
  const good = 'Every morning I eat a slow breakfast. Usually there is toast with butter, a boiled egg and strong coffee. ' +
    'Weekends are different because my brother cooks pancakes and we sit outside together talking about plans for the week ahead. '.repeat(3);

  it('stays within bounds and applies multipliers', () => {
    const r = score({ ...base, transcript: good, spoken: 60 });
    expect(r.base).toBeGreaterThan(0);
    expect(r.base).toBeLessThanOrEqual(100);
    const hard = score({ ...base, transcript: good, difficulty: 'hard', level: 'fluent' });
    expect(hard.total).toBeCloseTo(hard.base * 3.5 * 1.6, -1);
  });

  it('counts fillers and produces the filler tip', () => {
    const t = 'um so like I think like breakfast is like good you know like like eat morning um';
    const r = score({ ...base, transcript: t, spoken: 20 });
    expect(r.stats.fillerCount).toBeGreaterThan(5);
    expect(r.tips.some((x) => x.includes('“like”'))).toBe(true);
  });

  it('reports long pauses with a timestamp', () => {
    const r = score({ ...base, transcript: good, pauses: [{ at: 41, length: 4 }] });
    expect(r.tips.some((x) => x.includes('paused 4 s at 0:41'))).toBe(true);
  });

  it('reports pace outside the band', () => {
    const fast = score({ ...base, transcript: good + good, spoken: 30 });
    expect(fast.tips.some((x) => x.startsWith('Pace was'))).toBe(true);
  });

  it('names unused power words', () => {
    const r = score({ ...base, transcript: good, powerWords: [{ script: 'ਰੌਣਕ', translit: 'raunak', meaning: 'lively atmosphere' }] });
    expect(r.V).toBe(0);
    expect(r.tips.some((x) => x.includes('ਰੌਣਕ'))).toBe(true);
  });

  it('double or nothing pays zero on a weak answer', () => {
    const r = score({ ...base, transcript: 'um breakfast', twist: 'double', spoken: 5 });
    expect(r.doubled).toBe('lost');
    expect(r.total).toBe(0);
  });

  it('gives near-zero for silence', () => {
    const r = score({ ...base, transcript: '', spoken: 2 });
    expect(r.base).toBeLessThan(30);
  });
});

describe('mattr', () => {
  it('is 1 for all-unique and low for repetition', () => {
    expect(mattr(['a', 'b', 'c'])).toBe(1);
    expect(mattr(Array(40).fill('x'))).toBeLessThan(0.1);
  });
});

import { devanagariToGurmukhi, skeleton } from './indic';
describe('cross-script Punjabi', () => {
  it('maps Devanagari to Gurmukhi', () => {
    expect(devanagariToGurmukhi('सरकार')).toBe('ਸਰਕਾਰ');
  });
  it('gives the same skeleton across scripts and spellings', () => {
    expect(skeleton('ਕਮਜ਼ੋਰ')).toBe(skeleton('kamzor'));
    expect(skeleton('कमजोर')).toBe(skeleton('ਕਮਜ਼ੋਰ'));
    expect(skeleton('ਵਾਤਾਵਰਣ')).toBe(skeleton('vatavaran'));
  });
  it('finds a Gurmukhi keyword in a romanised transcript', () => {
    const t = 'kanzar vetiv durara vathavaran bill vich bdila';
    expect(findPhrase('ਵਾਤਾਵਰਣ', t, tokenize(t, 'pa'))).toBe(true);
  });
});

import { loadTraditionalMap, toSimplified } from './indic';
describe('Mandarin script folding', () => {
  it('folds Traditional to Simplified so Simplified power words match', async () => {
    await loadTraditionalMap();
    const t = toSimplified('特朗普與土耳其總統通話後發表了聲明，這個傳統很好');
    expect(t).toContain('总统');
    expect(findPhrase('传统', t, [])).toBe(true);
  });
});

describe('gradeFor', () => {
  it('maps base score bands to letters', () => {
    expect(gradeFor(92)).toBe('S');
    expect(gradeFor(85)).toBe('S');
    expect(gradeFor(84.9)).toBe('A');
    expect(gradeFor(70)).toBe('A');
    expect(gradeFor(55)).toBe('B');
    expect(gradeFor(40)).toBe('C');
    expect(gradeFor(12)).toBe('D');
  });
  it('a lost double is always a bust, whatever the base', () => {
    expect(gradeFor(95, 'lost')).toBe('BUST');
    expect(gradeFor(95, 'won')).toBe('S');
  });
});
