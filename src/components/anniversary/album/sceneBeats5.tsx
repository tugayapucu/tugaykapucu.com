"use client";

// Mini-games for Year 3: the ice rink, the gloves, the picnic blanket, the stamp, dozing in class
// and the ticket pocket.

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import Character from "../Character";
import { Bubble, isRightSide, type BeatProps } from "./beats";
import type { CastMember, ChatMessage } from "./types";

const PANEL = "relative w-full max-w-sm overflow-hidden border-4 border-[#2b1e1b]";
const BUTTON =
  "min-h-11 cursor-pointer border-4 border-[#2b1e1b] px-4 py-1.5 text-lg text-[#2b1e1b] shadow-[3px_3px_0_#120c0b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none";
const STATUS = "min-h-6 text-center text-[16px] text-[#fff4e8]/85";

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

function useFinishWhen(ready: boolean, finished: boolean, onFinish: () => void, ms = 900) {
  useEffect(() => {
    if (finished || !ready) return;
    const t = setTimeout(onFinish, ms);
    return () => clearTimeout(t);
  }, [ready, finished, onFinish, ms]);
}

/** Horizontal swipe on one element. */
function useSideSwipe(onSwipe: (dir: -1 | 1) => void) {
  const start = useRef<number | null>(null);
  return {
    onPointerDown: (e: React.PointerEvent) => {
      start.current = e.clientX;
    },
    onPointerUp: (e: React.PointerEvent) => {
      const s = start.current;
      start.current = null;
      if (s === null) return;
      const dx = e.clientX - s;
      if (Math.abs(dx) >= 30) onSwipe(dx < 0 ? -1 : 1);
    },
    onPointerCancel: () => (start.current = null),
  };
}

// ---------------------------------------------------------------------------------------------

const LANES = [20, 50, 80];
const CONE_LANES = [1, 0, 2, 1, 2, 0, 1];
const CONE_MS = 1700;

