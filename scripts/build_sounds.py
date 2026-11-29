#!/usr/bin/env python3
"""
Builds the Chrome Classic sound pack from CC0 recordings in assets-src/sounds.

Every output is layered and processed (pitch, EQ, saturation, room, envelopes),
so none of them is a straight copy of a source file. Requires ffmpeg.

    python3 scripts/build_sounds.py
"""
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets-src', 'sounds')
OUT = os.path.join(ROOT, 'public', 'themes', 'chrome-classic', 'sfx')
SR = 44100

# A small "room": two early reflections plus a longer tail, used to glue layers together.
ROOM = 'aecho=0.8:0.55:23|41:0.32|0.21'
HALL = 'aecho=0.85:0.6:60|113|170:0.35|0.24|0.14'


def L(path, at=0, gain=0, rate=1.0, fx=''):
    """One layer: source file, start offset (ms), gain (dB), tape-style rate, extra filters."""
    return dict(path=path, at=at, gain=gain, rate=rate, fx=fx)


# id -> (layers, master filters, stereo?, loop?)
RECIPES = {
    # --- lever ---
    'lever-grab': ([L('mech/lightclunk1.wav', 0, -2, 0.82, 'lowpass=f=3800'),
                    L('casino/chips-handle-1.ogg', 15, -14, 1.2, 'highpass=f=1500')], ROOM, False),
    'lever-ratchet': ([L('clock/singlewind1.wav', 0, 0, 1.15, 'highpass=f=500'),
                       L('tick/tick1.wav', 0, -9, 1.6, 'highpass=f=2000,atrim=0:0.08')], 'afade=t=out:st=0.09:d=0.05', False),
    'lever-release': ([L('mech/mechanical1.wav', 0, 0, 0.9),
                       L('mech/clank1.ogg', 30, -4, 0.7, 'lowpass=f=2500'),
                       L('metal/thud2.wav', 40, -3, 0.85)], ROOM, False),
    'lever-spring': ([L('metal/bong1.wav', 0, -4, 2.4, 'vibrato=f=11:d=0.6,highpass=f=300,atrim=0:0.85'),
                      L('mech/squeakyclick2.wav', 0, -10, 1.3)], 'afade=t=out:st=0.4:d=0.5,' + ROOM, False),
    'lever-return': ([L('mech/lightclunk2.wav', 0, 0, 0.9),
                      L('metal/clink2.wav', 25, -12, 0.8)], ROOM, False),
    'machine-thump': ([L('metal/thud3.wav', 0, 0, 0.6, 'lowpass=f=900'),
                       L('metal/thud2.wav', 8, -5, 0.5, 'lowpass=f=600'),
                       L('casino/chips-collide-1.ogg', 30, -16, 0.9)], 'bass=g=6:f=90,' + ROOM, False),
    # --- reels ---
    'reel-start': ([L('mech/mechanical2.wav', 0, 0, 1.0),
                    L('mech/rattle1.wav', 60, -6, 1.3, 'highpass=f=400')], ROOM, False),
    'reel-loop': ([L('clock/tickloop-amp.wav', 0, 0, 2.6, 'highpass=f=350'),
                   L('clock/tickloop-amp.wav', 0, -8, 1.9, 'highpass=f=700,adelay=97'),
                   L('mech/rattle1.wav', 0, -10, 1.7, 'bandpass=f=1800:w=1200')],
                  'atrim=0:0.46,afade=t=in:d=0.004,afade=t=out:st=0.45:d=0.01', False),
    'reel-stop-0': ([L('mech/clank1.ogg', 0, 0, 1.0, 'atrim=0:0.4'), L('casino/chip-lay-1.ogg', 5, -6, 0.75)], ROOM, False),
    'reel-stop-1': ([L('mech/clank1.ogg', 0, 0, 1.08, 'atrim=0:0.4'), L('casino/chip-lay-2.ogg', 5, -6, 0.8)], ROOM, False),
    'reel-stop-2': ([L('mech/clank1.ogg', 0, 0, 1.16, 'atrim=0:0.4'), L('casino/chip-lay-3.ogg', 5, -6, 0.85)], ROOM, False),
    'reel-stop-3': ([L('mech/clank1.ogg', 0, 0, 0.92, 'atrim=0:0.4'), L('metal/thud3.wav', 0, -6, 0.8),
                     L('casino/chip-lay-1.ogg', 5, -5, 0.7)], ROOM, False),
    'tease-tick': ([L('tick/tick3.wav', 0, 0, 1.4, 'highpass=f=1200,atrim=0:0.09'),
                    L('ui/tick_004.ogg', 0, -6, 0.9)], 'afade=t=out:st=0.06:d=0.05', False),
    'tease-nudge': ([L('mech/squeakyclick1.wav', 0, 0, 1.1), L('metal/clink1_0.wav', 40, -8, 1.3)], ROOM, False),
    'tease-miss': ([L('metal/bing1.ogg', 0, -2, 0.55, 'lowpass=f=1800'), L('ui/drop_004.ogg', 80, -6, 0.7)],
                   'afade=t=out:st=0.4:d=0.5,' + ROOM, False),
    # --- wins (music bus) ---
    'win-small': ([L('jingles/jingles_STEEL02.ogg', 0, -2), L('casino/chips-stack-2.ogg', 120, -8)], HALL, True),
    'win-big': ([L('jingles/jingles_HIT04.ogg', 0, 0), L('jingles/jingles_STEEL09.ogg', 260, -6),
                 L('coin/coinsplash.ogg', 300, -6), L('casino/chips-stack-4.ogg', 500, -8)], HALL, True),
    'jackpot-fanfare': ([L('jingles/jingles_HIT10.ogg', 0, 0), L('jingles/jingles_SAX07.ogg', 380, -1),
                         L('ding/ding.1.ogg', 380, -10, 1.5), L('ding/ding.3.ogg', 900, -10, 2.0),
                         L('jingles/jingles_STEEL14.ogg', 1500, -4), L('ding/ding.2.ogg', 1700, -10, 2.0)],
                        HALL + ',acompressor=threshold=0.3:ratio=3', True),
    # --- chips, coins, cards ---
    'chip-stack': ([L('casino/chips-stack-1.ogg', 0, 0), L('casino/chips-stack-5.ogg', 90, -5, 1.06)], ROOM, False),
    'chip-clack': ([L('casino/chips-collide-2.ogg', 0, 0), L('casino/chips-collide-4.ogg', 30, -7, 1.12)], ROOM, False),
    'coin-spill': ([L('coin/coinsplash.ogg', 0, 0), L('gold/gold_sack.wav', 60, -4, 1.1),
                    L('casino/chips-handle-4.ogg', 200, -5), L('casino/chips-collide-3.ogg', 420, -6)], ROOM, True),
    'card-flick': ([L('casino/card-slide-1.ogg', 0, 0, 1.15), L('casino/card-place-1.ogg', 60, -8)], '', False),
    'card-shuffle': ([L('casino/card-shuffle.ogg', 0, 0), L('casino/card-fan-1.ogg', 200, -6)], ROOM, True),
    'ticket-print': ([L('mech/typewriter.wav', 0, -2, 1.0), L('mech/typewriter.wav', 110, -3, 1.05),
                      L('mech/typewriter.wav', 220, -4, 1.1), L('mech/rattle1.wav', 0, -6, 1.6, 'highpass=f=600'),
                      L('casino/card-slide-3.ogg', 380, -4, 0.9)], ROOM, False),
    # --- UI ---
    'ui-click': ([L('ui/click_002.ogg', 0, 0, 0.95), L('casino/chip-lay-2.ogg', 0, -14, 1.4, 'highpass=f=2000')], '', False),
    'ui-toggle': ([L('ui/toggle_001.ogg', 0, 0), L('mech/lightclunk2.wav', 0, -12, 1.6)], '', False),
    'ui-open': ([L('ui/open_001.ogg', 0, 0), L('casino/card-slide-3.ogg', 0, -10, 1.3)], ROOM, False),
    'ui-close': ([L('ui/close_001.ogg', 0, 0), L('casino/card-place-1.ogg', 0, -10, 1.2)], ROOM, False),
    'count-beep': ([L('ding/ding.4.ogg', 0, -2, 1.5, 'atrim=0:0.35'), L('ui/tick_002.ogg', 0, -6)],
                   'afade=t=out:st=0.2:d=0.15', False),
    'count-go': ([L('ding/ding.4.ogg', 0, 0, 2.0), L('ui/confirmation_003.ogg', 0, -4), L('ding/ding.2.ogg', 40, -8, 2.5)], ROOM, False),
    'time-up': ([L('ui/bong_001.ogg', 0, 0, 0.9), L('metal/bong1.wav', 0, -8, 1.2, 'atrim=0:1.4'),
                 L('ding/ding.3.ogg', 10, -10, 1.0)], 'afade=t=out:st=1.0:d=0.5,' + ROOM, False),
    'score-tick': ([L('ui/tick_002.ogg', 0, -2, 1.2), L('casino/chip-lay-3.ogg', 0, -12, 1.6, 'highpass=f=2500')], '', False),
    'score-reveal': ([L('jingles/jingles_STEEL05.ogg', 0, -2), L('casino/chips-stack-3.ogg', 160, -6),
                      L('ui/confirmation_003.ogg', 0, -8)], HALL, True),
}

