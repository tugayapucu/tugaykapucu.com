"use client";

// Mini-games for Year 1: the name wheel, the cinema ticket, the popcorn wall, graduation caps,
// the 3,017-message counter, the result envelope, the bus ride and the birthday candle.

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Bubble, isRightSide, type BeatProps } from "./beats";

const PANEL = "relative w-full max-w-sm overflow-hidden border-4 border-[#2b1e1b]";
const BUTTON =
  "min-h-11 cursor-pointer border-4 border-[#2b1e1b] px-4 py-1.5 text-lg text-[#2b1e1b] shadow-[3px_3px_0_#120c0b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none";
const STATUS = "min-h-6 text-center text-[16px] text-[#fff4e8]/85";

/** Swipe detection on one element: calls back with the direction of a clear swipe. */
function useSwipe(onSwipe: (dir: "up" | "down" | "left" | "right") => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onPointerDown: (e: React.PointerEvent) => {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      start.current = { x: e.clientX, y: e.clientY };
    },
    onPointerUp: (e: React.PointerEvent) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 36) return;
      if (Math.abs(dy) > Math.abs(dx)) onSwipe(dy < 0 ? "up" : "down");
      else onSwipe(dx < 0 ? "left" : "right");
    },
    onPointerCancel: () => (start.current = null),
  };
}

/** Lines that arrive one by one after something happens. */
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

export function PickerBeat({ beat, finished, onFinish }: BeatProps<"picker">) {
  const [i, setI] = useState(0);
  const last = beat.names.length - 1;
  const idx = finished ? last : i;
  const done = idx >= last;
  const step = (d: number) => setI((v) => Math.max(0, Math.min(last, v + d)));
  const swipe = useSwipe((dir) => (dir === "up" ? step(1) : dir === "down" ? step(-1) : undefined));

  useEffect(() => {
    if (finished || !done) return;
    const t = setTimeout(onFinish, 900);
    return () => clearTimeout(t);
  }, [finished, done, onFinish]);

  const current = beat.names[idx];
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      {/* A contact card with a name wheel */}
      <div className={`${PANEL} touch-none bg-[#fffaf2] px-4 py-3 text-[#2b1e1b]`} {...swipe}>
        <p className="text-xs uppercase tracking-wider text-[#2b1e1b]/50">{beat.label}</p>
        <div className="relative mt-2 h-28 overflow-hidden">
          <p className="absolute inset-x-0 top-0 text-center text-lg text-[#2b1e1b]/25">{beat.names[idx - 1]?.name ?? ""}</p>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={idx}
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -30, opacity: 0 }}
              className={`absolute inset-x-0 top-9 text-center text-3xl ${done ? "text-[#d6336c]" : ""}`}
              aria-live="polite"
            >
              {current.name}
            </motion.p>
          </AnimatePresence>
          <p className="absolute inset-x-0 bottom-0 text-center text-lg text-[#2b1e1b]/25">{beat.names[idx + 1]?.name ?? ""}</p>
          <span className="pointer-events-none absolute inset-x-0 top-8 h-12 border-y-2 border-[#2b1e1b]/15" />
        </div>
      </div>
      <p className={STATUS}>{current.caption ?? ""}</p>
      {!done && (
        <div className="flex items-center gap-3">
          <button onClick={() => step(-1)} disabled={idx === 0} aria-label="Önceki isim" className={`${BUTTON} bg-[#fff4e8] disabled:opacity-40`}>
            ▲
          </button>
          <span className="text-sm text-[#fff4e8]/70">{beat.hint}</span>
          <button onClick={() => step(1)} aria-label="Sonraki isim" className={`${BUTTON} bg-[#ff5d8f]`}>
            ▼
          </button>
        </div>
      )}
    </div>
  );
}

