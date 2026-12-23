# Long-form videos

How to make a landscape video of five minutes or more for the general
programming channel (Disco Moth), without repeating the trial and error of the
first one, `handmade-exe` (December 2026). **Where this disagrees with the rest
of the skill, this file wins.** The short-form rules on runtime, burned-in
captions, "kit components only" and the `gizmo` theme do not apply here.

## The order of work

Steps marked **stop** wait for the user.

1. **Topic and outline.** Bullets only. **Stop.**
2. **Talk-through.** The user explains it out loud from the bullets, unscripted.
   Transcribe it. **Stop.**
3. **Script** built from their sentences. Hand over the whole read. **Stop.**
4. **Scaffold:** `npm run new <slug> longform`. Copies a working starter from
   `templates/longform/`, both visual styles included.
5. **Mark every beat** calm, working or peak (see "Pacing the picture").
6. **Side jobs in parallel:** photos, terminal recordings, fact checks. None of
   them needs the voice.
7. **Sample:** two or three key sections in motion, 720p. Only for a new look.
   **Stop.**
8. **Voice:** the user records. Run the voice steps below. **Stop** at the
   transcript: paste all of it, not a selection.
9. **Scenes**, timed to spoken words.
10. **Checks**, then a 720p preview. **Stop** for notes. Repeat.
11. **Final:** `npm run lf render <slug> 4k deliver`.
12. **Upload text, credits, thumbnail** (see "Release").

## Script

The first video's script was written by Claude and read by the user. Viewers
said so in the comments, and it was the main complaint next to pacing.

- **Keep the user's sentences.** Reorder, trim and fact-check. Do not polish.
  Hesitations, opinions and tangents are what make it sound like a person.
- **"I" for things the user did.** "We" for things viewer and user work out
  together. Never invent an anecdote or a failure.
- **Do not write:** "it's not X, it's Y"; "here's the part that sounds wrong";
  chains of short fragments ("No source code. No compiler."); a list of three
  as a summary; a new metaphor per section. One running metaphor at most.
- **Do the thing the title promises for at least half the runtime.** Explain
  each part when it is needed, not in a lecture up front. `handmade-exe` spent
  about 14% on the doing. KeatDev's DLL video, the user's reference, spends
  about 59%.
- **Show something failing and getting fixed,** if it really happened.
- **Do not answer the opening question in the first minute.** Open on something
  the viewer has used or seen.
- **Every claim about the picture must be true.** Run it and measure first.
- No swearing. "Hell nah" is about the limit. Jokes stay in unless the user
  cuts them.
- About 190 words a minute is fine. Flat rhythm is the problem, not speed.
- Aim for 7 to 10 minutes only if the doing fills it.

## Pacing the picture

- Roughly **60% calm, 30% working, 10% peaks**, never two peaks in a row.
- **Calm has to be a different style,** not the same scene with less movement.
  That was tried and rejected as "the vertical slice but worse quality".
- **One new prop per section,** loud colours only for meaning, sounds only at
  peaks and physical moments. Silence before the biggest moment.

| | Workbench (`world.tsx`) | Slate (`calm.tsx`) |
|---|---|---|
| for | peaks and working sections | explanations |
| look | green cutting mat, tilted camera, objects with thickness and shadows | flat dark panel, thin lines, plain labels |
| pieces | `View`, `Mat`, `Sheet`, `Cap`, `Tape`, `Put`, `Note`, `Photo`, `Loupe`, `Screen`, `Stroke` | `Page`, `Label`, `Cells`, `Hi`, `Ink`, `Arrow`, `Hand`, `PadNote`, `Sticky` |
| motion | drops, flips, hard cuts, a little shake | one thing at a time, slow camera |

What the user rejects as a "generic AI presentation": glow on everything, plain
fades, clean boxes with icons, drawn terminals. What they like: real terminal
recordings, real photos, designed type, objects that look made of something.
Never use Cosmic Ostrich's purple here.

`projects/handmade-exe/` is the worked example, when it is on this machine:
`act1.tsx` and `act2.tsx` for the workbench, `slate2.tsx` and `slate3.tsx` for
the slate, `typing.tsx` for a long recording time-mapped onto the voice,
`thumb.tsx` for thumbnails.

## Voice

Recordings go in `public/videos/<slug>/` as `raw.wav`, redone lines and
`outro.wav`. Never as `vo.wav` or `vo.raw.wav`, which the tools write.

```bash
npm run lf pace <slug>      # join takes, shorten dead air   -> vo.raw.wav
npm run build <slug>        # clean up, transcribe, then stop for review
# paste the whole transcript to the user, fix transcript.md
npm run build <slug>        # apply the reviewed words
npm run lf words <slug>     # exact word times               (slow)
npm run lf bounds <slug>    # section cuts inside pauses
npm run lf cues <slug>      # every phrase a scene waits for
```

