import type { ReactNode } from 'react';
import type { Glyph } from './logic';

const INK = 'var(--ink, #1b0b33)';
const W = { fill: '#fff', stroke: INK, strokeWidth: 2.2, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

/** Hand-drawn glyphs on a 40x40 grid, centred on (20, 20). */
const GLYPHS: Record<Glyph, ReactNode> = {
  lever: (<g {...W}><circle cx="15" cy="27" r="5" /><path d="M15 27 L26 11" fill="none" strokeWidth="4" stroke={INK} /><path d="M15 27 L26 11" fill="none" strokeWidth="1.8" stroke="#fff" /><circle cx="27" cy="10" r="5" /></g>),
  stack: (<g {...W}><ellipse cx="20" cy="28" rx="11" ry="4.5" /><ellipse cx="20" cy="22" rx="11" ry="4.5" /><ellipse cx="20" cy="16" rx="11" ry="4.5" /></g>),
  mic: (<g {...W}><rect x="14" y="7" width="12" height="18" rx="6" /><path d="M10 20 a10 10 0 0 0 20 0" fill="none" /><path d="M20 30 V34 M14 34 H26" fill="none" /><path d="M15.5 13 H24.5 M15.5 17 H24.5" fill="none" strokeWidth="1.4" /></g>),
  seven: (<text x="20" y="31" textAnchor="middle" fontFamily='"Bagel Fat One", sans-serif' fontSize="28" fill="#fff" stroke={INK} strokeWidth="2.4" paintOrder="stroke">7</text>),
  star: (<path {...W} d="M20 6 L24 15.5 L34 16.5 L26.5 23 L28.8 33 L20 27.8 L11.2 33 L13.5 23 L6 16.5 L16 15.5 Z" />),
  dice: (<g {...W}><rect x="8" y="8" width="24" height="24" rx="6" /><g fill={INK} stroke="none"><circle cx="14" cy="14" r="2.4" /><circle cx="20" cy="20" r="2.4" /><circle cx="26" cy="26" r="2.4" /></g></g>),
  skull: (<g {...W}><path d="M20 7 C11 7 8 13 8 19 C8 23 10 25 13 26 V31 H27 V26 C30 25 32 23 32 19 C32 13 29 7 20 7 Z" /><g fill={INK} stroke="none"><circle cx="15" cy="19" r="3" /><circle cx="25" cy="19" r="3" /><rect x="17.5" y="26" width="1.6" height="5" /><rect x="21" y="26" width="1.6" height="5" /></g></g>),
  flame: (<g {...W}><path d="M20 5 C22 12 30 14 30 23 C30 29 25.5 34 20 34 C14.5 34 10 29 10 23 C10 18 13 15 15 12 C15.5 16 17 18 19 18 C18 13 18 9 20 5 Z" /><path d="M20 22 C22 25 25 26 24 29.5 C23.4 31.5 21.8 32.4 20 32.4 C18 32.4 16.2 31 16.2 28.8 C16.2 26 18.5 25 20 22 Z" fill="#ffd23f" strokeWidth="1.6" /></g>),
  globe: (<g {...W}><circle cx="20" cy="20" r="13" /><g fill="none" strokeWidth="1.6"><ellipse cx="20" cy="20" rx="6" ry="13" /><path d="M7 20 H33 M9 13 H31 M9 27 H31" /></g></g>),
  clock: (<g {...W}><circle cx="20" cy="21" r="13" /><path d="M20 13 V21 L26 25" fill="none" strokeWidth="2.6" /><path d="M16 5 H24" fill="none" strokeWidth="3" /></g>),
  lips: (<g {...W}><path d="M6 20 C10 12 16 13 20 15.5 C24 13 30 12 34 20 C30 28 24 30 20 30 C16 30 10 28 6 20 Z" /><path d="M8 20 H32" fill="none" strokeWidth="1.6" /><path d="M11 18.5 V21.5 M14 18.5 V21.5 M17 18.5 V21.5 M20 18.5 V21.5 M23 18.5 V21.5 M26 18.5 V21.5 M29 18.5 V21.5" fill="none" strokeWidth="1.2" /></g>),
  bolt: (<path {...W} d="M23 5 L10 23 H19 L16 35 L30 16 H21 Z" />),
  crown: (<g {...W}><path d="M7 28 L9 12 L15 19 L20 9 L25 19 L31 12 L33 28 Z" /><path d="M7 31 H33" fill="none" strokeWidth="3" /></g>),
  book: (<g {...W}><path d="M20 11 C16 8 11 8 7 9 V30 C11 29 16 29 20 32 Z" /><path d="M20 11 C24 8 29 8 33 9 V30 C29 29 24 29 20 32 Z" /><path d="M10 14 H17 M10 18 H17 M23 14 H30 M23 18 H30" fill="none" strokeWidth="1.3" /></g>),
};

/** Scalloped medallion with a ribbon tail. Locked badges render as a flat silhouette. */
export function Badge({ glyph, color, size = 64, locked = false }: { glyph: Glyph; color: string; size?: number; locked?: boolean }) {
  const n = 16;
  const scallop = Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 17.2 : 19;
    return `${(20 + Math.cos(a) * r).toFixed(2)},${(20 + Math.sin(a) * r).toFixed(2)}`;
  }).join(' ');
  const c = locked ? '#5b5470' : color;
  return (
    <svg width={size} height={size * 1.2} viewBox="-2 -2 44 52" aria-hidden className={`badge ${locked ? 'is-locked' : ''}`}>
      {/* ribbon tails */}
      <path d="M11 30 L7 47 L13 44 L16 49 L19 33 Z" fill={locked ? '#433d55' : '#ff4f6d'} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M29 30 L33 47 L27 44 L24 49 L21 33 Z" fill={locked ? '#433d55' : '#23c9b6'} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <polygon points={scallop} fill={c} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="20" cy="20" r="13.5" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.4" strokeDasharray="2 2.4" />
      <g transform="translate(20 20) scale(0.62) translate(-20 -20)" opacity={locked ? 0.35 : 1}>{GLYPHS[glyph]}</g>
      {!locked && <ellipse cx="13" cy="10" rx="4" ry="2" fill="#fff" opacity="0.6" transform="rotate(-30 13 10)" />}
    </svg>
  );
}
