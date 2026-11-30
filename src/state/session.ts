import { create } from 'zustand';
import type { Prompt, PowerWord } from '../content/types';
import type { Lang } from './settings';
import { useSettings, reducedMotionNow } from './settings';
import { useGame } from './game';
import { getLexicon, pickPrompt, powerWordsFor, promptLang } from '../content';
import { cryptoRandom } from '../game/rng';
import { Recorder } from '../speech/recorder';
import { pickModel, whisper, type ModelStatus } from '../speech/whisper';
import { score, focusMet, type FocusKind, type ScoreResult } from '../scoring/score';
import { checkStructure, suggestFramework, type BeatCheck, type FrameworkId } from '../coach/frameworks';
import { useStats } from './stats';
import { toWav } from '../speech/wav';
import { sfx } from '../audio/sfx';
import type { SpinResult } from '../game/reels';
import { onlineEnabled } from '../net/supabase';

export type Step = 'ticket' | 'prep' | 'showtime' | 'speaking' | 'transcribing' | 'review' | 'error';

interface SessionStore {
  step: Step | null;
  prompt: Prompt | null;
  shownLang: Lang;
  powerWords: PowerWord[];
  countdown: number; // seconds left in prep or speaking
  model: ModelStatus;
  transcript: string;
  result: ScoreResult | null;
  error: string;
  recent: string[];
  daily: boolean;
  framework: FrameworkId;
  /** Seconds the current speaking turn lasts (an Encore is shorter than the reel said). */
  speakTotal: number;
  encore: number; // 0 for a fresh prompt, 1+ for each Encore of it
  structure: BeatCheck[] | null;
  replayUrl: string;
  /** Last round's Focus and whether this round met it. */
  focusCheck: { kind: FocusKind; met: boolean } | null;
  /** The score cutscene is covering the ticket; the ticket holds its own count-up until it ends. */
  revealing: boolean;
}

export const useSession = create<SessionStore>()(() => ({
  step: null, prompt: null, shownLang: 'en', powerWords: [], countdown: 0, model: whisper.status,
  transcript: '', result: null, error: '', recent: [], daily: false,
  framework: 'prep', speakTotal: 0, encore: 0, structure: null, replayUrl: '', focusCheck: null, revealing: false,
}));

function dropReplay() {
  const u = useSession.getState().replayUrl;
  if (u) URL.revokeObjectURL(u);
  set({ replayUrl: '' });
}

export function setFramework(framework: FrameworkId) {
  set({ framework });
}

const rnd = cryptoRandom();
let recorder: Recorder | null = null;
let timer = 0;
let spin: SpinResult | null = null;

const set = useSession.setState;

/** Called when the reels settle: deal a prompt and print the ticket. */
export async function dealTicket(r: SpinResult) {
  spin = r;
  const s = useSettings.getState();
  const prompt = await pickPrompt(r.difficulty, rnd, useSession.getState().recent);
  const powerWords = await powerWordsFor(prompt, s.targetLang, s.level);
  dropReplay();
  const framework = s.framework === 'auto' ? suggestFramework(prompt.text.en, r.difficulty) : s.framework;
  set((st) => ({
    step: 'ticket', prompt, powerWords, shownLang: promptLang(s.nativeLang, s.targetLang, s.level),
    result: null, transcript: '', error: '', recent: [...st.recent.slice(-40), prompt.id],
    framework, speakTotal: r.time, encore: 0, structure: null, focusCheck: null,
  }));
  sfx('ticketPrint');
  preloadModel().catch(() => undefined);
}

/** Fetch Whisper early (from app start), so it's ready by the time you finish speaking. */
let loading: Promise<void> | null = null;
export function preloadModel(): Promise<void> {
  whisper.onStatus = (m) => set({ model: m });
  if (whisper.isReady()) return Promise.resolve();
  if (loading) return loading;
  const s = useSettings.getState();
  loading = pickModel(s.whisperModel, s.targetLang)
    .then((pick) => whisper.load(pick))
    .finally(() => { loading = null; });
  return loading;
}

function clear() {
  clearInterval(timer);
  timer = 0;
}

export async function beginRound() {
  if (!spin) return;
  clear();
  dropReplay();
  // ask for the mic up front so the permission prompt doesn't eat prep or speaking time
  const probe = new Recorder();
  try {
    await probe.start(useSettings.getState().micDeviceId || undefined);
  } catch {
    set({ step: 'error', error: 'Microphone blocked. Allow microphone access for this site in your browser settings, then try again.' });
    return;
  }
  probe.cancel();
  const prep = spin.prep;
  if (prep > 0) {
    set({ step: 'prep', countdown: prep });
    useGame.getState().setPhase('prep');
    timer = window.setInterval(() => {
      const c = useSession.getState().countdown - 1;
      if (c <= 3 && c > 0) sfx('countBeep');
      if (c <= 0) { clear(); showtime(); } else set({ countdown: c });
    }, 1000);
  } else {
    showtime();
  }
}

/** 3, 2, 1, go: a beat to breathe and get the first line ready. Skippable in Settings. */
function showtime() {
  clear();
  if (!useSettings.getState().showtime) { startSpeaking(); return; }
  set({ step: 'showtime', countdown: 3 });
  useGame.getState().setPhase('prep'); // blocks the lever while counting down
  sfx('countBeep');
  timer = window.setInterval(() => {
    const c = useSession.getState().countdown - 1;
    if (c <= 0) { clear(); startSpeaking(); } else { sfx('countBeep'); set({ countdown: c }); }
  }, 800);
}

