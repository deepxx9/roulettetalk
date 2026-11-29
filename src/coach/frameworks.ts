import type { Lang } from '../state/settings';
import type { Difficulty } from '../game/reels';

/**
 * Speech frameworks: a ready-made skeleton frees working memory for wording instead of planning,
 * and signposted talks are easier to follow (Chaudron and Richards, 1986). The frameworks
 * themselves are Toastmasters and interview practice, not lab-tested.
 *
 * Structure detection is a heuristic: it listens for signpost phrases, not meaning.
 * NEEDS NATIVE-SPEAKER REVIEW (zh, pa markers and starters).
 */

export type FrameworkId = 'prep' | 'arc' | 'star' | 'wsn';
export type BeatKind =
  | 'point' | 'reason' | 'example' | 'close'
  | 'hook' | 'detail'
  | 'situation' | 'task' | 'action' | 'result'
  | 'what' | 'sowhat' | 'nowwhat';

export interface Beat { letter: string; name: string; hint: string; kind: BeatKind }
export interface Framework {
  id: FrameworkId;
  name: string;
  short: string;
  bestFor: string;
  beats: Beat[];
  /** A first line to borrow, per language. Memorising only your opening is the classic trick. */
  starter: Record<Lang, string>;
}

export const FRAMEWORKS: Record<FrameworkId, Framework> = {
  prep: {
    id: 'prep', name: 'PREP', short: 'Point, Reason, Example, Point', bestFor: 'Opinions and arguments',
    beats: [
      { letter: 'P', name: 'Point', hint: 'Answer in one line. Yes, no, or a number.', kind: 'point' },
      { letter: 'R', name: 'Reason', hint: 'The one big why. Start with “because”.', kind: 'reason' },
      { letter: 'E', name: 'Example', hint: 'Make it real: a story, a fact, a number.', kind: 'example' },
      { letter: 'P', name: 'Point again', hint: 'Land it. Say your answer one more time.', kind: 'close' },
    ],
    starter: { en: 'My answer is … and here’s why.', zh: '我的看法是……，原因是这样的。', pa: 'ਮੇਰਾ ਜਵਾਬ ਹੈ … ਅਤੇ ਇਸ ਦੀ ਵਜ੍ਹਾ ਇਹ ਹੈ।' },
  },
  arc: {
    id: 'arc', name: 'Story Arc', short: 'Hook, Detail, Example, Close', bestFor: 'Describing and storytelling',
    beats: [
      { letter: 'H', name: 'Hook', hint: 'Grab them: a bold line, a question, a picture.', kind: 'hook' },
      { letter: 'D', name: 'Detail', hint: 'Set the scene. Where, when, who.', kind: 'detail' },
      { letter: 'E', name: 'Example', hint: 'One moment, told in close-up.', kind: 'example' },
      { letter: 'C', name: 'Close', hint: 'Circle back to the hook, or leave one thought.', kind: 'close' },
    ],
    starter: { en: 'Picture this: …', zh: '想象一下：……', pa: 'ਜ਼ਰਾ ਸੋਚੋ: …' },
  },
  star: {
    id: 'star', name: 'STAR', short: 'Situation, Task, Action, Result', bestFor: 'Experiences and interviews',
    beats: [
      { letter: 'S', name: 'Situation', hint: 'Where were you, and when?', kind: 'situation' },
      { letter: 'T', name: 'Task', hint: 'What had to get done? What was hard?', kind: 'task' },
      { letter: 'A', name: 'Action', hint: 'What did you do? Say “I”, be specific.', kind: 'action' },
      { letter: 'R', name: 'Result', hint: 'What happened, and what did you learn?', kind: 'result' },
    ],
    starter: { en: 'A while ago, I was …', zh: '有一次，我……', pa: 'ਕੁਝ ਸਮਾਂ ਪਹਿਲਾਂ, ਮੈਂ …' },
  },
  wsn: {
    id: 'wsn', name: 'What, So what, Now what', short: 'What, So what, Now what', bestFor: 'Big ideas and reflection',
    beats: [
      { letter: 'W', name: 'What', hint: 'Name the idea or what happened.', kind: 'what' },
      { letter: 'S', name: 'So what', hint: 'Why does it matter? To whom?', kind: 'sowhat' },
      { letter: 'N', name: 'Now what', hint: 'What should we do or think next?', kind: 'nowwhat' },
    ],
    starter: { en: 'Here’s the idea: …', zh: '我想说的是：……', pa: 'ਗੱਲ ਇਹ ਹੈ ਕਿ …' },
  },
};

export const FRAMEWORK_ORDER: FrameworkId[] = ['prep', 'arc', 'star', 'wsn'];

