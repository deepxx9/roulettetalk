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
  if (lang === 'pa' && (webgpu || mem >= 6)) return { size: 'small', device, reason: 'Punjabi needs the larger model' };
  if (mem >= 4 && cores >= 4) return { size: 'base', device, reason: 'Mid-range device' };
  return { size: 'tiny', device, reason: 'Keeps low-memory devices responsive' };
}

export interface Transcript { text: string; chunks: { text: string; timestamp: [number, number | null] }[] }

class Whisper {
  private worker: Worker | null = null;
  private ready: Promise<void> | null = null;
  private model = '';
  private seq = 0;
  private pending = new Map<number, { resolve: (t: Transcript) => void; reject: (e: Error) => void }>();
  onProgress: ((loaded: number, total: number) => void) | null = null;

  private spawn() {
    if (this.worker) return this.worker;
    this.worker = new Worker(new URL('./whisper.worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (e) => {
      const m = e.data;
      if (m.type === 'progress') this.onProgress?.(m.loaded, m.total);
      else if (m.type === 'result') { this.pending.get(m.id)?.resolve({ text: m.text, chunks: m.chunks }); this.pending.delete(m.id); }
      else if (m.type === 'error' && m.id != null) { this.pending.get(m.id)?.reject(new Error(m.message)); this.pending.delete(m.id); }
    };
    return this.worker;
  }

  load(pick: Pick): Promise<void> {
    const id = MODELS[pick.size].id;
    if (this.ready && this.model === id) return this.ready;
    this.model = id;
    const w = this.spawn();
    this.ready = new Promise<void>((resolve, reject) => {
      const on = (e: MessageEvent) => {
        if (e.data.type === 'ready' && e.data.model === id) { w.removeEventListener('message', on); resolve(); }
        if (e.data.type === 'error' && e.data.id == null) { w.removeEventListener('message', on); this.ready = null; reject(new Error(e.data.message)); }
      };
      w.addEventListener('message', on);
      w.postMessage({ type: 'load', model: id, device: pick.device });
    });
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
