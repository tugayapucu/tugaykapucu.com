"use client";

// Mini-games for the end of the prolog: the torch search, the voice note and the statue,
// the voice note's journey, the lamppost, the pocket and the laps around the house.

import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import Character from "../Character";
import type { BeatProps } from "./beats";

const PANEL = "relative w-full max-w-sm overflow-hidden border-4 border-[#2b1e1b]";
const SMALL_BUTTON =
  "min-h-11 cursor-pointer border-4 border-[#2b1e1b] px-4 py-1.5 text-lg text-[#2b1e1b] shadow-[3px_3px_0_#120c0b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none";

/** Where the hiding spots sit in the search panel (percent). */
const SPOTS = [
  { left: 16, top: 56 },
  { left: 40, top: 30 },
  { left: 66, top: 58 },
  { left: 86, top: 32 },
];
/** How close (px) the torch has to come to the hiding spot. */
const FIND_RADIUS = 36;

export function SearchBeat({ beat, cast, finished, onFinish, year }: BeatProps<"search">) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [light, setLight] = useState({ x: 50, y: 88 });
  const [found, setFound] = useState(false);
  const [miss, setMiss] = useState<number | null>(null);
  const [settled, setSettled] = useState(false);
  const isFound = finished || found;
  const calm = finished || settled;
  const hiddenAt = SPOTS[beat.hidden] ?? SPOTS[0];
  const target = cast[beat.target];
  const partner = cast[beat.partner];

  // After the find: a short play-fight, then everyone calms down
  useEffect(() => {
    if (!found || finished) return;
    const t = setTimeout(() => setSettled(true), 1700);
    return () => clearTimeout(t);
  }, [found, finished]);

  useEffect(() => {
    if (!finished && settled) onFinish();
  }, [finished, settled, onFinish]);

  useEffect(() => {
    if (miss === null) return;
    const t = setTimeout(() => setMiss(null), 900);
    return () => clearTimeout(t);
  }, [miss]);

  const moveLight = (clientX: number, clientY: number) => {
    const r = boxRef.current?.getBoundingClientRect();
    if (!r || isFound) return;
    const x = ((clientX - r.left) / r.width) * 100;
    const y = ((clientY - r.top) / r.height) * 100;
    setLight({ x, y });
    const dx = ((x - hiddenAt.left) / 100) * r.width;
    const dy = ((y - hiddenAt.top) / 100) * r.height;
    if (Math.hypot(dx, dy) < FIND_RADIUS) setFound(true);
  };

  const status = isFound ? (calm ? beat.found : "Pat! Küt! 💫") : miss !== null ? "Burada değil…" : beat.hint;

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div
        ref={boxRef}
        className={`${PANEL} h-60 touch-none bg-[linear-gradient(#0d1226,#18223d_70%,#22301f)]`}
        onPointerDown={(e) => moveLight(e.clientX, e.clientY)}
        onPointerMove={(e) => moveLight(e.clientX, e.clientY)}
      >
        {/* The friend hiding behind one of the spots */}
        {target?.sprite && (
          <motion.div
            className="absolute z-0"
            style={{ left: `${hiddenAt.left}%`, top: `${hiddenAt.top}%` }}
            initial={{ x: -10, y: -30 }}
            animate={isFound ? { x: 18, y: -46 } : { x: -10, y: -30 }}
          >
            <Character id={target.sprite} scale={3} year={year} action={calm ? "happy" : "idle"} facing="left" />
            {isFound && (
              <span className="absolute -right-6 -top-2 text-lg" aria-hidden="true">
                🪫❄️
              </span>
            )}
          </motion.div>
        )}

        {/* Hiding spots: each is also a button, for tapping or assistive tech */}
        {beat.spots.slice(0, SPOTS.length).map((sp, i) => (
          <motion.button
            key={i}
            aria-label={`${sp.label} arkasına bak`}
            onClick={() => {
              if (isFound) return;
              setLight({ x: SPOTS[i].left, y: SPOTS[i].top });
              if (i === beat.hidden) setFound(true);
              else setMiss(i);
            }}
            animate={miss === i ? { x: [0, -5, 5, -3, 0] } : { x: 0 }}
            transition={{ duration: 0.35 }}
            className="absolute z-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer text-5xl leading-none"
            style={{ left: `${SPOTS[i].left}%`, top: `${SPOTS[i].top}%` }}
          >
            {sp.icon}
          </motion.button>
        ))}

        {/* The play-fight: a dust cloud where they found each other */}
        <AnimatePresence>
          {isFound && !calm && (
            <motion.div
              key="cloud"
              className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 text-6xl"
              style={{ left: `${hiddenAt.left + 4}%`, top: `${hiddenAt.top - 12}%` }}
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: [1, 1.25, 0.95, 1.2, 1], rotate: [0, 12, -10, 8, 0], opacity: 1 }}
              exit={{ scale: 0.2, opacity: 0 }}
              transition={{ duration: 1.5 }}
              aria-hidden="true"
            >
              💨
              <span className="absolute -left-3 -top-2 text-2xl">⭐</span>
              <span className="absolute -right-2 bottom-0 text-2xl">💥</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* After the fight: both of them, happy */}
        {calm && partner?.sprite && (
          <motion.div
            className="absolute z-10"
            style={{ left: `${Math.max(2, hiddenAt.left - 22)}%`, top: `${hiddenAt.top}%` }}
            initial={{ opacity: 0, x: -20, y: -46 }}
            animate={{ opacity: 1, x: 0, y: -46 }}
          >
            <Character id={partner.sprite} scale={3} year={year} action="happy" />
          </motion.div>
        )}

        {/* Darkness with a torch-shaped hole that follows the finger */}
        <div
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-700"
          style={{
            opacity: isFound ? 0 : 1,
            background: `radial-gradient(circle at ${light.x}% ${light.y}%, rgba(255,240,190,0.16) 0, rgba(255,240,190,0.06) 40px, rgba(4,3,10,0.96) 72px)`,
          }}
        />
      </div>
      <p className="min-h-6 text-center text-[16px] text-[#fff4e8]/85" role="status">
        {status}
      </p>
    </div>
  );
}

