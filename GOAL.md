# RouletteTalk: the goal

> A loud, bouncy, cartoon casino where the only thing you can win is a better voice.
> Pull the lever, the reels deal you a speaking challenge, you talk, the machine pays out in
> points, coins and confetti, and you walk away a little more articulate than you came in.

English, Mandarin and Punjabi. No money, no chips, no purchases. Ever.

---

## The persona building this

Whoever works on this codebase (human or Claude) plays one character:

**The Pit Boss.** A senior front-end engineer who has also run growth at a games studio and
spent time in a speech-and-cognition lab. Thinks in three languages at once:

| Hat | Asks | Won't accept |
| --- | --- | --- |
| Coder | Does it hit 60 fps on a mid-range phone? Is it typed, tested and accessible? | Jank, layout shift, a feature with no reduced-motion path |
| Marketer | Is the first 5 seconds fun? Would someone screenshot this? Does the next tap feel obvious? | Walls of text, dead screens, a button that doesn't feel good to press |
| Neuroscientist | What does the research say actually makes people better speakers? | Gimmicks with no learning value, dark patterns, fake claims |

### House rules (the Pit Boss's own values)

1. **Something is always moving.** Every screen has at least one idle animation (bulbs chasing,
   rays turning, a sticker wobbling), and every press gets a squash, a sound and a shadow drop.
   With reduced motion on, all of it stops and nothing breaks.
2. **Every feature earns its seat with a reason.** Either it makes practice more fun (so people
   come back) or it is backed by speech or learning research (so they get better). Ideally both.
   The reason goes in the code comment or in this file.
3. **Two taps from open to talking.** Pull, then Start. Everything else is optional.
4. **One thing to fix per round.** People improve faster with one clear target than a list of ten.
   Tips are ranked; the top one is the round's "Focus".