LOOPS = {
    # Quiet room tone (no voices): a soft warm noise bed with chips clicking now and then.
    'ambience-room': dict(
        base=None, noise='brown', length=24.0,
        base_fx='lowpass=f=420,highpass=f=60,volume=-22dB',
        sprinkles=[('casino/chips-handle-%d.ogg' % (1 + i % 6), 1.3 + i * 2.7, -20 - (i % 3) * 3, 0.9 + (i % 4) * 0.05)
                   for i in range(8)],
    ),
    # A sparse steel-pan and sax vamp, spaced out with a long room, as a quiet background bed.
    'music-lounge': dict(
        base=None, length=32.0, base_fx='',
        sprinkles=[('jingles/jingles_STEEL00.ogg', 0.0, -6, 0.75), ('jingles/jingles_SAX01.ogg', 4.0, -9, 0.75),
                   ('jingles/jingles_STEEL05.ogg', 8.0, -7, 0.75), ('jingles/jingles_SAX12.ogg', 12.0, -10, 0.75),
                   ('jingles/jingles_STEEL02.ogg', 16.0, -6, 0.667), ('jingles/jingles_SAX03.ogg', 20.0, -10, 0.75),
                   ('jingles/jingles_STEEL09.ogg', 24.0, -7, 0.75), ('jingles/jingles_SAX07.ogg', 27.5, -11, 0.75)],
        master='lowpass=f=5000,' + HALL + ',aecho=0.8:0.5:400:0.25',
    ),
}


