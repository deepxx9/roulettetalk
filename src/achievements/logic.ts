import type { SpinResult } from '../game/reels';
import type { Lang } from '../state/settings';

/** Everything the achievements look at, persisted between visits. */
export interface Progress {
  spins: number;
  rounds: number;
  jackpots: number;
  /** Target languages a round has been scored in. */
  langs: Lang[];
  streak: { days: number; best: number; last: string };
  unlocked: Record<string, number>; // id -> unlock time (ms)
}

export const EMPTY: Progress = { spins: 0, rounds: 0, jackpots: 0, langs: [], streak: { days: 0, best: 0, last: '' }, unlocked: {} };

export type Glyph = 'lever' | 'stack' | 'mic' | 'seven' | 'star' | 'dice' | 'skull' | 'flame' | 'globe' | 'clock' | 'lips' | 'bolt' | 'crown' | 'book';

export interface Achievement {
  id: string;
  name: string;
  /** How to earn it; shown on locked badges too, so it should read as a goal. */
  how: string;
  glyph: Glyph;
  color: string;
  /** Hidden until earned (the description is replaced with "???"). */
  secret?: boolean;
}

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'first-pull', name: 'First Pull', how: 'Pull the lever for the first time.', glyph: 'lever', color: '#23c9b6' },
  { id: 'pulls-25', name: 'Regular', how: 'Pull the lever 25 times.', glyph: 'stack', color: '#b388ff' },
  { id: 'pulls-100', name: 'High Roller', how: 'Pull the lever 100 times.', glyph: 'crown', color: '#ffd23f' },
  { id: 'first-round', name: 'Open Mic', how: 'Finish your first speaking round.', glyph: 'mic', color: '#ff4f6d' },
  { id: 'rounds-10', name: 'Talk Show', how: 'Finish 10 speaking rounds.', glyph: 'book', color: '#ff9f43' },
  { id: 'jackpot', name: 'Deep Thinker', how: 'Land a Philosophical jackpot.', glyph: 'seven', color: '#ffd23f' },
  { id: 'grade-s', name: 'Silver Tongue', how: 'Earn an S grade.', glyph: 'star', color: '#ffd23f' },
  { id: 'double-won', name: 'All In', how: 'Win a double or nothing.', glyph: 'dice', color: '#23c9b6' },
  { id: 'bust', name: 'Brave Fool', how: 'Lose a double or nothing.', glyph: 'skull', color: '#9aa7c7', secret: true },
  { id: 'streak-3', name: 'On a Roll', how: 'Finish a round 3 days in a row.', glyph: 'flame', color: '#ff9f43' },
  { id: 'streak-7', name: 'Unstoppable', how: 'Finish a round 7 days in a row.', glyph: 'flame', color: '#ff4f6d' },
  { id: 'polyglot', name: 'Polyglot', how: 'Finish rounds in two different target languages.', glyph: 'globe', color: '#b388ff' },
  { id: 'marathon', name: 'Marathon', how: 'Talk through a full 5 minute round.', glyph: 'clock', color: '#23c9b6' },
  { id: 'no-filler', name: 'Clean Speech', how: 'Say 40+ words with no filler words at all.', glyph: 'lips', color: '#ff4f6d' },
  { id: 'power-all', name: 'Power Player', how: 'Use every power word on the ticket in one round.', glyph: 'bolt', color: '#ffd23f' },
];

export interface RoundFacts {
  spin: SpinResult;
  lang: Lang;
  base: number;
  doubled: 'won' | 'lost' | null;
  words: number;
  fillers: number;
  powerUsed: number;
  powerTotal: number;
  /** Seconds actually spoken. */
  seconds: number;
}

/** Local calendar day, so a streak follows the player's own midnight. */
export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function yesterday(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
}

/** Advance the streak for a round finished on `today`. Same-day rounds don't count twice. */
export function bumpStreak(s: Progress['streak'], today: string): Progress['streak'] {
  if (s.last === today) return s;
  const days = s.last && s.last === yesterday(today) ? s.days + 1 : 1;
  return { days, best: Math.max(s.best, days), last: today };
}

/** A streak only shows as alive if it was extended today or yesterday. */
export function liveStreak(s: Progress['streak'], today: string): number {
  return s.last === today || s.last === yesterday(today) ? s.days : 0;
}

function award(p: Progress, ids: string[], now: number): { next: Progress; fresh: string[] } {
  const fresh = ids.filter((id) => !p.unlocked[id]);
  if (!fresh.length) return { next: p, fresh };
  const unlocked = { ...p.unlocked };
  fresh.forEach((id) => { unlocked[id] = now; });
  return { next: { ...p, unlocked }, fresh };
}

export function onSpin(p: Progress, _spin: SpinResult, jackpot: boolean, now = Date.now()) {
  const next = { ...p, spins: p.spins + 1, jackpots: p.jackpots + (jackpot ? 1 : 0) };
  const ids = ['first-pull'];
  if (next.spins >= 25) ids.push('pulls-25');
  if (next.spins >= 100) ids.push('pulls-100');
  if (jackpot) ids.push('jackpot');
  return award(next, ids, now);
}

export function onRound(p: Progress, f: RoundFacts, now = Date.now()) {
  const langs = p.langs.includes(f.lang) ? p.langs : [...p.langs, f.lang];
  const next: Progress = { ...p, rounds: p.rounds + 1, langs, streak: bumpStreak(p.streak, dayKey(new Date(now))) };
  const ids = ['first-round'];
  if (next.rounds >= 10) ids.push('rounds-10');
  if (f.doubled !== 'lost' && f.base >= 85) ids.push('grade-s');
  if (f.doubled === 'won') ids.push('double-won');
  if (f.doubled === 'lost') ids.push('bust');
  if (next.streak.days >= 3) ids.push('streak-3');
  if (next.streak.days >= 7) ids.push('streak-7');
  if (langs.length >= 2) ids.push('polyglot');
  if (f.spin.time === 300 && f.seconds >= 270) ids.push('marathon'); // stopping early doesn't count
  if (f.words >= 40 && f.fillers === 0) ids.push('no-filler');
  if (f.powerTotal > 0 && f.powerUsed >= f.powerTotal) ids.push('power-all');
  return award(next, ids, now);
}
