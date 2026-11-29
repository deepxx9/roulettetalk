import { create } from 'zustand';
import type { Prompt, PowerWord } from '../content/types';
import type { Lang } from './settings';
import { useSettings, reducedMotionNow } from './settings';
import { useGame } from './game';
import { getLexicon, pickPrompt, powerWordsFor, promptLang } from '../content';
import { cryptoRandom } from '../game/rng';
import { Recorder } from '../speech/recorder';
import { pickModel, whisper, type ModelStatus } from '../speech/whisper';
import { score, type ScoreResult } from '../scoring/score';
import { sfx } from '../audio/sfx';
import type { SpinResult } from '../game/reels';
import { onlineEnabled } from '../net/supabase';

export type Step = 'ticket' | 'prep' | 'speaking' | 'transcribing' | 'review' | 'error';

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
  /** The score cutscene is covering the ticket; the ticket holds its own count-up until it ends. */
  revealing: boolean;
}

export const useSession = create<SessionStore>()(() => ({
  step: null, prompt: null, shownLang: 'en', powerWords: [], countdown: 0, model: whisper.status,
  transcript: '', result: null, error: '', recent: [], daily: false, revealing: false,
}));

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
  set((st) => ({
    step: 'ticket', prompt, powerWords, shownLang: promptLang(s.nativeLang, s.targetLang, s.level),
    result: null, transcript: '', error: '', recent: [...st.recent.slice(-40), prompt.id],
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
  // ask for the mic up front so the permission prompt doesn't eat speaking time
  recorder = new Recorder();
  try {
    await recorder.start(useSettings.getState().micDeviceId || undefined);
  } catch {
    set({ step: 'error', error: 'Microphone blocked. Allow microphone access for this site in your browser settings, then try again.' });
    return;
  }
  // recording only matters while speaking; discard prep audio
  const prep = spin.prep;
  if (prep > 0) {
    recorder.cancel();
    recorder = null;
    set({ step: 'prep', countdown: prep });
    useGame.getState().setPhase('prep');
    timer = window.setInterval(() => {
      const c = useSession.getState().countdown - 1;
      if (c <= 3 && c > 0) sfx('countBeep');
      if (c <= 0) { clear(); startSpeaking(); } else set({ countdown: c });
    }, 1000);
  } else {
    startSpeaking(true);
  }
}

async function startSpeaking(alreadyRecording = false) {
  if (!spin) return;
  if (!alreadyRecording) {
    recorder = new Recorder();
    try {
      await recorder.start(useSettings.getState().micDeviceId || undefined);
    } catch {
      set({ step: 'error', error: 'Microphone blocked. Allow microphone access for this site, then try again.' });
      useGame.getState().setPhase('idle'); // leave 'prep', so the machine stops its thinking lights
      return;
    }
  }
  sfx('countGo');
  set({ step: 'speaking', countdown: spin.time });
  useGame.getState().setPhase('speaking');
  timer = window.setInterval(() => {
    const c = useSession.getState().countdown - 1;
    if (c <= 5 && c > 0) sfx('teaseTick', { rate: 1 + (5 - c) * 0.08, volume: 0.6 }); // the machine heats up
    if (c <= 0) { clear(); sfx('timeUp'); finishSpeaking(); } else set({ countdown: c });
  }, 1000);
}

export function micLevel(): number {
  return recorder?.level() ?? 0;
}

export async function finishSpeaking() {
  clear();
  if (!recorder || !spin) return;
  const rec = await recorder.stop();
  recorder = null;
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
      allotted: spin.time, spoken: rec.seconds, pauses: rec.pauses,
      keywords: st.prompt!.keywords[lang], topicWords, powerWords: st.powerWords,
      pace: lang === 'en' ? [s.paceMin, s.paceMax] : undefined,
    });
    // flag the score cutscene in the same update, so the ticket count-up and trophy toasts
    // already know to wait on the very first render of the review
    set({ step: 'review', transcript: t.text, result: res, revealing: !reducedMotionNow() });
    useGame.getState().addPoints(res.total);
    if (onlineEnabled) {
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
  recorder?.cancel();
  recorder = null;
  set({ step: null });
  useGame.getState().setPhase('idle');
}

export function closeReview() {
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