def ff(args):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y'] + args, capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit('ffmpeg failed: ' + r.stderr)


def peak_db(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'volumedetect', '-f', 'null', '-'],
                       capture_output=True, text=True)
    m = re.search(r'max_volume: (-?[\d.]+) dB', r.stderr)
    return float(m.group(1)) if m else 0.0


def layer_chain(i, layer, stereo):
    parts = [f'[{i}:a]aformat=sample_rates={SR}:channel_layouts={"stereo" if stereo else "mono"}']
    if layer['rate'] != 1.0:
        parts.append(f'asetrate={int(SR * layer["rate"])},aresample={SR}')
    if layer['fx']:
        parts.append(layer['fx'])
    if layer['gain']:
        parts.append(f'volume={layer["gain"]}dB')
    if layer['at']:
        d = int(layer['at'])
        parts.append(f'adelay={d}|{d}' if stereo else f'adelay={d}')
    return ','.join(parts) + f'[l{i}]'


def render(name, layers, master, stereo, tmp):
    inputs = []
    chains = []
    for i, layer in enumerate(layers):
        inputs += ['-i', os.path.join(SRC, layer['path'])]
        chains.append(layer_chain(i, layer, stereo))
    mix = ''.join(f'[l{i}]' for i in range(len(layers)))
    graph = ';'.join(chains) + f';{mix}amix=inputs={len(layers)}:normalize=0:duration=longest'
    if master:
        graph += ',' + master
    graph += ',silenceremove=stop_periods=-1:stop_threshold=-60dB:stop_duration=0.2[out]'
    ff(inputs + ['-filter_complex', graph, '-map', '[out]', tmp])


