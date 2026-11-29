import type { SoundEvent, SoundId } from '../types';

const one = (src: string, bus: SoundEvent['bus'] = 'sfx', rate: [number, number] = [0.96, 1.04], volume = 1): SoundEvent => ({
  bus,
  layers: [{ src, rate, volume }],
});

/** Chrome Classic sound map. Files are built by scripts/build_sounds.py. */
const events: Partial<Record<SoundId, SoundEvent>> = {
  leverGrab: one('lever-grab', 'sfx', [0.95, 1.05], 0.8),
  leverRatchet: one('lever-ratchet', 'sfx', [0.97, 1.03], 0.7),
  leverRelease: one('lever-release'),
  leverSpring: one('lever-spring', 'sfx', [0.95, 1.08], 0.75),
  leverReturn: one('lever-return'),
  machineThump: one('machine-thump', 'sfx', [0.92, 1.02], 0.9),
  reelStart: one('reel-start', 'sfx', [0.98, 1.02], 0.8),
  reelLoop: { bus: 'sfx', loop: true, layers: [{ src: 'reel-loop', volume: 0.45 }] },
  reelStop0: one('reel-stop-0', 'sfx', [0.98, 1.02]),
  reelStop1: one('reel-stop-1', 'sfx', [0.98, 1.02]),
  reelStop2: one('reel-stop-2', 'sfx', [0.98, 1.02]),
  reelStop3: one('reel-stop-3', 'sfx', [0.98, 1.02]),
  teaseTick: one('tease-tick', 'sfx', [0.9, 1.1], 0.8),
  teaseNudge: one('tease-nudge'),
  teaseMiss: one('tease-miss'),
  winSmall: one('win-small', 'music', [1, 1]),
  winBig: one('win-big', 'music', [1, 1]),
  jackpotFanfare: one('jackpot-fanfare', 'music', [1, 1]),
  chipStack: one('chip-stack', 'sfx', [0.9, 1.1]),
  chipClack: one('chip-clack', 'sfx', [0.85, 1.15], 0.8),
  coinSpill: one('coin-spill', 'sfx', [0.97, 1.03]),
  cardFlick: one('card-flick', 'sfx', [0.9, 1.15], 0.7),
  cardShuffle: one('card-shuffle'),
  ticketPrint: one('ticket-print', 'sfx', [0.98, 1.02], 0.8),
  uiClick: one('ui-click', 'ui', [0.95, 1.05], 0.7),
  uiToggle: one('ui-toggle', 'ui', [0.95, 1.05], 0.7),
  uiOpen: one('ui-open', 'ui', [1, 1], 0.7),
  uiClose: one('ui-close', 'ui', [1, 1], 0.7),
  countBeep: one('count-beep', 'sfx', [1, 1]),
  countGo: one('count-go', 'sfx', [1, 1]),
  timeUp: one('time-up', 'sfx', [1, 1]),
  scoreTick: one('score-tick', 'sfx', [0.95, 1.1], 0.6),
  scoreReveal: one('score-reveal', 'music', [1, 1]),
  ambienceRoom: { bus: 'ambience', loop: true, layers: [{ src: 'ambience-room', volume: 1 }] },
  musicLounge: { bus: 'music', loop: true, layers: [{ src: 'music-lounge', volume: 0.55 }] },
};

export default { base: `${import.meta.env.BASE_URL}themes/chrome-classic/sfx/`, events };
