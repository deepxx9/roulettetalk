/*
 * Whisper rarely writes Punjabi in Gurmukhi: with language=punjabi it romanises
 * ("kamzor sarkar"), with language=hindi it writes Devanagari. These helpers let us
 * (1) show a Gurmukhi transcript and (2) compare words across scripts by sound.
 */

const DEVA_START = 0x0900, DEVA_END = 0x097f;
// Devanagari letters with no Gurmukhi twin at +0x100
const DEVA_FIX: Record<string, string> = {
  'ष': 'ਸ਼', 'ऋ': 'ਰਿ', 'ृ': 'ਿਰ', 'ॅ': 'ੈ', 'ॉ': 'ੌ', 'ऍ': 'ਐ', 'ऑ': 'ਔ', 'ॠ': 'ਰੀ',
  'ङ': 'ਙ', 'ञ': 'ਞ', 'ः': '', 'ऽ': '', '।': '।', '॥': '॥', 'ॐ': 'ੴ', 'ळ': 'ਲ਼', 'ँ': 'ਂ',
};

function assignedGurmukhi(cp: number): boolean {
  // Gurmukhi block has gaps; these ranges are the assigned ones we need
  return (cp >= 0x0a01 && cp <= 0x0a03) || (cp >= 0x0a05 && cp <= 0x0a0a) || cp === 0x0a0f || cp === 0x0a10 ||
    (cp >= 0x0a13 && cp <= 0x0a28) || (cp >= 0x0a2a && cp <= 0x0a30) || cp === 0x0a32 || cp === 0x0a33 ||
    cp === 0x0a35 || cp === 0x0a36 || cp === 0x0a38 || cp === 0x0a39 || cp === 0x0a3c || (cp >= 0x0a3e && cp <= 0x0a42) ||
    cp === 0x0a47 || cp === 0x0a48 || (cp >= 0x0a4b && cp <= 0x0a4d) || (cp >= 0x0a59 && cp <= 0x0a5c) || cp === 0x0a5e ||
    (cp >= 0x0a66 && cp <= 0x0a74);
}

export function devanagariToGurmukhi(s: string): string {
  let out = '';
  for (const ch of s) {
    const cp = ch.codePointAt(0)!;
    if (cp < DEVA_START || cp > DEVA_END) { out += ch; continue; }
    if (DEVA_FIX[ch] !== undefined) { out += DEVA_FIX[ch]; continue; }
    const g = cp + 0x100;
    out += assignedGurmukhi(g) ? String.fromCodePoint(g) : ch;
  }
  return out;
}

// Rough Latin for Gurmukhi and Devanagari consonants and vowels, tuned for comparison, not display.
const LATIN: Record<string, string> = {};
const add = (chars: string, latin: string[]) => [...chars].forEach((c, i) => { LATIN[c] = latin[i]; });
add('ਕਖਗਘਙਚਛਜਝਞਟਠਡਢਣਤਥਦਧਨਪਫਬਭਮਯਰਲਵਸਹ', ['k', 'kh', 'g', 'gh', 'n', 'ch', 'chh', 'j', 'jh', 'n', 't', 'th', 'd', 'dh', 'n', 't', 'th', 'd', 'dh', 'n', 'p', 'ph', 'b', 'bh', 'm', 'y', 'r', 'l', 'v', 's', 'h']);
add('कखगघङचछजझञटठडढणतथदधनपफबभमयरलवसहशष', ['k', 'kh', 'g', 'gh', 'n', 'ch', 'chh', 'j', 'jh', 'n', 't', 'th', 'd', 'dh', 'n', 't', 'th', 'd', 'dh', 'n', 'p', 'ph', 'b', 'bh', 'm', 'y', 'r', 'l', 'v', 's', 'h', 'sh', 'sh']);
add('ੜ', ['r']);
add('ਅਆਇਈਉਊਏਐਓਔ', ['a', 'a', 'i', 'i', 'u', 'u', 'e', 'ai', 'o', 'au']);
add('अआइईउऊएऐओऔ', ['a', 'a', 'i', 'i', 'u', 'u', 'e', 'ai', 'o', 'au']);
add('ਾਿੀੁੂੇੈੋੌ', ['a', 'i', 'i', 'u', 'u', 'e', 'ai', 'o', 'au']);
add('ािीुूेैोौ', ['a', 'i', 'i', 'u', 'u', 'e', 'ai', 'o', 'au']);
add('ੰਂँं', ['n', 'n', 'n', 'n']);
add('਼ੱ੍्ੑ़', ['', '', '', '', '', '']);

export function hasIndic(s: string): boolean {
  return /[ऀ-ॿ਀-੿]/.test(s);
}

export function indicToLatin(s: string): string {
  // nukta letters (ਸ਼ ਜ਼ ਫ਼ …) are decomposed by NFC/NFD, so handle the pairs first
  const t = s.normalize('NFD')
    .replace(/\u0A38\u0A3C/g, 'sh').replace(/\u0A1C\u0A3C/g, 'z').replace(/\u0A2B\u0A3C/g, 'f')
    .replace(/\u0A16\u0A3C/g, 'kh').replace(/\u0A17\u0A3C/g, 'g').replace(/\u0A32\u0A3C/g, 'l')
    .replace(/\u091C\u093C/g, 'z').replace(/\u092B\u093C/g, 'f').replace(/\u0921\u093C/g, 'r').replace(/\u0922\u093C/g, 'r');
  let out = '';
  for (const ch of t) out += LATIN[ch] ?? ch;
  return out;
}

/**
 * A consonant skeleton that survives spelling variation across scripts:
 * ਕਮਜ਼ੋਰ, कमजोर, "kamzor" and "kamjor" all become "kmjr".
 */
export function skeleton(word: string): string {
  let s = indicToLatin(word)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z]/g, '');
  if (!s) return '';
  s = s
    .replace(/ph/g, 'f')
    .replace(/sh/g, 's')
    .replace(/ch/g, 'c')
    .replace(/([kgjtdpbcr])h/g, '$1')
    .replace(/w/g, 'v')
    .replace(/z/g, 'j')
    .replace(/q/g, 'k')
    .replace(/x/g, 'ks')
    .replace(/y/g, 'i');
  const first = s[0];
  const body = s.slice(1).replace(/[aeiou]/g, '');
  return (first + body).replace(/(.)\1+/g, '$1');
}

/* ---------------- Chinese: fold Traditional to Simplified ---------------- */
let ts: Map<string, string> | null = null;

export async function loadTraditionalMap(): Promise<void> {
  if (ts) return;
  const data = (await import('./tsChars.ts')).default;
  const chars = [...data];
  ts = new Map();
  for (let i = 0; i + 1 < chars.length; i += 2) ts.set(chars[i], chars[i + 1]);
}

export function toSimplified(s: string): string {
  if (!ts) return s;
  let out = '';
  for (const ch of s) out += ts.get(ch) ?? ch;
  return out;
}
