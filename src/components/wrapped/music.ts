import { makeNoise, makeRoom, noteOf, synth, type Synth } from "./synth";

// The Wrapped's soundtrack: one track per chapter (the boot, the numbers, the city, the letter),
// crossfaded when the chapter changes. Browsers only play sound after a gesture, so nothing starts
// until the first tap. Volume goes through Web Audio because iOS ignores an <audio>'s volume, and
// the audio session is set to "playback" so iPhones on silent still play it, like a video would.
// The tracks and the sound effects are ours, made with ElevenLabs. Effects fire on cues that each
// story times to its own animation (see Cue below and SOUND.md); a strong one ducks the music under it.

export const TRACKS = ["boot", "numbers", "city", "letter"] as const;
export type Track = (typeof TRACKS)[number];

const FADE = 0.8;
/** The music sits under the effects: they carry the moments. */
const LEVEL = 0.45;
/** Foley, recorded: things a synth can't fake. */
export const SFX = [
  "static", "enter", "slam", "knock-a", "knock-b", "creak", "faces", "elevator", "ding",
  "plunge", "latch", "rewind", "tapestop", "typing", "grow", "ping", "drawer", "stone", "switch", "server", "chatter", "relay",
  "sticker", "coins", "punch", "correct", "buzzer", "cardin", "flip", "shimmer", "clocktick", "clockbell",
  "amb-garage", "amb-office", "amb-night", "amb-dawn", "amb-evening", "chomp", "win", "gameover", "sonar", "needle", "stamp",
  "crumble", "packet", "steps", "doorbell", "flood", "cheer", "vhs", "click", "shuffle", "cardflip", "impact", "pen",
] as const;
export type Sample = (typeof SFX)[number];
/** Everything a cue can play: a sample, a tuned synth sound, or `hit`, the layered reveal
 * (the sample in `layer`, a low sub and a chime in the key, the music ducked under it). */
export type Sfx = Sample | Synth | "hit" | "muffle" | "open" | "dim";
/** Each chapter's key (detected from the track), as the MIDI note the tuned sounds start from. */
const TONIC: Record<Track, number> = { boot: 72, numbers: 67, city: 69, letter: 76 };

export interface Cue {
  /** Seconds on the story's clock. */
  at: number;
  sfx: Sfx;
  gain?: number;
  /** Pentatonic degree above the chapter's tonic (tuned sounds only); 5 is an octave up. */
  note?: number;
  /** Riser and tease length, seconds. A riser starts at `at` and peaks at `at + dur`. */
  dur?: number;
  /** Lower the music under it (the big moments; `hit` always does). */
  duck?: boolean;
  /** The recorded layer of a `hit`. */
  layer?: Sample;
  /** Samples: playback speed (1 = as recorded; small changes keep a repeated sound alive). */
  rate?: number;
  /** Samples: cut it after this many seconds, with a short fade (a hum that stops with the picture). */
  len?: number;
}
const KEY = "wrapped-sound";
/** The music's low-pass when open (nothing cut) and muffled (behind a wall). */
const OPEN_HZ = 20000, MUFFLE_HZ = 300, MUFFLE_LEVEL = 0.75;

type Voice = { el: HTMLAudioElement; gain: GainNode };

export class Music {
  private ctx: AudioContext | null = null;
  private voices = new Map<Track, Voice>();
  private current: Track | null = null;
  private want: Track = "boot";
  private buffers = new Map<Sample, AudioBuffer>();
  private music: GainNode | null = null;
  /** A low-pass on the music: closed while a hook holds something back, open on the reveal. */
  private lp: BiquadFilterNode[] = [];
  /** The music's level under the muffle (a wall also makes it quieter). */
  private wall: GainNode | null = null;
  /** Every effect goes through one bus: a light compressor and a shared small room. */
  private bus: AudioNode | null = null;
  private noise: AudioBuffer | null = null;
  on: boolean;

  // The effects download and decode while the year loads (an offline context needs no tap), so
  // the first story's sounds are ready on the first tap. Without one, they decode after that tap.
  private raw = new Map<Sample, Promise<ArrayBuffer | null>>();
  private pending: { c: Cue; at: number } | null = null;

