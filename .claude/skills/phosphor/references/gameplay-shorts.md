# Gameplay shorts

How to make another short like `overpowered` (December 2026): real DEADPIXEL
gameplay filling the phone screen, a story told in under 50 seconds, no
diagrams. **This is the default for a short about the game.** Where it disagrees
with the rest of the skill, this file wins.

The user picked this style by eye, and the first upload is under "Results" at
the end. Keep adding to it, and change the rules if the numbers say so.

## What stays the same every time

This is what makes the videos look like a series.

- **Full-frame gameplay, 1080x1920.** No grid, boxes or diagrams. Phosphor
  supplies the voice, the timing and the caption phrasing, nothing else.
- **30 to 35 seconds** and about 100 words, from the next video on. `overpowered`
  was 45.9 s and 133 words, which was too long (see "Results"). In
  `overpowered`, 12 of the 20 shots are under 2 seconds and the longest is 6.9.
- **The story shape** below.
- **At least four camera types,** and the angle changes at every story beat.
- **Big one-word labels lying on the game floor,** in the item's own colour.
- **One held moment with no voice,** where the game's sound takes over.
- **One pair of matching shots** that shows the point without words.
- **Captions, music treatment and loudness** exactly as in "The edit".
- **Ends on a short line and a consequence,** then cuts back to the opening.

The topic, items, colours, music track and which cameras go where all change.

## The story shape

**The table is how `overpowered` was built. The next video should use the faster
version under "Results"**, because most viewers left before the story started.

| Time | Beat | Job | In `overpowered` |
|---|---|---|---|
| 0-6 s | Hook | The absurd result, already happening. Something lands on frame 1. | Every item at once, "broke my hardest difficulty" |
| 6-9 s | Contrast | Smash cut to small and quiet. Music out. | One gun, low chase camera |
| 9-21 s | Build-up | A fast list, one hard cut per thing, each on its word. | Seven items |
| 21-25 s | Held moment | Voice stops, slow motion, game sound up. | "And all of it stacks" |
| 25-37 s | The obvious fix fails | It escalates, with numbers on screen. | x2, x4, 260 |
| 37-42 s | The turn | The same shot twice with a different result. | Mine kills them, mine doesn't |
| 42-46 s | Last line | Six words or so, then silence. | "And now they actually reach you" |

**An idea qualifies only if all four are true:**

1. It makes sense on mute, to someone who has never made a game.
2. It has an obvious fix that fails on screen.
3. The turn can be filmed as one matching pair.
4. It fits in one sentence: "I did X, it broke Y, and the fix was Z."

"You" is fine in these scripts. The "always we" rule is for the explainers.

## The order of work

Each step is cheap to redo. The one after it isn't.

1. **Idea, title and thumbnail together.** Title first, as the player would say
   it ("My upgrades are way too good"). Name the one frame the thumbnail uses.
2. **Script.** Check every claim against the game's code, scene and playtest
   notes. Show the whole read and stop for approval.
3. **Test risky claims before the voice is recorded.** If a line depends on
   something happening in the game, see it happen first. The ending of
   `overpowered` took 7 tries with a deliberately weakened bot because this
   came last.
4. **Shot table.** For each shot: what must be seen, camera, length. **Look in
   the clip library first** (below), then list only what's missing.
5. **Cheap test takes.** `--preset landscape`, 5 seconds each, as one sheet of
   frames. Approve framing and crowd size here.
6. **Voice** recorded while the shots are tuned. Leave the held pause in, and
   mark it with `keep` in `beats.yaml`.
7. **Final 4K takes,** in one batch, one or two per shot.
8. **Edit on stills** at 0.4 scale. No full render until everything is final.
9. **One full render,** then check it: frame count, loudness, no empty frames.

## Shot recipes

All recorded with `dp rec --preset landscape-4k --hud false` at 60 fps. The video
uses a vertical strip about a third as wide as the recording, so **the action
must stay within 9 m left or right of the player.**

