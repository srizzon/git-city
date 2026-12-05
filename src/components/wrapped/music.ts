// The Wrapped's soundtrack: one track per chapter (the boot, the numbers, the city, the letter),
// crossfaded when the chapter changes. Browsers only play sound after a gesture, so nothing starts
// until the first tap. Volume goes through Web Audio because iOS ignores an <audio>'s volume, and
// the audio session is set to "playback" so iPhones on silent still play it, like a video would.
// The tracks and the sound effects are ours, made with ElevenLabs. Effects fire on cues that each
// story times to its own animation (see Cue in story.ts); a strong one ducks the music under it.

export const TRACKS = ["boot", "numbers", "city", "letter"] as const;
export type Track = (typeof TRACKS)[number];

const FADE = 0.8;
/** The music sits under the effects: they carry the moments. */
const LEVEL = 0.45;
export const SFX = ["boot", "scatter", "counter", "dive", "lock", "typing", "levelup", "slam", "eat", "gameover", "win", "badge", "stars", "punch", "pen", "swipe"] as const;
export type Sfx = (typeof SFX)[number];
const KEY = "wrapped-sound";

type Voice = { el: HTMLAudioElement; gain: GainNode };

export class Music {
  private ctx: AudioContext | null = null;
  private voices = new Map<Track, Voice>();
  private current: Track | null = null;
  private want: Track = "boot";
  private buffers = new Map<Sfx, AudioBuffer>();
  private music: GainNode | null = null;
  on: boolean;

  // The effects download while the year loads, so the first tap's sound is ready; they decode
  // once there is an audio context (after that tap).
  private raw = new Map<Sfx, Promise<ArrayBuffer | null>>();
  private pending: { n: Sfx; gain: number; duck: boolean; at: number } | null = null;

  constructor() {
    this.on = typeof localStorage === "undefined" || localStorage.getItem(KEY) !== "off";
    if (typeof window !== "undefined")
      for (const n of SFX) this.raw.set(n, fetch(`/sounds/wrapped/sfx/${n}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null));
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
    this.music.connect(this.ctx.destination);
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

  /** One effect, now. `duck` lowers the music under it for a moment. */
  sfx(n: Sfx, gain = 1, duck = false) {
    const ctx = this.ctx, buf = this.buffers.get(n);
    if (!ctx || !this.on) return;
    // Still decoding (the very first sounds): play it as soon as it's in, if that's soon.
    if (!buf) {
      this.pending = { n, gain, duck, at: performance.now() };
      return;
    }
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buf;
    g.gain.value = gain;
    src.connect(g).connect(ctx.destination);
    src.start();
    if (duck && this.music) {
      const now = ctx.currentTime, m = this.music.gain;
      m.cancelScheduledValues(now);
      m.setValueAtTime(m.value, now);
      m.linearRampToValueAtTime(0.35, now + 0.05);
      m.linearRampToValueAtTime(1, now + Math.min(1.6, buf.duration + 0.4));
    }
  }

  private load(n: Sfx) {
    this.raw
      .get(n)
      ?.then((b) => (b && this.ctx ? this.ctx.decodeAudioData(b.slice(0)) : null))
      .then((buf) => {
        if (!buf) return;
        this.buffers.set(n, buf);
        const p = this.pending;
        if (p?.n === n && performance.now() - p.at < 600) {
          this.pending = null;
          this.sfx(p.n, p.gain, p.duck);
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
