# RouletteTalk

Pull the lever on a chrome slot machine, and four reels deal you a speaking challenge: how hard,
how long, how much prep, and what twist. Talk, and the app listens on your device, scores you
and tells you exactly what to fix. Practise English, Mandarin or Punjabi. Play chips only:
no money, no purchases.

The agreed spec is in [GOAL.md](GOAL.md).

## Run it

```bash
npm install
```

```bash
npm run dev
```

On desktop, hold Space to pull the lever. On a phone, drag the lever down.

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Typecheck and production PWA build |
| `npm test` | Unit tests: scoring, fuzzy and cross-script matching, reel odds, daily seed |
| `npm run test:db` | Applies the Supabase migration to a local Postgres and runs attack-style RLS tests (set `PGHOST`, `PGPORT`, `PGUSER`) |
| `npm run sounds` | Rebuilds the sound pack from the CC0 sources (needs ffmpeg) |

Online play (friends, leaderboards, Daily Table) turns on when `.env.local` has the two values
from `.env.example`. Apply `supabase/migrations/0001_init.sql` to your Supabase project first.

## How it fits together

- `src/machine/`: the React Three Fiber machine. `controller.ts` choreographs a pull
  (squash, wobble, reel stops with overshoot, last-reel tease and near miss). GSAP writes to a
  shared `rig` object and the render loop reads it, so animation never re-renders React.
  Reels are fixed cylinders with a scrolling strip shader that smears along the direction of
  travel for motion blur.
- `src/themes/`: a theme is a whole asset pack: machine proportions and materials, reel symbol
  painters, chips, cards, backdrop, particles, lettering and a lazily loaded sound map. To add
  one, copy `chrome-classic/`, change it, and register it in `src/themes/index.ts`.
- `src/fx/`: the jackpot cut, a PixiJS scene with pre-rendered chip tumble frames. Depth of
  field is faked with pre-softened textures for far and near bits, so it stays fast on phones.
- `src/speech/`: Whisper in a Web Worker via Transformers.js. The model is picked by device
  (tiny, base or small), downloaded once and cached. Audio never leaves the device.
- `src/scoring/`: `S = 100 (0.25F + 0.20L + 0.25C + 0.15V + 0.15P) · m_tier · m_level`, plus
  algorithmic tips. Chinese words are counted with `Intl.Segmenter`.
- `src/content/`: 409 prompts in three languages and a topic lexicon of power words.
- `supabase/`: schema, row-level security and server-side validation, with tests.

## Reduced motion

Settings has a reduced-motion switch (follow device, on, off) and a motion-intensity slider.
With reduced motion on, the machine doesn't squash or wobble, reels land without bounce or
blur, the camera stays still, and the jackpot shows a still arrangement instead of a storm.

## Before launch

- **Native speakers must review the Mandarin and Punjabi prompts and power words.** They were
  written carefully but not by native speakers. Punjabi uses one romanisation, documented at the
  top of `src/content/lexicon.ts`.
- **Punjabi recognition is weak.** On Google FLEURS read speech, Whisper writes Punjabi as
  romanised Latin or Devanagari rather than Gurmukhi. The app compares words by sound across
  scripts. See `scripts/whisper-eval.mjs` for the measurement.

Credits for sounds and fonts are in [CREDITS.md](CREDITS.md).
