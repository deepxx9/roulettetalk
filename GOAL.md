# RouletteTalk goal

A casino slot machine that deals you a speaking challenge. Pull the lever, the reels lock in
what you talk about, how hard, how long and with what twist, then you speak and get scored.
Built to make people more articulate in English, Mandarin and Punjabi.

## The machine

- A single, hero slot machine, not a wheel. Rounded chrome body, black enamel face, warm amber
  marquee, cream reels behind glass, ball-topped lever on the right (mood board image 1).
- Four reels, each with custom-drawn symbols (no emoji, no stock icons):
  1. Difficulty: Easy, Medium, Hard, Philosophical (the jackpot symbol)
  2. Speaking time: 30 s, 60 s, 2 min, 5 min
  3. Prep time: none, 10 s, 30 s
  4. Twist: straight, no filler words, argue the opposite, double or nothing
- Pull sequence: grab and drag the lever with resistance, release, machine wobbles
  (squash and settle), reels spin with motion blur, stop left to right with overshoot and
  bounce, the last reel teases when a jackpot is possible, then lights, sound and payout.
- Big wins cut to the celebration scene: black void, red/white and teal chips and playing cards
  tumbling with depth of field (mood board image 2).
- Feel: chunky, bubbly, toy-like proportions with real materials (chrome, enamel, felt, clay chips).
  Over the top by default, with a reduced-motion setting that is respected.

## Themes

Selectable in Settings. Each theme swaps the whole asset pack: machine body, reel symbols,
chips, backdrop, particles, sound pack and lettering. Launch theme is Chrome Classic (above);
more follow the same data format.

## Learning

- Native and target language: English, Mandarin, Punjabi. Interface is English only for now.
- Levels: Learner (prompt in native language plus 3 to 5 power words with script,
  transliteration and meaning), Conversant (target language with tap-to-reveal glosses),
  Fluent (target only).
- Mandarin shows Hanzi with tone-marked Pinyin; Punjabi shows Gurmukhi with one consistent
  romanisation. Content reviewed by native speakers before launch.

## Listening and scoring

- Whisper running in the browser (Transformers.js); audio never leaves the device.
- Score: S = 100 (0.25F + 0.20L + 0.25C + 0.15V + 0.15P) x m_tier x m_level
  where F fluency, L lexical range, C on-topic keyword coverage, V power words used,
  P filler penalty. Chinese word counts use Intl.Segmenter.
- Tips are algorithmic (fillers, pace, pauses, unused power words). No AI tips yet.

## Friends and leaderboards

- Supabase auth and Postgres with row-level security. Friends by username search
  (prefix from 3 characters, rate limited, usernames and avatars only), requests must be accepted,
  block and report.
- Leaderboards per language. Daily Table: same seeded spin for every friend each day.
- Server re-checks submitted stats and rejects impossible values. Play chips only:
  no real money and no purchases.

## Targets

- 0 emoji, 100 percent custom symbols and art.
- At least 400 prompts per language at launch (100 per difficulty).
- At least 25 distinct sound effects from free CC0 recordings, layered and processed.
- At least 15 settings.
- 60 fps on a mid-range phone; works on desktop with mouse and keyboard (space pulls the lever).

## Stack

React, TypeScript, Vite, PWA. React Three Fiber for the machine, PixiJS or canvas for particles,
GSAP for timelines, Howler for audio, Supabase for accounts. Skills in .claude/skills.
