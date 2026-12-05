// The Wrapped's soundtrack: one track per chapter (the boot, the numbers, the city, the letter),
// crossfaded when the chapter changes. Browsers only play sound after a gesture, so nothing starts
// until the first tap. Volume goes through Web Audio because iOS ignores an <audio>'s volume, and
// the audio session is set to "playback" so iPhones on silent still play it, like a video would.
// The tracks are ours, made with ElevenLabs Music.

export const TRACKS = ["boot", "numbers", "city", "letter"] as const;
export type Track = (typeof TRACKS)[number];

const FADE = 0.8;
const LEVEL = 0.7;
const KEY = "wrapped-sound";

type Voice = { el: HTMLAudioElement; gain: GainNode };

export class Music {
  private ctx: AudioContext | null = null;
  private voices = new Map<Track, Voice>();
  private current: Track | null = null;
  private want: Track = "boot";
  on: boolean;

  constructor() {
    this.on = typeof localStorage === "undefined" || localStorage.getItem(KEY) !== "off";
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
    this.play(this.want);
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
    this.ctx!.createMediaElementSource(el).connect(gain).connect(this.ctx!.destination);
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
