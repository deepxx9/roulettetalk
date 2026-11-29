import type { Pause } from '../scoring/score';

const SR = 16000;
const FRAME = 480; // 30 ms at 16 kHz

const WORKLET = `
class Tap extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) this.port.postMessage(ch.slice(0));
    return true;
  }
}
registerProcessor('rt-tap', Tap);
`;

export interface Recording { audio: Float32Array; seconds: number; pauses: Pause[] }

/**
 * Records mono 16 kHz PCM for Whisper and tracks voice activity for pause detection.
 * Nothing is uploaded; the buffer stays in memory until it is handed to the worker.
 */
export class Recorder {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private node: AudioWorkletNode | null = null;
  private chunks: Float32Array[] = [];
  private frameRms: number[] = [];
  private carry = new Float32Array(0);
  analyser: AnalyserNode | null = null;

  static async devices(): Promise<MediaDeviceInfo[]> {
    try {
      return (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput');
    } catch { return []; }
  }

  async start(deviceId?: string) {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { deviceId: deviceId ? { exact: deviceId } : undefined, echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    });
    this.ctx = new AudioContext({ sampleRate: SR });
    const url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
    await this.ctx.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    const src = this.ctx.createMediaStreamSource(this.stream);
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 512;
    this.node = new AudioWorkletNode(this.ctx, 'rt-tap');
    this.node.port.onmessage = (e) => this.push(e.data as Float32Array);
    src.connect(this.analyser);
    src.connect(this.node);
    // keep the graph pulling without sending the mic to the speakers
    const mute = this.ctx.createGain();
    mute.gain.value = 0;
    this.node.connect(mute).connect(this.ctx.destination);
  }

  private push(block: Float32Array) {
    this.chunks.push(block);
    const buf = new Float32Array(this.carry.length + block.length);
    buf.set(this.carry);
    buf.set(block, this.carry.length);
    let i = 0;
    for (; i + FRAME <= buf.length; i += FRAME) {
      let s = 0;
      for (let k = i; k < i + FRAME; k++) s += buf[k] * buf[k];
      this.frameRms.push(Math.sqrt(s / FRAME));
    }
    this.carry = buf.slice(i);
  }

  /** Current input level 0..1 for the meter. */
  level(): number {
    if (!this.analyser) return 0;
    const d = new Float32Array(this.analyser.fftSize);
    this.analyser.getFloatTimeDomainData(d);
    let s = 0;
    for (const v of d) s += v * v;
    return Math.min(1, Math.sqrt(s / d.length) * 6);
  }

  async stop(): Promise<Recording> {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.node?.disconnect();
    await this.ctx?.close().catch(() => undefined);
    const total = this.chunks.reduce((a, c) => a + c.length, 0);
    const audio = new Float32Array(total);
    let o = 0;
    for (const c of this.chunks) { audio.set(c, o); o += c.length; }
    this.chunks = [];
    const pauses = detectPauses(this.frameRms, FRAME / SR);
    this.frameRms = [];
    return { audio, seconds: total / SR, pauses };
  }

  cancel() {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.ctx?.close().catch(() => undefined);
    this.chunks = [];
    this.frameRms = [];
  }
}

/** Silences of 1 s or more between the first and last speech, using an adaptive noise floor. */
export function detectPauses(rms: number[], frameSec: number): Pause[] {
  if (!rms.length) return [];
  const sorted = [...rms].sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.15)] ?? 0;
  const peak = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
  const thr = Math.max(0.008, floor + (peak - floor) * 0.18);
  const speech = rms.map((r) => r > thr);
  const first = speech.indexOf(true);
  const last = speech.lastIndexOf(true);
  if (first < 0) return [];
  const out: Pause[] = [];
  let runStart = -1;
  for (let i = first; i <= last; i++) {
    if (!speech[i]) {
      if (runStart < 0) runStart = i;
    } else if (runStart >= 0) {
      const len = (i - runStart) * frameSec;
      if (len >= 1) out.push({ at: runStart * frameSec, length: Math.round(len * 10) / 10 });
      runStart = -1;
    }
  }
  return out;
}
