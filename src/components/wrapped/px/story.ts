import type { G } from "./core";
import type { View } from "./view";
import type { Card } from "./cards";
import type { Cue } from "../music";

// The contract every story follows. A story draws on the 360x640 canvas from its own
// clock `t` (seconds since it started, paused while the viewer holds the screen), and may put
// DOM controls (quiz buttons, a slider, share buttons) in `host`, an overlay laid out in the
// same 360x640 units. Controls must stopPropagation on pointerdown/click so taps on them
// don't move to the next story.

export interface StoryCtx {
  v: View;
  /** The dev's avatar, CORS-clean. */
  img: HTMLImageElement;
  /** Overlay for DOM controls, 360x640 units, emptied when the story leaves. */
  host: HTMLElement;
  /** The story clock in seconds (same as `t` in draw). */
  now: () => number;
  /** Opens the card picker (the summary story's Share button). */
  openShare: () => void;
  /** Saves the summary card image (the summary story's Save button). */
  saveSummary: () => void;
  /** Plays a sound now, for what the viewer does (a quiz answer, a drag); timed sounds go in Motion.cues. */
  sound: (c: Cue) => void;
}

/** A sound timed to the animation (see Cue in music.ts and SOUND.md): plays when the story's clock
 * passes `at`. A tap that finishes the animation skips the cues it jumps over. */
export type { Cue };

export interface Motion {
  draw: (g: G, t: number) => void;
  cues?: Cue[];
  dispose?: () => void;
  /** Seconds until the animation is over; the action buttons rise in after it. */
  end?: number;
}

export interface StoryDef {
  id: string;
  /** Skip the story for devs without the data it needs. */
  when?: (v: View) => boolean;
  /** A story made to be posted: the share button shows this many seconds in, once the reveal is done. */
  share?: number;
  /** When the value is weak for this dev, hide the share button (rule 4 in index-c.ts). */
  shareIf?: (v: View) => boolean;
  /** The share cards (9:16, made for Instagram): Share opens them in a carousel instead of
   * exporting the screen, like Spotify's share sheet. */
  cards?: (v: View) => Card[];
  /** Picks up the previous story's last frame, so going forward into it cuts in place instead of sliding. */
  continues?: boolean;
  make: (ctx: StoryCtx) => Motion;
}