/** Pour speed while the button is held (share of the sack per 50 ms tick). */
const POUR_PER_TICK = 0.025;
const POUR_PUSH = 0.07;

export function StatueBeat({ beat, cast, finished, onFinish, onSpeak, year }: BeatProps<"statue">) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<"note" | "playing" | "statue">("note");
  const [used, setUsed] = useState(0);
  const [holding, setHolding] = useState(false);
  const shown = finished ? "statue" : phase;
  const sack = finished ? 1 : Math.min(1, used);
  const empty = sack >= 1;
  const fill = sack * beat.maxFill;
  const who = cast[beat.from];
  const subject = cast[beat.subject];

  // The voice note plays for a moment, then the statue appears
  useEffect(() => {
    if (phase !== "playing") return;
    const t = setTimeout(() => setPhase("statue"), reduce ? 0 : 2300);
    return () => clearTimeout(t);
  }, [phase, reduce]);

  useEffect(() => {
    if (!holding || empty) return;
    const t = setInterval(() => setUsed((v) => v + POUR_PER_TICK), 50);
    return () => clearInterval(t);
  }, [holding, empty]);

  useEffect(() => {
    if (finished || !empty) return;
    const t = setTimeout(onFinish, 900);
    return () => clearTimeout(t);
  }, [finished, empty, onFinish]);

  const push = () => setUsed((v) => (reduce ? 1 : v + POUR_PUSH));
  const playing = shown === "playing";

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 py-4">
      {/* The voice note */}
      <div className="flex w-full max-w-xs items-center gap-3 border-2 border-[#2b1e1b] bg-[#dff3d8] px-3 py-2 text-[#2b1e1b] shadow-[3px_3px_0_#2b1e1b]">
        <button
          onClick={() => {
            if (phase !== "note") return;
            setPhase("playing");
            onSpeak?.(beat.from);
          }}
          disabled={shown !== "note"}
          aria-label={beat.play}
          className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-[#2b1e1b] bg-white text-lg disabled:cursor-default"
        >
          {playing ? "⏸" : "▶"}
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-xs" style={{ color: who?.color }}>
            {who?.name} · 🎤 ses kaydı
          </p>
          <div className="flex h-7 items-center gap-[3px]" aria-hidden="true">
            {Array.from({ length: 18 }, (_, i) => (
              <motion.span
                key={i}
                className="w-[4px] bg-[#2b1e1b]/70"
                style={{ height: `${30 + ((i * 47) % 60)}%` }}
                animate={playing ? { scaleY: [1, 0.3 + ((i * 13) % 7) / 7, 1] } : { scaleY: 1 }}
                transition={playing ? { duration: 0.45, repeat: Infinity, delay: i * 0.03 } : { duration: 0.2 }}
              />
            ))}
          </div>
        </div>
      </div>
      {shown === "note" && <p className="text-sm text-[#fff4e8]/70">{beat.play}</p>}
      {shown !== "note" && (
        <motion.p
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center text-2xl text-[#ffd479]"
        >
          “{beat.caption}”
        </motion.p>
      )}

      {/* The statue: concrete fills it from the bottom, but the sack runs out first */}
      {shown === "statue" && subject?.sprite && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex w-full max-w-xs items-end justify-between gap-3">
          <div className="flex flex-col items-center">
            <div className="relative">
              <div style={{ opacity: 0.14, filter: "grayscale(1) brightness(1.6)" }}>
                <Character id={subject.sprite} scale={4} year={year} action="still" />
              </div>
              <div
                className="absolute inset-0"
                style={{ clipPath: `inset(${(1 - fill) * 100}% 0 0 0)`, filter: "grayscale(1) brightness(1.9) contrast(0.55)" }}
              >
                <Character id={subject.sprite} scale={4} year={year} action="still" />
              </div>
            </div>
            <div className="h-5 w-24 border-4 border-[#2b1e1b] bg-[#8a8794]" />
          </div>
          <div className="flex flex-1 flex-col items-stretch gap-2">
            <p className="text-xs uppercase tracking-wider text-[#fff4e8]/70">Beton</p>
            <div className="h-5 border-4 border-[#2b1e1b] bg-[#3a2a26]" aria-hidden="true">
              <div className="h-full bg-[#a9a6b3]" style={{ width: `${(1 - sack) * 100}%` }} />
            </div>
            {empty ? (
              <p className="text-lg text-[#fff4e8]" role="status">
                {beat.done} 😅
              </p>
            ) : (
              <button
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                  push();
                  setHolding(true);
                }}
                onPointerUp={() => setHolding(false)}
                onPointerCancel={() => setHolding(false)}
                onLostPointerCapture={() => setHolding(false)}
                onClick={(e) => {
                  if (e.detail === 0) push();
                }}
                onContextMenu={(e) => e.preventDefault()}
                className={`${SMALL_BUTTON} touch-none select-none bg-[#ffd479]`}
              >
                {beat.pour}
              </button>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}

/** Zigzag path for up to six nodes (percent of the panel). */
const PATH = [
  [12, 16],
  [50, 12],
  [86, 30],
  [54, 54],
  [16, 70],
  [56, 88],
];

export function TravelBeat({ beat, finished, onFinish }: BeatProps<"travel">) {
  const [started, setStarted] = useState(false);
  const [at, setAt] = useState(0);
  const last = Math.min(beat.nodes.length, PATH.length) - 1;
  const reached = finished ? last : at;
  const done = reached >= last;

  useEffect(() => {
    if (!started || done) return;
    const t = setTimeout(() => setAt((v) => v + 1), 800);
    return () => clearTimeout(t);
  }, [started, done, at]);

  useEffect(() => {
    if (!finished && started && done) onFinish();
  }, [finished, started, done, onFinish]);

  const points = PATH.slice(0, last + 1);
  const [tx, ty] = points[reached];

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div className={`${PANEL} h-64 bg-[#3a2a26]`}>
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline
            points={points.map(([x, y]) => `${x},${y}`).join(" ")}
            fill="none"
            stroke="#fff4e8"
            strokeOpacity="0.4"
            strokeWidth="1.2"
            strokeDasharray="2 2.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {beat.nodes.slice(0, last + 1).map((n, i) => {
          const lit = i <= reached && (started || finished);
          return (
            <div
              key={i}
              className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
              style={{ left: `${points[i][0]}%`, top: `${points[i][1]}%` }}
            >
              <span
                className={`grid h-11 w-11 place-items-center rounded-full border-4 border-[#2b1e1b] text-xl transition-colors ${
                  lit ? "bg-[#ff5d8f]" : "bg-[#fff4e8]"
                }`}
              >
                {n.icon}
              </span>
              <span className="mt-0.5 whitespace-nowrap text-xs text-[#fff4e8]">{n.label}</span>
            </div>
          );
        })}
        {(started || finished) && (
          <motion.span
            className="absolute z-10 -translate-x-1/2 -translate-y-1/2 text-2xl"
            initial={false}
            animate={{ left: `${tx}%`, top: `${ty - 9}%` }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
            aria-hidden="true"
          >
            {beat.token ?? "🎤"}
          </motion.span>
        )}
      </div>
      <p className="min-h-6 text-center text-[16px] text-[#fff4e8]/85" role="status">
        {done && (started || finished) ? beat.done : started ? `${beat.nodes[reached]?.label}…` : ""}
      </p>
      {!started && !finished && (
        <button onClick={() => setStarted(true)} className={`${SMALL_BUTTON} bg-[#ff5d8f]`}>
          {beat.button}
        </button>
      )}
    </div>
  );
}

