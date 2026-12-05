"use client";

// Mini-games for Year 2: the corkboard of notes, the optical answer sheet, the live-location map,
// the preference list, the nail polish; and the swaying "wiggle" message for a hidden extra.

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Bubble, isRightSide, type BeatProps } from "./beats";
import type { CastMember, ChatMessage, Extra } from "./types";

const PANEL = "relative w-full max-w-sm overflow-hidden border-4 border-[#2b1e1b]";
const BUTTON =
  "min-h-11 cursor-pointer border-4 border-[#2b1e1b] px-4 py-1.5 text-lg text-[#2b1e1b] shadow-[3px_3px_0_#120c0b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none";
const STATUS = "min-h-6 text-center text-[16px] text-[#fff4e8]/85";

/** Chat lines shown under a mini-game. */
function Lines({ lines, cast }: { lines: ChatMessage[]; cast: Record<string, CastMember> }) {
  return (
    <div role="log" className="flex w-full flex-col gap-2">
      {lines.map((m, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex ${isRightSide(cast, m.from) ? "justify-end" : "justify-start"}`}
        >
          <Bubble message={m} who={cast[m.from]} right={isRightSide(cast, m.from)} />
        </motion.div>
      ))}
    </div>
  );
}

/** Lines that arrive one by one once `active`; all of them when the beat is finished. */
function useStagger(active: boolean, count: number, finished: boolean, ms = 900) {
  const [shown, setShown] = useState(0);
  const visible = finished ? count : shown;
  useEffect(() => {
    if (!active || visible >= count) return;
    const t = setTimeout(() => setShown((n) => n + 1), visible === 0 ? 500 : ms);
    return () => clearTimeout(t);
  }, [active, visible, count, ms]);
  return visible;
}

/** Calls `onFinish` once `ready`, after a short pause. */
function useFinishWhen(ready: boolean, finished: boolean, onFinish: () => void, ms = 900) {
  useEffect(() => {
    if (finished || !ready) return;
    const t = setTimeout(onFinish, ms);
    return () => clearTimeout(t);
  }, [ready, finished, onFinish, ms]);
}

// ---------------------------------------------------------------------------------------------

const NOTE_COLORS = ["#f4d27a", "#ffc2d1", "#bfe3c0", "#bcd7f5"];

export function PinboardBeat({ beat, cast, finished, onFinish, onSpeak }: BeatProps<"pinboard">) {
  const [flipped, setFlipped] = useState<number[]>([]);
  const open = finished ? beat.notes.map((_, i) => i) : flipped;
  const done = open.length >= beat.notes.length;
  useFinishWhen(done, finished, onFinish, 1400);

  const flip = (i: number) => {
    if (open.includes(i)) return;
    setFlipped((f) => [...f, i]);
    onSpeak?.(beat.notes[i].from);
  };

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div className={`${PANEL} flex flex-col gap-3 bg-[#b98b5e] p-3`}>
        {beat.notes.map((n, i) => {
          const isOpen = open.includes(i);
          return (
            <motion.button
              key={i}
              onClick={() => flip(i)}
              aria-label={isOpen ? n.text : `Not ${i + 1}: çevir`}
              animate={{ rotateY: isOpen ? 0 : 180, rotate: i % 2 ? 1.5 : -1.5 }}
              transition={{ type: "spring", stiffness: 140, damping: 16 }}
              className="relative min-h-16 cursor-pointer border-[3px] border-[#2b1e1b] px-3 pb-2 pt-4 text-left text-[#2b1e1b] shadow-[3px_3px_0_rgba(43,30,27,0.5)]"
              style={{ background: NOTE_COLORS[i % NOTE_COLORS.length] }}
            >
              <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 text-lg" aria-hidden="true">
                📌
              </span>
              {isOpen ? (
                <span className="block" style={{ transform: "rotateY(0deg)" }}>
                  <span className="block text-[17px] leading-snug">“{n.text}”</span>
                  <span className="mt-1 block text-right text-xs text-[#2b1e1b]/60">
                    {cast[n.from]?.name} · {n.date}
                  </span>
                </span>
              ) : (
                <span className="block text-center text-2xl text-[#2b1e1b]/40" style={{ transform: "rotateY(180deg)" }}>
                  ?
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
      <p className={STATUS} role="status">
        {done ? "💛" : beat.hint}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

/** Which bubble (A–E) is the marked one on each row. */
const ANSWERS = [2, 0, 3, 1, 4, 2];
const HOLD_MS = 600;

export function OpticBeat({ beat, cast, finished, onFinish, onSpeak }: BeatProps<"optic">) {
  const [count, setCount] = useState(0);
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const total = beat.lines.length;
  const filled = finished ? total : count;
  const done = filled >= total;
  useFinishWhen(done, finished, onFinish, 1200);

  const stopHold = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const fillNext = () => {
    if (done) return;
    onSpeak?.(beat.lines[count].from);
    setCount((c) => Math.min(total, c + 1));
  };
  const startHold = () => {
    if (done) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setHolding(false);
      fillNext();
    }, HOLD_MS);
  };

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div className={`${PANEL} bg-[#fdf6ec] px-3 py-2 text-[#2b1e1b]`}>
        <p className="mb-1 border-b-2 border-[#d6336c]/50 pb-1 text-xs uppercase tracking-wider text-[#d6336c]">{beat.label}</p>
        {beat.lines.map((_, r) => {
          const isNext = r === filled && !done;
          return (
            <div key={r} className="flex items-center gap-2 py-1">
              <span className="w-5 text-right font-[family-name:var(--font-digits)] text-[9px] text-[#d6336c]">{r + 1}</span>
              {["A", "B", "C", "D", "E"].map((letter, c) => {
                const answer = ANSWERS[r % ANSWERS.length] === c;
                const isFilled = answer && r < filled;
                const target = answer && isNext;
                return (
                  <span
                    key={letter}
                    onPointerDown={target ? startHold : undefined}
                    onPointerUp={target ? stopHold : undefined}
                    onPointerLeave={target ? stopHold : undefined}
                    onPointerCancel={target ? stopHold : undefined}
                    onContextMenu={(e) => e.preventDefault()}
                    aria-hidden="true"
                    className={`relative grid h-7 w-7 select-none place-items-center overflow-hidden rounded-full border-2 text-[10px] ${
                      target ? "cursor-pointer touch-none border-[#2b1e1b] bg-[#ffe3ec]" : "border-[#d6336c]/60"
                    }`}
                  >
                    <span className="relative z-10">{isFilled ? "" : letter}</span>
                    {(isFilled || (target && holding)) && (
                      <motion.span
                        className="absolute inset-0 rounded-full bg-[#2b1e1b]"
                        initial={{ scale: isFilled ? 1 : 0 }}
                        animate={{ scale: 1 }}
                        transition={{ duration: isFilled ? 0 : HOLD_MS / 1000, ease: "linear" }}
                      />
                    )}
                    {target && !holding && (
                      <motion.span
                        className="absolute inset-0 rounded-full border-2 border-[#ff5d8f]"
                        animate={{ opacity: [0.2, 1, 0.2] }}
                        transition={{ duration: 1.2, repeat: Infinity }}
                      />
                    )}
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
      <Lines lines={beat.lines.slice(0, filled)} cast={cast} />
      {!done && (
        <>
          <p className="text-sm text-[#fff4e8]/70">{beat.hint}</p>
          <button onClick={fillNext} className={`${BUTTON} bg-[#fff4e8]`}>
            {beat.button}
          </button>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

const DOT_START = { x: 14, y: 80 };
const PIN = { x: 80, y: 24 };
const DIST = Math.hypot(PIN.x - DOT_START.x, PIN.y - DOT_START.y);

export function LocateBeat({ beat, cast, finished, onFinish, onSpeak }: BeatProps<"locate">) {
  const [dot, setDot] = useState(DOT_START);
  const [best, setBest] = useState(0);
  const [dragging, setDragging] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const stop = beat.stopAt ?? 1;
  const progress = finished ? stop : Math.min(best, stop);
  const arrived = progress >= stop;
  const stopPoint = { x: DOT_START.x + (PIN.x - DOT_START.x) * stop, y: DOT_START.y + (PIN.y - DOT_START.y) * stop };
  const shownDot = arrived ? stopPoint : dot;
  const visible = beat.lines.filter((l) => l.at <= progress);
  const lastSpoken = useRef(0);

  // The newest line's speaker reacts on stage; everyone is happy on arrival
  useEffect(() => {
    if (visible.length > lastSpoken.current) {
      lastSpoken.current = visible.length;
      onSpeak?.(visible[visible.length - 1].from);
    }
  }, [visible, onSpeak]);
  useEffect(() => {
    if (!arrived || stop < 1) return;
    const t = setTimeout(() => onSpeak?.("", "love"), 700);
    return () => clearTimeout(t);
  }, [arrived, stop, onSpeak]);
  useFinishWhen(arrived, finished, onFinish, 1800);

  const moveTo = (x: number, y: number) => {
    const p = Math.max(0, Math.min(1, 1 - Math.hypot(PIN.x - x, PIN.y - y) / DIST));
    const cap = beat.stopAt ?? 1;
    // Past a stop the dot can't go on: it stays on the route at the stop
    if (p >= cap) setDot({ x: DOT_START.x + (PIN.x - DOT_START.x) * cap, y: DOT_START.y + (PIN.y - DOT_START.y) * cap });
    else setDot({ x, y });
    setBest((b) => (p >= cap - 0.1 * cap ? cap : Math.max(b, p)));
  };
  const fromPointer = (e: React.PointerEvent) => {
    const r = panelRef.current?.getBoundingClientRect();
    if (!r) return;
    const x = Math.max(4, Math.min(96, ((e.clientX - r.left) / r.width) * 100));
    const y = Math.max(6, Math.min(94, ((e.clientY - r.top) / r.height) * 100));
    moveTo(x, y);
  };
  const step = () => {
    const p = Math.min(beat.stopAt ?? 1, best + 0.25);
    moveTo(DOT_START.x + (PIN.x - DOT_START.x) * p, DOT_START.y + (PIN.y - DOT_START.y) * p);
  };

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div
        ref={panelRef}
        className={`${PANEL} h-56 touch-none bg-[#e8e4d8]`}
        onPointerDown={(e) => {
          if (arrived) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          setDragging(true);
          fromPointer(e);
        }}
        onPointerMove={(e) => dragging && !arrived && fromPointer(e)}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        {/* Streets */}
        <span className="absolute inset-x-0 top-[38%] h-3 bg-[#fffaf2]" />
        <span className="absolute inset-x-0 top-[70%] h-4 -rotate-6 bg-[#f4d27a]" />
        <span className="absolute inset-y-0 left-[30%] w-3 bg-[#fffaf2]" />
        <span className="absolute inset-y-0 left-[62%] w-3 rotate-6 bg-[#fffaf2]" />
        <span className="absolute left-[6%] top-[6%] h-10 w-16 bg-[#c8dfc0]" />
        <span className="absolute bottom-[4%] right-[6%] h-12 w-20 bg-[#c8dfc0]" />
        {beat.fromLabel && (
          <span
            className="absolute -translate-x-1/2 whitespace-nowrap border-2 border-[#2b1e1b] bg-white px-1 text-xs text-[#2b1e1b]"
            style={{ left: `${DOT_START.x + 4}%`, top: `${DOT_START.y + 7}%` }}
          >
            {beat.fromLabel}
          </span>
        )}
        {beat.stopAt !== undefined && (
          <>
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <line x1={DOT_START.x} y1={DOT_START.y} x2={PIN.x} y2={PIN.y} stroke="#2b1e1b" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />
            </svg>
            <span
              className="absolute -translate-x-1/2 -translate-y-1/2 text-2xl"
              style={{ left: `${stopPoint.x + 6}%`, top: `${stopPoint.y - 6}%` }}
              aria-hidden="true"
            >
              🚧
            </span>
            {arrived && beat.stopLabel && (
              <span
                className="absolute -translate-x-1/2 whitespace-nowrap border-2 border-[#2b1e1b] bg-[#f4d27a] px-1 text-xs text-[#2b1e1b]"
                style={{ left: `${stopPoint.x}%`, top: `${stopPoint.y + 8}%` }}
              >
                {beat.stopLabel}
              </span>
            )}
          </>
        )}
        {/* The pin */}
        <div className="absolute flex -translate-x-1/2 -translate-y-full flex-col items-center" style={{ left: `${PIN.x}%`, top: `${PIN.y + 8}%` }}>
          <span className="whitespace-nowrap border-2 border-[#2b1e1b] bg-white px-1 text-xs text-[#2b1e1b]">{beat.pinLabel}</span>
          <span className="text-3xl leading-none">{beat.pin}</span>
        </div>
        {/* Her live-location dot */}
        <motion.div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          animate={{ left: `${shownDot.x}%`, top: `${shownDot.y}%` }}
          transition={dragging ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 16 }}
        >
          <motion.span
            className="absolute -inset-3 rounded-full bg-[#4a9dff]/30"
            animate={{ scale: [0.7, 1.3, 0.7] }}
            transition={{ duration: 1.6, repeat: Infinity }}
          />
          <span className="relative grid h-9 w-9 place-items-center rounded-full border-4 border-white bg-[#4a9dff] text-base shadow-[0_0_0_2px_#2b1e1b]">
            {beat.dot}
          </span>
        </motion.div>
      </div>
      <Lines lines={visible} cast={cast} />
      {arrived ? (
        <p className={STATUS} role="status">
          {beat.done}
        </p>
      ) : (
        <>
          <p className="text-sm text-[#fff4e8]/70">{beat.hint}</p>
          <button onClick={step} className={`${BUTTON} bg-[#bcd7f5]`}>
            {beat.button}
          </button>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

const ROW_H = 52;

export function RankBeat({ beat, cast, finished, onFinish }: BeatProps<"rank">) {
  const [place, setPlace] = useState(beat.target);
  const at = finished ? 0 : place;
  const done = at === 0;
  const then = beat.then ?? [];
  const visible = useStagger(done, then.length, finished);
  useFinishWhen(done && visible >= then.length, finished, onFinish, 700);

  const others = beat.items.filter((_, i) => i !== beat.target);
  const order = [...others.slice(0, at), beat.items[beat.target], ...others.slice(at)];
  const up = (n = 1) => setPlace((p) => Math.max(0, p - n));

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div className={`${PANEL} bg-[#fffaf2] p-3 text-[#2b1e1b]`}>
        <p className="mb-2 text-xs uppercase tracking-wider text-[#2b1e1b]/50">{beat.label}</p>
        <ol className="flex flex-col gap-1">
          {order.map((item, i) => {
            const isTarget = item === beat.items[beat.target];
            return (
              <motion.li
                key={item}
                layout
                transition={{ type: "spring", stiffness: 260, damping: 24 }}
                drag={isTarget && !done ? "y" : false}
                dragSnapToOrigin
                dragElastic={0.2}
                dragConstraints={{ top: -ROW_H * at, bottom: 0 }}
                onDragEnd={(_, info) => {
                  if (info.offset.y < -20) up(Math.max(1, Math.round(-info.offset.y / ROW_H)));
                }}
                className={`flex items-center gap-3 border-[3px] border-[#2b1e1b] px-3 ${
                  isTarget ? (done ? "bg-[#ff5d8f]" : "cursor-grab touch-none bg-[#f4d27a] active:cursor-grabbing") : "bg-white"
                }`}
                style={{ height: ROW_H - 4 }}
              >
                <span className="font-[family-name:var(--font-digits)] text-[10px] text-[#2b1e1b]/60">{i + 1}.</span>
                <span className="flex-1 text-xl">{item}</span>
                {isTarget && !done && <span aria-hidden="true">⇅</span>}
              </motion.li>
            );
          })}
        </ol>
      </div>
      {!done && (
        <>
          <p className="text-sm text-[#fff4e8]/70">{beat.hint}</p>
          <button onClick={() => up()} className={`${BUTTON} bg-[#f4d27a]`}>
            {beat.button}
          </button>
        </>
      )}
      <Lines lines={then.slice(0, visible)} cast={cast} />
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

/** Finger heights (px) from thumb-side to little finger, and how far each sits from the left. */
const FINGERS = [
  { h: 70, left: 22, top: 40 },
  { h: 92, left: 62, top: 16 },
  { h: 100, left: 102, top: 8 },
  { h: 92, left: 142, top: 16 },
  { h: 72, left: 182, top: 36 },
];

export function NailsBeat({ beat, cast, finished, onFinish, onSpeak }: BeatProps<"nails">) {
  const [painted, setPainted] = useState<number[]>([]);
  const all = FINGERS.map((_, i) => i);
  const done = finished || painted.length >= FINGERS.length;
  const shown = finished ? all : painted;
  const then = beat.then ?? [];
  const visible = useStagger(done, then.length, finished);
  useFinishWhen(done && visible >= then.length, finished, onFinish, 900);

  useEffect(() => {
    if (done) onSpeak?.("", "love");
  }, [done, onSpeak]);

  const paint = (i: number) => setPainted((p) => (p.includes(i) ? p : [...p, i]));
  const paintAt = (e: React.PointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-nail]");
    if (el) paint(Number(el.dataset.nail));
  };
  const paintNext = () => {
    const next = all.find((i) => !painted.includes(i));
    if (next !== undefined) paint(next);
  };

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div
        className={`${PANEL} flex h-56 touch-none justify-center bg-[#f3e3ef]`}
        onPointerDown={(e) => !done && paintAt(e)}
        onPointerMove={(e) => !done && e.buttons > 0 && paintAt(e)}
      >
        <div className="relative mt-4 h-52 w-[232px]">
          {FINGERS.map((f, i) => (
            <div
              key={i}
              data-nail={i}
              className="absolute w-9 rounded-t-full border-[3px] border-b-0 border-[#2b1e1b] bg-[#efc3a2]"
              style={{ left: f.left, top: f.top, height: f.h + 40 }}
            >
              <motion.span
                data-nail={i}
                className="absolute left-1/2 top-1.5 h-7 w-5 -translate-x-1/2 rounded-t-full border-2 border-[#2b1e1b]/40"
                animate={{ backgroundColor: shown.includes(i) ? beat.color : "#f8e1d4" }}
                transition={{ duration: 0.35 }}
              />
            </div>
          ))}
          <div className="absolute bottom-0 left-[14px] h-20 w-[212px] rounded-b-[40px] border-[3px] border-t-0 border-[#2b1e1b] bg-[#efc3a2]" />
        </div>
      </div>
      <p className={STATUS} role="status">
        {done ? beat.done : beat.hint}
      </p>
      {!done && (
        <button onClick={paintNext} className={`${BUTTON} bg-[#fff4e8]`}>
          {beat.button}
        </button>
      )}
      <Lines lines={then.slice(0, visible)} cast={cast} />
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

/** Indent (in spaces) for each line of the staircase: in to 9, back out to 0, and again. */
const stair = (i: number) => {
  const k = i % 18;
  return k <= 9 ? k : 18 - k;
};

/** A very long message, one word per line in a staircase; scroll it (or tap) and it sways. */
export function WiggleBubble({ wiggle, cast }: { wiggle: NonNullable<Extra["wiggle"]>; cast: Record<string, CastMember> }) {
  const who = cast[wiggle.from];
  const right = isRightSide(cast, wiggle.from);
  const [sway, setSway] = useState(0);
  const last = useRef(0);
  const kick = () => setSway((n) => n + 1);

  return (
    <div className={`flex ${right ? "justify-end" : "justify-start"}`}>
      <div className="flex max-w-[85%] flex-col gap-1">
        <div
          className="h-48 overflow-y-auto border-[3px] border-[#2b1e1b] px-3 py-2 text-[#2b1e1b]"
          style={{ background: "#fffaf2", borderColor: who?.color }}
          onScroll={(e) => {
            const top = e.currentTarget.scrollTop;
            if (Math.abs(top - last.current) > 24) {
              last.current = top;
              kick();
            }
          }}
          tabIndex={0}
          aria-label={`${wiggle.word} × ${wiggle.lines}`}
        >
          <motion.div
            key={sway}
            style={{ transformOrigin: "50% 0" }}
            initial={{ skewX: 0 }}
            animate={sway ? { skewX: [0, 9, -7, 4, -2, 0], x: [0, 6, -5, 3, 0, 0] } : { skewX: 0 }}
            transition={{ duration: 0.9 }}
          >
            {Array.from({ length: wiggle.lines }, (_, i) => (
              <p key={i} className={`${wiggle.lines === 1 ? "break-all" : "whitespace-pre"} font-mono text-[15px] leading-5`}>
                {" ".repeat(stair(i))}
                {wiggle.word}
              </p>
            ))}
          </motion.div>
        </div>
        <div className="flex items-center justify-between gap-2 text-xs text-[#fff4e8]/70">
          <button onClick={kick} className="cursor-pointer underline underline-offset-4">
            Salla 〰️
          </button>
          <span>
            {who?.name}
            {wiggle.time ? ` · ${wiggle.time}` : ""}
          </span>
        </div>
      </div>
    </div>
  );
}
