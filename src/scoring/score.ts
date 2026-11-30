import type { Lang, Level } from '../state/settings';
import type { Difficulty, Twist } from '../game/reels';
import { TIER_MULTIPLIER } from '../game/reels';
import type { PowerWord } from '../content/types';
import { hasIndic, skeleton } from './indic';

/* ------------------------------------------------------------------ *
 * S = 100 (0.25F + 0.20L + 0.25C + 0.15V + 0.15P) · m_tier · m_level
 * Every component is in [0, 1]. Tips are generated from the same numbers.
 * ------------------------------------------------------------------ */

export const LEVEL_MULTIPLIER: Record<Level, number> = { learner: 1, conversant: 1.25, fluent: 1.6 };

/** Natural speaking pace, words per minute (Chinese words via Intl.Segmenter). */
export const PACE: Record<Lang, [number, number]> = { en: [130, 160], zh: [100, 150], pa: [110, 150] };

export const FILLERS: Record<Lang, string[]> = {
  en: ['um', 'umm', 'uh', 'uhh', 'er', 'erm', 'ah', 'like', 'you know', 'basically', 'actually', 'literally', 'i mean', 'kind of', 'sort of', 'so yeah'],
  zh: ['嗯', '呃', '额', '那个', '这个', '就是', '然后', '对吧', '啊', '吧'],
  pa: ['ਮਤਲਬ', 'ਵੈਸੇ', 'ਅੱਛਾ', 'ਬੱਸ', 'ਹੈਂ', 'ਅੰ', 'ਹੂੰ', 'um', 'uh', 'like', 'you know', 'matlab', 'achha'],
};

/**
 * Hedges: stacked ones make a speaker sound less sure than they are (Hosman, 1989;
 * Blankenship and Holtgraves, 2005). Shown as a tip, never scored.
 */
export const HEDGES: Record<Lang, string[]> = {
  en: ['i guess', 'maybe', 'perhaps', "i'm not sure", 'im not sure', 'sorry', "i don't know", 'i dont know', 'probably', 'i suppose', 'a little bit', 'kind of', 'sort of'],
  zh: ['可能', '大概', '也许', '我不知道', '不好意思', '好像', '或许'],
  pa: ['ਸ਼ਾਇਦ', 'ਪਤਾ ਨਹੀਂ', 'ਮਾਫ਼ ਕਰਨਾ', 'ਮਾਫ ਕਰਨਾ', 'ਲਗਭਗ', 'shayad', 'pata nahi'],
};

/** What the round's one Focus is about, so the next round can check it. */
export type FocusKind = 'mic' | 'fillers' | 'power' | 'pause' | 'pace' | 'repeat' | 'topic' | 'time' | 'opposite' | 'hedge' | 'clean';
export interface Tip { kind: FocusKind; text: string }

export interface Pause { at: number; length: number }

export interface ScoreInput {
  transcript: string;
  lang: Lang; // language the answer was transcribed in
  target: Lang;
  level: Level;
  difficulty: Difficulty;
  twist: Twist;
  allotted: number; // seconds
  spoken: number; // seconds actually recorded
  pauses: Pause[]; // silences of 1 s or more, from the recorder's voice activity
  keywords: string[];
  topicWords: string[];
  powerWords: PowerWord[];
  pace?: [number, number];
}

export interface ScoreResult {
  F: number; L: number; C: number; V: number; P: number;
  base: number; // 100 · weighted sum, before multipliers
  mTier: number; mLevel: number;
  total: number;
  doubled: 'won' | 'lost' | null;
  stats: {
    words: number; wpm: number; unique: number; mattr: number;
    fillers: { word: string; count: number }[]; fillerCount: number;
    longestPause: Pause | null; longPauses: number;
    keywordsHit: string[]; keywordsMissed: string[];
    powerUsed: PowerWord[]; powerUnused: PowerWord[];
    repeated: { word: string; count: number } | null;
    hedges: { word: string; count: number }[]; hedgeCount: number;
    /** Seconds actually spoken (recorded), as opposed to the time allotted. */
    seconds: number;
  };
  tips: string[];
  /** The single most useful thing to fix next round (rule: one Focus per round). */
  focus: Tip | null;
}

