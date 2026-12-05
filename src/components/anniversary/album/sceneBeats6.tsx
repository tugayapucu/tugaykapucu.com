"use client";

// Mini-games for Year 4: the wall calendar, the sea behind the sunbed, the dial of months and
// the video call.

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

/** The newest visible line's speaker reacts on stage. */
function useSpeakNewest(lines: ChatMessage[], onSpeak?: (id: string) => void) {
  const said = useRef(0);
  useEffect(() => {
    if (lines.length > said.current) {
      said.current = lines.length;
      onSpeak?.(lines[lines.length - 1].from);
    }
  }, [lines, onSpeak]);
}

// ---------------------------------------------------------------------------------------------

export function CalendarBeat({ beat, finished, onFinish }: BeatProps<"calendar">) {
  const [page, setPage] = useState(0);
  const at = finished ? beat.lockAt : page;
  const locked = at >= beat.lockAt;
  useFinishWhen(locked, finished, onFinish, 1300);
  const turn = () => setPage((p) => Math.min(beat.lockAt, p + 1));
  const start = useRef<number | null>(null);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div
        className="relative h-56 w-56 touch-none"
        onPointerDown={(e) => (start.current = e.clientY)}
        onPointerUp={(e) => {
          const s = start.current;
          start.current = null;
          if (s !== null && Math.abs(e.clientY - s) > 30) turn();
        }}
      >
        {/* Rings */}
        <div className="absolute inset-x-6 top-0 z-20 flex justify-between">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="h-5 w-2 rounded-full border-2 border-[#2b1e1b] bg-[#c9ccd1]" />
          ))}
        </div>
        {/* Pages: the current one on top; turned pages flip up and away */}
        {beat.months.map((m, i) => (
          <motion.div
            key={m}
            className="absolute inset-x-0 bottom-0 top-3 flex flex-col border-4 border-[#2b1e1b] bg-[#fffaf2] text-[#2b1e1b]"
            style={{ zIndex: beat.months.length - i, transformOrigin: "50% 0" }}
            initial={false}
            animate={i < at ? { rotateX: -100, opacity: 0 } : { rotateX: 0, opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            <span className="bg-[#d6336c] py-1 text-center text-[#fff4e8]">{beat.year}</span>
            <span className="grid flex-1 place-items-center text-4xl">{m}</span>
            {i === beat.lockAt && locked && (
              <motion.span
                className="absolute bottom-2 right-3 text-4xl"
                initial={{ scale: 2, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.4, type: "spring", stiffness: 260, damping: 14 }}
                aria-hidden="true"
              >
                🔒
              </motion.span>
            )}
          </motion.div>
        ))}
      </div>
      <p className={STATUS} role="status">
        {locked ? beat.done : beat.hint}
      </p>
      {!locked && (
        <button onClick={turn} className={`${BUTTON} bg-[#fff4e8]`}>
          {beat.button}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

export function SeaBeat({ beat, cast, finished, onFinish, onSpeak }: BeatProps<"sea">) {
  const [level, setLevel] = useState(0);
  const [holding, setHolding] = useState(false);
  const fill = finished ? 1 : level;
  const done = fill >= 1;
  const visible = beat.lines.filter((l) => l.at <= fill);
  useSpeakNewest(visible, onSpeak);
  useFinishWhen(done, finished, onFinish, 1400);

  // While held, the sea creeps in
  useEffect(() => {
    if (!holding || done) return;
    const t = setInterval(() => setLevel((l) => Math.min(1, l + 0.025)), 60);
    return () => clearInterval(t);
  }, [holding, done]);

  const stop = () => setHolding(false);
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div
        className={`${PANEL} h-48 cursor-pointer touch-none select-none bg-[linear-gradient(#ffd6a5,#ffe9c7)]`}
        onPointerDown={() => !done && setHolding(true)}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
      >
        <span className="absolute right-6 top-4 h-10 w-10 rounded-full bg-[#ffb347]" aria-hidden="true" />
        {/* The sea, rising from the horizon */}
        <motion.div
          className="absolute inset-x-0 top-[38%] origin-top bg-[linear-gradient(#5aa9d6,#7cc6e8)]"
          animate={{ height: `${fill * 32}%` }}
          transition={{ duration: 0.15 }}
        >
          {fill > 0.2 && (
            <motion.span
              className="absolute inset-x-0 bottom-0 h-1.5 bg-white/70"
              animate={{ x: [-8, 8, -8] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          )}
        </motion.div>
        {/* Sand and the sunbed */}
        <span className="absolute inset-x-0 bottom-0 h-[30%] bg-[#f1d39a]" />
        <span className="absolute bottom-[16%] left-1/2 h-3 w-28 -translate-x-1/2 -skew-x-12 border-2 border-[#2b1e1b] bg-[#e2584f]" />
        <span className="absolute bottom-[10%] left-[38%] h-5 w-1 bg-[#2b1e1b]" />
        <span className="absolute bottom-[10%] left-[60%] h-5 w-1 bg-[#2b1e1b]" />
        <span className="absolute bottom-[34%] left-[22%] text-3xl" aria-hidden="true">
          ⛱️
        </span>
      </div>
      <Lines lines={visible} cast={cast} />
      {done ? (
        <p className={STATUS} role="status">
          {beat.done}
        </p>
      ) : (
        <>
          <p className="text-sm text-[#fff4e8]/70">{beat.hint}</p>
          <button onClick={() => setLevel((l) => Math.min(1, l + 0.2))} className={`${BUTTON} bg-[#bcd7f5]`}>
            {beat.button}
          </button>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

export function DialBeat({ beat, cast, finished, onFinish, onSpeak }: BeatProps<"dial">) {
  const last = beat.months.length - 1;
  const [month, setMonth] = useState(0);
  const [angle, setAngle] = useState(0);
  const at = finished ? last : month;
  const done = at >= last;
  const lines = Object.entries(beat.lines ?? {})
    .filter(([i]) => Number(i) <= at)
    .flatMap(([, ls]) => ls);
  useSpeakNewest(lines, onSpeak);
  useFinishWhen(done, finished, onFinish, 1200);

  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ prev: number; sum: number } | null>(null);
  const angleAt = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
  };
  const step = () => setMonth((m) => Math.min(last, m + 1));

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div
        ref={ref}
        className="relative h-56 w-56 touch-none rounded-full border-4 border-[#2b1e1b] bg-[#fffaf2]"
        onPointerDown={(e) => {
          if (done) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          drag.current = { prev: angleAt(e), sum: 0 };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || done) return;
          const a = angleAt(e);
          let delta = a - d.prev;
          if (delta > Math.PI) delta -= 2 * Math.PI;
          if (delta < -Math.PI) delta += 2 * Math.PI;
          d.prev = a;
          d.sum += Math.abs(delta);
          setAngle((v) => v + (delta * 180) / Math.PI);
          // One full turn (either way) is one month
          if (d.sum >= 2 * Math.PI) {
            d.sum -= 2 * Math.PI;
            step();
          }
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        {beat.months.map((m, i) => {
          const a = (i / beat.months.length) * 2 * Math.PI - Math.PI / 2;
          return (
            <span
              key={m}
              className={`absolute -translate-x-1/2 -translate-y-1/2 text-[11px] ${i <= at ? "text-[#d6336c]" : "text-[#2b1e1b]/40"}`}
              style={{ left: `${50 + Math.cos(a) * 40}%`, top: `${50 + Math.sin(a) * 40}%` }}
            >
              {m}
            </span>
          );
        })}
        {/* The hand follows the finger */}
        <motion.span
          className="absolute left-1/2 top-1/2 h-1.5 w-[34%] origin-left -translate-y-1/2 bg-[#2b1e1b]"
          animate={{ rotate: done ? 270 + (last / beat.months.length) * 360 : angle - 90 }}
          transition={{ duration: 0.05 }}
        />
        <span className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#d6336c]" />
        <span className="absolute inset-x-0 top-[58%] text-center text-2xl text-[#2b1e1b]">{beat.months[at]}</span>
      </div>
      <Lines lines={lines} cast={cast} />
      {done ? (
        <p className={STATUS} role="status">
          {beat.done}
        </p>
      ) : (
        <>
          <p className="text-sm text-[#fff4e8]/70">{beat.hint}</p>
          <button onClick={step} className={`${BUTTON} bg-[#fff4e8]`}>
            {beat.button}
          </button>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

export function CallBeat({ beat, cast, finished, onFinish, onSpeak, year }: BeatProps<"call">) {
  const [calling, setCalling] = useState(false);
  const [open, setOpen] = useState(false);
  const isOpen = finished || open;
  const then = beat.then ?? [];
  const visible = useStagger(isOpen, then.length, finished, 1000);
  useSpeakNewest(then.slice(0, visible), onSpeak);
  useFinishWhen(isOpen && visible >= then.length, finished, onFinish, 1600);

  useEffect(() => {
    if (!calling || open) return;
    const t = setTimeout(() => setOpen(true), 1400);
    return () => clearTimeout(t);
  }, [calling, open]);
  useEffect(() => {
    if (!isOpen || visible < then.length) return;
    const t = setTimeout(() => onSpeak?.("", "love"), 400);
    return () => clearTimeout(t);
  }, [isOpen, visible, then.length, onSpeak]);

  const callWindow = (id: string) => {
    const sprite = cast[id]?.sprite;
    return (
      <div className="relative flex h-40 flex-1 flex-col items-center justify-end overflow-hidden border-4 border-[#2b1e1b] bg-[#3a2a50]">
        <span className="absolute left-1 top-1 text-[10px] text-[#fff4e8]/80">{cast[id]?.name}</span>
        {sprite && <Character id={sprite} action={visible >= then.length ? "happy" : "idle"} scale={3} year={year} facing={isRightSide(cast, id) ? "left" : "right"} />}
      </div>
    );
  };

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      {beat.ask && <Lines lines={[beat.ask]} cast={cast} />}
      <div className={`${PANEL} bg-[#1d1840] p-2`}>
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div key="open" className="flex gap-2" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
              {callWindow(beat.left)}
              {callWindow(beat.right)}
            </motion.div>
          ) : (
            <motion.div key="closed" className="grid h-40 place-items-center text-[#fff4e8]" exit={{ opacity: 0 }}>
              {calling ? (
                <motion.span className="text-4xl" animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 0.7, repeat: Infinity }}>
                  📹
                </motion.span>
              ) : (
                <span className="text-4xl opacity-60">📹</span>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {!isOpen && !calling && (
        <button onClick={() => setCalling(true)} className={`${BUTTON} bg-[#9fd3b5]`}>
          {beat.button}
        </button>
      )}
      {calling && !isOpen && <p className={STATUS}>Aranıyor…</p>}
      <Lines lines={then.slice(0, visible)} cast={cast} />
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

/** Where the free spot is, as a share of the street's width. */
const SPOT = 0.62;

export function ParkBeat({ beat, finished, onFinish, onSpeak }: BeatProps<"park">) {
  const [parked, setParked] = useState(false);
  const done = finished || parked;
  const street = useRef<HTMLDivElement>(null);
  useFinishWhen(done, finished, onFinish, 1300);
  useEffect(() => {
    if (done) onSpeak?.("", "love");
  }, [done, onSpeak]);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div ref={street} className={`${PANEL} h-44 bg-[#6b6a78]`}>
        {/* Kerb with the parked cars and the free spot */}
        <span className="absolute inset-x-0 top-0 h-14 bg-[#8d8c99]" />
        <span className="absolute left-[8%] top-2 text-4xl" aria-hidden="true">🚙</span>
        <span className="absolute left-[32%] top-2 text-4xl" aria-hidden="true">🚐</span>
        <span
          className="absolute top-1 h-12 w-[22%] -translate-x-1/2 border-2 border-dashed border-[#fff4e8]/80 text-center text-xs leading-[44px] text-[#fff4e8]"
          style={{ left: `${SPOT * 100}%` }}
        >
          {done ? "" : "P"}
        </span>
        <span className="absolute left-[86%] top-2 text-4xl" aria-hidden="true">🚕</span>
        <span className="absolute inset-x-0 top-[62%] border-t-4 border-dashed border-[#f4d27a]/70" />
        {/* Her car */}
        <motion.div
          drag={done ? false : true}
          dragConstraints={street}
          dragElastic={0.05}
          dragMomentum={false}
          onDragEnd={(_, info) => {
            const r = street.current?.getBoundingClientRect();
            if (!r) return;
            const x = (info.point.x - r.left) / r.width;
            const y = info.point.y - r.top;
            if (Math.abs(x - SPOT) < 0.14 && y < 70) setParked(true);
          }}
          animate={done ? { left: `${SPOT * 100}%`, top: 4, x: "-50%", y: 0 } : undefined}
          initial={{ left: "10%", top: 96, x: "-50%" }}
          transition={{ type: "spring", stiffness: 140, damping: 16 }}
          className="absolute cursor-grab touch-none text-5xl active:cursor-grabbing"
          aria-hidden="true"
        >
          🚗
        </motion.div>
      </div>
      <p className={STATUS} role="status">
        {done ? beat.done : beat.hint}
      </p>
      {!done && (
        <button onClick={() => setParked(true)} className={`${BUTTON} bg-[#fff4e8]`}>
          {beat.button}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

const PHONES = 14;

export function ConcertBeat({ beat, finished, onFinish, onSpeak }: BeatProps<"concert">) {
  const [lit, setLit] = useState<number[]>([]);
  const all = Array.from({ length: PHONES }, (_, i) => i);
  const shown = finished ? all : lit;
  const done = shown.length >= PHONES;
  useFinishWhen(done, finished, onFinish, 1500);
  useEffect(() => {
    if (done) onSpeak?.("", "love");
  }, [done, onSpeak]);

  const light = (i: number) => setLit((p) => (p.includes(i) ? p : [...p, i]));
  const lightAt = (e: React.PointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-phone]");
    if (el) light(Number(el.dataset.phone));
  };
  const lightSome = () =>
    setLit((p) => {
      const rest = all.filter((i) => !p.includes(i));
      return [...p, ...rest.slice(0, 4)];
    });

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div
        className={`${PANEL} h-56 touch-none bg-[radial-gradient(ellipse_at_top,#4a2f6b,#120c1f_70%)]`}
        onPointerDown={(e) => !done && lightAt(e)}
        onPointerMove={(e) => !done && e.buttons > 0 && lightAt(e)}
      >
        {/* Stage and spotlight */}
        <span className="absolute inset-x-10 top-3 h-8 border-b-4 border-[#2b1e1b] bg-[#2a1d3d]" />
        <motion.span
          className="absolute left-1/2 top-0 h-28 w-24 -translate-x-1/2 bg-[linear-gradient(rgba(255,244,200,0.35),transparent)] [clip-path:polygon(40%_0,60%_0,100%_100%,0_100%)]"
          animate={{ opacity: [0.5, 0.9, 0.5] }}
          transition={{ duration: 2.4, repeat: Infinity }}
        />
        <p className="absolute inset-x-0 top-12 text-center font-[family-name:var(--font-digits)] text-[9px] tracking-widest text-[#f4d27a]">
          {beat.label}
        </p>
        {/* The crowd, each holding a phone */}
        <div className="absolute inset-x-3 bottom-3 grid grid-cols-7 gap-y-2">
          {all.map((i) => {
            const on = shown.includes(i);
            return (
              <div key={i} data-phone={i} className="flex flex-col items-center">
                <motion.span
                  data-phone={i}
                  className="h-5 w-3 rounded-[2px] border border-[#2b1e1b]"
                  animate={
                    on
                      ? { backgroundColor: "#fff6c2", boxShadow: "0 0 12px 4px rgba(255,246,194,0.7)", rotate: [-8, 8, -8] }
                      : { backgroundColor: "#3b3550", boxShadow: "0 0 0 0 rgba(0,0,0,0)", rotate: 0 }
                  }
                  transition={on ? { rotate: { duration: 1.6, repeat: Infinity }, duration: 0.3 } : { duration: 0.3 }}
                />
                <span data-phone={i} className="mt-0.5 h-5 w-5 rounded-t-full bg-[#0b0814]" />
              </div>
            );
          })}
        </div>
      </div>
      <p className={STATUS} role="status">
        {done ? beat.done : beat.hint}
      </p>
      {!done && (
        <button onClick={lightSome} className={`${BUTTON} bg-[#f4d27a]`}>
          {beat.button}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

export function RecordBeat({ beat, cast, finished, onFinish, onSpeak, year }: BeatProps<"record">) {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const p = finished ? 1 : progress;
  const done = p >= 1;
  const visible = beat.lines.filter((l) => l.at <= p);
  useSpeakNewest(visible, onSpeak);
  useFinishWhen(done, finished, onFinish, 1400);

  useEffect(() => {
    if (!holding || done) return;
    const t = setInterval(() => setProgress((v) => Math.min(1, v + 0.02)), 60);
    return () => clearInterval(t);
  }, [holding, done]);

  const stop = () => setHolding(false);
  const secs = Math.round(p * 180);
  const sprite = cast[beat.subject]?.sprite;
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div className="relative w-56 rounded-[22px] border-4 border-[#2b1e1b] bg-[#111] p-2">
        <div className="relative flex h-60 items-end justify-center overflow-hidden rounded-[12px] bg-[linear-gradient(#6b4a8a,#2b2140)]">
          {/* Stage with her on it */}
          <span className="absolute inset-x-0 bottom-0 h-10 bg-[#7d2e3a]" />
          <span className="absolute inset-x-4 top-9 text-center text-[9px] tracking-widest text-[#f4d27a]">{beat.label}</span>
          {sprite && (
            <div className="relative mb-6">
              <Character id={sprite} action={done ? "happy" : "idle"} scale={3} year={year} />
            </div>
          )}
          {/* Viewfinder */}
          <span className="pointer-events-none absolute inset-3 border-2 border-dashed border-white/30" />
          <span className="absolute left-3 top-3 flex items-center gap-1 text-[10px] text-white">
            <motion.span
              className="h-2.5 w-2.5 rounded-full bg-[#ff3b30]"
              animate={holding && !done ? { opacity: [1, 0.2, 1] } : { opacity: p > 0 ? 1 : 0.3 }}
              transition={holding && !done ? { duration: 0.8, repeat: Infinity } : { duration: 0.2 }}
            />
            {`00:${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`}
          </span>
        </div>
        {/* Record button: hold */}
        <div className="flex justify-center pt-2">
          <button
            onPointerDown={() => !done && setHolding(true)}
            onPointerUp={stop}
            onPointerLeave={stop}
            onPointerCancel={stop}
            onContextMenu={(e) => e.preventDefault()}
            onClick={() => !done && setProgress((v) => Math.min(1, v + 0.25))}
            aria-label={beat.button}
            className="grid h-12 w-12 cursor-pointer touch-none select-none place-items-center rounded-full border-4 border-white"
          >
            <motion.span
              className="block bg-[#ff3b30]"
              animate={holding || done ? { width: 18, height: 18, borderRadius: 4 } : { width: 30, height: 30, borderRadius: 15 }}
            />
          </button>
        </div>
      </div>
      <p className={STATUS} role="status">
        {done ? beat.done : beat.hint}
      </p>
      <Lines lines={visible} cast={cast} />
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

export function EyechartBeat({ beat, finished, onFinish, onSpeak }: BeatProps<"eyechart">) {
  const [focus, setFocus] = useState(0);
  const steps = 4;
  const f = finished ? steps : focus;
  const done = f >= steps;
  useFinishWhen(done, finished, onFinish, 1500);
  useEffect(() => {
    if (done) onSpeak?.("", "love");
  }, [done, onSpeak]);
  const sharpen = () => setFocus((v) => Math.min(steps, v + 1));
  const start = useRef<{ x: number; y: number } | null>(null);
  const blur = (1 - f / steps) * 6;

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div
        className={`${PANEL} touch-none bg-white px-4 py-4 text-center text-[#2b1e1b]`}
        onPointerDown={(e) => (start.current = { x: e.clientX, y: e.clientY })}
        onPointerUp={(e) => {
          const s0 = start.current;
          start.current = null;
          if (s0 && Math.hypot(e.clientX - s0.x, e.clientY - s0.y) > 30) sharpen();
        }}
      >
        <motion.div animate={{ filter: `blur(${blur}px)` }} transition={{ duration: 0.4 }}>
          {beat.rows.map((r, i) => (
            <p key={i} className="font-[family-name:var(--font-digits)] leading-[1.9] tracking-[0.3em]" style={{ fontSize: 26 - i * 5 }}>
              {r}
            </p>
          ))}
          <p className={`mt-2 font-[family-name:var(--font-digits)] text-[11px] tracking-[0.25em] ${done ? "text-[#d6336c]" : ""}`}>{beat.reveal}</p>
        </motion.div>
      </div>
      <p className={STATUS} role="status">
        {done ? beat.done : beat.hint}
      </p>
      {!done && (
        <button onClick={sharpen} className={`${BUTTON} bg-[#fff4e8]`}>
          {beat.button}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

export function DaysBeat({ beat, cast, finished, onFinish, onSpeak }: BeatProps<"days">) {
  const [crossed, setCrossed] = useState(0);
  const n = finished ? beat.count : crossed;
  const done = n >= beat.count;
  const lines = Object.entries(beat.notes ?? {})
    .filter(([d]) => Number(d) <= n)
    .flatMap(([, ls]) => ls);
  useSpeakNewest(lines, onSpeak);
  useFinishWhen(done, finished, onFinish, 1400);

  // Days are crossed off in order, so a sweep or a tap anywhere on the next day counts
  const crossTo = (i: number) => setCrossed((c) => (i === c ? c + 1 : c));
  const crossAt = (e: React.PointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-day]");
    if (el) crossTo(Number(el.dataset.day));
  };
  const crossWeek = () => setCrossed((c) => Math.min(beat.count, c + 7));

  return (
    <div className="flex min-h-full flex-col items-center gap-3 py-4">
      <div
        className={`${PANEL} touch-none bg-[#e9e4d0] p-2 text-[#2b1e1b]`}
        onPointerDown={(e) => !done && crossAt(e)}
        onPointerMove={(e) => !done && e.buttons > 0 && crossAt(e)}
      >
        <p className="mb-1 text-center text-xs uppercase tracking-wider text-[#4b5b3a]">{beat.label}</p>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: beat.count }, (_, i) => (
            <div
              key={i}
              data-day={i}
              className={`relative grid h-9 place-items-center border-2 border-[#4b5b3a]/50 text-sm ${i === n && !done ? "bg-[#f4d27a]" : "bg-[#fffaf2]"}`}
            >
              {i + 1}
              {i < n && (
                <motion.span
                  className="absolute inset-0 grid place-items-center text-2xl text-[#c0392b]"
                  initial={{ scale: 1.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  aria-hidden="true"
                >
                  ✕
                </motion.span>
              )}
            </div>
          ))}
        </div>
        <p className="mt-1 text-right text-[10px] text-[#2b1e1b]/60">{beat.from}</p>
      </div>
      <Lines lines={lines} cast={cast} />
      {done ? (
        <p className={STATUS} role="status">
          {beat.done}
        </p>
      ) : (
        <>
          <p className="text-sm text-[#fff4e8]/70">{beat.hint}</p>
          <button onClick={crossWeek} className={`${BUTTON} bg-[#fff4e8]`}>
            {beat.button}
          </button>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

export function PourBeat({ beat, finished, onFinish, onSpeak }: BeatProps<"pour">) {
  const [level, setLevel] = useState(0);
  const [holding, setHolding] = useState(false);
  const fill = finished ? 1 : level;
  const done = fill >= 1;
  useFinishWhen(done, finished, onFinish, 1300);
  useEffect(() => {
    if (done) onSpeak?.("", "love");
  }, [done, onSpeak]);
  useEffect(() => {
    if (!holding || done) return;
    const t = setInterval(() => setLevel((l) => Math.min(1, l + 0.03)), 60);
    return () => clearInterval(t);
  }, [holding, done]);
  const stop = () => setHolding(false);
  // Bowls fill one after another
  const per = 1 / beat.bowls;

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div
        className={`${PANEL} h-52 cursor-pointer touch-none select-none bg-[#f3e6d3]`}
        onPointerDown={() => !done && setHolding(true)}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
      >
        <p className="absolute inset-x-0 top-2 text-center text-xs uppercase tracking-wider text-[#2b1e1b]/60">{beat.label}</p>
        {/* The pot tilts while pouring */}
        <motion.span
          className="absolute left-1/2 top-6 text-5xl"
          animate={{ rotate: holding && !done ? -35 : 0, x: "-50%" }}
          aria-hidden="true"
        >
          🍲
        </motion.span>
        <div className="absolute inset-x-0 bottom-4 flex justify-center gap-8">
          {Array.from({ length: beat.bowls }, (_, i) => {
            const own = Math.max(0, Math.min(1, (fill - i * per) / per));
            return (
              <div key={i} className="relative h-14 w-24 overflow-hidden rounded-b-[48px] border-4 border-t-0 border-[#2b1e1b] bg-white">
                <motion.span
                  className="absolute inset-x-0 bottom-0 bg-[#e8b04a]"
                  animate={{ height: `${own * 100}%` }}
                  transition={{ duration: 0.15 }}
                />
                {own >= 1 && <span className="absolute inset-x-0 top-1 text-center text-xs">〰〰〰</span>}
              </div>
            );
          })}
        </div>
      </div>
      <p className={STATUS} role="status">
        {done ? beat.done : beat.hint}
      </p>
      {!done && (
        <button onClick={() => setLevel((l) => Math.min(1, l + 0.25))} className={`${BUTTON} bg-[#fff4e8]`}>
          {beat.button}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

export function MatchesBeat({ beat, cast, finished, onFinish, onSpeak }: BeatProps<"matches">) {
  const [played, setPlayed] = useState(0);
  const total = beat.rounds.length;
  const n = finished ? total : played;
  const done = n >= total;
  const lines = Object.entries(beat.lines ?? {})
    .filter(([i]) => Number(i) < n)
    .flatMap(([, ls]) => ls);
  useSpeakNewest(lines, onSpeak);
  useFinishWhen(done, finished, onFinish, 1600);
  useEffect(() => {
    if (done) onSpeak?.("", "love");
  }, [done, onSpeak]);
  const start = useRef<number | null>(null);
  const play = () => setPlayed((p) => Math.min(total, p + 1));

  return (
    <div className="flex min-h-full flex-col items-center gap-3 py-4">
      <div
        className={`${PANEL} touch-none bg-[#20304f] p-3 text-[#fff4e8]`}
        onPointerDown={(e) => (start.current = e.clientX)}
        onPointerUp={(e) => {
          const s0 = start.current;
          start.current = null;
          if (s0 !== null && Math.abs(e.clientX - s0) > 30) play();
        }}
      >
        <p className="mb-2 text-center font-[family-name:var(--font-digits)] text-[9px] tracking-widest text-[#f4d27a]">{beat.label}</p>
        <div className="flex flex-col gap-2">
          {beat.rounds.map((r, i) => (
            <div key={i} className={`flex items-center justify-between border-2 px-3 py-2 ${i === n && !done ? "border-[#f4d27a]" : "border-[#fff4e8]/30"}`}>
              <span className="text-lg">🃏 {r.label}</span>
              {i < n ? (
                <motion.span
                  initial={{ scale: 2, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`font-[family-name:var(--font-digits)] text-xs ${r.win ? "text-[#9fd3b5]" : "text-[#ff8a8a]"}`}
                >
                  {r.win ? "KAZANDI ✓" : "kaybetti"}
                </motion.span>
              ) : (
                <span className="text-xs text-[#fff4e8]/40">…</span>
              )}
            </div>
          ))}
        </div>
      </div>
      <Lines lines={lines} cast={cast} />
      {done ? (
        <p className={STATUS} role="status">
          {beat.done}
        </p>
      ) : (
        <>
          <p className="text-sm text-[#fff4e8]/70">{beat.hint}</p>
          <button onClick={play} className={`${BUTTON} bg-[#f4d27a]`}>
            {beat.button}
          </button>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

const SHAKES = 3;

export function PhotoBeat({ beat, finished, onFinish, onSpeak }: BeatProps<"photo">) {
  const [shakes, setShakes] = useState(0);
  const [wobble, setWobble] = useState(0);
  const n = finished ? SHAKES : shakes;
  const done = n >= SHAKES;
  useFinishWhen(done, finished, onFinish, 1800);
  useEffect(() => {
    if (done) onSpeak?.("", "love");
  }, [done, onSpeak]);
  const shake = () => {
    setShakes((v) => Math.min(SHAKES, v + 1));
    setWobble((w) => w + 1);
  };
  const start = useRef<number | null>(null);
  const many = beat.photos.length > 1;

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <motion.div
        key={wobble}
        className={`flex touch-none items-start justify-center ${many ? "gap-2" : ""}`}
        animate={wobble ? { rotate: [0, -6, 6, -4, 3, 0], x: [0, -10, 10, -6, 4, 0] } : {}}
        transition={{ duration: 0.5 }}
        onPointerDown={(e) => (start.current = e.clientX)}
        onPointerUp={(e) => {
          const s0 = start.current;
          start.current = null;
          if (s0 !== null && Math.abs(e.clientX - s0) > 30 && !done) shake();
        }}
      >
        {beat.photos.map((p, i) => (
          <figure
            key={i}
            className={`border border-[#d9d2c3] bg-[#fffdf8] p-2 pb-1 shadow-[4px_4px_0_rgba(0,0,0,0.35)] ${many ? "w-[44vw] max-w-[180px]" : "w-[72vw] max-w-[290px]"}`}
            style={{ rotate: `${many ? (i ? 3 : -3) : -2}deg` }}
          >
            <div className="relative aspect-[4/5] overflow-hidden bg-[#2b2730]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt={p.caption ?? beat.date} className="h-full w-full object-cover" draggable={false} />
              {/* The film develops: a pale veil that clears with each shake */}
              <motion.span
                className="absolute inset-0 bg-[#ece6da]"
                initial={false}
                animate={{ opacity: done ? 0 : 0.95 - n * 0.28 }}
                transition={{ duration: 0.9 }}
              />
            </div>
            <figcaption className="min-h-7 pt-1 text-center font-[family-name:var(--font-digits)] text-[8px] leading-tight text-[#2b1e1b]/80">
              {p.caption ?? ""}
            </figcaption>
          </figure>
        ))}
      </motion.div>
      <p className={STATUS} role="status">
        {done ? beat.date : beat.hint}
      </p>
      {!done && (
        <button onClick={shake} className={`${BUTTON} bg-[#fff4e8]`}>
          {beat.button}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

/** A few swaps away from solved, so it takes half a minute, not ten. */
function scrambled(): number[] {
  const o = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  for (const [a, b] of [
    [0, 8],
    [2, 4],
    [1, 6],
    [3, 7],
  ]) {
    [o[a], o[b]] = [o[b], o[a]];
  }
  return o;
}

export function PuzzleBeat({ beat, finished, onFinish, onSpeak }: BeatProps<"puzzle">) {
  const [order, setOrder] = useState<number[]>(scrambled);
  const [picked, setPicked] = useState<number | null>(null);
  const solved = finished || order.every((t, i) => t === i);
  useFinishWhen(solved, finished, onFinish, 1800);
  useEffect(() => {
    if (solved) onSpeak?.("", "love");
  }, [solved, onSpeak]);
  const downAt = useRef<number | null>(null);

  const swap = (a: number, b: number) => {
    if (a === b) return;
    setOrder((o) => {
      const n = [...o];
      [n[a], n[b]] = [n[b], n[a]];
      return n;
    });
  };
  const slotAt = (e: React.PointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-slot]");
    return el ? Number(el.dataset.slot) : null;
  };
  const solveOne = () => {
    // Put the first misplaced piece where it belongs
    const i = order.findIndex((t, k) => t !== k);
    if (i >= 0) swap(i, order.indexOf(i));
    setPicked(null);
  };

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <figure className="w-[78vw] max-w-[300px] border border-[#d9d2c3] bg-[#fffdf8] p-2 pb-1 shadow-[4px_4px_0_rgba(0,0,0,0.35)]" style={{ rotate: solved ? "-2deg" : "0deg" }}>
        <div
          className="grid aspect-square touch-none grid-cols-3 bg-[#2b2730]"
          style={{ gap: solved ? 0 : 2 }}
          onPointerDown={(e) => {
            if (solved) return;
            downAt.current = slotAt(e);
          }}
          onPointerUp={(e) => {
            const from = downAt.current;
            downAt.current = null;
            if (solved || from === null) return;
            const to = slotAt(e);
            if (to !== null && to !== from) {
              // A drag from one piece onto another
              swap(from, to);
              setPicked(null);
            } else if (picked === null) {
              setPicked(from);
            } else {
              swap(picked, from);
              setPicked(null);
            }
          }}
        >
          {order.map((tile, slot) => {
            const r = Math.floor(tile / 3);
            const c = tile % 3;
            const right = tile === slot;
            return (
              <motion.div
                key={tile}
                layout
                transition={{ type: "spring", stiffness: 300, damping: 26 }}
                data-slot={slot}
                className={`relative aspect-square overflow-hidden ${picked === slot ? "z-10 outline outline-4 outline-[#ff5d8f]" : ""} ${
                  !solved && !right ? "brightness-90" : ""
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={beat.src}
                  alt=""
                  draggable={false}
                  className="pointer-events-none absolute max-w-none object-cover"
                  style={{ width: "300%", height: "300%", left: `${-c * 100}%`, top: `${-r * 100}%` }}
                />
              </motion.div>
            );
          })}
        </div>
        <figcaption className="min-h-7 pt-1 text-center font-[family-name:var(--font-digits)] text-[8px] leading-tight text-[#2b1e1b]/80">
          {solved ? (beat.caption ?? "") : "🧩"}
        </figcaption>
      </figure>
      <p className={STATUS} role="status">
        {solved ? beat.date : beat.hint}
      </p>
      {!solved && (
        <button onClick={solveOne} className={`${BUTTON} bg-[#fff4e8]`}>
          {beat.button}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

/** Printing shows only the certificate, on a white page. */
const PRINT_CSS = `@media print {
  @page { size: A4 landscape; margin: 12mm; }
  body * { visibility: hidden !important; }
  #album-certificate, #album-certificate * { visibility: visible !important; }
  #album-certificate {
    position: fixed !important; left: 0; right: 0; top: 0; margin: 0 auto !important;
    width: 24rem !important; max-width: none !important; zoom: 1.55;
    box-shadow: none !important; transform: none !important; opacity: 1 !important;
    print-color-adjust: exact; -webkit-print-color-adjust: exact;
  }
}`;

export function CertificateBeat({ beat, cast, finished, onFinish }: BeatProps<"certificate">) {
  useFinishWhen(true, finished, onFinish, 1500);
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 py-4">
      <style>{PRINT_CSS}</style>
      <motion.div
        id="album-certificate"
        initial={{ opacity: 0, y: 20, rotate: -1 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{ duration: 0.7 }}
        className="relative w-full max-w-sm border-[6px] border-double border-[#8a6b2f] bg-[#fffaf0] px-5 py-6 text-center text-[#2b1e1b] shadow-[6px_6px_0_rgba(0,0,0,0.35)]"
      >
        <p className="font-[family-name:var(--font-digits)] text-[10px] tracking-[0.3em] text-[#8a6b2f]">★ ★ ★</p>
        <h3 className="mt-2 text-2xl leading-tight">{beat.title}</h3>
        <p className="mt-3 font-serif text-[15px] leading-relaxed">{beat.text}</p>
        <ul className="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-1 font-serif text-[13px] italic text-[#2b1e1b]/80">
          {beat.facts.map((f) => (
            <li key={f}>· {f}</li>
          ))}
        </ul>
        <p className="mt-3 font-[family-name:var(--font-digits)] text-[9px] tracking-wider text-[#8a6b2f]">{beat.validity}</p>
        <div className="mt-6 flex justify-around gap-4">
          {beat.signers.map((id) => (
            <div key={id} className="flex flex-col items-center">
              <span className="h-8 w-28 border-b-2 border-[#2b1e1b]/60" />
              <span className="mt-1 font-serif text-sm">{cast[id]?.name}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 font-serif text-xs text-[#2b1e1b]/60">{beat.date}</p>
        <span className="absolute right-3 top-3 rotate-[12deg] border-4 border-double border-[#c0392b] px-2 py-1 font-[family-name:var(--font-digits)] text-[9px] text-[#c0392b]">
          {beat.stamp}
        </span>
      </motion.div>
      <button onClick={() => window.print()} className={`${BUTTON} bg-[#f4d27a]`}>
        {beat.button}
      </button>
    </div>
  );
}