export function KickBeat({ beat, cast, finished, onFinish, onSpeak, year }: BeatProps<"kick">) {
  const [kicks, setKicks] = useState(0);
  const count = finished ? beat.kicks : Math.min(kicks, beat.kicks);
  const done = count >= beat.kicks;
  const post = useAnimationControls();
  const leg = useAnimationControls();
  const kicker = cast[beat.kicker];

  useEffect(() => {
    if (finished || !done) return;
    const t = setTimeout(onFinish, 600);
    return () => clearTimeout(t);
  }, [finished, done, onFinish]);

  const kick = () => {
    if (done) return;
    setKicks((k) => k + 1);
    onSpeak?.(beat.kicker, "jolt");
    void leg.start({ x: [0, 30, 0], rotate: [0, -14, 0], transition: { duration: 0.32 } });
    void post.start({ rotate: [0, 10, -7, 4, 0], transition: { duration: 0.55 } });
  };

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div className={`${PANEL} flex h-52 items-end justify-center gap-6 bg-[linear-gradient(#0d1226,#1c2440)] pb-3`}>
        {kicker?.sprite && (
          <motion.div animate={leg}>
            <Character id={kicker.sprite} scale={3} year={year} action={done ? "happy" : "idle"} />
          </motion.div>
        )}
        {/* The lamppost: tap it to kick */}
        <motion.button
          onClick={kick}
          animate={post}
          disabled={done}
          aria-label="Elektrik direğine tekme at"
          className="relative flex h-44 w-16 cursor-pointer origin-bottom flex-col items-center disabled:cursor-default"
        >
          <span
            className="h-4 w-12 border-2 border-[#2b1e1b] bg-[#ffe7a3] transition-opacity"
            style={{ opacity: count % 2 ? 0.45 : 1, boxShadow: "0 8px 30px 10px rgba(255,231,163,0.35)" }}
          />
          <span className="w-3 flex-1 border-x-2 border-[#2b1e1b] bg-[#6d6a78]" />
          <span className="h-3 w-8 border-2 border-[#2b1e1b] bg-[#55525f]" />
          <AnimatePresence>
            {kicks > 0 && !done && (
              <motion.span
                key={kicks}
                className="pointer-events-none absolute bottom-6 -left-3 text-2xl"
                initial={{ scale: 0.3, opacity: 1 }}
                animate={{ scale: 1.4, opacity: 0 }}
                transition={{ duration: 0.5 }}
                aria-hidden="true"
              >
                💥
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </div>
      <p className="min-h-6 text-center text-[16px] text-[#fff4e8]/85" role="status">
        {done ? "💥💥💥" : `${beat.hint} (${count}/${beat.kicks})`}
      </p>
      {!done && (
        <button onClick={kick} className={`${SMALL_BUTTON} bg-[#fff4e8]`}>
          {beat.button}
        </button>
      )}
    </div>
  );
}

export function PocketBeat({ beat, finished, onFinish }: BeatProps<"pocket">) {
  const [out, setOut] = useState(false);
  const done = finished || out;

  useEffect(() => {
    if (finished || !out) return;
    const t = setTimeout(onFinish, 1000);
    return () => clearTimeout(t);
  }, [finished, out, onFinish]);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div className={`${PANEL} flex h-60 items-end justify-center bg-[#3a2a26]`}>
        {/* The hair tie: drag it up and out of the pocket */}
        {done ? (
          <motion.div
            className="absolute left-1/2 top-8 -translate-x-1/2"
            initial={{ y: 90, scale: 0.8 }}
            animate={{ y: 0, scale: 1.2, rotate: [0, -8, 8, 0] }}
            transition={{ duration: 0.8 }}
            aria-hidden="true"
          >
            {beat.icon ? <span className="block text-6xl leading-none">{beat.icon}</span> : <HairTie />}
            <span className="absolute -right-5 -top-3 text-xl">✨</span>
          </motion.div>
        ) : (
          <motion.div
            drag="y"
            dragConstraints={{ top: -140, bottom: 0 }}
            dragElastic={0.15}
            dragSnapToOrigin
            onDragEnd={(_, info) => {
              if (info.offset.y < -60) setOut(true);
            }}
            className="absolute bottom-28 left-1/2 z-0 -ml-8 cursor-grab touch-none active:cursor-grabbing"
            aria-hidden="true"
          >
            {beat.icon ? <span className="block text-6xl leading-none">{beat.icon}</span> : <HairTie />}
          </motion.div>
        )}
        {/* Jeans pocket */}
        <div className="relative z-10 h-32 w-44 rounded-b-[40%] border-4 border-[#2b1e1b] bg-[#3e5072] shadow-[inset_0_10px_0_#2f3d58]">
          <span className="absolute inset-2 rounded-b-[40%] border-2 border-dashed border-[#c9a15a]/80" />
        </div>
      </div>
      <p className="min-h-6 text-center text-[16px] text-[#fff4e8]/85" role="status">
        {done ? beat.label : beat.hint}
      </p>
      {!done && (
        <button onClick={() => setOut(true)} className={`${SMALL_BUTTON} bg-[#ff5d8f]`}>
          {beat.button}
        </button>
      )}
    </div>
  );
}

