import type { ReelId } from '../game/reels';

/** Paints one reel symbol into a square cell. Coordinates are in a 100x100 unit box. */
export type SymbolPainter = (ctx: CanvasRenderingContext2D, value: string | number) => void;

export interface MaterialSpec {
  color: string;
  metalness: number;
  roughness: number;
  clearcoat?: number;
  emissive?: string;
  emissiveIntensity?: number;
}

export interface SoundLayer {
  /** File inside the theme's sound folder. */
  src: string;
  volume?: number;
  /** Random playback-rate range, applied per play, for natural variation. */
  rate?: [number, number];
  delay?: number;
}

export interface SoundEvent {
  bus: 'sfx' | 'music' | 'ambience' | 'ui';
  layers: SoundLayer[];
  loop?: boolean;
}

export type SoundId =
  | 'leverGrab' | 'leverRatchet' | 'leverRelease' | 'leverSpring' | 'leverReturn'
  | 'machineThump' | 'reelStart' | 'reelLoop' | 'reelStop0' | 'reelStop1' | 'reelStop2' | 'reelStop3'
  | 'teaseTick' | 'teaseNudge' | 'teaseMiss' | 'winSmall' | 'winBig' | 'jackpotFanfare'
  | 'chipStack' | 'chipClack' | 'coinSpill' | 'cardFlick' | 'cardShuffle' | 'ticketPrint'
  | 'uiClick' | 'uiToggle' | 'uiOpen' | 'uiClose' | 'countBeep' | 'countGo' | 'timeUp'
  | 'scoreTick' | 'scoreReveal' | 'ambienceRoom' | 'musicLounge';

export interface ThemePack {
  id: string;
  name: string;
  blurb: string;
  machine: {
    body: MaterialSpec;
    face: MaterialSpec;
    trim: MaterialSpec;
    marquee: MaterialSpec;
    leverBall: MaterialSpec;
    reelPaper: string;
    reelInk: string;
    bulbs: string[];
    /** Proportions so a theme can be chunkier or slimmer. */
    proportions: { width: number; height: number; depth: number; radius: number; marqueeHeight: number };
  };
  lettering: { display: string; body: string; marqueeText: string; marqueeInk: string; marqueeGlow: string };
  backdrop: { top: string; bottom: string; floorShadow: string; grain: number };
  symbols: Record<ReelId, SymbolPainter>;
  chips: { id: string; base: string; insert: string; ink: string }[];
  cards: { back: string; backTrim: string; face: string; red: string; black: string };
  particles: { confetti: string[]; sparkle: string };
  /** Lazily loaded so only the active theme's audio is downloaded. */
  sounds: () => Promise<{ base: string; events: Partial<Record<SoundId, SoundEvent>> }>;
  ui: { panel: string; panelInk: string; felt: string; accent: string; accentInk: string; danger: string };
  /**
   * CSS custom properties applied to the stage. They repaint the 2D machine and backdrop
   * (see the `--m-*` fallbacks in styles/machine2d.css). Leave a key out to keep the default.
   */
  skin: Partial<Record<SkinVar, string>>;
  /** Small swatch shown in the theme picker: [body, marquee, accent]. */
  swatch: [string, string, string];
}

export type SkinVar =
  | '--m-ink' | '--m-body' | '--m-body-shade' | '--m-marquee' | '--m-marquee-shade' | '--m-frame' | '--m-reel'
  | '--m-ball' | '--m-ball-shade' | '--m-hub' | '--m-hub-shade' | '--m-arm' | '--m-spot' | '--m-title'
  | '--m-bulb-off' | '--m-bulb-on' | '--m-bulb-glow' | '--m-plate-off' | '--m-plate-on' | '--m-glass-shade'
  | '--m-bg' | '--m-bg-dot' | '--m-payline';
