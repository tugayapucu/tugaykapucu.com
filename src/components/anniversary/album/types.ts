// Data shapes for the album. The real content (names, lines, dates) is loaded as data,
// so the code itself stays generic.

import type { CharacterId } from "../characters";

/** Who is speaking: a key into `Album.cast`. */
export type CastId = string;

export type CastMember = {
  name: string;
  /** Which pixel sprite to draw, if any. */
  sprite?: CharacterId;
  /** Bubble colour for chat lines. */
  color: string;
};

export type ChatMessage = { from: CastId; text: string; time?: string };

export type Beat =
  | { type: "chat"; messages: ChatMessage[] }
  /** Typed-out text; with `heading` it is shown as a signed note (who · when). */
  | { type: "narration"; text: string; heading?: string }
  | { type: "titleCard"; text: string; subtitle?: string }
  /**
   * Mini-game: tapping "Yükle" fills a bar (it also creeps on its own) while the clock runs
   * from `from` to `to`. `lines` pop up when the bar passes `at` (0–1).
   */
  | {
      type: "upload";
      file: string;
      deadline: string;
      from: string;
      to: string;
      lines?: { at: number; from: CastId; text: string }[];
    }
  /** A sticker is earned and stuck into the album. */
  | { type: "sticker"; id: string; caption: string }
  /** Tap `button` and `text` is typed into a message box (a second tap finishes it), then sent; `then` follows. */
  | {
      type: "compose";
      from: CastId;
      button: string;
      text: string;
      time?: string;
      then?: ChatMessage[];
      /** Optional blinking battery label in the message box (e.g. "%1"). */
      battery?: string;
    }
  /** One big button that moves straight on (e.g. "Gel"). */
  | { type: "prompt"; button: string; hint?: string }
  /** Tap the moon to make it grow; finishes after `taps` taps. */
  | { type: "moon"; taps: number; caption?: string }
  /**
   * Hold the button (or tap it repeatedly) and `runner` runs to the goal while the message
   * stretches ("Geliyor" + more and more u's + "m"); at the goal it is sent as a bubble.
   */
  | { type: "run"; runner: CastId; base: string; stretch: string; end: string; maxStretch: number; time?: string; goal: string }
  /** A pine tree that is almost done: tap to hang the last ornament. */
  | { type: "tree"; button: string; caption?: string }
  /** A bridge over dark water: each tap lights the next lamp; finishes when all are lit. */
  | { type: "lights"; lamps: number; hint: string; caption?: string }
  /**
   * One tap plays the whole beat: the bar climbs to `stall`, `hesitant` stands up and sits back
   * down, `nudger` nudges them, the bar fills, and `quote` appears under it.
   */
  | {
      type: "courage";
      label: string;
      button: string;
      stall: number;
      hesitant: CastId;
      nudger: CastId;
      captions: { stand: string; sit: string; nudge: string };
      quote?: { from: CastId; text: string; date: string };
    }
  /**
   * Drag the minute hand around the clock (or tap `button` for +15 min) from `from` to an hour
   * later; at each stop the given person "talks" on stage.
   */
  | { type: "clock"; from: string; hint: string; button: string; stops: { minute: number; from: CastId }[] }
  /** Drag one hand onto the other (or tap `button`); hearts when they meet. */
  | { type: "join"; hint: string; button: string; done: string; icons?: { left: string; right: string; joined: string } }
  /**
   * A dark scene with a torch: move the light with a finger (or tap a hiding spot) to find
   * `target`, who hides behind spot number `hidden`; a short play-fight with `partner` follows.
   */
  | {
      type: "search";
      target: CastId;
      partner: CastId;
      spots: { icon: string; label: string }[];
      hidden: number;
      hint: string;
      found: string;
    }
  /**
   * A voice note from `from` (tap to play, `caption` appears), then a statue of `subject`:
   * hold `pour` to pour concrete, which runs out at `maxFill` of the statue.
   */
  | {
      type: "statue";
      from: CastId;
      subject: CastId;
      caption: string;
      play: string;
      pour: string;
      done: string;
      maxFill: number;
    }
  /** One tap sends a token (default 🎤) along a dotted path through the nodes, one by one. */
  | { type: "travel"; nodes: { icon: string; label: string }[]; button: string; done: string; token?: string }
  /** Tap the lamppost (or the button) `kicks` times; the kicker kicks it each time. */
  | { type: "kick"; kicker: CastId; kicks: number; hint: string; button: string }
  /** Drag in circles (or tap the button) to run `runner` around the room `laps` times. */
  | { type: "laps"; runner: CastId; laps: number; hint: string; button: string; done: string }
  /** Drag something up out of a pocket (or tap the button). */
  | { type: "pocket"; hint: string; button: string; label: string; icon?: string }
  /** A name wheel: swipe (or tap the arrows) through the names; each has a caption; ends on the last one. */
  | { type: "picker"; label: string; names: { name: string; caption?: string }[]; hint: string }
  /** A ticket with a perforation: swipe along it (or tap the button) to tear off the stub. */
  | { type: "tear"; lines: string[]; hint: string; button: string }
  /** Cinema: drag the leg over the popcorn wall (or tap), then tap to kiss. */
  | { type: "cinema"; hint: string; legButton: string; kissButton: string; over: string; kissed: string }
  /** Swipe up (or tap) to throw the caps. */
  | { type: "caps"; hint: string; button: string; done: string }
  /** Tap to send bursts of messages until the counter reaches `target`; `start`/`end` lines show at both ends. */
  | { type: "counter"; target: number; label: string; button: string; start: ChatMessage; end: ChatMessage }
  /** A sealed envelope: drag the flap up (or tap) to read `result`; `then` lines follow. */
  | { type: "envelope"; label: string; date: string; result: string; button: string; then?: ChatMessage[] }
  /** A bus moving stop by stop (swipe or tap); `stops[i]` lines appear on arrival; the last stop opens the doors. */
  | { type: "bus"; stops: ChatMessage[][]; hint: string; button: string; done: string }
  /** A cake with a candle: swipe up on the flame (or tap) to blow it out. */
  | { type: "candle"; hint: string; button: string; done: string }
  /** A corkboard: tap each pinned note to turn it over and read the line on its back. */
  | { type: "pinboard"; hint: string; notes: { from: CastId; text: string; date: string }[] }
  /** An optical answer sheet: hold the marked bubble (or tap the button) to fill it; each row shows the next line. */
  | { type: "optic"; label: string; hint: string; button: string; lines: ChatMessage[] }
  /**
   * A live-location map: drag the dot (or tap the button) toward the pin; `lines` appear as it gets
   * closer (`at` 0–1); the last ones on arrival.
   */
  | {
      type: "locate";
      dot: string;
      pin: string;
      pinLabel: string;
      hint: string;
      button: string;
      done: string;
      lines: { at: number; from: CastId; text: string; time?: string }[];
      /** Label at the starting point. */
      fromLabel?: string;
      /** The dot can't get further than this (0–1): the route stops there with `stopLabel`. */
      stopAt?: number;
      stopLabel?: string;
    }
  /** A ranked list: drag item `target` to the top (or tap the button to move it up); `then` lines follow. */
  | { type: "rank"; label: string; items: string[]; target: number; hint: string; button: string; then?: ChatMessage[] }
  /** A hand: sweep a finger over the nails (or tap the button) to paint them; `then` lines follow. */
  | { type: "nails"; color: string; hint: string; button: string; done: string; then?: ChatMessage[] }
  /** An ice rink: swipe or tap ◀ ▶ to steer `skater` between lanes past `cones` cones (bumping one is fine). */
  | { type: "skate"; skater: CastId; cones: number; label: string; hint: string; done: string }
  /** Two or more options side by side; whichever is tapped, option `pick` is the one chosen that day. */
  | { type: "choice"; options: { icon: string; label: string }[]; pick: number; hint: string; other: string; then?: ChatMessage[] }
  /** A picnic: swipe the blanket open (or tap), then tap each item onto it. */
  | { type: "picnic"; items: { icon: string; label: string }[]; hint: string; button: string; done: string }
  /** A card from earlier in the album gets a stamp: tap or press the stamp onto it. */
  | { type: "stamp"; card: string; from?: string; stamp: string; hint: string; button: string }
  /** Someone dozes in class: swipe sideways or tap to nudge them awake `nudges` times. */
  | { type: "doze"; sleeper: CastId; nudger: CastId; nudges: number; hint: string; button: string; done: string }
  /** Ticket stubs: tap (or swipe down) each one into the ticket pocket; each earns sticker `id`. */
  | { type: "tickets"; tickets: { id: string; title: string; line: string }[]; hint: string; done: string }
  /** A wall calendar: swipe (or tap) to turn the months; it locks on month `lockAt`. */
  | { type: "calendar"; year: string; months: string[]; lockAt: number; hint: string; button: string; done: string }
  /** A sunbed on the sand: hold (or tap) to let the sea come in; `lines` appear as it fills (`at` 0–1). */
  | { type: "sea"; hint: string; button: string; done: string; lines: { at: number; from: CastId; text: string; time?: string }[] }
  /** A dial of months: drag in circles (or tap) to move one month per turn; `lines[i]` appear on month i. */
  | { type: "dial"; months: string[]; hint: string; button: string; done: string; lines?: Record<number, ChatMessage[]> }
  /** A video call: tap to call; two windows open with the two people in them; `then` lines follow. */
  | { type: "call"; left: CastId; right: CastId; button: string; ask?: ChatMessage; then?: ChatMessage[] }
  /** A street with one free spot: drag the car into it (or tap the button). */
  | { type: "park"; hint: string; button: string; done: string }
  /** A dark concert hall: sweep a finger over the crowd (or tap) to light up the phones. */
  | { type: "concert"; label: string; hint: string; button: string; done: string }
  /** A phone camera: hold "record" (or tap) to film `subject`; `lines` appear as the recording runs (`at` 0–1). */
  | {
      type: "record";
      subject: CastId;
      label: string;
      hint: string;
      button: string;
      done: string;
      lines: { at: number; from: CastId; text: string; time?: string }[];
    }
  /** A blurry eye chart: swipe (or tap) to bring it into focus; the last row reads `reveal`. */
  | { type: "eyechart"; rows: string[]; reveal: string; hint: string; button: string; done: string }
  /** A run of days to cross off (tap or sweep); `notes[day]` lines appear on those days. */
  | { type: "days"; from: string; count: number; label: string; hint: string; button: string; done: string; notes?: Record<number, ChatMessage[]> }
  /** Hold the pot (or tap) to fill the bowls. */
  | { type: "pour"; bowls: number; label: string; hint: string; button: string; done: string }
  /** A tournament bracket: tap to play each round (results are fixed); `lines[i]` appear after round i. */
  /**
   * Instant photos that develop as she shakes them (swipe sideways, or tap the button).
   * `src` is a file name in the local photos folder; the encrypt script inlines it as a data URL.
   */
  | { type: "photo"; photos: { src: string; caption?: string }[]; date: string; hint: string; button: string }
  /** A 3×3 photo puzzle: tap two pieces (or drag one onto another) to swap them; `src` is inlined like photos. */
  | { type: "puzzle"; src: string; caption?: string; date: string; hint: string; button: string }
  /** A printable certificate (the Print button prints only the certificate). */
  | { type: "certificate"; title: string; text: string; facts: string[]; validity: string; signers: CastId[]; date: string; stamp: string; button: string }
  | { type: "matches"; label: string; rounds: { label: string; win: boolean }[]; hint: string; button: string; done: string; lines?: Record<number, ChatMessage[]> };