/* ---------------- text helpers ---------------- */

const segmenters = new Map<string, Intl.Segmenter>();
function segmenter(lang: Lang) {
  const loc = lang === 'zh' ? 'zh' : lang === 'pa' ? 'pa' : 'en';
  if (!segmenters.has(loc)) segmenters.set(loc, new Intl.Segmenter(loc, { granularity: 'word' }));
  return segmenters.get(loc)!;
}

export function tokenize(text: string, lang: Lang): string[] {
  const out: string[] = [];
  for (const s of segmenter(lang).segment(text.toLowerCase())) {
    if (s.isWordLike) out.push(s.segment);
  }
  return out;
}

/** Lowercase, strip Latin diacritics and Gurmukhi nukta/addak so "chuántǒng" ~ "chuantong". */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[਼ੱ]/g, '') // nukta, addak
    .replace(/[’'`\-.,!?;:"“”()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

export function similarity(a: string, b: string): number {
  const len = Math.max(a.length, b.length);
  return len ? 1 - levenshtein(a, b) / len : 1;
}

/**
 * Fuzzy phrase search. Chinese: substring on the unspaced text (Whisper writes Hanzi without spaces).
 * Others: slide a window of the phrase's word count across the tokens and accept ≥ 0.78 similarity,
 * so "savoured" matches "savour" and Whisper's spelling of ਰੌਣਕ as "raunak" or "ronak" still counts.
 */
export function findPhrase(phrase: string, text: string, tokens: string[]): boolean {
  const p = normalize(phrase);
  if (!p) return false;
  const flat = normalize(text).replace(/\s/g, '');
  if (/[一-鿿]/.test(p)) return flat.includes(p.replace(/\s/g, ''));
  const words = p.split(' ');
  const toks = tokens.map(normalize);
  // Punjabi: Whisper may romanise or write Devanagari, so compare consonant skeletons across scripts.
  if (hasIndic(p) || tokens.some(hasIndic)) {
    const ps = words.map(skeleton).join('');
    const n2 = words.length;
    for (let i = 0; i + n2 <= toks.length; i++) {
      const ws = toks.slice(i, i + n2).map(skeleton).join('');
      if (!ws || !ps) continue;
      if (ws === ps) return true;
      if (ps.length >= 3 && similarity(ws, ps) >= 0.75) return true;
    }
  }
  const n = words.length;
  for (let i = 0; i + n <= toks.length; i++) {
    const window = toks.slice(i, i + n).join(' ');
    if (window === p) return true;
    const sim = similarity(window, p);
    if (sim >= 0.78) return true;
    // stem-ish: a word that starts with the phrase (savour → savouring)
    if (n === 1 && p.length >= 4 && window.startsWith(p.slice(0, Math.max(4, p.length - 1)))) return true;
  }
  return false;
}

export function powerWordUsed(pw: PowerWord, text: string, tokens: string[]): boolean {
  if (findPhrase(pw.script, text, tokens)) return true;
  if (pw.translit && findPhrase(pw.translit, text, tokens)) return true;
  return false;
}

function countFillers(text: string, tokens: string[], lang: Lang) {
  const counts = countList(FILLERS[lang], text, tokens);
  // "like" as a verb ("I like tea") is common; only count it when it clusters.
  const like = counts.find((x) => x.word === 'like');
  if (like) like.count = Math.max(0, like.count - 1);
  return counts.filter((c) => c.count > 0).sort((a, b) => b.count - a.count);
}

function countList(list: string[], text: string, tokens: string[]) {
  const norm = ' ' + tokens.map(normalize).join(' ') + ' ';
  const flat = normalize(text).replace(/\s/g, '');
  const counts: { word: string; count: number }[] = [];
  for (const f of list) {
    let c = 0;
    if (/[一-鿿]/.test(f)) {
      let i = flat.indexOf(f);
      while (i !== -1) { c++; i = flat.indexOf(f, i + f.length); }
    } else {
      const needle = ` ${normalize(f)} `;
      let i = norm.indexOf(needle);
      while (i !== -1) { c++; i = norm.indexOf(needle, i + needle.length - 1); }
    }
    if (c) counts.push({ word: f, count: c });
  }
  return counts.sort((a, b) => b.count - a.count);
}

/** Moving-average type-token ratio, robust to answer length. */
export function mattr(tokens: string[], window = 25): number {
  if (tokens.length === 0) return 0;
  if (tokens.length <= window) return new Set(tokens).size / tokens.length;
  let sum = 0, n = 0;
  for (let i = 0; i + window <= tokens.length; i++) {
    sum += new Set(tokens.slice(i, i + window)).size / window;
    n++;
  }
  return sum / n;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const STOP: Record<Lang, Set<string>> = {
  en: new Set('the a an and or but to of in on at for with is are was were be it this that i you he she we they my your me so if as not do did have has had just very really'.split(' ')),
  zh: new Set(['的', '了', '是', '我', '你', '他', '她', '在', '有', '和', '也', '就', '都', '很', '这', '那', '我们', '一个', '不']),
  pa: new Set(['ਹੈ', 'ਹਨ', 'ਦੇ', 'ਦੀ', 'ਦਾ', 'ਨੂੰ', 'ਵਿੱਚ', 'ਤੇ', 'ਮੈਂ', 'ਅਤੇ', 'ਇਹ', 'ਉਹ', 'ਸੀ', 'ਕਿ', 'ਨਾਲ', 'ਤੋਂ', 'ਵੀ', 'ਹੀ']),
};

/* ---------------- the score ---------------- */

export function score(input: ScoreInput): ScoreResult {
  const { transcript, lang, allotted } = input;
  const tokens = tokenize(transcript, lang);
  const fillers = countFillers(transcript, tokens, lang);
  const fillerCount = fillers.reduce((a, f) => a + f.count, 0);
  const content = tokens.filter((t) => !FILLERS[lang].includes(t));
  const words = tokens.length;
  const minutes = Math.max(input.spoken, 1) / 60;
  const wpm = words / minutes;

  // F: pace inside the natural band, few long pauses, and using the time you were given
  const [lo, hi] = input.pace ?? PACE[lang];
  const pace = wpm >= lo && wpm <= hi ? 1 : wpm < lo ? clamp01(1 - (lo - wpm) / (lo * 0.5)) : clamp01(1 - (wpm - hi) / (hi * 0.5));
  const longPauses = input.pauses.filter((p) => p.length >= 2);
  const pauseScore = clamp01(1 - longPauses.reduce((a, p) => a + Math.min(1, (p.length - 1.5) * 0.12), 0));
  const coverage = clamp01(input.spoken / Math.max(1, allotted));
  const F = words < 3 ? 0 : 0.5 * pace + 0.3 * pauseScore + 0.2 * coverage;

  // L: lexical variety of content words
  const m = mattr(content.filter((t) => !STOP[lang].has(t)));
  const L = content.length < 5 ? clamp01(content.length / 10) * 0.4 : clamp01((m - 0.45) / 0.4);

  // C: on-topic keywords, with half credit for the topic's lexicon words
  const keywordsHit = input.keywords.filter((k) => findPhrase(k, transcript, tokens));
  const keywordsMissed = input.keywords.filter((k) => !keywordsHit.includes(k));
  const topicHits = input.topicWords.filter((k) => findPhrase(k, transcript, tokens)).length;
  const C = clamp01((keywordsHit.length + 0.5 * topicHits) / Math.max(1, Math.min(3, input.keywords.length)));

  // V: power words used / offered. Fluent has none offered, so lexical range stands in.
  const powerUsed = input.powerWords.filter((pw) => powerWordUsed(pw, transcript, tokens));
  const powerUnused = input.powerWords.filter((pw) => !powerUsed.includes(pw));
  const V = input.powerWords.length ? powerUsed.length / input.powerWords.length : L;

  // P: filler penalty. The "no filler words" twist makes every filler count much more.
  const rate = fillerCount / Math.max(1, words);
  const P = input.twist === 'noFiller' ? clamp01(1 - fillerCount * 0.2) : clamp01(1 - rate / 0.08);

  const base = 100 * (0.25 * F + 0.2 * L + 0.25 * C + 0.15 * V + 0.15 * P);
  const mTier = TIER_MULTIPLIER[input.difficulty];
  const mLevel = LEVEL_MULTIPLIER[input.level];
  let total = base * mTier * mLevel;
  let doubled: ScoreResult['doubled'] = null;
  if (input.twist === 'double') {
    doubled = base >= 60 ? 'won' : 'lost';
    total = doubled === 'won' ? total * 2 : 0;
  }

  // most repeated content word, for a variety tip
  const freq = new Map<string, number>();
  content.filter((t) => !STOP[lang].has(t) && t.length > 1).forEach((t) => freq.set(t, (freq.get(t) ?? 0) + 1));
  let repeated: { word: string; count: number } | null = null;
  freq.forEach((count, word) => { if (count >= 4 && (!repeated || count > repeated.count)) repeated = { word, count }; });
  const hedges = countList(HEDGES[lang], transcript, tokens);
  const hedgeCount = hedges.reduce((a, h) => a + h.count, 0);
  const longestPause = input.pauses.reduce<Pause | null>((a, p) => (!a || p.length > a.length ? p : a), null);

  const stats = {
    words, wpm: Math.round(wpm), unique: new Set(content).size, mattr: m,
    fillers, fillerCount, longestPause, longPauses: longPauses.length,
    keywordsHit, keywordsMissed, powerUsed, powerUnused, repeated, hedges, hedgeCount, seconds: input.spoken,
  };
  const ranked = tips(input, stats, [lo, hi]);
  return {
    F, L, C, V, P, base, mTier, mLevel, total: Math.round(total), doubled, stats,
    tips: ranked.map((t) => t.text), focus: ranked[0] ?? null,
  };
}

/* ---------------- algorithmic tips ---------------- */

function tips(input: ScoreInput, s: ScoreResult['stats'], [lo, hi]: [number, number]): Tip[] {
  const out: { w: number; kind: FocusKind; text: string }[] = [];
  const add = (w: number, kind: FocusKind, text: string) => out.push({ w, kind, text });
  const unit = input.lang === 'zh' ? 'words/min' : 'wpm';
  if (s.words < 3) {
    return [{ kind: 'mic', text: 'We barely heard you. Check the mic, then try speaking a little louder and closer.' }];
  }
  const top = s.fillers[0];
  if (top && top.count >= 3) add(10 + top.count, 'fillers', `You said “${top.word}” ${top.count} times. Try a short silent pause instead.`);
  else if (input.twist === 'noFiller' && s.fillerCount > 0) add(30, 'fillers', `${s.fillerCount} filler word${s.fillerCount > 1 ? 's' : ''} slipped in on a no-filler round. Slow down a touch and let pauses do the work.`);
  for (const pw of s.powerUnused.slice(0, 2)) {
    add(12, 'power', `You never used ${pw.script}${pw.translit ? ` (${pw.translit})` : ''}. It means “${pw.meaning}”. Work it into your opening line next time.`);
  }
  if (s.longestPause && s.longestPause.length >= 2) {
    add(8 + s.longestPause.length * 2, 'pause', `You paused ${Math.round(s.longestPause.length)} s at ${fmtTime(s.longestPause.at)}. When you lose the thread, restate your last point to buy time.`);
  }
  if (s.wpm > hi + 10) add(9 + (s.wpm - hi) / 10, 'pace', `Pace was ${s.wpm} ${unit}; aim for ${lo}–${hi}. Breathe at each full stop.`);
  else if (s.wpm < lo - 15) add(9 + (lo - s.wpm) / 10, 'pace', `Pace was ${s.wpm} ${unit}; aim for ${lo}–${hi}. Plan your next sentence while you finish this one.`);
  if (s.repeated) add(7 + s.repeated.count, 'repeat', `You used “${s.repeated.word}” ${s.repeated.count} times. Swap in a more precise word for at least two of them.`);
  if (s.keywordsMissed.length === input.keywords.length && input.keywords.length) {
    add(11, 'topic', `You drifted off topic. Words like “${input.keywords.slice(0, 2).join('”, “')}” never came up.`);
  }
  if (input.spoken < input.allotted * 0.7) {
    add(10, 'time', `You stopped at ${fmtTime(input.spoken)} of ${fmtTime(input.allotted)}. Add an example or a story to fill the time.`);
  }
  if (s.hedgeCount >= 3) {
    const h = s.hedges[0];
    add(7 + s.hedgeCount, 'hedge', `${s.hedgeCount} hedges (“${h.word}” the most). One is honest; a pile sounds unsure. Say your point plainly, then add the doubt once.`);
  }
  if (input.twist === 'opposite') {
    const markers: Record<Lang, RegExp> = { en: /\b(however|but|although|on the other hand|disagree)\b/i, zh: /但是|然而|虽然|不过|反对/, pa: /ਪਰ|ਹਾਲਾਂਕਿ|ਅਸਹਿਮਤ/ };
    if (!markers[input.lang].test(input.transcript)) add(6, 'opposite', 'Arguing the opposite works best when you name the usual view first, then turn it around with “but” or “however”.');
  }
  if (!out.length) add(1, 'clean', 'Clean round. Next time, open with a one-line answer and spend the rest backing it up.');
  return out.sort((a, b) => b.w - a.w).slice(0, 5).map(({ kind, text }) => ({ kind, text }));
}

/* ---------------- grade ---------------- */

export type Grade = 'S' | 'A' | 'B' | 'C' | 'D' | 'BUST';

/** Letter grade from the base score (0..100, before multipliers), so harder spins don't inflate it. */
export function gradeFor(base: number, doubled: ScoreResult['doubled'] = null): Grade {
  if (doubled === 'lost') return 'BUST';
  if (base >= 85) return 'S';
  if (base >= 70) return 'A';
  if (base >= 55) return 'B';
  if (base >= 40) return 'C';
  return 'D';
}

export const GRADE_CAPTION: Record<Grade, string> = {
  S: 'Silver tongue',
  A: 'Smooth talker',
  B: 'Solid round',
  C: 'Getting there',
  D: 'Warm-up round',
  BUST: 'Bust! Double or nothing took it',
};

/** Did this round beat the Focus set by the previous one? null when it can't be judged. */
export function focusMet(kind: FocusKind, r: ScoreResult, input: Pick<ScoreInput, 'spoken' | 'allotted' | 'pace' | 'lang'>): boolean | null {
  const s = r.stats;
  if (s.words < 3) return false;
  const [lo, hi] = input.pace ?? PACE[input.lang];
  switch (kind) {
    case 'fillers': return s.fillerCount <= 2;
    case 'power': return s.powerUsed.length >= 1;
    case 'pause': return s.longPauses === 0;
    case 'pace': return s.wpm >= lo - 15 && s.wpm <= hi + 10;
    case 'repeat': return !s.repeated;
    case 'topic': return s.keywordsHit.length > 0;
    case 'time': return input.spoken >= input.allotted * 0.7;
    case 'hedge': return s.hedgeCount < 3;
    case 'mic': return s.words >= 3;
    default: return null;
  }
}

export const FOCUS_LABEL: Record<FocusKind, string> = {
  mic: 'Be heard: closer to the mic',
  fillers: 'Two fillers or fewer',
  power: 'Use at least one power word',
  pause: 'No stalls over 2 seconds',
  pace: 'Stay in the pace band',
  repeat: 'Vary your words',
  topic: 'Stay on topic',
  time: 'Use at least 70% of the time',
  opposite: 'Name the usual view, then flip it',
  hedge: 'Fewer than 3 hedges',
  clean: 'Open with a one-line answer',
};