  constructor() {
    this.on = typeof localStorage === "undefined" || localStorage.getItem(KEY) !== "off";
    if (typeof window === "undefined") return;
    const off = typeof OfflineAudioContext === "undefined" ? null : new OfflineAudioContext(1, 1, 44100);
    for (const n of SFX) {
      const got = fetch(`/sounds/wrapped/sfx/${n}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
      this.raw.set(n, got);
      if (off)
        void got
          .then((b) => (b ? off.decodeAudioData(b.slice(0)) : null))
          .then((buf) => buf && !this.buffers.has(n) && this.buffers.set(n, buf))
          .catch(() => {});
    }
  }

  /** Call from a tap or key press: the first one unlocks the sound. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "playback";
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.music = this.ctx.createGain();
    // Two low-passes in a row: a steep cut, so even a dark track clearly goes behind the wall.
    this.lp = [0, 1].map(() => {
      const f = this.ctx!.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = OPEN_HZ;
      f.Q.value = 0.8;
      return f;
    });
    this.wall = this.ctx.createGain();
    this.music.connect(this.lp[0]).connect(this.lp[1]).connect(this.wall).connect(this.ctx.destination);
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 3;
    comp.attack.value = 0.004;
    comp.release.value = 0.15;
    comp.connect(this.ctx.destination);
    const dry = this.ctx.createGain(), room = this.ctx.createConvolver(), wet = this.ctx.createGain();
    room.buffer = makeRoom(this.ctx);
    wet.gain.value = 0.16;
    dry.connect(comp);
    dry.connect(room).connect(wet).connect(comp);
    this.bus = dry;
    this.noise = makeNoise(this.ctx);
    this.play(this.want);
    for (const n of SFX) this.load(n);
  }

  /** The chapter on screen. Fades the old track out and the new one in, from its start. */
  play(t: Track) {
    this.want = t;
    if (!this.ctx || !this.on || t === this.current) return;
    const old = this.current ? this.voices.get(this.current) : null;
    this.current = t;
    const now = this.ctx.currentTime;
    if (old) {
      old.gain.gain.cancelScheduledValues(now);
      old.gain.gain.setValueAtTime(old.gain.gain.value, now);
      old.gain.gain.linearRampToValueAtTime(0, now + FADE);
      // Once faded, stop it, unless it became the current track again meanwhile.
      window.setTimeout(() => {
        if (this.voices.get(this.current as Track) !== old) old.el.pause();
      }, FADE * 1000 + 50);
    }
    const v = this.voice(t);
    v.el.currentTime = 0;
    v.gain.gain.cancelScheduledValues(now);
    v.gain.gain.setValueAtTime(0, now);
    v.gain.gain.linearRampToValueAtTime(LEVEL, now + FADE);
    void v.el.play().catch(() => {});
    // The next chapter's track loads while this one plays.
    const next = TRACKS[TRACKS.indexOf(t) + 1];
    if (next) this.voice(next);
  }

  /** Sound on or off; remembered for the next Wrapped. */
  toggle() {
    this.on = !this.on;
    localStorage.setItem(KEY, this.on ? "on" : "off");
    if (this.on) {
      const t = this.want;
      this.current = null;
      this.play(t);
    } else this.silence();
    return this.on;
  }

  /** Plays a cue now. */
  cue(c: Cue) {
    const ctx = this.ctx, bus = this.bus;
    if (!ctx || !bus) return;
    if (c.sfx === "muffle" || c.sfx === "open") return this.muffle(c.sfx === "muffle", c.dur);
    if (c.sfx === "dim") return this.dim(c.gain ?? 0.5, c.dur ?? 1);
    if (!this.on) return;
    const at = ctx.currentTime + 0.005, gain = c.gain ?? 1;
    const tonic = TONIC[this.current ?? this.want];
    if (c.sfx === "hit") {
      this.sample(c.layer ?? "punch", gain, c);
      synth("sub", { ctx, out: bus, at, midi: tonic, gain, dur: 0, noise: this.noise! });
      synth("chime", { ctx, out: bus, at: at + 0.02, midi: tonic, gain: gain * 0.9, dur: 0, noise: this.noise! });
      this.duck(0.9);
      return;
    }
    if ((SFX as readonly string[]).includes(c.sfx)) {
      this.sample(c.sfx as Sample, gain, c);
      if (c.duck) this.duck(this.buffers.get(c.sfx as Sample)?.duration ?? 1);
      return;
    }
    synth(c.sfx as Synth, { ctx, out: bus, at, midi: noteOf(tonic, c.note ?? 0), gain, dur: c.dur ?? 1, noise: this.noise! });
    if (c.duck) this.duck((c.dur ?? 0.6) + 0.2);
  }

  private sample(n: Sample, gain: number, c: Cue) {
    const ctx = this.ctx!, buf = this.buffers.get(n);
    // Still decoding (the very first sounds): play it as soon as it's in, if that's soon.
    if (!buf) {
      this.pending = { c, at: performance.now() };
      return;
    }
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buf;
    src.playbackRate.value = c.rate ?? 1;
    const now = ctx.currentTime;
    g.gain.setValueAtTime(gain, now);
    src.connect(g).connect(this.bus!);
    src.start(now);
    if (c.len) {
      g.gain.setValueAtTime(gain, now + Math.max(0, c.len - 0.12));
      g.gain.linearRampToValueAtTime(0, now + c.len);
      src.stop(now + c.len + 0.02);
    }
  }

  /** Closes the music's low-pass (a hook: the music sounds behind a wall) or opens it (the reveal).
   * Closing glides over `dur` seconds, opening snaps unless given a time. */
  muffle(on: boolean, dur?: number) {
    if (!this.ctx || !this.wall) return;
    const now = this.ctx.currentTime, to = on ? MUFFLE_HZ : OPEN_HZ, end = now + (dur ?? (on ? 0.5 : 0.08));
    if (Math.abs(this.lp[0].frequency.value - to) < 1) return;
    for (const p of [...this.lp.map((f) => f.frequency), this.wall.gain]) {
      p.cancelScheduledValues(now);
      p.setValueAtTime(p.value, now);
    }
    for (const f of this.lp) f.frequency.exponentialRampToValueAtTime(to, end);
    this.wall.gain.linearRampToValueAtTime(on ? MUFFLE_LEVEL : 1, end);
  }

  /** The music dips under a big moment and comes back. */
  /** The music steps back to `level` for `hold` seconds (a long effect, like a rewind, leads). */
  private dim(level: number, hold: number) {
    if (!this.ctx || !this.music) return;
    const now = this.ctx.currentTime, m = this.music.gain;
    m.cancelScheduledValues(now);
    m.setValueAtTime(m.value, now);
    m.linearRampToValueAtTime(level, now + 0.25);
    m.setValueAtTime(level, now + hold);
    m.linearRampToValueAtTime(1, now + hold + 0.5);
  }

  /** The share sheet is open: the music sits low under it, like Spotify's. */
  shade(on: boolean) {
    if (!this.ctx || !this.music) return;
    const now = this.ctx.currentTime, m = this.music.gain;
    m.cancelScheduledValues(now);
    m.setValueAtTime(m.value, now);
    m.linearRampToValueAtTime(on ? 0.35 : 1, now + 0.4);
  }

  private duck(len: number) {
    if (!this.ctx || !this.music) return;
    const now = this.ctx.currentTime, m = this.music.gain;
    m.cancelScheduledValues(now);
    m.setValueAtTime(m.value, now);
    m.linearRampToValueAtTime(0.3, now + 0.04);
    m.linearRampToValueAtTime(1, now + Math.min(1.8, len + 0.4));
  }

  private load(n: Sample) {
    this.raw
      .get(n)
      ?.then((b) => (b && this.ctx ? this.ctx.decodeAudioData(b.slice(0)) : null))
      .then((buf) => {
        if (!buf) return;
        if (!this.buffers.has(n)) this.buffers.set(n, buf);
        const p = this.pending;
        if (p && (p.c.sfx === n || p.c.layer === n) && performance.now() - p.at < 600) {
          this.pending = null;
          this.cue(p.c);
        }
      })
      .catch(() => {});
  }

  /** The tab went to the background: pause; back: resume where it was. */
  hold(away: boolean) {
    const v = this.current ? this.voices.get(this.current) : null;
    if (!v) return;
    if (away) v.el.pause();
    else if (this.on) void v.el.play().catch(() => {});
  }

  private silence() {
    for (const v of this.voices.values()) v.el.pause();
    this.current = null;
  }

  dispose() {
    this.silence();
    void this.ctx?.close();
    this.ctx = null;
  }

  private voice(t: Track): Voice {
    const had = this.voices.get(t);
    if (had) return had;
    const el = new Audio(`/sounds/wrapped/${t}.mp3`);
    el.loop = true;
    el.preload = "auto";
    el.crossOrigin = "anonymous";
    const gain = this.ctx!.createGain();
    gain.gain.value = 0;
    this.ctx!.createMediaElementSource(el).connect(gain).connect(this.music!);
    const v = { el, gain };
    this.voices.set(t, v);
    return v;
  }
}

/** Which track a story plays, by its place in the whole Wrapped: the opening boots up, the
 * year's numbers (from the volume hook) drive, the city (from the visitors) opens wide. The letter
 * and the cards after it celebrate. */
export function trackFor(id: string | null, order: string[]): Track {
  if (id == null) return "letter";
  const at = order.indexOf(id);
  if (at < order.indexOf("volume-hook")) return "boot";
  if (at < order.indexOf("visitors")) return "numbers";
  return "city";
}
