import type { Cue, Sample } from "../music";

// Builders for a story's sound cues (see SOUND.md for the rules). Every time passed in comes from the
// same constants the story draws with, so sound and picture can't drift apart.

/** A number counting up between t0 and t1: a tick each time `value(t)` changes, at most ~22 a
 * second, the pitch climbing up the scale as the count climbs. `climb: false` keeps one pitch (a
 * clock); `sfx: "key"` makes each step a keyboard click (text typing out). */
export function ticks(t0: number, t1: number, value: (t: number) => number, gain = 0.6, opts: { climb?: boolean; sfx?: "tick" | "key" } = {}): Cue[] {
  const climb = opts.climb ?? true, sfx = opts.sfx ?? "tick";
  const out: Cue[] = [];
  let last = value(t0), lastAt = -1;
  for (let t = t0; t <= t1; t += 1 / 240) {
    const n = value(t);
    if (n !== last && t - lastAt >= 0.045) {
      out.push({ at: t, sfx, note: climb ? Math.round(((t - t0) / Math.max(0.001, t1 - t0)) * 7) : 3, gain });
      lastAt = t;
    }
    last = n;
  }
  return out;
}

/** Things appearing one after another (faces, badges, tiles, bars): a pop each, walking up the
 * scale. Past `max` they blur into the ones before, so only the first `max` sound. */
export function pops(times: number[], gain = 0.7, from = 0, max = 10): Cue[] {
  return times.slice(0, max).map((at, k) => ({ at, sfx: "pop", note: from + k, gain: gain * (1 - (k / max) * 0.4) }));
}

/** A headline line lands. */
export const text = (at: number, note = 2, gain = 1): Cue => ({ at, sfx: "text", note, gain });

/** Tension into a hit at `hitAt`: starts `dur` before and peaks on it. Only for builds of 0.6s+. */
export const riser = (hitAt: number, dur = 0.8, gain = 0.8): Cue => ({ at: Math.max(0, hitAt - dur), sfx: "riser", dur: Math.min(dur, hitAt), gain });

/** The story's one big moment: the recorded `layer` + a low sub + a chime in the key, music ducked. */
export const hit = (at: number, layer: Sample = "punch", gain = 1): Cue => ({ at, sfx: "hit", layer, gain });

/** Drops the cues that crowd a hit: anything but text within `gap` seconds after it, so the hit
 * lands alone. */
export function clear(cues: Cue[], gap = 0.25): Cue[] {
  const hits = cues.filter((c) => c.sfx === "hit").map((c) => c.at);
  return cues.filter((c) => c.sfx === "hit" || c.sfx === "text" || !hits.some((h) => c.at > h && c.at - h < gap));
}

/** A tease screen (a question, a hook): a low swell that leaves it hanging. */
export const tease = (at = 0.05, dur = 2.6, gain = 1): Cue => ({ at, sfx: "tease", dur, gain });

/** A smaller landing than `hit`: a chime alone, for a second reveal on the same screen. */
export const chime = (at: number, note = 0, gain = 0.8): Cue => ({ at, sfx: "chime", note, gain });
