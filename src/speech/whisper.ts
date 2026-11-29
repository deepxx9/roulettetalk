import type { Lang, ModelPref } from '../state/settings';

import { devanagariToGurmukhi, loadTraditionalMap, toSimplified } from '../scoring/indic';

/*
 * Punjabi is decoded as Hindi and mapped Devanagari -> Gurmukhi. Measured on FLEURS pa_in
 * (scripts/whisper-eval.mjs, 12 clips): whisper-small with language=punjabi romanises
 * (word recall 0.3% vs Gurmukhi); as hindi + mapping: CER 41%, fuzzy word recall 52.5%.
 */
export const WHISPER_LANG: Record<Lang, string> = { en: 'english', zh: 'chinese', pa: 'hindi' };

export const MODELS = {
  tiny: { id: 'onnx-community/whisper-tiny', size: '≈ 45 MB' },
  base: { id: 'onnx-community/whisper-base', size: '≈ 85 MB' },
  small: { id: 'onnx-community/whisper-small', size: '≈ 250 MB' },
} as const;

export interface Pick { size: keyof typeof MODELS; device: 'webgpu' | 'wasm'; reason: string }

/** Pick a model the device can run comfortably. Punjabi gets a size up because small models struggle with it. */
export async function pickModel(pref: ModelPref, lang: Lang): Promise<Pick> {
  const nav = navigator as Navigator & { deviceMemory?: number; gpu?: { requestAdapter(): Promise<unknown> } };
  let webgpu = false;
  try { webgpu = !!(nav.gpu && (await nav.gpu.requestAdapter())); } catch { webgpu = false; }
  const device = webgpu ? 'webgpu' : 'wasm';
  if (pref !== 'auto') return { size: pref, device, reason: 'Chosen in settings' };
  const mem = nav.deviceMemory ?? 4;
  const cores = nav.hardwareConcurrency ?? 4;
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  if (webgpu && mem >= 8 && !mobile) return { size: 'small', device, reason: 'Desktop with WebGPU' };
  if (lang === 'pa' && webgpu) return { size: 'small', device, reason: 'Punjabi needs the larger model' };
  if (!mobile && mem >= 4 && cores >= 4) return { size: 'base', device, reason: 'Desktop' };
  return { size: 'tiny', device, reason: 'Fast download on phones' };
}

export interface Transcript { text: string; chunks: { text: string; timestamp: [number, number | null] }[] }

export interface ModelStatus { state: 'idle' | 'loading' | 'ready' | 'error'; loaded: number; total: number; error: string }

const STALL_MS = 45_000; // no bytes for this long counts as a failed download

class Whisper {
  private worker: Worker | null = null;
  private ready: Promise<void> | null = null;
  private model = '';
  private seq = 0;
  private pending = new Map<number, { resolve: (t: Transcript) => void; reject: (e: Error) => void }>();
  private failLoad: ((e: Error) => void) | null = null;
  private stallTimer = 0;
  status: ModelStatus = { state: 'idle', loaded: 0, total: 0, error: '' };
  onStatus: ((s: ModelStatus) => void) | null = null;

  private set(p: Partial<ModelStatus>) {
    this.status = { ...this.status, ...p };
    this.onStatus?.(this.status);
  }

  private armStall() {
    clearTimeout(this.stallTimer);
    this.stallTimer = window.setTimeout(() => this.fail(new Error('The download stalled')), STALL_MS);
  }

  /** Tear everything down so the next attempt starts clean (a crashed worker never answers again). */
  private fail(e: Error) {
    clearTimeout(this.stallTimer);
    this.failLoad?.(e);
    this.failLoad = null;
    this.pending.forEach((p) => p.reject(e));
    this.pending.clear();
    this.worker?.terminate();
    this.worker = null;
    this.ready = null;
    this.model = '';
    this.set({ state: 'error', error: e.message });
  }

  private spawn() {
    if (this.worker) return this.worker;
    const w = new Worker(new URL('./whisper.worker.ts', import.meta.url), { type: 'module' });
    w.onerror = (ev) => { ev.preventDefault(); this.fail(new Error('The speech engine failed to start')); };
    w.onmessageerror = () => this.fail(new Error('The speech engine sent a bad message'));
    w.onmessage = (e) => {
      const m = e.data;
      if (m.type === 'progress') {
        this.armStall();
        if (m.total) this.set({ loaded: m.loaded, total: m.total });
      } else if (m.type === 'result') { this.pending.get(m.id)?.resolve({ text: m.text, chunks: m.chunks }); this.pending.delete(m.id); }
      else if (m.type === 'error' && m.id != null) { this.pending.get(m.id)?.reject(new Error(m.message)); this.pending.delete(m.id); }
    };
    this.worker = w;
    return w;
  }

  isReady() { return this.status.state === 'ready'; }

  load(pick: Pick): Promise<void> {
    const id = MODELS[pick.size].id;
    if (this.ready && this.model === id) return this.ready;
    this.model = id;
    const w = this.spawn();
    this.set({ state: 'loading', loaded: 0, total: 0, error: '' });
    this.armStall();
    this.ready = new Promise<void>((resolve, reject) => {
      this.failLoad = reject;
      const on = (e: MessageEvent) => {
        if (e.data.type === 'ready' && e.data.model === id) {
          w.removeEventListener('message', on);
          clearTimeout(this.stallTimer);
          this.failLoad = null;
          this.set({ state: 'ready' });
          resolve();
        }
        if (e.data.type === 'error' && e.data.id == null) { w.removeEventListener('message', on); this.fail(new Error(e.data.message)); }
      };
      w.addEventListener('message', on);
      w.postMessage({ type: 'load', model: id, device: pick.device });
    });
    this.ready.catch(() => undefined);
    return this.ready;
  }

  async transcribe(audio: Float32Array, lang: Lang): Promise<Transcript> {
    if (!this.ready) throw new Error('Speech model not loaded');
    await this.ready;
    if (lang === 'zh') await loadTraditionalMap();
    const fix = (t: string) => (lang === 'pa' ? devanagariToGurmukhi(t) : lang === 'zh' ? toSimplified(t) : t);
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      this.pending.set(id, {
        resolve: (t) => resolve({ text: fix(t.text), chunks: t.chunks.map((c) => ({ ...c, text: fix(c.text) })) }),
        reject,
      });
      // transfer the buffer: no copy, and the page no longer holds the audio
      this.worker!.postMessage({ type: 'transcribe', id, audio, language: WHISPER_LANG[lang] }, [audio.buffer]);
    });
  }
}

export const whisper = new Whisper();
