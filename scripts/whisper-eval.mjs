// Dev tool: measure Whisper accuracy on FLEURS read speech, the way the app uses it.
// usage: node scripts/whisper-eval.mjs <fleurs dir with test.tsv and wav/> <lang: punjabi|chinese> <n>
import { pipeline } from '@huggingface/transformers';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { skeleton, devanagariToGurmukhi, loadTraditionalMap, toSimplified } from '../src/scoring/indic.ts';
await loadTraditionalMap();

const [dir, language = 'punjabi', n = '12'] = process.argv.slice(2);
const rows = fs.readFileSync(path.join(dir, 'test.tsv'), 'utf8').trim().split('\n').map((l) => l.split('\t'));
const wavs = new Set(fs.readdirSync(path.join(dir, 'wav'), { recursive: true }).map((f) => path.basename(String(f))));
const items = rows.filter((r) => wavs.has(r[1])).slice(0, +n);
const findWav = (name) => fs.readdirSync(path.join(dir, 'wav'), { recursive: true }).map(String).find((f) => f.endsWith(name));

function pcm(file) {
  const buf = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  return new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
}
const norm = (s) => s.normalize('NFC').replace(/[਼ੱ।,.?!"'’]/g, '').replace(/\s+/g, ' ').trim();
function lev(a, b) {
  const p = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = p[0]; p[0] = i;
    for (let j = 1; j <= b.length; j++) { const t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
  }
  return p[b.length];
}
// word recall with the app's fuzzy rule (similarity >= 0.78): a proxy for power-word detection
// word recall with the app's cross-script rule (consonant skeletons, similarity >= 0.75)
function recall(ref, hyp) {
  const hw = norm(hyp).split(' ').map(skeleton).filter(Boolean);
  const rw = norm(ref).split(' ').map(skeleton).filter((w) => w.length >= 3);
  const hit = rw.filter((w) => hw.some((h) => h === w || 1 - lev(w, h) / Math.max(w.length, h.length) >= 0.75));
  return rw.length ? hit.length / rw.length : 0;
}

const sizes = (process.env.SIZES ?? 'tiny,base,small').split(',');
const modes = language === 'punjabi' ? ['punjabi', 'hindi'] : [language];
for (const size of sizes) for (const mode of modes) {
  const t0 = Date.now();
  const asr = await pipeline('automatic-speech-recognition', `onnx-community/whisper-${size}`, { dtype: 'q8' });
  let cer = 0, rec = 0, secs = 0;
  for (const r of items) {
    const audio = pcm(path.join(dir, 'wav', findWav(r[1])));
    secs += audio.length / 16000;
    const out = await asr(audio, { language: mode, task: 'transcribe', chunk_length_s: 30 });
    const text = mode === 'hindi' ? devanagariToGurmukhi(out.text) : mode === 'chinese' ? toSimplified(out.text) : out.text;
    const ref = norm(r[2]), hyp = norm(text);
    cer += lev([...ref], [...hyp]) / [...ref].length;
    rec += recall(r[2], text);
  }
  const k = items.length;
  console.log(`${size.padEnd(6)} ${mode.padEnd(8)} CER ${(100 * cer / k).toFixed(1)}%  fuzzy word recall ${(100 * rec / k).toFixed(1)}%  (${k} clips, ${secs.toFixed(0)} s audio, ${((Date.now() - t0) / 1000).toFixed(0)} s incl. download)`);
  await asr.dispose();
}
