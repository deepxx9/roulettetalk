import { weightedPick } from './rng';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'philosophical';
export type SpeakTime = 30 | 60 | 120 | 300;
export type PrepTime = 0 | 10 | 30;
export type Twist = 'straight' | 'noFiller' | 'opposite' | 'double';

export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard', 'philosophical'];
export const SPEAK_TIMES: readonly SpeakTime[] = [30, 60, 120, 300];
export const PREP_TIMES: readonly PrepTime[] = [0, 10, 30];
export const TWISTS: readonly Twist[] = ['straight', 'noFiller', 'opposite', 'double'];

export const TIER_MULTIPLIER: Record<Difficulty, number> = {
  easy: 1,
  medium: 2,
  hard: 3.5,
  philosophical: 8,
};

export const LABELS = {
  difficulty: { easy: 'Easy', medium: 'Medium', hard: 'Hard', philosophical: 'Philosophical' },
  time: { 30: '30 s', 60: '60 s', 120: '2 min', 300: '5 min' },
  prep: { 0: 'No prep', 10: '10 s prep', 30: '30 s prep' },
  twist: {
    straight: 'Straight up',
    noFiller: 'No filler words',
    opposite: 'Argue the opposite',
    double: 'Double or nothing',
  },
} as const;

export interface SpinConfig {
  difficultyWeights: [number, number, number, number];
  tiersEnabled: Record<Difficulty, boolean>;
  timesEnabled: Record<SpeakTime, boolean>;
  prepEnabled: Record<PrepTime, boolean>;
  twistsEnabled: Record<Twist, boolean>;
}

export interface SpinResult {
  difficulty: Difficulty;
  time: SpeakTime;
  prep: PrepTime;
  twist: Twist;
}

/** Index 0..3 of reels. */
export type ReelId = 0 | 1 | 2 | 3;

/**
 * What is printed around each reel. The strip is what the player sees spin past;
 * the outcome comes from weighted RNG and the reel lands on a matching face.
 * The jackpot symbol appears twice per strip so near misses are visible.
 */
export const STRIPS = {
  0: ['easy', 'medium', 'hard', 'easy', 'philosophical', 'medium', 'easy', 'hard', 'medium', 'easy', 'philosophical', 'hard'],
  1: [30, 60, 120, 300, 60, 30, 120, 60, 300, 30, 120, 60],
  2: [0, 10, 30, 10, 0, 30, 10, 0, 30, 10, 0, 30],
  3: ['straight', 'noFiller', 'opposite', 'double', 'straight', 'noFiller', 'straight', 'opposite', 'noFiller', 'double', 'straight', 'opposite'],
} as const;

export const FACES = 12;

function enabledOr<T extends string | number>(all: readonly T[], enabled: Record<T, boolean>): T[] {
  const list = all.filter((v) => enabled[v]);
  return list.length ? list : [all[0]];
}

export function spin(config: SpinConfig, rnd: () => number): SpinResult {
  const diffs = DIFFICULTIES.filter((d) => config.tiersEnabled[d]);
  const diffPool = diffs.length ? diffs : (['easy'] as Difficulty[]);
  const weights = diffPool.map((d) => config.difficultyWeights[DIFFICULTIES.indexOf(d)]);
  const difficulty = weightedPick(diffPool, weights, rnd);
  const times = enabledOr(SPEAK_TIMES, config.timesEnabled);
  const preps = enabledOr(PREP_TIMES, config.prepEnabled);
  const twists = enabledOr(TWISTS, config.twistsEnabled);
  return {
    difficulty,
    time: times[Math.floor(rnd() * times.length)],
    prep: preps[Math.floor(rnd() * preps.length)],
    twist: twists[Math.floor(rnd() * twists.length)],
  };
}

export function resultValue(result: SpinResult, reel: ReelId): string | number {
  return [result.difficulty, result.time, result.prep, result.twist][reel];
}

/** Choose which face of a strip to land on, nearest ahead of the current face. */
export function faceFor(reel: ReelId, value: string | number, fromFace: number, rnd: () => number): number {
  const strip = STRIPS[reel] as readonly (string | number)[];
  const options: number[] = [];
  strip.forEach((v, i) => v === value && options.push(i));
  if (!options.length) return 0;
  // Small randomness so the same outcome doesn't always land on the same face.
  const pick = options[Math.floor(rnd() * options.length)];
  return pick ?? options[0] ?? fromFace;
}

/** A jackpot is possible while the first reel shows the jackpot symbol. */
export function isJackpot(r: SpinResult): boolean {
  return r.difficulty === 'philosophical';
}

export function isMegaJackpot(r: SpinResult): boolean {
  return r.difficulty === 'philosophical' && r.twist === 'double';
}