export function TearBeat({ beat, finished, onFinish }: BeatProps<"tear">) {
  const [torn, setTorn] = useState(false);
  const done = finished || torn;

  useEffect(() => {
    if (finished || !torn) return;
    const t = setTimeout(onFinish, 900);
    return () => clearTimeout(t);
  }, [finished, torn, onFinish]);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div className="relative flex w-full max-w-sm items-stretch pr-6">
        {/* The ticket */}
        <div className="flex-1 border-4 border-r-0 border-[#2b1e1b] bg-[#f4d27a] px-3 py-3 text-[#2b1e1b]">
          {beat.lines.map((l, i) => (
            <p key={i} className={i === 0 ? "text-[15px] leading-tight" : "font-[family-name:var(--font-digits)] text-[9px] leading-5"}>
              {l}
            </p>
          ))}
        </div>
        {/* The stub: drag it off to the right */}
        <motion.div
          drag={done ? false : "x"}
          dragConstraints={{ left: 0, right: 140 }}
          dragElastic={0.1}
          dragSnapToOrigin
          onDragEnd={(event, info) => {
            if (event.type !== "pointercancel" && info.offset.x >= 24) setTorn(true);
          }}
          animate={done ? { x: 70, y: 40, rotate: 18, opacity: 0.85 } : { x: 0, y: 0, rotate: 0 }}
          transition={{ type: "spring", stiffness: 160, damping: 14 }}
          className="relative w-16 shrink-0 cursor-grab touch-pan-y border-4 border-l-0 border-[#2b1e1b] bg-[#f4d27a] active:cursor-grabbing"
          aria-hidden="true"
        >
          <span className="absolute inset-y-1 left-0 border-l-4 border-dotted border-[#2b1e1b]/60" />
          <span className="absolute inset-0 grid place-items-center text-xl">✂️</span>
        </motion.div>
      </div>
      <p className={STATUS}>{done ? "🎟️" : beat.hint}</p>
      {!done && (
        <button onClick={() => setTorn(true)} className={`${BUTTON} bg-[#f4d27a]`}>
          {beat.button}
        </button>
      )}
    </div>
  );
}

export function CinemaBeat({ beat, finished, onFinish, onSpeak }: BeatProps<"cinema">) {
  const [phase, setPhase] = useState<"wall" | "over" | "kissed">("wall");
  const shown = finished ? "kissed" : phase;
  const wallRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (shown === "kissed") onSpeak?.("", "love");
  }, [shown, onSpeak]);

  useEffect(() => {
    if (finished || phase !== "kissed") return;
    const t = setTimeout(onFinish, 1800);
    return () => clearTimeout(t);
  }, [finished, phase, onFinish]);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div className={`${PANEL} flex h-48 items-end justify-around bg-[radial-gradient(ellipse_at_top,#3b4a7a_0%,#120c1c_70%)] pb-4`}>
        {/* Screen glow at the top */}
        <span className="absolute inset-x-6 top-2 h-6 bg-[#cfe0ff]/40 blur-[2px]" />
        {/* Her seat, the popcorn "wall", his seat */}
        <div className="relative flex h-20 w-20 items-end justify-center rounded-t-xl border-4 border-[#2b1e1b] bg-[#8c2f3a]">
          {shown === "wall" && (
            <motion.span
              drag
              dragSnapToOrigin
              dragMomentum={false}
              whileDrag={{ scale: 1.2 }}
              onDragEnd={(_, info) => {
                const w = wallRef.current?.getBoundingClientRect();
                if (w && info.point.x > w.right - 6) setPhase("over");
              }}
              className="absolute -top-8 cursor-grab touch-none select-none text-4xl active:cursor-grabbing"
              aria-hidden="true"
            >
              🦵
            </motion.span>
          )}
        </div>
        <span ref={wallRef} className="relative mb-2 text-6xl" aria-hidden="true">
          🍿
          {shown !== "wall" &&
            [0, 1, 2, 3, 4].map((i) => (
              <motion.span
                key={i}
                className="absolute left-1/2 top-0 text-sm"
                initial={{ x: 0, y: 0, opacity: 1 }}
                animate={{ x: (i - 2) * 22, y: -50 - (i % 2) * 20, opacity: 0, rotate: i * 70 }}
                transition={{ duration: 1 }}
              >
                🍿
              </motion.span>
            ))}
        </span>
        <div className="relative flex h-20 w-20 items-end justify-center rounded-t-xl border-4 border-[#2b1e1b] bg-[#8c2f3a]">
          {shown !== "wall" && (
            <motion.span initial={{ x: -40, opacity: 0 }} animate={{ x: -18, opacity: 1 }} className="absolute -top-6 left-0 text-3xl" aria-hidden="true">
              🦵
            </motion.span>
          )}
        </div>
        {/* Fade to black after the kiss */}
        <AnimatePresence>
          {shown === "kissed" && (
            <motion.div
              className="absolute inset-0 grid place-items-center bg-black"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0, 0.92] }}
              transition={{ duration: 1.6, times: [0, 0.5, 1] }}
            >
              <motion.span className="text-5xl" initial={{ scale: 0 }} animate={{ scale: [0, 1.4, 1] }} transition={{ duration: 0.7 }}>
                💋
              </motion.span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <p className={STATUS} role="status">
        {shown === "wall" ? beat.hint : shown === "over" ? beat.over : beat.kissed}
      </p>
      {shown === "wall" && (
        <button onClick={() => setPhase("over")} className={`${BUTTON} bg-[#fff4e8]`}>
          {beat.legButton}
        </button>
      )}
      {shown === "over" && (
        <button onClick={() => setPhase("kissed")} className={`${BUTTON} bg-[#ff5d8f]`}>
          {beat.kissButton}
        </button>
      )}
    </div>
  );
}