/** How a character reacts on stage ("love" makes everyone on stage happy, with hearts). */
export type StageAct = "talk" | "stand" | "nudge" | "jolt" | "love";

/** A hidden extra: a small sparkle on the stage that opens a few real lines. */
export type Extra = {
  id: string;
  /** Short label for the sparkle button (screen readers) and the popup title. */
  label: string;
  /** Emoji or short text shown on the sparkle. */
  icon: string;
  /** Position on the stage, in percent. */
  left: number;
  top: number;
  /** Optional date line under the title. */
  date?: string;
  /** Optional short note (for a memory that isn't in the chat). */
  note?: string;
  messages: ChatMessage[];
  /**
   * A long staircase message (the same word on every line, indented back and forth) shown in a
   * scrollable bubble that sways when scrolled; it is placed after `messages[wiggle.after]` (-1: first).
   */
  wiggle?: { from: CastId; word: string; lines: number; time?: string; after: number };
};

export type Moment = {
  id: string;
  title: string;
  date?: string;
  /** Background for the stage. */
  scene: SceneId;
  /** Who stands on the stage in this moment (cast ids, left to right). */
  cast?: CastId[];
  /** Per-moment sprite changes (e.g. a haircut): cast id → sprite. */
  sprites?: Record<CastId, CharacterId>;
  beats: Beat[];
  extras?: Extra[];
};

export type Page = {
  id: string;
  title: string;
  dateRange: string;
  /** Which year (1–10) the sprites are dressed and aged for. */
  year: number;
  moments: Moment[];
};

export type Album = {
  title: string;
  cast: Record<CastId, CastMember>;
  /** Sticker id → caption, for the sticker tray. */
  stickers?: Record<string, string>;
  pages: Page[];
};

export type SceneId = "night" | "day" | "indoor" | "school" | "roof" | "rooftop" | "bosphorus" | "library" | "classroom" | "campus" | "street" | "snow" | "cinema" | "lawn" | "map" | "bus";

/** Where she is in the album. */
export type Position = { page: number; moment: number; beat: number };