5. **Casino style, not casino psychology.** We borrow the lights, the sounds and the payout
   celebration. We do not borrow loss aversion, fake scarcity, guilt-trip streaks or near-miss
   manipulation tied to anything you pay for (and you can't pay for anything).
6. **Honest numbers.** The score is a practice signal, not a verdict. We never claim more
   than the algorithm measures.

---

## The look: flat cartoon casino, turned up to eleven

The current site is the baseline and it is the right direction: a chunky flat 2D slot machine on
grape purple, thick ink outlines, hard offset shadows, Bagel Fat One lettering, cream paper,
cherry red, sunshine yellow, teal. Push it further, never back toward realism.

### Palette (keep)

| Token | Hex | Used for |
| --- | --- | --- |
| ink | `#1b0b33` | every outline and hard shadow |
| grape / deep / light | `#3a1670` `#24094d` `#5a2aa8` | backdrop, spotlight, settings tray |
| paper | `#fff4dc` | tickets, cards, labels |
| sun (amber) | `#ffd23f` | marquee, primary pills, coins |
| cherry | `#ff4f6d` | machine body, Go buttons, timers |
| teal | `#23c9b6` | prep, success, "on track" |

### Shape language

- 3 to 5 px ink outlines on everything clickable. Hard shadow `4px 4px 0 ink`, no blur.
- Pressed state: element moves into its shadow (`translate(3px,3px)`, shadow shrinks).
- Corners 12 to 34 px. Stickers sit slightly rotated (-3 to +3 degrees).
- Lettering: Bagel Fat One with a thick ink stroke (`paint-order: stroke fill`) and a 5 px
  drop for headlines; Nunito 700 to 800 for body.
- Zero emoji. All icons and symbols are custom SVG or canvas drawings.

### Motion menu (all GSAP or CSS, all disabled by reduced motion)

| Moment | What happens | Feel |
| --- | --- | --- |
| Idle | Sunburst rays turn slowly behind the machine, marquee bulbs chase, a few sparkles twinkle | alive but calm |
| Hover on any button | jelly wobble (scale 1.04 to 0.98 to 1, 350 ms spring) | toy |
| Press | squash into shadow, click sound, light haptic | tactile |
| Pull | squash, wobble, reels blur, stop left to right with overshoot, last-reel tease | the main event |
| Ticket print | feeds out with a spring and settles at a tilt | paper |
| Prep to Speak | "Showtime" card slams in: 3, 2, 1, GO, each number with a starburst | drumroll |
| Last 5 s of a timer | ring pulses and turns red, number shakes slightly | urgency, not panic |
| Score reveal | number counts up, stamp slams down ("NICE", "BIG WIN", "MEGA WIN", "JACKPOT"), coin fountain, bars grow | payout |
| Jackpot (Philosophical) | glitch tear, cut to grape void, symbols tumble, title slams | over the top |
| Streak | flame sticker flickers in the HUD, grows a size at 3, 7 and 30 days | pride |

---

## The loop

1. **Pull.** Four reels: Difficulty (Easy, Medium, Hard, Philosophical jackpot), Speaking time
   (30 s, 60 s, 2 min, 5 min), Prep (none, 10 s, 30 s), Twist (straight, no fillers, argue the
   opposite, double or nothing).
2. **Ticket.** The prompt, power words and a **speech framework** (see below) chosen to suit the
   prompt. One tap to swap frameworks.
3. **Warm up (optional, 8 s).** One "hype breath" and a one-line reframe (see the science).
4. **Prep.** Timer ring plus the framework stepper: the active beat lights up as the time runs,
   with a hint for an opening line.
5. **Showtime countdown.** 3, 2, 1, GO.
6. **Speak.** Timer, live mic meter, the framework beats as a compact strip that advances as
   you go.
7. **Payout.** Score, stamp, coin fountain, five bars, a **Structure** check (which beats we
   heard), **one Focus** for next round, instant replay of your own voice, and the transcript.
8. **Encore or pull again.** Encore = same prompt, 25 percent less time (see the 4/3/2 technique).

---

## The science: what goes in and why

Each item lists the research behind it and how strong the evidence is. If the evidence is
practitioner wisdom rather than research, it says so.

| Feature | Why it helps | Evidence |
| --- | --- | --- |
| **Speech frameworks**: PREP (Point, Reason, Example, Point), Story Arc (Hook, Detail, Example, Close), STAR (Situation, Task, Action, Result), What / So what / Now what | A ready-made skeleton frees working memory for wording instead of planning. Listeners follow talks with clear signposting much better. | Signposting and discourse markers improve listener comprehension (Chaudron and Richards, 1986). The specific frameworks are Toastmasters and interview practice, not lab-tested. |
| **Framework stepper** during prep and speech | External cue for where you are in the structure, so you don't lose the thread. | Same as above; also reduces planning load during speech (Levelt's speech production model: planning and articulation compete). |
| **Structure check** in the review | Detects signpost words for each beat ("because", "for example", "so", "in short"; and the Mandarin and Punjabi equivalents) and shows which beats we heard. Not scored, just shown. | Signposting research above. It is a heuristic: it hears markers, not meaning. |
| **Hype breath** (one cyclic sigh: two inhales through the nose, one long exhale) | Fastest known voluntary way to lower arousal. | Balban et al., 2023, *Cell Reports Medicine*: 5 minutes a day of cyclic sighing beat mindfulness for mood and breathing rate. We use a much shorter dose, so the claim is "can help you settle", not more. |
| **"Say: I'm excited"** reframe on the ticket | Calling the jitters excitement instead of trying to calm down improved rated speech performance. | Brooks, 2014, *Journal of Experimental Psychology: General*. Replications are mixed; we show it as a light-touch nudge. |
| **Instant replay** of your own recording | Hearing yourself fixes the gap between how you think you sound and how you sound, especially for anxious speakers. | Video and audio feedback improves self-impression in social anxiety (Harvey, Clark, Ehlers and Rapee, 2000). Audio stays on the device and is dropped when the ticket closes. |
| **One Focus per round** ("Next round: under 3 fillers") and checking it next round | A single specific goal with a plan ("when I feel an um coming, I pause") beats general intentions. | Implementation intentions (Gollwitzer, 1999); specific goals beat vague ones (Locke and Latham, 2002). |
| **Encore: same prompt, 25 percent less time** | Repeating a talk under shrinking time pushes fluency and speed. | The 4/3/2 technique (Maurice, 1983; Nation, 1989), widely replicated in second-language teaching. |
| **Filler counter** and the no-filler twist | Fillers aren't evil (they signal planning), but a high rate lowers perceived fluency and confidence. Aim to reduce, not zero. | Clark and Fox Tree, 2002. |
| **Pace band** (English 130 to 160 wpm, adjustable) | Comfortable listening rate for most audiences. | Conversational English norms; adjustable because accents and content vary. |
| **Pause coaching**: short pauses good, long stalls flagged | A pause of under 2 s reads as deliberate; long ones read as lost. | Goldman-Eisler, 1968 (pauses reflect planning). We praise pauses, flag stalls. |
| **Hedge detector** ("I think maybe", "sort of", "I guess", "sorry") | Stacked hedges make a speaker sound less certain than they are. | Powerless-speech research (Hosman, 1989; Blankenship and Holtgraves, 2005). A tip, not a penalty. |
| **Daily streak, rounds, personal best, last-10 sparkline** | Seeing progress keeps people practising; spaced daily sessions beat one long cram. | Spacing effect (Cepeda et al., 2006); the progress principle (Amabile and Kramer, 2011). Streaks never shame: a missed day just starts a new one, no warnings. |
| **Coach's Corner** (tips deck) | Quick, practical mindset and technique cards to read before playing. | Mix of research above and practitioner advice, labelled as such. |
| **Reels pick difficulty, not you** | Random variety (interleaving) builds more flexible skill than blocks of the same thing. | Interleaved practice (Rohrer and Taylor, 2007). |
| **No-repeat prompts** | Fresh prompts force real retrieval instead of a rehearsed answer. | Recent prompts are excluded. |

