// The Wrapped's tuned sounds, made in Web Audio at play time: pops, ticks, chimes, risers, the
// low hit under a reveal. Every pitched one is a note of the current chapter's key (pentatonic, so
// any two notes sound fine together and over the music). Foley (typing, a pen, a slam) are samples;
// see music.ts. Rules for using them are in SOUND.md.

/** Major pentatonic steps; degree 0 is the chapter's tonic, 5 the octave above. */
const PENT = [0, 2, 4, 7, 9];
const freq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
/** The note `degree` steps up the pentatonic from `tonic` (a MIDI note). */
export const noteOf = (tonic: number, degree: number) => tonic + 12 * Math.floor(degree / 5) + PENT[((degree % 5) + 5) % 5];

export type Synth = "pop" | "tick" | "text" | "chime" | "blip" | "up" | "down" | "riser" | "sub" | "tease" | "knock" | "key";

interface Voice {
  ctx: AudioContext;
  out: AudioNode;
  at: number;
  /** MIDI note to play. */
  midi: number;
  gain: number;
  /** Riser and tease length, seconds. */
  dur: number;
  noise: AudioBuffer;
}

function env(ctx: AudioContext, at: number, peak: number, attack: number, decay: number) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
  return g;
}
function osc(ctx: AudioContext, type: OscillatorType, f: number, at: number, len: number) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, at);
  o.start(at);
  o.stop(at + len + 0.05);
  return o;
}
function filter(ctx: AudioContext, type: BiquadFilterType, f: number, q = 0.7) {
  const b = ctx.createBiquadFilter();
  b.type = type;
  b.frequency.value = f;
  b.Q.value = q;
  return b;
}
function noiseSrc(v: Voice, len: number) {
  const s = v.ctx.createBufferSource();
  s.buffer = v.noise;
  s.start(v.at, Math.random() * 0.5);
  s.stop(v.at + len + 0.05);
  return s;
}

/** A soft round pop: something appears (a face, a badge, a tile). */
function pop(v: Voice) {
  const { ctx, at } = v, f = freq(v.midi);
  const o = osc(ctx, "sine", f * 1.5, at, 0.2);
  o.frequency.exponentialRampToValueAtTime(f, at + 0.03);
  const o2 = osc(ctx, "triangle", f * 2, at, 0.12);
  const g = env(ctx, at, 0.32 * v.gain, 0.003, 0.16), g2 = env(ctx, at, 0.07 * v.gain, 0.002, 0.08);
  const lp = filter(ctx, "lowpass", 5000);
  o.connect(g).connect(lp);
  o2.connect(g2).connect(lp);
  lp.connect(v.out);
}

/** A short tuned tick: one step of a counting number. */
function tick(v: Voice) {
  const { ctx, at } = v;
  const o = osc(ctx, "square", freq(v.midi), at, 0.05);
  const bp = filter(ctx, "bandpass", freq(v.midi) * 2, 2.5);
  const g = env(ctx, at, 0.35 * v.gain, 0.001, 0.035);
  o.connect(bp).connect(g).connect(v.out);
}

/** A knuckle on a door: a short low thump with a bit of wood, dry, so a double knock stays two. */
function knock(v: Voice) {
  const { ctx, at } = v;
  const o = osc(ctx, "sine", 190, at, 0.1);
  o.frequency.exponentialRampToValueAtTime(110, at + 0.06);
  const g = env(ctx, at, 0.5 * v.gain, 0.002, 0.07);
  o.connect(g).connect(v.out);
  const n = noiseSrc(v, 0.05);
  const bp = filter(ctx, "bandpass", 900, 1.5);
  const gn = env(ctx, at, 0.25 * v.gain, 0.001, 0.035);
  n.connect(bp).connect(gn).connect(v.out);
}

/** One key of a keyboard: a small plastic click, for text typing out letter by letter. */
function key(v: Voice) {
  const { ctx, at } = v;
  const n = noiseSrc(v, 0.03);
  const bp = filter(ctx, "bandpass", 2600 + Math.random() * 900, 2);
  const gn = env(ctx, at, 0.22 * v.gain, 0.001, 0.022);
  n.connect(bp).connect(gn).connect(v.out);
  const o = osc(ctx, "sine", 520 + Math.random() * 80, at, 0.03);
  const g = env(ctx, at, 0.05 * v.gain, 0.001, 0.02);
  o.connect(g).connect(v.out);
}

/** A line of text lands: a breath of air and a quiet tone, barely there. */
function text(v: Voice) {
  const { ctx, at } = v;
  const o = osc(ctx, "sine", freq(v.midi), at, 0.35);
  const g = env(ctx, at, 0.14 * v.gain, 0.012, 0.3);
  o.connect(g).connect(v.out);
  const n = noiseSrc(v, 0.06);
  const hp = filter(ctx, "highpass", 3500);
  const gn = env(ctx, at, 0.045 * v.gain, 0.002, 0.05);
  n.connect(hp).connect(gn).connect(v.out);
}