- **After any change to the voice or the script lines, run all of it again.**
  Skipping `words` or `bounds` leaves cuts in the middle of sentences.
- `lf words` takes about four minutes for a five-minute video, on all cores.
  Run it in the background and never two transcriptions at once: they share one
  temporary file.
- Settings are in the `longform:` block of `beats.yaml`. The starter's file
  explains each one.
- **Pauses:** the defaults keep more than `handmade-exe` did. Cut lost-place
  silence and "um" gaps, even mid-sentence. Keep the beat after a new idea,
  before a punchline and between demo steps.
- **Speed-ups are off by default.** The first video sped up the byte-typing
  section, and that is where viewers said it went too fast. Never speed up a
  demo. For a slow stretch, `speedup: 1.08`, with demos in `keepPace`.
- **`atempo` only, never `rubberband`:** it made the voice tinny.
- Keep `trim: 5` in the `vo:` block, or the normal trim flattens the pauses that
  `pace` kept.
- `NO PAUSE` in the `bounds` output means a cut lands on speech. Fix it.
- Never load audio into context. Read `captions.json`.
- **Outro:** the user's voice over muted gameplay with lofi. `outro.wav` goes in
  `takes:` with a `gap`, so it is an ordinary last beat. Set the clip in
  `outro.tsx`. Keep it near 10 seconds; the first was 53.

## Scenes

- **Time everything to words:** `const { f, dur, cue } = useT()`, then
  `cue('the phrase')`. Never a fixed frame number. Before the voice exists, cues
  are estimated from the script lines, so scenes can be built early.
- **Camera keys from cues can end up out of order** when the voice is re-cut.
  `View` and `Page` fix that through `ordered()`. Do the same for any other
  `interpolate` fed by cues, or it throws mid-render.
- **Slow camera moves crawl on flat scenes.** Chrome puts text on whole pixels,
  so a move below about 0.1 px a frame shows as steps. Move faster or hold
  still. A tiny rotation or `translate3d` does not help. 4K halves the step.
  Tilted scenes are fine.
- **Look for:** text wider than its box, a label under an object, lines that run
  past their cell, an underline that starts before its word, a scene that is
  empty for its last second, and anything still moving off screen.
- Real recordings: `rec/README.md` in the project. Check every frame for the
  account name.

## Checks

```bash
npm run lf cues <slug>                      # seconds
npm run lf stills <slug> hook:0.5 83.2      # beat:fraction or seconds; none = every beat
npm run lf scan <slug>                      # a tiny pass over the whole video
npm run lf render <slug>                    # 720p preview
npm run lf render <slug> 4k deliver         # the upload
```

- **Run `scan` before every full render.** It finds frames that throw.
- Stills cannot show motion. For a report like "it snaps", measure positions
  over consecutive frames before naming a cause.
- `npm run check` treats these scenes as decoration, so it mostly sees nothing.
  Read the stills.
- Rendering uses the GPU. One heavy GPU job at a time, with Unity closed.
- Report progress on long renders, and say where the log is.

## Music

One track per stretch, changing on section cuts, set in `music.tsx`: upbeat
under peaks, lofi under explanations, silence before the biggest moment. Voice
at -16 LUFS, music at -29 to -32. Enter on a bar line from
`npm run analyse-music`. The user supplies tracks in `public/music/<mood>/`.
**Write source and licence into `credits.md` when a file arrives.** For
`handmade-exe` that was left to the end and was still missing after upload.

## Release

- The file to upload is `out/<slug>/deliver/<slug>.mp4`, with the `.srt` next to
  it. **`npm run clean <slug>` empties `qa/`** and `clean -- --renders` deletes
  every render, so check `deliver/` holds the final cut first.
- **Title as a question or a challenge.** The topic has demand; a flat
  description of it does not get the click.
- **Thumbnail:** one object, three words at most, readable at phone size. Have
  two or three ready and use YouTube's own A/B test from the upload on, because
  a manual swap cannot be told apart from a change in audience.
- **Reading the numbers:** a "view" counts from the start of playback, so use
  engaged views and watch time. Retention lags by one or two days. Check how
  many viewers a curve covers before drawing conclusions from it.

## What to keep improving

Add what each upload teaches, and change the rules if the numbers say so.

- `handmade-exe`: 4:58 plus a 53 s outro. Liked: the idea and the animations.
  Disliked: a script that sounded AI-written, and pacing that never let
  up, above all while the bytes were typed.
