import { Howl, Howler } from 'howler';
import type { SoundEvent, SoundId, ThemePack } from '../themes/types';
import type { PlayOpts } from './sfx';
import { engine } from './engine';
import { useSettings } from '../state/settings';

// LAME adds ~25 ms of priming silence at the start of every mp3; skip it so loops are seamless.
const MP3_PAD = 26;

interface Loaded { ev: SoundEvent; howls: Howl[] }

export async function loadThemeSounds(theme: ThemePack) {
  const pack = await theme.sounds();
  const manifest: Record<string, number> = await fetch(pack.base + 'manifest.json').then((r) => r.json()).catch(() => ({}));
  const loaded = new Map<SoundId, Loaded>();
  const loops = new Map<SoundId, number[]>();

  for (const [id, ev] of Object.entries(pack.events) as [SoundId, SoundEvent][]) {
    const howls = ev.layers.map((layer) => {
      const dur = (manifest[layer.src] ?? 1) * 1000;
      return new Howl({
        src: [pack.base + layer.src + '.mp3'],
        preload: ev.bus !== 'music' || !ev.loop,
        loop: !!ev.loop,
        sprite: ev.loop ? { main: [MP3_PAD, Math.max(50, dur - MP3_PAD * 2), true] } : undefined,
        volume: layer.volume ?? 1,
      });
    });
    loaded.set(id, { ev, howls });
  }

  const busVolume = (bus: SoundEvent['bus']) => {
    const s = useSettings.getState();
    if (s.muted) return 0;
    return bus === 'music' ? s.musicVolume : bus === 'ambience' ? s.ambienceVolume : s.sfxVolume;
  };

  const impl = {
    play(id: SoundId, o: PlayOpts) {
      const l = loaded.get(id);
      if (!l) return;
      const bv = busVolume(l.ev.bus);
      if (bv <= 0 && !l.ev.loop) return;
      if (l.ev.loop && loops.has(id)) return;
      const ids: number[] = [];
      l.ev.layers.forEach((layer, i) => {
        const h = l.howls[i];
        if (h.state() === 'unloaded') h.load();
        const pid = l.ev.loop ? h.play('main') : h.play();
        const [lo, hi] = layer.rate ?? [1, 1];
        h.rate((o.rate ?? 1) * (lo + Math.random() * (hi - lo)), pid);
        h.volume((layer.volume ?? 1) * (o.volume ?? 1) * bv, pid);
        if (o.pan) h.stereo(o.pan, pid);
        ids.push(pid);
      });
      if (l.ev.loop) loops.set(id, ids);
    },
    stop(id: SoundId) {
      const l = loaded.get(id);
      const ids = loops.get(id);
      if (!l || !ids) return;
      l.howls.forEach((h, i) => {
        const pid = ids[i];
        h.fade(h.volume(pid) as number, 0, 180, pid);
        setTimeout(() => h.stop(pid), 200);
      });
      loops.delete(id);
    },
    /** Re-apply bus volumes to running loops after a settings change. */
    refresh() {
      loops.forEach((ids, id) => {
        const l = loaded.get(id)!;
        l.howls.forEach((h, i) => h.volume((l.ev.layers[i].volume ?? 1) * busVolume(l.ev.bus), ids[i]));
      });
    },
    /** Loops currently running, so a theme swap can carry them over (e.g. a spin in progress). */
    activeLoops(): SoundId[] {
      return [...loops.keys()];
    },
    /** Fade everything out, then free it. Used when another theme's pack takes over. */
    retire(ms = 350) {
      loaded.forEach((l) => l.howls.forEach((h) => { if (h.playing()) h.fade(h.volume() as number, 0, ms); }));
      loops.clear();
      setTimeout(() => loaded.forEach((l) => l.howls.forEach((h) => h.unload())), ms + 50);
    },
  };
  return impl;
}

let current: Awaited<ReturnType<typeof loadThemeSounds>> | null = null;
let unsubscribe: (() => void) | null = null;
let loadId = 0;

/** True once a pack has loaded after a user gesture; later theme changes swap packs straight away. */
export let audioStarted = false;

let markReady: () => void = () => undefined;
const ready = new Promise<void>((r) => { markReady = r; });
/** Resolves when the first sound pack is playable, or after `maxMs`, whichever is first. */
export function whenAudioReady(maxMs = 900): Promise<void> {
  return Promise.race([ready, new Promise<void>((r) => setTimeout(r, maxMs))]);
}

/** Called after the first user gesture (browsers block audio before that) and on theme change. */
export async function startAudio(theme: ThemePack) {
  const id = ++loadId;
  const next = await loadThemeSounds(theme);
  // a newer theme switch finished first: drop this pack
  if (id !== loadId) { next.retire(0); return; }
  audioStarted = true;
  // carry over loops like the reel spin, so switching theme mid-spin doesn't go silent
  const carry = (current?.activeLoops() ?? []).filter((l) => l !== 'ambienceRoom' && l !== 'musicLounge');
  current?.retire();
  current = next;
  engine.impl = current;
  Howler.autoUnlock = true;
  current.play('ambienceRoom', {});
  current.play('musicLounge', {});
  carry.forEach((l) => current?.play(l, {}));
  markReady();
  unsubscribe?.();
  unsubscribe = useSettings.subscribe(() => {
    current?.refresh();
    engine.hapticsOn = useSettings.getState().haptics;
  });
  engine.hapticsOn = useSettings.getState().haptics;
}