/** An FM bell, one note: the sweetener on top of a reveal. */
function bell(v: Voice, midi: number, at: number, gain: number) {
  const { ctx } = v, f = freq(midi);
  const car = osc(ctx, "sine", f, at, 1.6), mod = osc(ctx, "sine", f * 3.5, at, 1.6);
  const idx = ctx.createGain();
  idx.gain.setValueAtTime(f * 1.2, at);
  idx.gain.exponentialRampToValueAtTime(1, at + 0.9);
  mod.connect(idx).connect(car.frequency);
  const g = env(ctx, at, 0.16 * gain, 0.004, 1.4);
  car.connect(g).connect(v.out);
}
/** Three bell notes up the chord: a reveal's sparkle. */
function chime(v: Voice) {
  [0, 2, 4].forEach((d, k) => bell(v, noteOf(v.midi, d) + 12, v.at + k * 0.055, v.gain * (1 - k * 0.15)));
}

/** An 8-bit blip, for the game moments (the snake, a level). */
function blip(v: Voice) {
  const { ctx, at } = v, f = freq(v.midi);
  const o = osc(ctx, "square", f, at, 0.08);
  o.frequency.exponentialRampToValueAtTime(f * 1.25, at + 0.05);
  const lp = filter(ctx, "lowpass", 3200);
  const g = env(ctx, at, 0.18 * v.gain, 0.002, 0.07);
  o.connect(lp).connect(g).connect(v.out);
}
/** Two blips up (a level up) or down (something ends). */
function step(v: Voice, dir: 1 | -1) {
  blip(v);
  blip({ ...v, at: v.at + 0.075, midi: noteOf(v.midi, dir * 2) });
}

/** Tension into a hit: filtered noise and a tone sweeping up, ending exactly at `at + dur`. */
function riser(v: Voice) {
  const { ctx, at, dur } = v, end = at + dur;
  const n = noiseSrc(v, dur);
  const bp = filter(ctx, "bandpass", 300, 1.2);
  bp.frequency.setValueAtTime(300, at);
  bp.frequency.exponentialRampToValueAtTime(5000, end);
  const gn = ctx.createGain();
  gn.gain.setValueAtTime(0.0001, at);
  gn.gain.exponentialRampToValueAtTime(0.22 * v.gain, end - 0.02);
  gn.gain.exponentialRampToValueAtTime(0.0001, end + 0.03);
  n.connect(bp).connect(gn).connect(v.out);
  const o = osc(ctx, "sawtooth", freq(v.midi - 12), at, dur);
  o.frequency.exponentialRampToValueAtTime(freq(v.midi + 12), end);
  const lp = filter(ctx, "lowpass", 900);
  const go = ctx.createGain();
  go.gain.setValueAtTime(0.0001, at);
  go.gain.exponentialRampToValueAtTime(0.05 * v.gain, end - 0.02);
  go.gain.exponentialRampToValueAtTime(0.0001, end + 0.03);
  o.connect(lp).connect(go).connect(v.out);
}

/** The low body under a reveal: a short sine drop you feel more than hear. */
function sub(v: Voice) {
  const { ctx, at } = v;
  const o = osc(ctx, "sine", 70, at, 0.7);
  o.frequency.exponentialRampToValueAtTime(38, at + 0.45);
  const g = env(ctx, at, 0.55 * v.gain, 0.004, 0.6);
  o.connect(g).connect(v.out);
}

/** A tease screen (a question, a hook): a low swell in the key that leaves the question hanging. */
function tease(v: Voice) {
  const { ctx, at, dur } = v;
  const lp = filter(ctx, "lowpass", 700);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(0.09 * v.gain, at + dur * 0.45);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  for (const d of [-4, 4]) {
    const o = osc(ctx, "sawtooth", freq(v.midi - 24), at, dur);
    o.detune.value = d;
    o.connect(lp);
  }
  const o5 = osc(ctx, "sine", freq(v.midi - 12 + 7), at, dur);
  o5.connect(lp);
  lp.connect(g).connect(v.out);
}

export function synth(kind: Synth, v: Voice) {
  if (kind === "pop") pop(v);
  else if (kind === "tick") tick(v);
  else if (kind === "text") text(v);
  else if (kind === "chime") chime(v);
  else if (kind === "blip") blip(v);
  else if (kind === "up") step(v, 1);
  else if (kind === "down") step(v, -1);
  else if (kind === "riser") riser(v);
  else if (kind === "sub") sub(v);
  else if (kind === "knock") knock(v);
  else if (kind === "key") key(v);
  else tease(v);
}

/** White noise, made once, for the risers and the air on text. */
export function makeNoise(ctx: AudioContext) {
  const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

/** A small room: a generated impulse, so every effect sits in the same space. */
export function makeRoom(ctx: AudioContext) {
  const len = Math.floor(ctx.sampleRate * 1.1);
  const b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
  }
  return b;
}
