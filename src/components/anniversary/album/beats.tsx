"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Beat, CastMember, ChatMessage, StageAct } from "./types";

export type BeatProps<T extends Beat["type"]> = {
  beat: Extract<Beat, { type: T }>;
  cast: Record<string, CastMember>;
  /** True once the beat has fully played (or "Geç" was pressed): render the end state. */
  finished: boolean;
  onFinish: () => void;
  /** Records an earned sticker (used by the sticker beat). */
  onEarn?: (id: string) => void;
  /** Moves straight on to the next beat (used by the prompt beat). */
  onNext?: () => void;
  /** The page's year, for dressing sprites drawn inside a beat. */
  year?: number;
  /** Tells the stage who is talking (or acting), so that character can react. */
  onSpeak?: (id: string, act?: StageAct) => void;
};

/** One chat bubble: speaker, text, time. */
export function Bubble({ message, who, right }: { message: ChatMessage; who?: CastMember; right: boolean }) {
  return (
    <div
      className="max-w-[80%] border-2 border-[#2b1e1b] px-3 py-1.5 text-[17px] leading-snug text-[#2b1e1b] shadow-[3px_3px_0_#2b1e1b]"
      style={{ backgroundColor: right ? "#dff3d8" : "#fff4e8" }}
    >
      <p className="text-xs" style={{ color: who?.color }}>
        {who?.name}
        <span className="sr-only">:</span>
      </p>
      <p className="whitespace-pre-line">{message.text}</p>
      {message.time && (
        <p className="text-right font-[family-name:var(--font-digits)] text-[8px] leading-4 text-[#2b1e1b]/50">
          {message.time}
        </p>
      )}
    </div>
  );
}

/** Which side a speaker's bubbles sit on: the cast's first member left, the second right, and so on. */
export const isRightSide = (cast: Record<string, CastMember>, id: string) => Object.keys(cast).indexOf(id) % 2 === 1;

/**
 * Touch shortcut: tapping anywhere in the beat area speeds it up. It is deliberately not a
 * button, so screen readers read the messages themselves; keyboard and screen-reader users
 * get the same action from the footer's "Tümünü göster" button.
 */
function TapArea({ onTap, children, className }: { onTap: () => void; children: ReactNode; className?: string }) {
  return (
    <div onClick={onTap} className={`min-h-full ${className ?? ""}`}>
      {children}
    </div>
  );
}

/** Reading pace for one chat bubble. */
const bubbleDelay = (text: string) => Math.min(2200, 550 + text.length * 32);

export function ChatBeat({ beat, cast, finished, onFinish, onSpeak }: BeatProps<"chat">) {
  const total = beat.messages.length;
  const reduce = useReducedMotion();
  // Bubbles shown by the reading timer; every tap adds one more right away.
  const [auto, setAuto] = useState(1);
  const [taps, setTaps] = useState(0);
  const visible = finished ? total : Math.min(total, auto + taps);
  const endRef = useRef<HTMLDivElement>(null);
  // Follow new bubbles only while the reader is at the bottom, so scrolling up to reread isn't interrupted.
  const atBottom = useRef(true);

  useEffect(() => {
    const scroller = endRef.current?.closest("[data-scroller]");
    if (!scroller) return;
    const onScroll = () => {
      atBottom.current = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 48;
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (visible >= total) return;
    const t = setTimeout(() => setAuto((n) => n + 1), bubbleDelay(beat.messages[visible - 1].text));
    return () => clearTimeout(t);
  }, [visible, total, beat.messages]);

  useEffect(() => {
    if (!finished && visible >= total) onFinish();
  }, [visible, total, finished, onFinish]);

  // The speaker of the newest bubble reacts on stage
  const latest = beat.messages[visible - 1]?.from;
  useEffect(() => {
    if (latest) onSpeak?.(latest);
  }, [visible, latest, onSpeak]);

  useEffect(() => {
    if (atBottom.current) endRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" });
  }, [visible, reduce]);

  const sides = Object.keys(cast);
  return (
    <TapArea onTap={() => !finished && setTaps((n) => n + 1)} className="py-2">
      {/* role="log": new bubbles are announced politely, in order */}
      <div role="log" aria-label="Mesajlar" className="flex flex-col gap-2">
        <AnimatePresence initial={false}>
          {beat.messages.slice(0, visible).map((m, i) => {
            const who = cast[m.from];
            const right = sides.indexOf(m.from) % 2 === 1;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.22 }}
                className={`flex ${right ? "justify-end" : "justify-start"}`}
              >
                <Bubble message={m} who={who} right={right} />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      <div ref={endRef} />
    </TapArea>
  );
}

export function NarrationBeat({ beat, finished, onFinish }: BeatProps<"narration">) {
  const reduce = useReducedMotion();
  const [chars, setChars] = useState(0);
  const [tapped, setTapped] = useState(false);
  const full = beat.text.length;
  // A tap (or reduced motion) shows the whole text at once
  const visible = finished || tapped || reduce ? full : chars;

  useEffect(() => {
    if (visible >= full) return;
    const t = setTimeout(() => setChars((n) => n + 1), 28);
    return () => clearTimeout(t);
  }, [visible, full]);

  useEffect(() => {
    if (!finished && visible >= full) onFinish();
  }, [visible, full, finished, onFinish]);

  return (
    <TapArea onTap={() => setTapped(true)} className="flex items-center py-4">
      {/* Screen readers get the whole sentence once, not every typed letter */}
      <div className="sr-only">
        {beat.heading && <p>{beat.heading}</p>}
        <p>{beat.text}</p>
      </div>
      {beat.heading ? (
        // A signed note, on paper
        <div aria-hidden="true" className="w-full border-4 border-[#2b1e1b] bg-[#fffaf2] px-4 py-3 text-[#2b1e1b] shadow-[4px_4px_0_#120c0b]">
          <p className="mb-2 text-xs uppercase tracking-wider text-[#2b1e1b]/50">{beat.heading}</p>
          <p className="whitespace-pre-line text-[17px] leading-relaxed">
            {beat.text.slice(0, visible)}
            {visible < full && <span className="animate-pulse">▌</span>}
          </p>
        </div>
      ) : (
        <p aria-hidden="true" className="text-[19px] leading-relaxed text-[#fff4e8]">
          {beat.text.slice(0, visible)}
          {visible < full && <span className="animate-pulse">▌</span>}
        </p>
      )}
    </TapArea>
  );
}

export function TitleCardBeat({ beat, finished, onFinish }: BeatProps<"titleCard">) {
  useEffect(() => {
    if (finished) return;
    const t = setTimeout(onFinish, 900);
    return () => clearTimeout(t);
  }, [finished, onFinish]);

  return (
    <div className="flex min-h-full items-center justify-center py-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, rotate: -2 }}
        animate={{ opacity: 1, scale: 1, rotate: -1 }}
        transition={{ duration: 0.5 }}
        className="border-4 border-[#2b1e1b] bg-[#fff4e8] px-6 py-4 text-center text-[#2b1e1b] shadow-[5px_5px_0_#2b1e1b]"
      >
        <p className="text-2xl">{beat.text}</p>
        {beat.subtitle && <p className="mt-1 text-sm text-[#2b1e1b]/60">{beat.subtitle}</p>}
      </motion.div>
    </div>
  );
}