export function CapsBeat({ beat, finished, onFinish }: BeatProps<"caps">) {
  const [thrown, setThrown] = useState(false);
  const done = finished || thrown;
  const swipe = useSwipe((dir) => dir === "up" && setThrown(true));

  useEffect(() => {
    if (finished || !thrown) return;
    const t = setTimeout(onFinish, 1600);
    return () => clearTimeout(t);
  }, [finished, thrown, onFinish]);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div className={`${PANEL} h-56 touch-none bg-[linear-gradient(#8fd0f0,#cfeefa_60%,#7cc06a_60%)]`} {...swipe}>
        {Array.from({ length: 7 }, (_, i) => (
          <motion.span
            key={i}
            className="absolute bottom-6 text-4xl"
            style={{ left: `${8 + i * 13}%` }}
            animate={done ? { y: -190 - (i % 3) * 25, rotate: (i % 2 ? 1 : -1) * (200 + i * 40) } : { y: 0, rotate: 0 }}
            transition={done ? { duration: 1.1, ease: "easeOut", delay: i * 0.05 } : { duration: 0.2 }}
            aria-hidden="true"
          >
            🎓
          </motion.span>
        ))}
        {!done && <span className="absolute inset-x-0 top-3 text-center text-3xl text-[#2b1e1b]/40">⬆</span>}
      </div>
      <p className={STATUS} role="status">
        {done ? beat.done : beat.hint}
      </p>
      {!done && (
        <button onClick={() => setThrown(true)} className={`${BUTTON} bg-[#fff4e8]`}>
          {beat.button}
        </button>
      )}
    </div>
  );
}

export function CounterBeat({ beat, cast, finished, onFinish }: BeatProps<"counter">) {
  const reduce = useReducedMotion();
  const [taps, setTaps] = useState(0);
  const per = Math.ceil(beat.target / 14);
  const count = finished ? beat.target : Math.min(beat.target, taps * per);
  const done = count >= beat.target;

  useEffect(() => {
    if (finished || !done) return;
    const t = setTimeout(onFinish, 1200);
    return () => clearTimeout(t);
  }, [finished, done, onFinish]);

  const side = (id: string) => (isRightSide(cast, id) ? "justify-end" : "justify-start");
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div className={`flex w-full ${side(beat.start.from)}`}>
        <Bubble message={beat.start} who={cast[beat.start.from]} right={isRightSide(cast, beat.start.from)} />
      </div>
      <div className="relative">
        <p className="font-[family-name:var(--font-digits)] text-4xl text-[#fff4e8]">{count.toLocaleString("tr-TR")}</p>
        <p className="text-center text-xs uppercase tracking-wider text-[#fff4e8]/60">{beat.label}</p>
        {/* Little bubbles flying out on every tap */}
        {!reduce &&
          taps > 0 &&
          !done &&
          [0, 1, 2].map((i) => (
            <motion.span
              key={`${taps}-${i}`}
              className="pointer-events-none absolute left-1/2 top-0 h-3 w-5 rounded-full border-2 border-[#2b1e1b] bg-[#dff3d8]"
              initial={{ x: 0, y: 0, opacity: 1 }}
              animate={{ x: (i - 1) * 40, y: -50 - i * 10, opacity: 0 }}
              transition={{ duration: 0.7 }}
            />
          ))}
      </div>
      {done ? (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`flex w-full ${side(beat.end.from)}`}>
          <Bubble message={beat.end} who={cast[beat.end.from]} right={isRightSide(cast, beat.end.from)} />
        </motion.div>
      ) : (
        <button onClick={() => setTaps((n) => (reduce ? 999 : n + 1))} className={`${BUTTON} touch-manipulation bg-[#ff5d8f]`}>
          {beat.button}
        </button>
      )}
    </div>
  );
}