| Shot | Good for | Camera | Staging |
|---|---|---|---|
| Chaos | Hook | Normal | All items, chain 24, 60 to 100 enemies, bolts 2.5 to 5 m away |
| Hunted | Contrast | `dp cam --mode chase --distance 4 --height 2.9` | One gun, 14 Chasers. Lower than about 2.5 m hides the player |
| Single item | List | Normal | Only that item, gun silent, its best moment 2 s in |
| Hero orbit | Held moment, thumbnail | `dp cam --mode orbit --distance 9.5 --height 5.5 --speed 40` and `dp slow --scale 0.25` | All items, 100 or more enemies |
| Horde | Escalation | Normal, `--distance 1.6` | 30, then 67, then 125 enemies. Distance fog off so the crowd shows |
| Trap pair | The turn | `dp cam --mode fixed`, 0.7 m up, 5.5 m behind the spot | Same place, seed and camera twice. Change one thing |
| Market | Buying something | HUD on, `--live true` | 2 s of lead-in |
| Death and desk | Ending | Normal | Keep recording 14 s or more after the death |

**Staging lives in the game project** at `scratch/footage/` (`run/Director.cs`,
`lib.sh`, `batch6.sh`): shot names `chaos`, `hunted`, `orbit`, `mine`, `strike`,
`shockwave`, `sentry`, `daemon`, `arc`, `horde`, `hero`, `trap`. That folder is
git-ignored, so reuse it and don't rewrite it.

**What may be staged:** crowd size, enemy health and bolt aim, for spectacle.
**What may not:** the shot that proves a claim. The trap pair was real. Every
delivery needs a `notes.md` listing what was faked and the second of the best
moment in each take.

### Mistakes already paid for

- Full volume clips in busy scenes. Set the game to 20% volume for chaos, horde
  and hero.
- Check that the log header says 60 fps. Some takes silently ran at 30.
- At normal health, crowds die faster than they can be replaced.
- Menus need `--live true`, or they play in slow motion.
- Never trim or re-encode a take. Its tracking log stops lining up.
- Back up `career.json` before any real death.

## The edit

Start from a copy of `projects/overpowered/`: `Video.tsx`, `shots.json`,
`prep.py`, `track.ts` and `tools/`. Replace the slug inside them. The template
isn't generic yet, so `LABELS`, `ITEMS`, `zoomAt`, `gameLevel`, `Slots` and the
music cues in `Bed` need rewriting for each video.

| Part | Setting |
|---|---|
| Crop | Follows the player, smoothed over 0.8 s, player at 46% of the height |
| Crop, fixed cameras and menus | Centred on the picture |
| Zoom | Always creeping in: 1 to 1.08 over a shot. Fast punch to about 1.4 on the key word |
| Floor labels | RetroGaming font, on screen 1.35 s, slam in over 0.13 s |
| Floor labels over crowds | `solid`, with a dark outline. A glow disappears in the sparks |
| Captions | 66 px, white, 14 px dark outline, at 1290 from the top |
| Voice | -16 LUFS |
| Game sound | -31 LUFS under the voice, -22 at the opening, -18 in the held moment and at the death |
| Music | 13 dB under the voice. Out for the contrast beat, nearly out for the held moment, dead at the end |

`prep.py` measures each take and the edit evens them out, so takes don't need
matching volumes.

**Rendering:** use `tools/stills.mts` and `tools/full.mts`. `scripts/render.sh`
copies all of `public/`, which is 13 GB with this footage.

## Title, description, thumbnail

- **Title:** first person, a boast or a complaint, under 40 characters. Not a
  description of the footage.
- **Description:** what happens, what failed, what worked, one line on what the
  game is, and a question.
- **Thumbnail:** a posed picture, not a frame of the video. It needs the player
  in danger, one huge enemy with a few small ones, and bright colours that
  separate everything. Two or three words ending in a question mark, thick
  outlined text on plain floor. An arrow only if it points at something easy to
  miss. Keep everything that matters inside the middle 3:4 (y 240 to 1680),
  because the Reels grid cuts off the rest, and check it at 150 px wide.