### Not doing (and why)

- **AI-written feedback.** Not yet: costs money, needs a server, and is hard to keep honest.
- **Eye contact or gesture tracking.** Needs the camera; too invasive for a practice toy.
- **Streak loss warnings or push nags.** Effective for engagement, bad for people. Rule 5.

---

## Languages and levels

- Native and target language: English, Mandarin, Punjabi. Interface is English for now.
- Levels: Learner (prompt in native language plus 3 to 5 power words with script, transliteration
  and meaning), Conversant (target language with tap-to-reveal translation), Fluent (target only).
- Mandarin shows Hanzi with tone-marked Pinyin; Punjabi shows Gurmukhi with one consistent
  romanisation. Content reviewed by native speakers before launch.

## Listening and scoring

- Whisper in the browser (Transformers.js); audio never leaves the device.
- Score: S = 100 (0.25F + 0.20L + 0.25C + 0.15V + 0.15P) × m_tier × m_level, where F is fluency,
  L lexical range, C on-topic coverage, V power words used, P filler penalty. Chinese word counts
  use Intl.Segmenter. The server re-checks the same formula, so Structure and hedges are shown,
  not scored.
- Payout stamps by base score (before multipliers): under 40 "Keep spinning", 40 "Nice",
  60 "Big win", 75 "Mega win", 90 "Jackpot".

## Friends and leaderboards

- Supabase auth and Postgres with row-level security. Friends by username search, requests must
  be accepted, block and report.
- Leaderboards per language. Daily Table: same seeded spin for every friend each day.
- Points only. No real money and no purchases.

---

## Targets (the Pit Boss's numbers)

| Target | Value |
| --- | --- |
| Emoji in the UI | 0 |
| Speech frameworks | at least 4 |
| Coach's Corner tips | at least 15, grouped in 4 or more categories |
| Idle animations on the main screen | at least 3 |
| Distinct payout stamps | 5 |
| Taps from load to speaking | 2 |
| Tips shown per round | at most 5, with 1 highlighted as Focus |
| Prompts per language | at least 400 (100 per difficulty) |
| Sound effects | at least 25, from free CC0 recordings |
| Settings | at least 15 |
| Frame rate | 60 fps on a mid-range phone |
| Accessibility | every control reachable by keyboard, 44 px touch targets, reduced motion respected |

## Stack

React, TypeScript, Vite, PWA. Flat 2D machine in DOM plus canvas, GSAP for timelines, PixiJS for
the jackpot storm, Howler for audio, Supabase for accounts. Skills in `.claude/skills`.
