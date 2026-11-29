import type { Difficulty } from '../../game/reels';
import type { Prompt } from '../types';

/** [topic, English, Mandarin, Punjabi, en keywords, zh keywords, pa keywords] — keywords are "|" separated. */
export type Row = [string, string, string, string, string, string, string];

export function make(d: Difficulty, rows: Row[]): Prompt[] {
  return rows.map(([topic, en, zh, pa, ke, kz, kp], i) => ({
    id: `${d[0]}${String(i + 1).padStart(3, '0')}`,
    difficulty: d,
    topic,
    text: { en, zh, pa },
    keywords: { en: ke.split('|'), zh: kz.split('|'), pa: kp.split('|') },
  }));
}
