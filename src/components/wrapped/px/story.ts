import type { G } from "./core";
import type { View } from "./view";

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
}

export interface Motion {
  draw: (g: G, t: number) => void;
  dispose?: () => void;
}

export interface StoryDef {
  id: string;
  /** Skip the story for devs without the data it needs. */
  when?: (v: View) => boolean;
  /** A story made to be posted: the share button shows this many seconds in, once the reveal is done. */
  share?: number;
  /** A chapter screen: dropped when none of the stories after it play. */
  chapter?: boolean;
  make: (ctx: StoryCtx) => Motion;
}
