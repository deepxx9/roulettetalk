import type { ThemePack } from '../types';
import { chromeClassicSymbols } from './symbols';

export const chromeClassic: ThemePack = {
  id: 'chrome-classic',
  name: 'Cherry Pop',
  blurb: 'The original: cherry-red enamel, a sunny marquee and a teal ball lever.',
  machine: {
    body: { color: '#d9dcdf', metalness: 1, roughness: 0.16 },
    face: { color: '#0d0b0a', metalness: 0.1, roughness: 0.32, clearcoat: 1 },
    trim: { color: '#f1f3f4', metalness: 1, roughness: 0.08 },
    marquee: { color: '#ffb47a', metalness: 0, roughness: 0.4, emissive: '#ff9a52', emissiveIntensity: 1.25 },
    leverBall: { color: '#0b0a0a', metalness: 0.05, roughness: 0.18, clearcoat: 1 },
    reelPaper: '#fff4dc',
    reelInk: '#1b0b33',
    bulbs: ['#ffd27a', '#ff9b4a'],
    proportions: { width: 2.3, height: 2.3, depth: 1.5, radius: 0.5, marqueeHeight: 0.72 },
  },
  lettering: {
    display: '"Bagel Fat One", "Nunito Variable", sans-serif',
    body: '"Nunito Variable", system-ui, sans-serif',
    marqueeText: 'RouletteTalk',
    marqueeInk: '#4a1d0a',
    marqueeGlow: '#ffe2b8',
  },
  backdrop: { top: '#a39589', bottom: '#6f645c', floorShadow: 'rgba(40,28,20,0.55)', grain: 0.06 },
  symbols: chromeClassicSymbols,
  chips: [
    { id: 'red', base: '#c81f2c', insert: '#f7f1e6', ink: '#7a0d16' },
    { id: 'teal', base: '#11807f', insert: '#f7f1e6', ink: '#06403f' },
    { id: 'white', base: '#f3ede2', insert: '#c81f2c', ink: '#5e5148' },
  ],
  cards: { back: '#b51d29', backTrim: '#f3ede2', face: '#fbf6ec', red: '#c81f2c', black: '#1b1512' },
  particles: { confetti: ['#ffd23f', '#ff4f6d', '#23c9b6', '#fff4dc', '#b388ff'], sparkle: '#fff2c9' },
  sounds: () => import('./sounds').then((m) => m.default),
  ui: { panel: '#16120f', panelInk: '#f3e9d8', felt: '#0f4f4c', accent: '#ffb47a', accentInk: '#3a1606', danger: '#e0473f' },
  // the stylesheet defaults are this theme, so the skin stays empty
  skin: {},
  swatch: ['#ff4f6d', '#ffd23f', '#23c9b6'],
};