**Making one:**

1. In the game project, copy `Tools/thumbnails/through-walls.json`, change the
   scene, and run `unity command dp thumb --scene <name>`. The how-to is in its
   `Docs~/dev-commands.md`, under "Posed pictures". Ask for 4 or more cameras.
2. Add the text with `posed` in `projects/through-walls/tools/thumb/lib.sh`. Its
   last line shows what made the `through-walls` ones. The wording is an image,
   `T.png`, so new words need a new one (`block` adds the colours and outline).

## Clip library

`public/videos/overpowered/` holds 44 takes and their tracking logs, described
in its `notes.md`. The video used 15. **Check here before recording anything.**
Don't reuse a shot the last two videos already showed.

`public/videos/through-walls/` holds 13 takes about enemies passing through
walls, jammed against one, and flooding in from below, with their own `notes.md`.

**`projects/through-walls/` is the one to copy for the next video.** It is the
32 s version, and adds to `overpowered`:

- `said('a phrase')` in `Video.tsx` times every label, sound and music change by
  the spoken word, so a new recording moves them all.
- `cuts.py` locks cuts to words and keeps the footage settings when they move.
- `EFFECTS` places the game's own sounds. Takes where nobody shoots are silent.
- `tools/sound.mts` exports only the sound, to fix the mix without rendering the
  picture again. Join it to the render with `ffmpeg -c:v copy`.
- Check the last second on its own: once the voice stops, the final shot needs
  its sounds about as loud as the voice was.

## Before calling it done

- [ ] On mute, is it clear what happened and why it's funny?
- [ ] Does something land on frame 1?
- [ ] Are there four or more camera types, and a new angle at every beat?
- [ ] Is the player easy to find in every shot?
- [ ] Does every label land on its word?
- [ ] Is every claim true, and is the proving shot real?
- [ ] Has someone watched it with sound?

## Results

| Video | Length | Measured | YT views / likes | YT stayed to watch | Reels views / likes | Reels skip rate | Reels still watching at 7 s |
|---|---|---|---|---|---|---|---|
| `overpowered` | 45.9 s | 15 h after posting, 2026-12-20 | 1.2k / 18 | 48% | 1.5k / 31, still climbing | 44.8% | 40% |

Best YouTube short so far (the previous best was `flow-field`, 606 views after
about two weeks). Average watch time: 12 s on Instagram (26% of the video), 20 s
on YouTube (44%).

Still watching on Instagram:

| Second | 3 | 7 | 12 | 18 | 24 | 36 |
|---|---|---|---|---|---|---|
| `overpowered` | 55% | 40% | 29% | 22% | 18% | 15% |

**What it says:**

- The loss is fastest at the start and slows all the way: about 8% of the
  remaining viewers each second at 3 to 7 s, 1.5% at 24 to 36 s.
- **The story starts too late.** The first failed fix comes at 25 s, when 18% are
  left. The matching pair at 37 s, the best idea in the video, reached about 15%.
- **The item list doesn't hold people.** 12 s of one thing after another, with no
  question pulling them on. From 12 to 24 s, 38% of the remaining viewers left.
- People who reach the story mostly stay. That suggests the story works, though
  whoever is left by then was also the keenest.

The causes are a reading of the numbers, not proven.

### The faster version, to test next

About 30 to 35 s, about 100 words.

| Time | Beat |
|---|---|
| 0-2 s | **The whole premise in one short line**, over the clearest striking shot, player obvious on frame 1. Say the problem, never the fix. |
| 2-6 s | Proof, in three or more quick shots from different angles. |
| 6-10 s | Only the details needed to follow the story. A list gets 4 s at most. |
| 10-20 s | The obvious fix fails and escalates. |
| 20-27 s | The turn, as the matching pair. |
| 27-32 s | Last line, consequence, cut. |

The held moment can stay if it's about 1 s long and sits inside the escalation.
Measure the same seconds again. Aim to beat 40% at 7 s and 29% at 12 s.