export function EnvelopeBeat({ beat, cast, finished, onFinish }: BeatProps<"envelope">) {
  const [open, setOpen] = useState(false);
  const isOpen = finished || open;
  const then = beat.then ?? [];
  const visible = useStagger(isOpen, then.length, finished);

  useEffect(() => {
    if (finished || !isOpen || visible < then.length) return;
    const t = setTimeout(onFinish, 600);
    return () => clearTimeout(t);
  }, [finished, isOpen, visible, then.length, onFinish]);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div className="relative h-40 w-64">
        {/* The result card slides up out of the envelope */}
        <motion.div
          className="absolute inset-x-4 top-4 z-0 grid h-28 place-items-center border-4 border-[#2b1e1b] bg-white px-2 text-center text-[#2b1e1b]"
          animate={isOpen ? { y: -70 } : { y: 0 }}
          transition={{ type: "spring", stiffness: 120, damping: 14, delay: isOpen ? 0.3 : 0 }}
        >
          <div>
            <p className="text-xs text-[#2b1e1b]/50">{beat.date}</p>
            <p className="text-2xl">{isOpen ? beat.result : "…"}</p>
          </div>
        </motion.div>
        <div className="absolute inset-x-0 bottom-0 z-10 h-28 border-4 border-[#2b1e1b] bg-[#e9dccb]">
          <p className="absolute inset-x-0 bottom-2 text-center text-xs text-[#2b1e1b]/60">{beat.label}</p>
        </div>
        {/* The flap: drag it up to open */}
        <motion.div
          drag={isOpen ? false : "y"}
          dragConstraints={{ top: -60, bottom: 0 }}
          dragSnapToOrigin
          onDragEnd={(_, info) => {
            if (info.offset.y < -25) setOpen(true);
          }}
          animate={isOpen ? { rotateX: 180, opacity: 0.4 } : { rotateX: 0 }}
          className="absolute inset-x-0 bottom-[84px] z-20 h-14 cursor-grab touch-none border-x-transparent border-t-[#d6c4ad] active:cursor-grabbing"
          style={{
            borderTopWidth: 56,
            borderLeftWidth: 128,
            borderRightWidth: 128,
            borderStyle: "solid",
            borderBottomWidth: 0,
            transformOrigin: "top",
          }}
          aria-hidden="true"
        />
      </div>
      {!isOpen && (
        <button onClick={() => setOpen(true)} className={`${BUTTON} bg-[#fff4e8]`}>
          {beat.button}
        </button>
      )}
      <div role="log" className="flex w-full flex-col gap-2">
        {then.slice(0, visible).map((m, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`flex ${isRightSide(cast, m.from) ? "justify-end" : "justify-start"}`}>
            <Bubble message={m} who={cast[m.from]} right={isRightSide(cast, m.from)} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export function BusBeat({ beat, cast, finished, onFinish, onSpeak }: BeatProps<"bus">) {
  const [stop, setStop] = useState(0);
  const last = beat.stops.length - 1;
  const at = finished ? last : stop;
  const arrived = at >= last;
  const next = () => setStop((s) => Math.min(last, s + 1));
  const swipe = useSwipe((dir) => (dir === "left" || dir === "right" ? next() : undefined));

  useEffect(() => {
    if (arrived) onSpeak?.("", "love");
  }, [arrived, onSpeak]);

  useEffect(() => {
    if (finished || !arrived) return;
    const t = setTimeout(onFinish, 1400);
    return () => clearTimeout(t);
  }, [arrived, finished, onFinish]);

  const lines = beat.stops.slice(0, at + 1).flat();
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-3">
      <div className={`${PANEL} h-24 touch-pan-y bg-[#6b6a78]`} {...swipe}>
        <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 border-t-4 border-dashed border-[#f4d27a]/70" />
        {beat.stops.map((_, i) => (
          <span
            key={i}
            className={`absolute top-2 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-[#2b1e1b] ${i <= at ? "bg-[#ff5d8f]" : "bg-[#fff4e8]"}`}
            style={{ left: `${8 + (i * 84) / Math.max(1, last)}%` }}
          />
        ))}
        <motion.span
          className="absolute bottom-1 -translate-x-1/2 text-4xl"
          animate={{ left: `${8 + (at * 84) / Math.max(1, last)}%` }}
          transition={{ type: "spring", stiffness: 90, damping: 16 }}
          aria-hidden="true"
        >
          🚌
        </motion.span>
      </div>
      <div role="log" className="flex w-full flex-col gap-2">
        {lines.map((m, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`flex ${isRightSide(cast, m.from) ? "justify-end" : "justify-start"}`}>
            <Bubble message={m} who={cast[m.from]} right={isRightSide(cast, m.from)} />
          </motion.div>
        ))}
      </div>
      {arrived ? (
        <p className={STATUS} role="status">
          {beat.done}
        </p>
      ) : (
        <>
          <p className="text-sm text-[#fff4e8]/70">{beat.hint}</p>
          <button onClick={next} className={`${BUTTON} bg-[#f4d27a]`}>
            {beat.button}
          </button>
        </>
      )}
    </div>
  );
}

export function CandleBeat({ beat, finished, onFinish }: BeatProps<"candle">) {
  const [out, setOut] = useState(false);
  const done = finished || out;
  const swipe = useSwipe((dir) => dir === "up" && setOut(true));

  useEffect(() => {
    if (finished || !out) return;
    const t = setTimeout(onFinish, 1300);
    return () => clearTimeout(t);
  }, [finished, out, onFinish]);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div className={`${PANEL} flex h-56 touch-none items-end justify-center bg-[#3a2a26] pb-4`} {...swipe}>
        <div className="relative flex flex-col items-center">
          {/* Flame, then smoke */}
          <AnimatePresence>
            {!done ? (
              <motion.span
                key="flame"
                className="mb-1 block h-6 w-4 rounded-[50%_50%_50%_50%/60%_60%_40%_40%] bg-[radial-gradient(#fff6c2,#ffb347_60%,#ff6b3d)]"
                animate={{ scaleY: [1, 1.15, 0.95, 1], rotate: [-3, 3, -2, 0] }}
                transition={{ duration: 0.8, repeat: Infinity }}
                exit={{ opacity: 0, scale: 0.2 }}
              />
            ) : (
              <motion.span
                key="smoke"
                className="mb-1 text-2xl"
                initial={{ y: 0, opacity: 0.9 }}
                animate={{ y: -50, opacity: 0 }}
                transition={{ duration: 1.4 }}
                aria-hidden="true"
              >
                💨
              </motion.span>
            )}
          </AnimatePresence>
          <span className="h-8 w-2 bg-[#f4f1ec]" />
          {/* The cake */}
          <span className="h-10 w-36 border-4 border-[#2b1e1b] bg-[#ffd1dc]" />
          <span className="h-12 w-44 border-4 border-t-0 border-[#2b1e1b] bg-[#c98a5a]" />
        </div>
        {!done && <span className="absolute inset-x-0 top-3 text-center text-3xl text-[#fff4e8]/30">⬆</span>}
      </div>
      <p className={STATUS} role="status">
        {done ? beat.done : beat.hint}
      </p>
      {!done && (
        <button onClick={() => setOut(true)} className={`${BUTTON} bg-[#fff4e8]`}>
          {beat.button}
        </button>
      )}
    </div>
  );
}
