# RouletteTalk

Pull the lever on a cartoon slot machine, and four reels deal you a speaking challenge: how hard,
how long, how much prep, and what twist. Talk, and the app listens on your device, scores you
and tells you exactly what to fix. Practise English, Mandarin or Punjabi. No money, no chips,
no purchases: just points.

**Play it:** https://deepxx9.github.io/roulettetalk/

The agreed spec, the research behind each feature and the design rules are in [GOAL.md](GOAL.md).

## What's in a round

1. **Pull.** The reels deal difficulty, speaking time, prep time and a twist.
2. **Ticket.** The prompt, power words, and a **game plan** (PREP, Story Arc, STAR, or What / So what /
   Now what) picked to suit the prompt. Tap to swap. An optional 8 second **warm-up breath** ends
   with “say: I'm excited”.
3. **Prep.** A timer plus a beat guide that lights the step you should be on.
4. **Showtime.** 3, 2, 1, GO.
5. **Talk.** Timer, mic meter and a compact beat strip.
6. **Payout.** Score with a payout stamp and coins, five bars, wpm, fillers, stalls and hedges,
   **one Focus** for next round (and whether you hit the last one), a **structure check** of which
   beats we heard, an **instant replay** of your voice, and the transcript.
7. **Encore** (same prompt, 25 percent less time) or pull again.

The HUD keeps a points bank, a last-ten sparkline and a daily streak. **Coach** opens Coach's
Corner: tips labelled as research or pro tips, the game plans with worked examples, and your progress.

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

- `src/machine2d/`: the flat 2D cartoon machine. Reels are canvases that scroll a painted strip
  and stack offset copies for motion blur; `fx.ts` adds RGB-split glitches, impact sparks and
  confetti. `src/machine/controller.ts` choreographs a pull (squash, wobble, reel stops with
  overshoot, last-reel tease and near miss). GSAP writes to a shared `rig` object and the
  render loop reads it, so animation never re-renders React.
- `src/themes/`: a theme is a whole asset pack: machine proportions and materials, reel symbol
  painters, chips, cards, backdrop, particles, lettering and a lazily loaded sound map. To add
  one, copy `chrome-classic/`, change it, and register it in `src/themes/index.ts`.
- `src/fx/`: the jackpot cut, a PixiJS scene where reel symbols, cards and confetti tumble past.
  Depth of field is faked with pre-softened textures, so it stays fast on phones.
- `src/speech/`: Whisper in a Web Worker via Transformers.js. The model is picked by device
  (tiny, base or small), downloaded once and cached. Audio never leaves the device.
- `src/coach/`: speech frameworks, the prompt-to-framework heuristic and signpost detection per
  language. The structure check and hedge count are shown, not scored, so the server's re-check of
  the score still matches.
- `src/state/stats.ts`: local streak, score history and the Focus carried between rounds.
- `src/scoring/`: `S = 100 (0.25F + 0.20L + 0.25C + 0.15V + 0.15P) · m_tier · m_level`, plus
  algorithmic tips. Chinese words are counted with `Intl.Segmenter`.
- `src/content/`: 409 prompts in three languages and a topic lexicon of power words.
- `supabase/`: schema, row-level security and server-side validation, with tests.

## Reduced motion

Settings has a reduced-motion switch (follow device, on, off) and a motion-intensity slider.
With reduced motion on, the machine doesn't squash or wobble, reels land without bounce or
blur, glitches and particles are off, and the jackpot shows a still arrangement instead of a storm.

## Before launch

- **Native speakers must review the Mandarin and Punjabi prompts and power words.** They were
  written carefully but not by native speakers. Punjabi uses one romanisation, documented at the
  top of `src/content/lexicon.ts`.
- **Punjabi recognition is weak.** On Google FLEURS read speech, Whisper writes Punjabi as
  romanised Latin or Devanagari rather than Gurmukhi. The app compares words by sound across
  scripts. See `scripts/whisper-eval.mjs` for the measurement.

Credits for sounds and fonts are in [CREDITS.md](CREDITS.md).
