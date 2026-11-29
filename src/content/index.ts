import type { Difficulty } from '../game/reels';
import type { Lang, Level } from '../state/settings';
import type { Lexicon, PowerWord, Prompt } from './types';
import { mulberry32 } from '../game/rng';

const loaders: Record<Difficulty, () => Promise<{ default: Prompt[] }>> = {
  easy: () => import('./prompts/easy'),
  medium: () => import('./prompts/medium'),
  hard: () => import('./prompts/hard'),
  philosophical: () => import('./prompts/philosophical'),
};

let lexicon: Lexicon | null = null;
export async function getLexicon(): Promise<Lexicon> {
  lexicon ??= (await import('./lexicon')).default;
  return lexicon;
}

export async function getPrompts(d: Difficulty): Promise<Prompt[]> {
  return (await loaders[d]()).default;
}

export async function pickPrompt(d: Difficulty, rnd: () => number, avoid: string[] = []): Promise<Prompt> {
  const list = await getPrompts(d);
  const fresh = list.filter((p) => !avoid.includes(p.id));
  const pool = fresh.length ? fresh : list;
  return pool[Math.floor(rnd() * pool.length)];
}

/** 3 to 5 power words in the target language for a prompt, stable per prompt. */
export async function powerWordsFor(p: Prompt, target: Lang, level: Level): Promise<PowerWord[]> {
  if (level === 'fluent') return [];
  const lex = await getLexicon();
  const words = lex[p.topic]?.[target] ?? lex.general?.[target] ?? [];
  const rnd = mulberry32(hashId(p.id));
  const shuffled = [...words].sort(() => rnd() - 0.5);
  const n = level === 'learner' ? Math.min(5, Math.max(3, shuffled.length)) : Math.min(3, shuffled.length);
  return shuffled.slice(0, n);
}

function hashId(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Which language the prompt is shown in, given the learning level. */
export function promptLang(native: Lang, target: Lang, level: Level): Lang {
  return level === 'learner' ? native : target;
}
