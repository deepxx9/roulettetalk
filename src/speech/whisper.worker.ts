/// <reference lib="webworker" />
/**
 * Whisper speech-to-text, entirely on device (Transformers.js + ONNX Runtime Web).
 * Audio is posted in from the page and never leaves this worker. Model weights are
 * fetched once from the Hugging Face hub and kept in the browser's Cache Storage.
 */
import { pipeline, env, type AutomaticSpeechRecognitionPipeline } from '@huggingface/transformers';

// Serve the ONNX runtime from our own origin instead of the library's default CDN (jsDelivr):
// no third-party code at runtime, and it works offline once cached.
import asyncifyMjs from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs?url';
import asyncifyWasm from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url';
import plainMjs from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url';
import plainWasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';

env.allowLocalModels = false;
env.useBrowserCache = true;
{
  // older Safari without WebGPU can't run the asyncify build (mirrors Transformers.js's own rule)
  const ua = navigator.userAgent;
  const m = /Version\/(\d+).*Safari/.exec(ua);
  const oldSafari = !!m && !/Chrome|Chromium|Edg/.test(ua) && Number(m[1]) < 26 && !('gpu' in navigator);
  const onnx = env.backends.onnx as { wasm?: { wasmPaths?: unknown } };
  if (onnx.wasm) onnx.wasm.wasmPaths = oldSafari ? { mjs: plainMjs, wasm: plainWasm } : { mjs: asyncifyMjs, wasm: asyncifyWasm };
}

type Msg =
  | { type: 'load'; model: string; device: 'webgpu' | 'wasm' }
  | { type: 'transcribe'; id: number; audio: Float32Array; language: string };

let asr: AutomaticSpeechRecognitionPipeline | null = null;
let loaded = '';

async function load(model: string, device: 'webgpu' | 'wasm') {
  if (asr && loaded === model) return;
  const files = new Map<string, { loaded: number; total: number }>();
  asr = (await pipeline('automatic-speech-recognition', model, {
    device,
    dtype: device === 'webgpu' ? { encoder_model: 'fp32', decoder_model_merged: 'q4' } : 'q8',
    progress_callback: (p: { status: string; file?: string; loaded?: number; total?: number }) => {
      if (p.status === 'progress' && p.file) {
        files.set(p.file, { loaded: p.loaded ?? 0, total: p.total ?? 0 });
        let l = 0, t = 0;
        files.forEach((f) => { l += f.loaded; t += f.total; });
        postMessage({ type: 'progress', loaded: l, total: t });
      }
    },
  })) as AutomaticSpeechRecognitionPipeline;
  loaded = model;
}

self.onmessage = async (e: MessageEvent<Msg>) => {
  const m = e.data;
  try {
    if (m.type === 'load') {
      await load(m.model, m.device);
      postMessage({ type: 'ready', model: m.model });
    } else if (m.type === 'transcribe') {
      if (!asr) throw new Error('Model not loaded');
      const out = await asr(m.audio, {
        language: m.language,
        task: 'transcribe',
        chunk_length_s: 30,
        stride_length_s: 5,
        return_timestamps: true,
      });
      const r = Array.isArray(out) ? out[0] : out;
      postMessage({ type: 'result', id: m.id, text: r.text, chunks: (r as { chunks?: unknown[] }).chunks ?? [] });
    }
  } catch (err) {
    postMessage({ type: 'error', id: (m as { id?: number }).id, message: String((err as Error)?.message ?? err) });
  }
};
