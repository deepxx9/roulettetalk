/**
 * Mutable animation state shared by GSAP timelines (writers) and the render loop (reader).
 * Kept outside React so 60 fps animation never triggers re-renders.
 */
export const rig = {
  lever: 0, // 0 = up, 1 = fully pulled
  leverHover: 0,
  squash: 0, // + squashes down, - stretches up
  wobble: 0, // radians around z
  tilt: 0, // radians around x (rocks toward camera)
  hop: 0, // vertical offset
  reelAngle: [0, 0, 0, 0],
  reelVel: [0, 0, 0, 0],
  reelMode: ['free', 'free', 'free', 'free'] as ('free' | 'tween')[],
  reelBounce: [0, 0, 0, 0], // per-reel vertical jolt when it lands
  marquee: 1, // brightness multiplier
  marqueeFlash: 0,
  bulbMode: 'idle' as 'idle' | 'spin' | 'tease' | 'win' | 'jackpot' | 'off' | 'sweep' | 'voice' | 'think',
  voice: 0, // 0..1 smoothed mic level while speaking (bulbMode 'voice')
  bulbSweep: 0, // 0..1, how far the intro's light-up sweep has run (bulbMode 'sweep')
  bulbSpeed: 1,
  camPush: 0, // 0..1 dolly toward the reels
  shake: 0,
  glassGlint: 0,
  plates: [0, 0, 0, 0], // 0 = blank, 1 = flipped to show result
};

export type Rig = typeof rig;

export const TAU = Math.PI * 2;

if (import.meta.env.DEV) (window as unknown as { __rig: Rig }).__rig = rig;

/** Angle at which reel face `face` sits on the payline (the strip scrolls; 12 faces per turn). */
export function faceAngle(face: number, faces = 12): number {
  return TAU * (1 - (face + 0.5) / faces);
}
