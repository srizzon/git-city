# Wrapped sound

Every story has sound. The music only sets the mood; the effects carry the moments, so they have
to land on the frame and sound like one family. Build cues with `px/sound.ts`; the engine is
`music.ts` (samples, the bus, the music ducking) and `synth.ts` (the tuned sounds).

## The family

- One bus for every effect: a light compressor and a shared small room, so nothing sounds pasted on.
- Tuned sounds (`pop`, `tick`, `text`, `chime`, `blip`, `up`, `down`, `riser`, `tease`) play notes of
  the chapter's key, pentatonic. Each chapter's tonic comes from its track (detected): boot C,
  numbers G, city A, letter E. Never a pitch outside the key.
- Recorded foley only where the picture shows the thing: `typing` (a keyboard), `pen` (a signature),
  `dive` (the camera moving through space), `scatter` (many dots lighting at once), `slam` / `punch`
  / `lock` (as the layer of a hit), `gameover` / `win` (game screens), `stars` (stars counting),
  `boot` (the start).

## A story's sound, in order

1. **Entrance.** The first thing on screen gets a sound: a headline gets `text`; a tease screen
   (a hook or a question, nothing revealed yet) gets `tease` plus `text` on its lines.
2. **Motion.** Each motion the eye follows: things appearing one by one → `pops` (walking up the
   scale, first 10 only); a counting number → `ticks`; the camera moving → `dive`; a game → `blip`.
3. **The reveal.** At most one `hit` per story, on the frame the hero lands (the overshoot's start,
   the slam, the lock), never when it starts moving. A build of 0.6 s or more (a count, a zoom)
   gets a `riser` that peaks exactly on that frame. A second landing on the same screen is a
   `chime`, not another hit.
4. **The after.** Lines that fade in after the reveal: `text`, quiet (gain 0.6), at most two.

## Rules

- Times come from the story's own constants (T0, END, LAND, the stagger formula), never typed by
  hand. Sound and picture can't drift.
- Hierarchy: the hit is the only loud thing. Pops ≤ 0.7, ticks ≤ 0.6, text ≤ 1 (it's quiet by
  design). Only the hit ducks the music.
- Repetition tires the ear: repeated sounds walk up the scale, bursts stop after 10, ticks cap at
  ~22 a second.
- No sound on navigation (page turn, back) or on buttons. The next story's entrance is the transition.
- A hit lands alone: wrap a crowded reveal's cues in `clear()` so nothing but text sounds in the
  0.25 s after it.
- Typing text letter by letter → `ticks(..., { sfx: "key" })`; a clock → `ticks(..., { climb: false })`.
- Silence is allowed between beats; it makes the hit land. Don't fill every frame.
- A tap that finishes an animation skips the cues it jumps over (the player does this).