export function SkateBeat({ beat, cast, finished, onFinish, onSpeak, year }: BeatProps<"skate">) {
  const [lane, setLane] = useState(1);
  const laneRef = useRef(1);
  const [cone, setCone] = useState(0);
  const [passed, setPassed] = useState(0);
  const [bumped, setBumped] = useState(false);
  const done = finished || cone >= beat.cones;
  useFinishWhen(done, finished, onFinish, 1200);

  const steer = (d: -1 | 1) => {
    if (done) return;
    const next = Math.max(0, Math.min(2, laneRef.current + d));
    laneRef.current = next;
    setLane(next);
  };
  const swipe = useSideSwipe(steer);

  // Each cone slides down the rink; when it reaches her, it's either passed or a harmless bump
  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => {
      const hit = CONE_LANES[cone % CONE_LANES.length] === laneRef.current;
      setBumped(hit);
      if (hit) onSpeak?.(beat.skater, "jolt");
      else setPassed((p) => p + 1);
      setCone((c) => c + 1);
    }, CONE_MS);
    return () => clearTimeout(t);
  }, [cone, done, beat.skater, onSpeak]);

  useEffect(() => {
    if (done) onSpeak?.("", "love");
  }, [done, onSpeak]);

  const sprite = cast[beat.skater]?.sprite;
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div className={`${PANEL} h-64 touch-none bg-[linear-gradient(#dff1fa,#f4fbff)]`} {...swipe}>
        <p className="absolute inset-x-0 top-1 text-center font-[family-name:var(--font-digits)] text-[9px] tracking-widest text-[#5a8bb0]">
          {beat.label}
        </p>
        {[35, 65].map((x) => (
          <span key={x} className="absolute inset-y-0 w-0 border-l-2 border-dashed border-[#b9dcee]" style={{ left: `${x}%` }} />
        ))}
        {/* The current cone */}
        {!done && (
          <motion.span
            key={cone}
            className="absolute top-0 h-7 w-6 -translate-x-1/2 bg-[#ff8a3d] [clip-path:polygon(50%_0,100%_100%,0_100%)]"
            style={{ left: `${LANES[CONE_LANES[cone % CONE_LANES.length]]}%` }}
            initial={{ y: 10 }}
            animate={{ y: 190 }}
            transition={{ duration: CONE_MS / 1000, ease: "linear" }}
            aria-hidden="true"
          />
        )}
        {/* The skater */}
        <motion.div
          className="absolute bottom-2 -translate-x-1/2"
          animate={{ left: `${LANES[done ? 1 : lane]}%`, rotate: done ? [0, 360] : 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 18 }}
        >
          {sprite ? <Character id={sprite} action="walk" scale={2} year={year} /> : <span className="text-3xl">⛸️</span>}
        </motion.div>
      </div>
      <p className={STATUS} role="status">
        {done ? beat.done : bumped ? "Hop! 😅" : `${passed} / ${beat.cones} · ${beat.hint}`}
      </p>
      {!done && (
        <div className="flex gap-4">
          <button onClick={() => steer(-1)} aria-label="Sola kay" className={`${BUTTON} bg-[#bcd7f5]`}>
            ◀
          </button>
          <button onClick={() => steer(1)} aria-label="Sağa kay" className={`${BUTTON} bg-[#bcd7f5]`}>
            ▶
          </button>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

export function ChoiceBeat({ beat, cast, finished, onFinish }: BeatProps<"choice">) {
  const [tapped, setTapped] = useState<number | null>(null);
  const chosen = finished || tapped !== null;
  const then = beat.then ?? [];
  const visible = useStagger(chosen, then.length, finished);
  useFinishWhen(chosen && visible >= then.length, finished, onFinish, 800);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div className={`${PANEL} grid grid-cols-2 gap-3 bg-[#fffaf2] p-3`}>
        {beat.options.map((o, i) => {
          const isPick = chosen && i === beat.pick;
          return (
            <motion.button
              key={i}
              onClick={() => !chosen && setTapped(i)}
              animate={isPick ? { scale: [1, 1.08, 1] } : { scale: 1 }}
              className={`relative flex cursor-pointer flex-col items-center gap-1 border-4 py-4 text-[#2b1e1b] ${
                isPick ? "border-[#ff5d8f] bg-[#ffe3ec]" : "border-[#2b1e1b] bg-white"
              } ${chosen && !isPick ? "opacity-50" : ""}`}
            >
              <span className="text-5xl">{o.icon}</span>
              <span className="text-sm">{o.label}</span>
              {isPick && <span className="absolute right-1 top-1 text-lg">✔️</span>}
            </motion.button>
          );
        })}
      </div>
      <p className={STATUS} role="status">
        {!chosen ? beat.hint : tapped !== null && tapped !== beat.pick ? beat.other : ""}
      </p>
      <Lines lines={then.slice(0, visible)} cast={cast} />
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

/** Where the items land on the blanket (percent). */
const SPOTS = [
  [26, 30],
  [70, 28],
  [48, 55],
  [24, 74],
  [74, 72],
  [50, 22],
];

export function PicnicBeat({ beat, finished, onFinish, onSpeak }: BeatProps<"picnic">) {
  const [open, setOpen] = useState(false);
  const [placed, setPlaced] = useState<number[]>([]);
  const isOpen = finished || open;
  const all = beat.items.map((_, i) => i);
  const shown = finished ? all : placed;
  const done = shown.length >= beat.items.length;
  useFinishWhen(done, finished, onFinish, 1300);
  useEffect(() => {
    if (done) onSpeak?.("", "love");
  }, [done, onSpeak]);

  const start = useRef<{ x: number; y: number } | null>(null);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div
        className={`${PANEL} h-56 touch-none bg-[linear-gradient(#7cc6e8_0_22%,#5aa9d6_22%_30%,#9fd47d_30%)]`}
        onPointerDown={(e) => (start.current = { x: e.clientX, y: e.clientY })}
        onPointerUp={(e) => {
          const s = start.current;
          start.current = null;
          if (s && !isOpen && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 30) setOpen(true);
        }}
      >
        <span className="absolute left-3 top-2 text-xl" aria-hidden="true">
          ⛴️
        </span>
        {/* The blanket: folded until swiped open */}
        <motion.div
          className="absolute left-1/2 top-[58%] -translate-x-1/2 -translate-y-1/2 border-4 border-[#2b1e1b] bg-[repeating-conic-gradient(#e2584f_0_25%,#fff4e8_0_50%)] bg-[length:24px_24px]"
          initial={false}
          animate={isOpen ? { width: 260, height: 140 } : { width: 70, height: 40 }}
          transition={{ type: "spring", stiffness: 140, damping: 16 }}
        >
          {beat.items.map((it, i) =>
            shown.includes(i) ? (
              <motion.span
                key={i}
                className="absolute -translate-x-1/2 -translate-y-1/2 text-3xl"
                style={{ left: `${SPOTS[i % SPOTS.length][0]}%`, top: `${SPOTS[i % SPOTS.length][1] + 10}%` }}
                initial={{ scale: 0, y: -30 }}
                animate={{ scale: 1, y: 0 }}
              >
                {it.icon}
              </motion.span>
            ) : null
          )}
        </motion.div>
      </div>
      {!isOpen ? (
        <>
          <p className="text-sm text-[#fff4e8]/70">{beat.hint}</p>
          <button onClick={() => setOpen(true)} className={`${BUTTON} bg-[#fff4e8]`}>
            {beat.button}
          </button>
        </>
      ) : done ? (
        <p className={STATUS} role="status">
          {beat.done}
        </p>
      ) : (
        <div className="flex flex-wrap justify-center gap-2">
          {beat.items.map((it, i) =>
            shown.includes(i) ? null : (
              <button
                key={i}
                onClick={() => setPlaced((p) => [...p, i])}
                className={`${BUTTON} flex items-center gap-1 bg-[#fff4e8] text-base`}
              >
                <span className="text-2xl">{it.icon}</span>
                {it.label}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

export function StampBeat({ beat, finished, onFinish }: BeatProps<"stamp">) {
  const [stamped, setStamped] = useState(false);
  const done = finished || stamped;
  useFinishWhen(done, finished, onFinish, 1400);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 py-4">
      {/* The stamp: drag it down onto the card */}
      <motion.div
        drag={done ? false : "y"}
        dragConstraints={{ top: 0, bottom: 120 }}
        dragSnapToOrigin
        onDragEnd={(_, info) => info.offset.y > 50 && setStamped(true)}
        animate={done ? { opacity: 0, y: 60 } : { opacity: 1, y: 0 }}
        className="z-10 grid h-14 w-14 cursor-grab touch-none place-items-center rounded-full border-4 border-[#2b1e1b] bg-[#c0392b] text-2xl shadow-[3px_3px_0_#120c0b] active:cursor-grabbing"
        aria-hidden="true"
      >
        🖋️
      </motion.div>
      <div className={`${PANEL} min-h-36 bg-[#fffaf2] px-4 py-5 text-center text-[#2b1e1b]`}>
        <p className="text-2xl">“{beat.card}”</p>
        {beat.from && <p className="mt-1 text-xs text-[#2b1e1b]/60">{beat.from}</p>}
        <AnimatePresence>
          {done && (
            <motion.p
              className="mx-auto mt-3 w-fit -rotate-6 border-4 border-double border-[#c0392b] px-3 py-1 font-[family-name:var(--font-digits)] text-[10px] leading-5 text-[#c0392b]"
              initial={{ scale: 2.2, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 14 }}
            >
              {beat.stamp}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      {!done && (
        <>
          <p className="text-sm text-[#fff4e8]/70">{beat.hint}</p>
          <button onClick={() => setStamped(true)} className={`${BUTTON} bg-[#fff4e8]`}>
            {beat.button}
          </button>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

export function DozeBeat({ beat, cast, finished, onFinish, onSpeak, year }: BeatProps<"doze">) {
  const [nudges, setNudges] = useState(0);
  const count = finished ? beat.nudges : nudges;
  const done = count >= beat.nudges;
  const [awake, setAwake] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useFinishWhen(done, finished, onFinish, 1400);

  const nudge = () => {
    if (done) return;
    onSpeak?.(beat.nudger, "nudge");
    setAwake(true);
    setNudges((n) => n + 1);
    timers.current.push(
      setTimeout(() => onSpeak?.(beat.sleeper, "jolt"), 300),
      // She drifts off again, unless that was the last nudge
      setTimeout(() => setAwake(false), 1300)
    );
  };
  const swipe = useSideSwipe(() => nudge());
  const dozing = !done && !awake;
  const sprite = cast[beat.sleeper]?.sprite;

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div className={`${PANEL} flex h-52 touch-none items-end justify-center bg-[#5b4a6b]`} {...swipe}>
        {/* Blackboard */}
        <span className="absolute inset-x-8 top-3 h-14 border-4 border-[#8a6b4a] bg-[#2f4a3a]" />
        <span className="absolute left-12 top-7 text-xs text-[#fff4e8]/60">Çapa · 18.09.2019</span>
        <motion.div
          className="relative mb-10"
          animate={dozing ? { rotate: [0, 8, 14, 8, 0], y: [0, 3, 6, 3, 0] } : { rotate: 0, y: 0 }}
          transition={dozing ? { duration: 2.4, repeat: Infinity } : { duration: 0.2 }}
          style={{ transformOrigin: "50% 100%" }}
        >
          {sprite && <Character id={sprite} action={done ? "happy" : "still"} scale={3} year={year} />}
          <AnimatePresence>
            {dozing && (
              <motion.span
                key={`z-${count}`}
                className="absolute -right-6 -top-4 text-lg text-[#fff4e8]"
                initial={{ opacity: 0, y: 0 }}
                animate={{ opacity: [0, 1, 0], y: -24 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.6, repeat: Infinity }}
                aria-hidden="true"
              >
                z z z
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>
        {/* Desk */}
        <span className="absolute inset-x-6 bottom-0 h-10 border-t-4 border-[#2b1e1b] bg-[#a0703f]" />
      </div>
      <p className={STATUS} role="status">
        {done ? beat.done : awake ? "😳" : beat.hint}
      </p>
      {!done && (
        <button onClick={nudge} className={`${BUTTON} bg-[#fff4e8]`}>
          {beat.button}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

export function TicketsBeat({ beat, finished, onFinish, onEarn }: BeatProps<"tickets">) {
  const [pocketed, setPocketed] = useState<number[]>([]);
  const all = beat.tickets.map((_, i) => i);
  const inPocket = finished ? all : pocketed;
  const done = inPocket.length >= beat.tickets.length;
  useFinishWhen(done, finished, onFinish, 1300);

  useEffect(() => {
    inPocket.forEach((i) => onEarn?.(beat.tickets[i].id));
  }, [inPocket, beat.tickets, onEarn]);

  const pocket = (i: number) => setPocketed((p) => (p.includes(i) ? p : [...p, i]));

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div className="flex w-full max-w-sm flex-col gap-2">
        <AnimatePresence>
          {beat.tickets.map((t, i) =>
            inPocket.includes(i) ? null : (
              <motion.button
                key={t.id}
                layout
                drag="y"
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={0.6}
                onDragEnd={(_, info) => info.offset.y > 30 && pocket(i)}
                onClick={() => pocket(i)}
                initial={{ opacity: 0, x: -40 }}
                animate={{ opacity: 1, x: 0, transition: { delay: i * 0.25 } }}
                exit={{ opacity: 0, y: 120, scale: 0.6 }}
                className="flex cursor-pointer touch-none items-stretch border-4 border-dashed border-[#2b1e1b] bg-[#f4d27a] text-left text-[#2b1e1b]"
              >
                <span className="flex-1 px-3 py-2">
                  <span className="block text-[15px] leading-tight">{t.title}</span>
                  <span className="block font-[family-name:var(--font-digits)] text-[9px] leading-5">{t.line}</span>
                </span>
                <span className="grid w-12 place-items-center border-l-4 border-dotted border-[#2b1e1b]/60 text-xl">🎟️</span>
              </motion.button>
            )
          )}
        </AnimatePresence>
      </div>
      {/* The pocket */}
      <div className={`${PANEL} flex h-20 items-center justify-center gap-1 rounded-b-[28px] bg-[#7d2e3a]`}>
        <span className="absolute inset-x-0 top-0 h-3 bg-[#5f2230]" />
        {inPocket.map((i) => (
          <motion.span
            key={i}
            initial={{ y: -30, opacity: 0 }}
            animate={{ y: 0, opacity: 1, rotate: (i - 1) * 6 }}
            className="h-10 w-7 border-2 border-[#2b1e1b] bg-[#f4d27a]"
            aria-hidden="true"
          />
        ))}
        <span className="absolute bottom-1 right-3 text-xs text-[#fff4e8]/70">{inPocket.length} 🎟️</span>
      </div>
      <p className={STATUS} role="status">
        {done ? beat.done : beat.hint}
      </p>
    </div>
  );
}