/** Pick a framework that fits the prompt: opinions get PREP, experiences STAR, descriptions a story. */
export function suggestFramework(englishPrompt: string, difficulty: Difficulty): FrameworkId {
  const t = englishPrompt.toLowerCase();
  if (/\b(a time (when|you)|tell (us|me) about a|challenge you|mistake you|when did you|have you ever)\b/.test(t)) return 'star';
  if (/^(should|is|are|do you (think|agree)|would you rather|which is better|can|does|will)\b/.test(t) || /\bor\b.*\?$/.test(t)) return 'prep';
  if (/^(describe|talk about|tell|what is your favourite|what's your favourite|explain how)\b/.test(t)) return 'arc';
  if (difficulty === 'philosophical') return 'wsn';
  if (difficulty === 'easy') return 'arc';
  return 'prep';
}

/* ---------------- signpost markers per beat kind ---------------- */

type Markers = Record<Lang, string[]>;
const M: Record<BeatKind, Markers> = {
  point: {
    en: ['i think', 'i believe', 'in my view', 'in my opinion', 'my answer', 'i would say', "i'd say", 'for me', 'personally', 'definitely', 'absolutely', 'yes', 'no', 'i agree', 'i disagree'],
    zh: ['我认为', '我觉得', '我相信', '在我看来', '我的看法', '我同意', '我不同意'],
    pa: ['ਮੇਰੇ ਖ਼ਿਆਲ', 'ਮੇਰੇ ਖਿਆਲ', 'ਮੈਨੂੰ ਲੱਗਦਾ', 'ਮੇਰੀ ਰਾਏ', 'ਮੇਰਾ ਜਵਾਬ', 'ਮੈਂ ਸਹਿਮਤ', 'mere khayal', 'mainu lagda'],
  },
  reason: {
    en: ['because', 'since', 'the reason', "that's why", 'due to', 'the main thing', 'the problem is', 'what matters'],
    zh: ['因为', '由于', '原因是', '原因'],
    pa: ['ਕਿਉਂਕਿ', 'ਵਜ੍ਹਾ', 'ਕਾਰਨ', 'kyunki', 'kyonki'],
  },
  example: {
    en: ['for example', 'for instance', 'such as', 'like when', 'one time', 'i remember', 'take my', 'last year', 'last week', 'once i', 'my friend', 'my mum', 'my mom', 'my dad'],
    zh: ['比如', '例如', '举个例子', '有一次', '我记得', '像是'],
    pa: ['ਜਿਵੇਂ', 'ਮਿਸਾਲ', 'ਉਦਾਹਰਨ', 'ਇੱਕ ਵਾਰ', 'ਮੈਨੂੰ ਯਾਦ', 'jiven', 'misaal', 'ikk vaar'],
  },
  close: {
    en: ['so', 'in short', 'in the end', 'to sum up', 'overall', 'which is why', 'finally', 'ultimately', 'at the end of the day', 'that is why', 'in conclusion', 'all in all'],
    zh: ['所以', '总之', '总的来说', '最后', '因此', '总而言之'],
    pa: ['ਇਸ ਲਈ', 'ਅਖੀਰ', 'ਆਖ਼ਰ', 'ਆਖਰ', 'ਕੁੱਲ ਮਿਲਾ', 'is layi', 'akhir'],
  },
  hook: {
    en: ['imagine', 'picture', 'have you ever', 'what if', 'the best', 'the worst', 'believe it or not', 'here is', "here's", 'guess'],
    zh: ['想象', '你有没有', '如果', '最好的', '最难忘', '你知道吗'],
    pa: ['ਸੋਚੋ', 'ਕੀ ਤੁਸੀਂ ਕਦੇ', 'ਜੇ', 'ਸਭ ਤੋਂ'],
  },
  detail: {
    en: ['back then', 'at the time', 'there was', 'it was', 'there were', 'every', 'usually', 'it has', 'it looks', 'it smells', 'it sounds'],
    zh: ['当时', '那时候', '那里', '每天', '通常', '看起来'],
    pa: ['ਉਸ ਵੇਲੇ', 'ਉਦੋਂ', 'ਉੱਥੇ', 'ਹਰ ਰੋਜ਼', 'ਆਮ ਤੌਰ'],
  },
  situation: {
    en: ['when i was', 'last year', 'a few years ago', 'at my', 'there was a time', 'once', 'back in', 'at school', 'at work'],
    zh: ['那时候', '有一次', '去年', '几年前', '在学校', '在公司'],
    pa: ['ਪਿਛਲੇ ਸਾਲ', 'ਇੱਕ ਵਾਰ', 'ਜਦੋਂ ਮੈਂ', 'ਕੁਝ ਸਾਲ ਪਹਿਲਾਂ', 'ਸਕੂਲ ਵਿੱਚ'],
  },
  task: {
    en: ['i had to', 'i needed to', 'my job was', 'the goal', 'the challenge', 'the problem', 'we needed', 'i was supposed to'],
    zh: ['我需要', '我必须', '我的任务', '目标', '挑战', '问题是'],
    pa: ['ਮੈਨੂੰ ਕਰਨਾ ਪਿਆ', 'ਮਕਸਦ', 'ਟੀਚਾ', 'ਚੁਣੌਤੀ', 'ਮੁਸ਼ਕਲ'],
  },
  action: {
    en: ['so i', 'i decided', 'i started', 'i made', 'i tried', 'then i', 'i asked', 'i built', 'i spoke', 'i went'],
    zh: ['我决定', '我开始', '于是', '然后我', '我试着', '我就'],
    pa: ['ਮੈਂ ਫ਼ੈਸਲਾ', 'ਮੈਂ ਫੈਸਲਾ', 'ਮੈਂ ਸ਼ੁਰੂ', 'ਫਿਰ ਮੈਂ', 'ਮੈਂ ਕੋਸ਼ਿਸ਼'],
  },
  result: {
    en: ['in the end', 'as a result', 'finally', 'eventually', 'ended up', 'i learned', 'i learnt', 'it worked', 'since then', 'now i'],
    zh: ['结果', '最后', '终于', '学到', '从那以后', '现在我'],
    pa: ['ਨਤੀਜਾ', 'ਅਖੀਰ', 'ਸਿੱਖਿਆ', 'ਉਸ ਤੋਂ ਬਾਅਦ', 'ਹੁਣ ਮੈਂ'],
  },
  what: {
    en: ['what happened', 'the idea is', 'here is', "here's", 'it was', 'there is', 'the question', 'i think', 'basically the'],
    zh: ['发生了', '我想说', '这个问题', '其实', '我觉得', '我认为'],
    pa: ['ਗੱਲ ਇਹ', 'ਸਵਾਲ', 'ਹੋਇਆ ਇਹ', 'ਮੈਨੂੰ ਲੱਗਦਾ'],
  },
  sowhat: {
    en: ['this matters', 'which means', 'the point is', 'important', 'that meant', 'this shows', 'why it matters', 'because'],
    zh: ['这说明', '意味着', '重要', '关键是', '因为'],
    pa: ['ਮਤਲਬ ਇਹ', 'ਜ਼ਰੂਰੀ', 'ਜਰੂਰੀ', 'ਇਹ ਦਿਖਾਉਂਦਾ', 'ਕਿਉਂਕਿ'],
  },
  nowwhat: {
    en: ['next time', 'from now on', 'going forward', 'we should', 'you should', 'i will', "i'll", 'in future', 'in the future', 'try to'],
    zh: ['以后', '下次', '从现在开始', '我们应该', '应该', '将来'],
    pa: ['ਅਗਲੀ ਵਾਰ', 'ਹੁਣ ਤੋਂ', 'ਸਾਨੂੰ ਚਾਹੀਦਾ', 'ਚਾਹੀਦਾ', 'ਭਵਿੱਖ'],
  },
};

function norm(s: string) {
  return ' ' + s.toLowerCase().replace(/[’`]/g, "'").replace(/[.,!?;:"“”()，。！？；：、]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
}

function hasMarker(text: string, list: string[]): string | null {
  const flat = text.replace(/\s/g, '');
  for (const m of list) {
    if (/[一-鿿]/.test(m)) { if (flat.includes(m)) return m; continue; }
    if (text.includes(` ${m.toLowerCase()} `) || (/[਀-੿]/.test(m) && text.includes(m))) return m;
  }
  return null;
}

export interface BeatCheck { beat: Beat; heard: boolean; marker: string | null }

/**
 * Which beats of the framework we heard a signpost for. The opening beat is also checked
 * against the first third of the answer only, and the closing beat against the last third,
 * so "so" in the middle doesn't count as a close.
 */
export function checkStructure(fw: FrameworkId, transcript: string, lang: Lang): BeatCheck[] {
  const beats = FRAMEWORKS[fw].beats;
  const words = transcript.split(/\s+/);
  const isCjk = lang === 'zh';
  const third = (k: 0 | 1 | 2) => {
    if (isCjk) {
      const n = transcript.length;
      return transcript.slice(Math.floor((n * k) / 3), Math.ceil((n * (k + 1)) / 3) + 4);
    }
    const n = words.length;
    return words.slice(Math.floor((n * k) / 3), Math.ceil((n * (k + 1)) / 3) + 2).join(' ');
  };
  return beats.map((beat, i) => {
    let scope = transcript;
    if (i === 0) scope = third(0);
    else if (i === beats.length - 1) scope = third(2);
    let marker = hasMarker(norm(scope), M[beat.kind][lang]);
    // Whisper may romanise Punjabi; try the English markers as a fallback
    if (!marker && lang === 'pa') marker = hasMarker(norm(scope), M[beat.kind].en);
    return { beat, heard: !!marker, marker };
  });
}

/** Which beat should be lit, given how far through the time we are (0..1). */
export function activeBeat(fw: FrameworkId, progress: number): number {
  const n = FRAMEWORKS[fw].beats.length;
  return Math.min(n - 1, Math.max(0, Math.floor(progress * n)));
}
