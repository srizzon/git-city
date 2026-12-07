# Wrapped sound

The music carries the Wrapped, as in Spotify's. Effects are few and specific: each story gets one
signature sound, taken from the object on screen (a knock for the door, an elevator ding for the
level). There is no shared kit of pops and ticks. The spotting sheet Sam approved on 2026-12-07 lists
every story's sound and why: https://claude.ai/artifact/FDa33GJhh83Lx3tnuz6g2P

The engine is `music.ts`. Cue builders are in `px/sound.ts`, and the samples in
`public/sounds/wrapped/sfx/` (made with ElevenLabs).

## Rules

1. **One signature sound per story, recorded-style, of what's on screen.** A new story gets its own
   sample. Don't reuse another story's sound to fill a gap.
2. **Three big hits in the whole Wrapped:** the total, the #1 repo and the dev's card. Only these
   three duck the music (`duck`) and add the `sub` under the hit.
3. **Hooks muffle the music; the reveal opens it.** A hook cues `muffle` at 0. The reveal that
   answers it cues `open` on its landing frame. The player opens the music at the start of every
   story that has no `open` of its own, so a muffle never leaks into the next chapter.
4. **The music already carries the motion.** Things appearing one by one get no sound each. Text
   landing gets none.
5. **A sound repeats only when the repetition means something:** the #3/#2/#1 countdown (one step
   higher each rank), the snake eating, the knocks, the clock. Repeats vary a little in `rate` and
   cap at about ten.
6. **No sound on taps, page turns or buttons.** The language guess is the one exception: it's an
   answer. The music steps back under the share sheet (`shade`).

## Timing

- Times come from the story's own constants, never typed by hand, so sound and picture can't drift.
- A hit cue goes on the landing frame, not on the frame where the motion starts.
- `bed(at, sample, len)` plays a hum, rewind or typing only while its motion lasts, then fades out.
- `into(at, sample)` ends a building sound (`plunge`, `grow`) exactly on `at`. Its length lives in
  `LEN` in `px/sound.ts`: update it if the file is recut.
- `dim` steps the music back under a long effect that leads, such as the rewinds.

## Making a new sound

Generate two or three takes and pick one from its waveform and spectrogram. A single hit should have
one clean attack; a build should rise to its end. Then cut it with ffmpeg:

- one-shots: trim the leading silence and peak-normalise to −1 dBFS;
- beds: loudnorm to −24 LUFS.

Record the story with sound and check that every cue lands on its frame before shipping it.