def render_loop(name, spec, tmp):
    length = spec['length']
    inputs, chains, mix = [], [], []
    idx = 0
    if spec.get('noise'):
        inputs += ['-f', 'lavfi', '-i', f"anoisesrc=color={spec['noise']}:amplitude=0.5:duration={length}:sample_rate={SR}"]
        chains.append(f'[0:a]aformat=sample_rates={SR}:channel_layouts=stereo,{spec["base_fx"]}[l0]')
        mix.append('[l0]')
        idx = 1
    elif spec['base']:
        inputs += ['-stream_loop', '-1', '-i', os.path.join(SRC, spec['base'])]
        chains.append(f'[0:a]aformat=sample_rates={SR}:channel_layouts=stereo,atrim=0:{length},{spec["base_fx"]}[l0]')
        mix.append('[l0]')
        idx = 1
    for (path, at, gain, rate) in spec['sprinkles']:
        inputs += ['-i', os.path.join(SRC, path)]
        d = int(at * 1000)
        chains.append(f'[{idx}:a]aformat=sample_rates={SR}:channel_layouts=stereo,asetrate={int(SR * rate)},aresample={SR},'
                      f'volume={gain}dB,adelay={d}|{d}[l{idx}]')
        mix.append(f'[l{idx}]')
        idx += 1
    graph = ';'.join(chains) + f';{"".join(mix)}amix=inputs={len(mix)}:normalize=0:duration=longest'
    if spec.get('master'):
        graph += ',' + spec['master']
    # pad/trim to an exact length and crossfade the edges so it loops without a click
    graph += f',apad=whole_dur={length},atrim=0:{length},afade=t=in:d=0.8,afade=t=out:st={length - 0.8}:d=0.8[out]'
    ff(inputs + ['-filter_complex', graph, '-map', '[out]', tmp])


def main():
    os.makedirs(OUT, exist_ok=True)
    tmpdir = os.path.join(ROOT, 'node_modules', '.sound-tmp')
    os.makedirs(tmpdir, exist_ok=True)
    manifest = {}
    jobs = [(n, 'one', r) for n, r in RECIPES.items()] + [(n, 'loop', s) for n, s in LOOPS.items()]
    for name, kind, spec in jobs:
        tmp = os.path.join(tmpdir, name + '.wav')
        if kind == 'one':
            layers, master, stereo = spec
            render(name, layers, master, stereo, tmp)
        else:
            stereo = True
            render_loop(name, spec, tmp)
        gain = -1.0 - peak_db(tmp)
        out = os.path.join(OUT, name + '.mp3')
        br = '128k' if stereo else '96k'
        ff(['-i', tmp, '-af', f'volume={gain:.2f}dB', '-ac', '2' if stereo else '1', '-c:a', 'libmp3lame', '-b:a', br, out])
        dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out],
                                   capture_output=True, text=True).stdout.strip() or 0)
        manifest[name] = round(dur, 3)
        print(f'{name:18s} {dur:6.2f}s')
    with open(os.path.join(OUT, 'manifest.json'), 'w') as f:
        json.dump(manifest, f, indent=1)
    print(f'{len(manifest)} sounds written to {os.path.relpath(OUT, ROOT)}')


if __name__ == '__main__':
    main()
