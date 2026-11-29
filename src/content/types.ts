import type { Difficulty } from '../game/reels';
import type { Lang } from '../state/settings';

export interface PowerWord {
  /** Word in its native script: 传统, ਪਰੰਪਰਾ, "tradition". */
  script: string;
  /** Tone-marked Pinyin or Gurmukhi romanisation. Empty for English. */
  translit: string;
  /** English meaning. */
  meaning: string;
}

export interface Prompt {
  id: string;
  difficulty: Difficulty;
  /** Lexicon topic, which supplies power words and extra on-topic keywords. */
  topic: string;
  text: Record<Lang, string>;
  /** Words that show the answer is on topic, per language (lower case, lemma-ish). */
  keywords: Record<Lang, string[]>;
}

export type Lexicon = Record<string, Record<Lang, PowerWord[]>>;