/** A simple hair tie: a dark elastic ring with a little shine. */
export function HairTie({ small = false }: { small?: boolean }) {
  return (
    <span
      className={`relative block rounded-full border-[#2a2226] ${small ? "h-5 w-5 border-[4px]" : "h-16 w-16 border-[10px]"}`}
      style={{ boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.08), 0 0 0 2px #120c0b" }}
    >
      <span className={`absolute rounded-full bg-white/40 ${small ? "left-0 top-0 h-1 w-1" : "left-1 top-1 h-2 w-3"}`} />
    </span>
  );
}

export function LapsBeat({ beat, cast, finished, onFinish, year }: BeatProps<"laps">) {
  const boxRef = useRef<HTMLDivElement>(null);
  const lastAngle = useRef<number | null>(null);
  const [deg, setDeg] = useState(0);
  const goal = beat.laps * 360;
  const total = finished ? goal : Math.abs(deg);
  const done = total >= goal;
  const runner = cast[beat.runner];

  useEffect(() => {
    if (finished || !done) return;
    const t = setTimeout(onFinish, 1400);
    return () => clearTimeout(t);
  }, [finished, done, onFinish]);

  const angleAt = (x: number, y: number) => {
    const r = boxRef.current!.getBoundingClientRect();
    const a = (Math.atan2(x - (r.left + r.width / 2), -(y - (r.top + r.height / 2))) * 180) / Math.PI;
    return (a + 360) % 360;
  };

  const a = (((finished ? 0 : deg) % 360) * Math.PI) / 180;
  const left = 50 + 36 * Math.sin(a);
  const top = 50 - 32 * Math.cos(a);
  const lap = Math.min(beat.laps, Math.floor(total / 360) + (done ? 0 : 1));

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <div
        ref={boxRef}
        className={`${PANEL} h-60 ${done ? "touch-pan-y" : "touch-none"} bg-[repeating-linear-gradient(90deg,#8a6247_0_22px,#7a5440_22px_44px)]`}
        onPointerDown={(e) => {
          if (!e.isPrimary || done) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          lastAngle.current = angleAt(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!e.isPrimary || lastAngle.current === null || done) return;
          const now = angleAt(e.clientX, e.clientY);
          let d = now - lastAngle.current;
          if (d > 180) d -= 360;
          if (d < -180) d += 360;
          lastAngle.current = now;
          setDeg((v) => {
            const next = v + d;
            // Touch coordinates can leave a complete turn a fraction of a degree short.
            return Math.abs(next) >= goal - 0.01 ? Math.sign(next) * goal : next;
          });
        }}
        onLostPointerCapture={(e) => {
          if (e.isPrimary) lastAngle.current = null;
        }}
        onPointerUp={(e) => {
          if (e.isPrimary) lastAngle.current = null;
        }}
        onPointerCancel={(e) => {
          if (e.isPrimary) lastAngle.current = null;
        }}
      >
        {/* A rug and a sofa in the middle of the room */}
        <span className="absolute left-1/2 top-1/2 h-20 w-32 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-[#2b1e1b] bg-[#c0605a]/80" />
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-4xl" aria-hidden="true">
          🛋️
        </span>
        {runner?.sprite && (
          <div
            className="absolute -translate-x-1/2 -translate-y-full"
            style={{ left: `${left}%`, top: `${top + 18}%` }}
          >
            <Character
              id={runner.sprite}
              scale={3}
              year={year}
              action={done ? "happy" : total > 0 ? "walk" : "idle"}
              facing={(deg < 0 ? -1 : 1) * Math.cos(a) >= 0 ? "right" : "left"}
            />
          </div>
        )}
      </div>
      <p className="min-h-6 text-center text-[16px] text-[#fff4e8]/85" role="status">
        {done ? beat.done : `${beat.hint} (${lap}/${beat.laps}. tur)`}
      </p>
      {!done && (
        <button onClick={() => setDeg((v) => (v < 0 ? -1 : 1) * Math.min(goal, Math.abs(v) + 180))} className={`${SMALL_BUTTON} bg-[#fff4e8]`}>
          {beat.button}
        </button>
      )}
    </div>
  );
}