async function startSpeaking() {
  if (!spin) return;
  recorder = new Recorder();
  try {
    await recorder.start(useSettings.getState().micDeviceId || undefined);
  } catch {
    set({ step: 'error', error: 'Microphone blocked. Allow microphone access for this site, then try again.' });
    useGame.getState().setPhase('idle'); // leave 'prep', so the machine stops its thinking lights
    return;
  }
  sfx('countGo');
  const total = useSession.getState().speakTotal || spin.time;
  set({ step: 'speaking', countdown: total });
  useGame.getState().setPhase('speaking');
  timer = window.setInterval(() => {
    const c = useSession.getState().countdown - 1;
    if (c <= 5 && c > 0) sfx('teaseTick', { rate: 1 + (5 - c) * 0.08, volume: 0.6 }); // the machine heats up
    if (c <= 0) { clear(); sfx('timeUp'); finishSpeaking(); } else set({ countdown: c });
  }, 1000);
}

/**
 * Encore: the same prompt with 25 percent less time. Repeating a talk under shrinking time
 * builds fluency (the 4/3/2 technique: Maurice, 1983; Nation, 1989). Prep is skipped because
 * you already know what you want to say.
 */
export function encore() {
  if (!spin) return;
  const st = useSession.getState();
  const next = Math.max(15, Math.round((st.speakTotal * 0.75) / 5) * 5);
  dropReplay();
  set({ speakTotal: next, encore: st.encore + 1, result: null, transcript: '', structure: null, focusCheck: null });
  useGame.getState().setPhase('result');
  showtime();
}

export function micLevel(): number {
  return recorder?.level() ?? 0;
}

export async function finishSpeaking() {
  clear();
  if (!recorder || !spin) return;
  const rec = await recorder.stop();
  recorder = null;
  // the audio buffer is handed to the worker, so keep a WAV copy for the instant replay
  if (useSettings.getState().replay && rec.audio.length) set({ replayUrl: URL.createObjectURL(toWav(rec.audio)) });
  set({ step: 'transcribing' });
  useGame.getState().setPhase('scoring');
  const st = useSession.getState();
  const s = useSettings.getState();
  // Learners may mix languages; transcribe in the language they're most likely speaking.
  const lang: Lang = s.level === 'learner' ? s.nativeLang : s.targetLang;
  try {
    if (!whisper.isReady()) await preloadModel();
    const t = await whisper.transcribe(rec.audio, lang);
    const lex = await getLexicon();
    const topicWords = (lex[st.prompt!.topic]?.[lang] ?? []).map((w) => w.script);
    const res = score({
      transcript: t.text, lang, target: s.targetLang, level: s.level, difficulty: spin.difficulty, twist: spin.twist,
      allotted: st.speakTotal || spin.time, spoken: rec.seconds, pauses: rec.pauses,
      keywords: st.prompt!.keywords[lang], topicWords, powerWords: st.powerWords,
      pace: lang === 'en' ? [s.paceMin, s.paceMax] : undefined,
    });
    const structure = checkStructure(st.framework, t.text, lang);
    // check last round's Focus, then this round's top tip becomes the next Focus
    const stats = useStats.getState();
    const met = stats.focus ? focusMet(stats.focus, res, { spoken: rec.seconds, allotted: st.speakTotal || spin.time, pace: lang === 'en' ? [s.paceMin, s.paceMax] : undefined, lang }) : null;
    const focusCheck = stats.focus && met !== null ? { kind: stats.focus, met } : null;
    stats.record(res.base, res.focus?.kind ?? null, met);
    // flag the score cutscene in the same update, so the ticket count-up and trophy toasts
    // already know to wait on the very first render of the review
    set({ step: 'review', transcript: t.text, result: res, structure, focusCheck, revealing: !reducedMotionNow() });
    useGame.getState().addPoints(res.total);
    // Encores don't go to the leaderboard: the reel didn't deal that time
    if (onlineEnabled && !st.encore) {
      // best effort: the server recomputes the score and rejects impossible stats
      import('../net/supabase').then(async (net) => {
        if (await net.session()) await net.submitRound(spin!, lang, s.level, rec.seconds, res, useSession.getState().daily);
      }).catch((e) => console.warn('submit', e)).finally(() => set({ daily: false }));
    }
    useGame.getState().setPhase('review');
    // with motion on, the score cutscene (ui/ScoreReveal) plays these in time with its own beats
    if (reducedMotionNow()) {
      sfx('scoreReveal');
      if (res.total > 0) sfx('coinSpill', { volume: Math.min(1, 0.4 + res.total / 400) });
    }
  } catch (e) {
    set({ step: 'error', error: `Couldn't listen back: ${(e as Error).message}. Check your connection (the first download is about ${whisperSize()}), then try again.` });
  }
}

export function cancelRound() {
  clear();
  dropReplay();
  recorder?.cancel();
  recorder = null;
  set({ step: null });
  useGame.getState().setPhase('idle');
}

export function closeReview() {
  dropReplay();
  set({ step: null });
  useGame.getState().setPhase('idle');
}

function whisperSize() {
  const t = whisper.status.total;
  return t ? `${Math.round(t / 1e6)} MB` : '45–85 MB';
}

/** Retry after an error: re-transcribe isn't possible (audio was handed off), so re-run the round. */
export function retryModel() {
  preloadModel().catch(() => undefined);
}

if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __session: typeof useSession }).__session = useSession;
// dev-only handle so browser tests can stage a review without a real recording
if (import.meta.env.DEV) {
  (globalThis as Record<string, unknown>).__rt = { useSession, useGame, cancelRound, closeReview, score, checkStructure };
}
