import type { Grade } from '../scoring/score';
import type { Difficulty } from '../game/reels';
import type { Lang } from '../state/settings';

export interface RoundRecord {
  t: number; // finished at, ms
  total: number;
  base: number;
  grade: Grade;
  F: number; L: number; C: number; V: number; P: number; // 0..1
  lang: Lang;
  difficulty: Difficulty;
}

export type Skill = 'F' | 'L' | 'C' | 'V' | 'P';
export const SKILLS: { k: Skill; name: string; focus: string }[] = [
  { k: 'F', name: 'Fluency', focus: 'Keep talking through pauses: finish the sentence, even if it is simple.' },
  { k: 'L', name: 'Range', focus: 'Swap repeated words for a synonym; describe one thing three different ways.' },
  { k: 'C', name: 'On topic', focus: 'Name the topic in your first sentence and come back to it at the end.' },
  { k: 'V', name: 'Power words', focus: 'Use one power word in your first sentence, before you think about it.' },
  { k: 'P', name: 'No fillers', focus: 'When you feel an "um" coming, pause silently instead. Silence sounds confident.' },
];

export const HISTORY_CAP = 100;
const WINDOW = 10;

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export interface Summary {
  rounds: number;
  avgBase: number; // last WINDOW rounds
  bestTotal: number;
  bestGrade: Grade | null;
  skills: { k: Skill; name: string; now: number; delta: number | null }[]; // 0..100, delta vs previous window
  weakest: (typeof SKILLS)[number] | null;
}

const GRADE_ORDER: Grade[] = ['S', 'A', 'B', 'C', 'D', 'BUST'];

/** Everything the Progress tab shows, from oldest-first history. */
export function summarize(h: RoundRecord[]): Summary {
  const recent = h.slice(-WINDOW);
  const before = h.slice(-WINDOW * 2, -WINDOW);
  const skills = SKILLS.map(({ k, name }) => {
    const now = Math.round(mean(recent.map((r) => r[k])) * 100);
    // a trend needs at least 3 earlier rounds to mean anything
    const delta = before.length >= 3 ? now - Math.round(mean(before.map((r) => r[k])) * 100) : null;
    return { k, name, now, delta };
  });
  const weakestK = recent.length >= 3 ? [...skills].sort((a, b) => a.now - b.now)[0].k : null;
  const graded = h.map((r) => r.grade).filter((g) => g !== 'BUST');
  return {
    rounds: h.length,
    avgBase: Math.round(mean(recent.map((r) => r.base))),
    bestTotal: h.reduce((m, r) => Math.max(m, r.total), 0),
    bestGrade: graded.length ? [...graded].sort((a, b) => GRADE_ORDER.indexOf(a) - GRADE_ORDER.indexOf(b))[0] : null,
    skills,
    weakest: SKILLS.find((s) => s.k === weakestK) ?? null,
  };
}

/** Append and keep the newest HISTORY_CAP rounds. */
export function pushRound(h: RoundRecord[], r: RoundRecord): RoundRecord[] {
  const next = [...h, r];
  return next.length > HISTORY_CAP ? next.slice(next.length - HISTORY_CAP) : next;
}
