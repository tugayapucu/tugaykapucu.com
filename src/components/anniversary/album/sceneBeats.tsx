"use client";

import { motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Bubble, isRightSide, type BeatProps } from "./beats";
import Character from "../Character";
import StickerArt from "./StickerArt";

const toSeconds = (hms: string) => {
  const [h, m, s = 0] = hms.split(":").map(Number);
  return h * 3600 + m * 60 + s;
};
const toClock = (secs: number) =>
  [Math.floor(secs / 3600) % 24, Math.floor(secs / 60) % 60, Math.floor(secs) % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");

/** Each tap on "Yükle" pushes the bar this far (about 14 taps to finish). */
const TAP_STEP = 0.075;
/** Once started, the bar also creeps on its own, so it always finishes (no fail state). */
const AUTO_PER_SECOND = 0.05;

const DIGITS = "font-[family-name:var(--font-digits)]";

export function UploadBeat({ beat, cast, finished, onFinish, onSpeak }: BeatProps<"upload">) {
  const reduce = useReducedMotion();
  const [started, setStarted] = useState(false);
  const [p, setP] = useState(0);
  // Button squish on every tap (kept on the same element, so keyboard focus survives fast tapping)
  const squish = useAnimationControls();
  const progress = finished ? 1 : Math.min(1, p);
  const complete = progress >= 1;

  // Slow automatic creep after the first tap
  useEffect(() => {
    if (!started || complete) return;
    const t = setInterval(() => setP((v) => v + AUTO_PER_SECOND / 10), 100);
    return () => clearInterval(t);
  }, [started, complete]);

  useEffect(() => {
    if (!finished && complete) onFinish();
  }, [complete, finished, onFinish]);

  const tap = () => {
    if (complete) return;
    setStarted(true);
    if (!reduce) void squish.start({ scale: [0.9, 1.06, 1], transition: { duration: 0.18 } });
    // Reduced motion: one tap is enough
    setP((v) => (reduce ? 1 : v + TAP_STEP));
  };

  const from = toSeconds(beat.from);
  const clock = toClock(from + (toSeconds(beat.to) - from) * progress);
  const lines = (beat.lines ?? []).filter((l) => progress >= l.at);
  const lastLine = lines[lines.length - 1]?.from;
  useEffect(() => {
    if (lastLine) onSpeak?.(lastLine);
  }, [lines.length, lastLine, onSpeak]);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 py-4">
      <p className={`${DIGITS} text-[34px] tracking-wide ${complete ? "text-[#7fe08a]" : "text-[#fff4e8]"}`}>{clock}</p>

      {/* Real lines that pop up as the bar fills */}
      <div className="flex min-h-[4.5rem] w-full max-w-xs flex-col justify-end gap-1.5" role="log">
        {lines.map((l) => {
          const right = Object.keys(cast).indexOf(l.from) % 2 === 1;
          return (
            <motion.p
              key={l.text}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={`max-w-[85%] border-2 border-[#2b1e1b] px-2 py-1 text-[15px] text-[#2b1e1b] ${
                right ? "self-end bg-[#dff3d8]" : "self-start bg-[#fff4e8]"
              }`}
            >
              <span className="text-xs" style={{ color: cast[l.from]?.color }}>
                {cast[l.from]?.name}
                <span className="sr-only">:</span>{" "}
              </span>
              {l.text}
            </motion.p>
          );
        })}
      </div>

      <div className="w-full max-w-xs border-4 border-[#2b1e1b] bg-[#fff4e8] p-4 text-[#2b1e1b] shadow-[4px_4px_0_#120c0b]">
        <p className="text-xs uppercase tracking-wider text-[#2b1e1b]/60">
          Son teslim · <span className={DIGITS}>{beat.deadline}</span>
        </p>
        <p className="mt-1 text-lg">📄 {beat.file}</p>
        <div
          className="mt-3 h-6 border-2 border-[#2b1e1b] bg-[#e9dccb]"
          role="progressbar"
          aria-label="Yükleme"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        >
          <div className="h-full bg-[#ff5d8f] transition-[width] duration-100" style={{ width: `${progress * 100}%` }} />
        </div>
        <p className="mt-2 text-sm">{complete ? "Yüklendi ✓" : started ? "Bas bas bas!" : "Hızlı hızlı bas, yetiştir!"}</p>
      </div>

      {!complete && (
        <motion.button
          onClick={tap}
          animate={squish}
          className="min-h-14 cursor-pointer touch-manipulation border-4 border-[#2b1e1b] bg-[#ff5d8f] px-10 py-2 text-2xl text-[#2b1e1b] shadow-[4px_4px_0_#120c0b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
        >
          Yükle ⬆
        </motion.button>
      )}
    </div>
  );
}

export function StickerBeat({ beat, finished, onFinish, onEarn }: BeatProps<"sticker">) {
  useEffect(() => {
    onEarn?.(beat.id);
  }, [beat.id, onEarn]);

  useEffect(() => {
    if (finished) return;
    const t = setTimeout(onFinish, 1100);
    return () => clearTimeout(t);
  }, [finished, onFinish]);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 py-4 text-[#fff4e8]">
      <motion.div
        initial={{ scale: 1.8, rotate: -18, opacity: 0 }}
        animate={{ scale: 1, rotate: -4, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 14 }}
      >
        <StickerArt id={beat.id} caption={beat.caption} size="large" />
      </motion.div>
      <p className="text-sm text-[#fff4e8]/70">Albüme yapıştırıldı</p>
    </div>
  );
}

/** How fast the composed message types itself. */
const TYPE_MS = 32;

export function ComposeBeat({ beat, cast, finished, onFinish, onSpeak }: BeatProps<"compose">) {
  const reduce = useReducedMotion();
  const [started, setStarted] = useState(false);
  const [chars, setChars] = useState(0);
  const [rushed, setRushed] = useState(false);
  const full = beat.text.length;
  const typed = finished || rushed || (started && !!reduce) ? full : chars;
  const sent = typed >= full;
  const then = beat.then ?? [];
  const [shownThen, setShownThen] = useState(0);
  const visibleThen = finished ? then.length : shownThen;

  useEffect(() => {
    if (!started || typed >= full) return;
    const t = setTimeout(() => setChars((n) => n + 1), TYPE_MS);
    return () => clearTimeout(t);
  }, [started, typed, full]);

  // After sending, the follow-up lines arrive one by one
  useEffect(() => {
    if (!sent || visibleThen >= then.length) return;
    const t = setTimeout(() => setShownThen((n) => n + 1), 900);
    return () => clearTimeout(t);
  }, [sent, visibleThen, then.length]);

  useEffect(() => {
    if (!finished && sent && visibleThen >= then.length) onFinish();
  }, [finished, sent, visibleThen, then.length, onFinish]);

  const typingTick = started && !sent ? Math.floor(typed / 12) : -1;
  useEffect(() => {
    if (typingTick >= 0) onSpeak?.(beat.from);
  }, [typingTick, beat.from, onSpeak]);
  const lastThen = then[visibleThen - 1]?.from;
  useEffect(() => {
    if (lastThen) onSpeak?.(lastThen);
  }, [visibleThen, lastThen, onSpeak]);

  const who = cast[beat.from];
  const right = isRightSide(cast, beat.from);

  return (
    <div className="flex min-h-full flex-col justify-center gap-3 py-4">
      {sent ? (
        <div role="log" className="flex flex-col gap-2">
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`flex ${right ? "justify-end" : "justify-start"}`}>
            <Bubble message={{ from: beat.from, text: beat.text, time: beat.time }} who={who} right={right} />
          </motion.div>
          {then.slice(0, visibleThen).map((m, i) => (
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
      ) : (
        <>
          {/* Message box being typed into */}
          <div className="min-h-28 border-4 border-[#2b1e1b] bg-white p-3 text-[17px] leading-snug text-[#2b1e1b] shadow-[4px_4px_0_#120c0b]">
            <p className="flex justify-between text-xs text-[#2b1e1b]/50">
              <span>{who?.name} yazıyor…</span>
              {beat.battery && <span className="animate-pulse text-[#d6336c]">🔋 {beat.battery}</span>}
            </p>
            <p aria-hidden="true">
              {beat.text.slice(0, typed)}
              <span className="animate-pulse">▌</span>
            </p>
          </div>
          <button
            onClick={() => (started ? setRushed(true) : setStarted(true))}
            className="mx-auto min-h-12 cursor-pointer border-4 border-[#2b1e1b] bg-[#ff5d8f] px-6 py-2 text-xl text-[#2b1e1b] shadow-[4px_4px_0_#120c0b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            {started ? "Gönder ➤" : beat.button}
          </button>
        </>
      )}
    </div>
  );
}

export function PromptBeat({ beat, finished, onFinish, onNext }: BeatProps<"prompt">) {
  // Nothing to wait for: the footer can always move on too
  useEffect(() => {
    if (!finished) onFinish();
  }, [finished, onFinish]);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <motion.button
        onClick={onNext}
        animate={{ scale: [1, 1.05, 1] }}
        transition={{ duration: 1.4, repeat: Infinity }}
        className="min-h-14 cursor-pointer border-4 border-[#2b1e1b] bg-[#ff5d8f] px-10 py-3 text-2xl text-[#2b1e1b] shadow-[4px_4px_0_#120c0b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
      >
        {beat.button}
      </motion.button>
      {beat.hint && <p className="text-sm text-[#fff4e8]/60">{beat.hint}</p>}
    </div>
  );
}

export function MoonBeat({ beat, finished, onFinish }: BeatProps<"moon">) {
  const [taps, setTaps] = useState(0);
  const done = finished || taps >= beat.taps;
  const grow = done ? 1 : taps / beat.taps;

  useEffect(() => {
    if (!finished && done) onFinish();
  }, [finished, done, onFinish]);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 py-4">
      <motion.button
        aria-label="Aya dokun"
        onClick={() => setTaps((n) => n + 1)}
        disabled={done}
        animate={{ scale: 0.7 + grow * 0.6 }}
        transition={{ type: "spring", stiffness: 180, damping: 12 }}
        className="relative h-32 w-32 cursor-pointer rounded-full border-4 border-[#2b1e1b] bg-[#fbe9b7] disabled:cursor-default"
        style={{ boxShadow: `0 0 ${20 + grow * 60}px ${grow * 18}px rgba(255, 236, 179, ${0.25 + grow * 0.45})` }}
      >
        {/* Craters */}
        <span className="absolute left-7 top-8 h-5 w-5 rounded-full bg-[#ead49a]" />
        <span className="absolute right-8 top-14 h-7 w-7 rounded-full bg-[#ead49a]" />
        <span className="absolute bottom-7 left-12 h-4 w-4 rounded-full bg-[#ead49a]" />
      </motion.button>
      <p className="text-sm text-[#fff4e8]/70" role="status">
        {done ? beat.caption ?? "" : taps === 0 ? "Aya dokun" : "Biraz daha…"}
      </p>
    </div>
  );
}

/** Run: each press gives a push, holding keeps it going. */
const RUN_PUSH = 0.06;
const RUN_HOLD_PER_TICK = 0.018;

export function RunBeat({ beat, cast, finished, onFinish, year }: BeatProps<"run">) {
  const reduce = useReducedMotion();
  const [p, setP] = useState(0);
  const [holding, setHolding] = useState(false);
  const progress = finished ? 1 : Math.min(1, p);
  const arrived = progress >= 1;

  useEffect(() => {
    if (!holding || arrived) return;
    const t = setInterval(() => setP((v) => v + RUN_HOLD_PER_TICK), 50);
    return () => clearInterval(t);
  }, [holding, arrived]);

  useEffect(() => {
    if (!finished && arrived) onFinish();
  }, [arrived, finished, onFinish]);

  const push = () => setP((v) => (reduce ? 1 : v + RUN_PUSH));
  const text = beat.base + beat.stretch.repeat(1 + Math.floor(progress * (beat.maxStretch - 1))) + beat.end;
  const runner = cast[beat.runner];

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-5 py-4">
      {/* Track: the runner moves towards the goal */}
      <div className="relative h-24 w-full max-w-sm border-b-4 border-[#6b4a35]">
        <span className="absolute bottom-0 right-0 text-4xl" aria-hidden="true">
          {beat.goal}
        </span>
        <div className="absolute bottom-0" style={{ left: `${progress * 78}%` }}>
          {runner?.sprite && (
            <Character id={runner.sprite} action={arrived ? "happy" : holding || p > 0 ? "walk" : "idle"} scale={3} year={year} />
          )}
        </div>
      </div>

      {arrived ? (
        <div role="log" className="flex w-full justify-end">
          <Bubble message={{ from: beat.runner, text: beat.base + beat.stretch.repeat(beat.maxStretch) + beat.end, time: beat.time }} who={runner} right={isRightSide(cast, beat.runner)} />
        </div>
      ) : (
        <>
          <button
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              push();
              setHolding(true);
            }}
            onPointerUp={() => setHolding(false)}
            onPointerCancel={() => setHolding(false)}
            onLostPointerCapture={() => setHolding(false)}
            // Keyboard and assistive tech produce a click without a pointer (detail 0): count it as one push.
            // Pointer presses are already counted in onPointerDown.
            onClick={(e) => {
              if (e.detail === 0) push();
            }}
            onContextMenu={(e) => e.preventDefault()}
            className="min-h-14 max-w-full cursor-pointer touch-none select-none break-all border-4 border-[#2b1e1b] bg-[#ff5d8f] px-6 py-3 text-2xl text-[#2b1e1b] shadow-[4px_4px_0_#120c0b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            {text}
          </button>
          <p className="text-sm text-[#fff4e8]/60">Basılı tut ya da hızlı hızlı bas</p>
        </>
      )}
    </div>
  );
}

export function TreeBeat({ beat, finished, onFinish }: BeatProps<"tree">) {
  const [placed, setPlaced] = useState(false);
  const topRef = useRef<HTMLSpanElement>(null);
  const done = finished || placed;

  useEffect(() => {
    if (!finished && placed) {
      const t = setTimeout(onFinish, 900);
      return () => clearTimeout(t);
    }
  }, [finished, placed, onFinish]);

  // A pixel pine: rows of green triangles, a few ornaments, the star missing until she places it
  const tiers = [
    { w: 40, top: 26 },
    { w: 64, top: 50 },
    { w: 90, top: 78 },
    { w: 118, top: 108 },
  ];
  const balls = [
    ["#e84a5f", 46, 62],
    ["#f4d27a", 58, 90],
    ["#5fa8e8", 40, 96],
    ["#e84a5f", 64, 122],
    ["#f4d27a", 34, 130],
    ["#c879e0", 52, 140],
  ] as const;

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 py-4">
      <div className="relative h-[170px] w-[130px]" aria-hidden="true">
        {tiers.map((t, i) => (
          <span
            key={i}
            className="absolute left-1/2 -translate-x-1/2 border-x-transparent border-b-[#2f7d43]"
            style={{
              top: t.top - 26,
              borderLeftWidth: t.w / 2,
              borderRightWidth: t.w / 2,
              borderBottomWidth: 44,
              borderStyle: "solid",
              borderTopWidth: 0,
            }}
          />
        ))}
        <span className="absolute bottom-0 left-1/2 h-6 w-5 -translate-x-1/2 bg-[#6b4a35]" />
        {/* Drop target at the top of the tree */}
        <span ref={topRef} className="absolute -top-6 left-1/2 h-10 w-10 -translate-x-1/2" />
        {balls.map(([c, x, y], i) => (
          <motion.span
            key={i}
            className="absolute h-3 w-3 rounded-full border border-[#2b1e1b]"
            style={{ left: `${x}%`, top: y, backgroundColor: c }}
            animate={done ? { opacity: [1, 0.4, 1] } : undefined}
            transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
          />
        ))}
        {done && (
          <motion.span
            initial={{ y: 80, scale: 0.5, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 12 }}
            className="absolute -top-5 left-1/2 -translate-x-1/2 text-3xl"
          >
            ⭐
          </motion.span>
        )}
      </div>
      {done ? (
        <p className="text-sm text-[#fff4e8]/80" role="status">
          {beat.caption ?? ""}
        </p>
      ) : (
        <>
          {/* The star: drag it onto the top of the tree */}
          <motion.span
            drag
            dragSnapToOrigin
            dragMomentum={false}
            whileDrag={{ scale: 1.3 }}
            onDragEnd={(_, info) => {
              const t = topRef.current?.getBoundingClientRect();
              if (t && Math.abs(info.point.x - (t.left + t.width / 2)) < 50 && Math.abs(info.point.y - (t.top + t.height / 2)) < 50) {
                setPlaced(true);
              }
            }}
            animate={{ rotate: [0, 8, -8, 0] }}
            transition={{ duration: 1.6, repeat: Infinity }}
            className="cursor-grab touch-none select-none text-5xl active:cursor-grabbing"
            aria-hidden="true"
          >
            ⭐
          </motion.span>
          <p className="text-sm text-[#fff4e8]/70">Yıldızı ağacın tepesine sürükle</p>
          <button
            onClick={() => setPlaced(true)}
            className="min-h-11 cursor-pointer border-4 border-[#2b1e1b] bg-[#f4d27a] px-4 py-1.5 text-lg text-[#2b1e1b] shadow-[3px_3px_0_#120c0b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            {beat.button}
          </button>
        </>
      )}
    </div>
  );
}

export function LightsBeat({ beat, finished, onFinish }: BeatProps<"lights">) {
  const [lit, setLit] = useState(0);
  const sliding = useRef(false);
  const swiped = useRef(false);
  const count = finished ? beat.lamps : Math.min(lit, beat.lamps);
  const done = count >= beat.lamps;

  useEffect(() => {
    if (!finished && done) onFinish();
  }, [finished, done, onFinish]);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 py-4">
      <button
        // A tap lights the next lamp; sliding a finger along the bridge lights every lamp it passes
        onClick={(e) => {
          if (e.detail === 0 || !swiped.current) setLit((n) => n + 1);
          swiped.current = false;
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          sliding.current = true;
        }}
        onPointerMove={(e) => {
          if (!sliding.current) return;
          const r = e.currentTarget.getBoundingClientRect();
          const idx = Math.floor((((e.clientX - r.left) / r.width - 0.03) / 0.9) * beat.lamps) + 1;
          if (idx >= 1) {
            setLit((n) => {
              const next = Math.max(n, Math.min(beat.lamps, idx));
              if (next > n) swiped.current = true;
              return next;
            });
          }
        }}
        onPointerUp={() => (sliding.current = false)}
        onPointerCancel={() => (sliding.current = false)}
        disabled={done}
        aria-label="Köprünün ışıklarını yak"
        className="relative h-36 w-full max-w-sm cursor-pointer touch-none overflow-hidden border-4 border-[#2b1e1b] bg-[linear-gradient(#141233,#1b2a55_58%,#15204a)] disabled:cursor-default"
      >
        {/* Towers and deck */}
        <span className="absolute left-[18%] top-[14%] h-[46%] w-[6px] bg-[#8a86a8]" />
        <span className="absolute right-[18%] top-[14%] h-[46%] w-[6px] bg-[#8a86a8]" />
        <span className="absolute left-[3%] right-[3%] top-[52%] h-[5px] bg-[#8a86a8]" />
        {Array.from({ length: beat.lamps }, (_, i) => {
          const on = i < count;
          return (
            <span key={i} className="absolute" style={{ left: `${5 + (i * 88) / (beat.lamps - 1)}%`, top: "47%" }}>
              <motion.span
                className="block h-[7px] w-[7px]"
                animate={{
                  backgroundColor: on ? "#f4d27a" : "#3a3760",
                  boxShadow: on ? "0 0 10px 4px rgba(244,210,122,0.65)" : "0 0 0 0 rgba(0,0,0,0)",
                }}
              />
              {/* Reflection in the water */}
              <motion.span
                className="absolute left-0 top-6 block h-10 w-[3px]"
                animate={{ backgroundColor: on ? "rgba(244,210,122,0.35)" : "rgba(0,0,0,0)" }}
              />
            </span>
          );
        })}
      </button>
      <p className="text-sm text-[#fff4e8]/75" role="status">
        {done ? beat.caption ?? "" : beat.hint}
      </p>
    </div>
  );
}

type CouragePhase = "ready" | "climb" | "stand" | "sit" | "nudge" | "full";
/** When each phase starts after the tap (ms). */
const COURAGE_TIMELINE: [CouragePhase, number][] = [
  ["climb", 0],
  ["stand", 1900],
  ["sit", 3000],
  ["nudge", 4000],
  ["full", 4800],
];

export function CourageBeat({ beat, cast, finished, onFinish, onSpeak }: BeatProps<"courage">) {
  const reduce = useReducedMotion();
  const [started, setStarted] = useState(false);
  const [phase, setPhase] = useState<CouragePhase>("ready");
  const shown: CouragePhase = finished ? "full" : phase;

  // One tap starts the whole little play (the timers live as long as the beat, not one phase)
  useEffect(() => {
    if (!started || finished) return;
    const timers = COURAGE_TIMELINE.map(([ph, at]) => setTimeout(() => setPhase(ph), reduce ? 0 : at));
    return () => timers.forEach(clearTimeout);
  }, [started, finished, reduce]);

  // Stage reactions for each phase
  useEffect(() => {
    if (shown === "stand") onSpeak?.(beat.hesitant, "stand");
    if (shown === "nudge") {
      onSpeak?.(beat.nudger, "nudge");
      const t = setTimeout(() => onSpeak?.(beat.hesitant, "jolt"), 350);
      return () => clearTimeout(t);
    }
  }, [shown, beat.hesitant, beat.nudger, onSpeak]);

  useEffect(() => {
    if (!finished && shown === "full") onFinish();
  }, [finished, shown, onFinish]);

  const level =
    shown === "ready" ? 0 : shown === "full" ? 1 : beat.stall;
  const caption =
    shown === "stand" ? beat.captions.stand : shown === "sit" ? beat.captions.sit : shown === "nudge" ? beat.captions.nudge : "";

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 py-4">
      <div className="w-full max-w-xs">
        <p className="mb-1 text-sm uppercase tracking-wider text-[#fff4e8]/70">{beat.label}</p>
        <div
          className="h-7 border-4 border-[#2b1e1b] bg-[#e9dccb]"
          role="progressbar"
          aria-label={beat.label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(level * 100)}
        >
          <motion.div
            className="h-full bg-[linear-gradient(90deg,#ff5d8f,#ffb347)]"
            initial={{ width: 0 }}
            animate={{ width: `${level * 100}%` }}
            transition={{ duration: shown === "climb" ? 1.7 : shown === "full" ? 0.6 : 0.2, ease: "easeOut" }}
          />
        </div>
      </div>

      <p className="min-h-6 text-center text-[17px] text-[#fff4e8]" role="status">
        {caption}
      </p>

      {shown === "ready" && !started && (
        <button
          onClick={() => setStarted(true)}
          className="min-h-12 cursor-pointer border-4 border-[#2b1e1b] bg-[#ffb347] px-6 py-2 text-xl text-[#2b1e1b] shadow-[4px_4px_0_#120c0b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
        >
          {beat.button}
        </button>
      )}

      {shown === "full" && beat.quote && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="w-full">
          <p className="mb-1 text-center text-xs text-[#fff4e8]/60">{beat.quote.date}</p>
          <div className={`flex ${isRightSide(cast, beat.quote.from) ? "justify-end" : "justify-start"}`}>
            <Bubble message={{ from: beat.quote.from, text: beat.quote.text }} who={cast[beat.quote.from]} right={isRightSide(cast, beat.quote.from)} />
          </div>
        </motion.div>
      )}
    </div>
  );
}

/** Minutes added by the tap alternative to dragging the clock. */
const CLOCK_TAP_MINUTES = 15;

export function ClockBeat({ beat, finished, onFinish, onSpeak }: BeatProps<"clock">) {
  const [minutes, setMinutes] = useState(0);
  const faceRef = useRef<SVGSVGElement>(null);
  const lastAngle = useRef<number | null>(null);
  const m = finished ? 60 : Math.min(60, minutes);
  const done = m >= 60;

  useEffect(() => {
    if (!finished && done) onFinish();
  }, [finished, done, onFinish]);

  // Each stop passed makes that person "talk" on stage
  const passed = beat.stops.filter((st) => m >= st.minute).length;
  useEffect(() => {
    const st = beat.stops[passed - 1];
    if (st) onSpeak?.(st.from);
  }, [passed, beat.stops, onSpeak]);

  // Angle of the pointer around the clock centre, 0° at 12 o'clock, clockwise
  const angleAt = (x: number, y: number) => {
    const r = faceRef.current!.getBoundingClientRect();
    const a = (Math.atan2(x - (r.left + r.width / 2), -(y - (r.top + r.height / 2))) * 180) / Math.PI;
    return (a + 360) % 360;
  };
  const onMove = (e: React.PointerEvent) => {
    if (lastAngle.current === null || done) return;
    const a = angleAt(e.clientX, e.clientY);
    let d = a - lastAngle.current;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    lastAngle.current = a;
    // Only forward (clockwise) movement counts; 6° = one minute
    if (d > 0) setMinutes((v) => Math.min(60, v + d / 6));
  };

  const [h0, m0] = beat.from.split(":").map(Number);
  const total = h0 * 60 + m0 + m;
  const label = `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(Math.floor(total % 60)).padStart(2, "0")}`;
  const minuteDeg = (m0 + m) * 6;
  const hourDeg = ((h0 % 12) + (m0 + m) / 60) * 30;

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 py-4">
      <svg
        ref={faceRef}
        viewBox="-50 -50 100 100"
        className="h-48 w-48 cursor-grab touch-none select-none active:cursor-grabbing"
        role="img"
        aria-label={`Saat ${label}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          lastAngle.current = angleAt(e.clientX, e.clientY);
        }}
        onPointerMove={onMove}
        onPointerUp={() => (lastAngle.current = null)}
        onPointerCancel={() => (lastAngle.current = null)}
      >
        <circle r="46" fill="#fffaf2" stroke="#2b1e1b" strokeWidth="5" />
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x="-1.5" y="-42" width="3" height={i % 3 === 0 ? 8 : 5} fill="#2b1e1b" transform={`rotate(${i * 30})`} />
        ))}
        {/* Hour hand */}
        <rect x="-2.5" y="-24" width="5" height="26" fill="#2b1e1b" transform={`rotate(${hourDeg})`} />
        {/* Minute hand: the one she drags */}
        <g transform={`rotate(${minuteDeg})`}>
          <rect x="-2" y="-38" width="4" height="40" fill={done ? "#ff5d8f" : "#d6336c"} />
          <circle cy="-38" r="5" fill="#ff5d8f" stroke="#2b1e1b" strokeWidth="1.5" />
        </g>
        <circle r="4" fill="#2b1e1b" />
      </svg>
      <p className="font-[family-name:var(--font-digits)] text-2xl text-[#fff4e8]">{label}</p>
      {done ? null : (
        <>
          <p className="text-sm text-[#fff4e8]/70">{beat.hint}</p>
          <button
            onClick={() => setMinutes((v) => Math.min(60, Math.floor(v / CLOCK_TAP_MINUTES) * CLOCK_TAP_MINUTES + CLOCK_TAP_MINUTES))}
            className="min-h-11 cursor-pointer border-4 border-[#2b1e1b] bg-[#fff4e8] px-4 py-1.5 text-lg text-[#2b1e1b] shadow-[3px_3px_0_#120c0b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            {beat.button}
          </button>
        </>
      )}
    </div>
  );
}

export function JoinBeat({ beat, finished, onFinish, onSpeak }: BeatProps<"join">) {
  const [joined, setJoined] = useState(false);
  const done = finished || joined;
  const trackRef = useRef<HTMLDivElement>(null);
  const fixedRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (done) onSpeak?.("", "love");
  }, [done, onSpeak]);

  useEffect(() => {
    if (finished || !joined) return;
    const t = setTimeout(onFinish, 1200);
    return () => clearTimeout(t);
  }, [finished, joined, onFinish]);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 py-4">
      <div ref={trackRef} className="relative flex h-24 w-full max-w-xs items-center justify-between px-2">
        {done ? (
          <motion.div
            initial={{ scale: 0.6 }}
            animate={{ scale: [1.3, 1] }}
            className="mx-auto text-6xl"
            aria-hidden="true"
          >
            {beat.icons?.joined ?? "🤝"}
          </motion.div>
        ) : (
          <>
            <motion.span
              drag="x"
              dragConstraints={trackRef}
              dragElastic={0.1}
              dragMomentum={false}
              onDragEnd={(_, info) => {
                const fixed = fixedRef.current?.getBoundingClientRect();
                if (fixed && info.point.x > fixed.left - 30) setJoined(true);
              }}
              className="cursor-grab touch-none select-none text-6xl active:cursor-grabbing"
              aria-hidden="true"
            >
              {beat.icons?.left ?? "🫱"}
            </motion.span>
            <span ref={fixedRef} className="select-none text-6xl" aria-hidden="true">
              {beat.icons?.right ?? "🫲"}
            </span>
          </>
        )}
        {done &&
          [0, 1, 2, 3, 4].map((i) => (
            <motion.span
              key={i}
              className="pointer-events-none absolute left-1/2 top-1/2 text-xl"
              initial={{ x: 0, y: 0, opacity: 1 }}
              animate={{ x: (i - 2) * 30, y: -60 - (i % 2) * 20, opacity: 0 }}
              transition={{ duration: 1.4, delay: i * 0.08 }}
              aria-hidden="true"
            >
              ❤️
            </motion.span>
          ))}
      </div>
      {done ? (
        <p className="text-[17px] text-[#fff4e8]" role="status">
          {beat.done}
        </p>
      ) : (
        <>
          <p className="text-sm text-[#fff4e8]/70">{beat.hint}</p>
          <button
            onClick={() => setJoined(true)}
            className="min-h-11 cursor-pointer border-4 border-[#2b1e1b] bg-[#ff5d8f] px-4 py-1.5 text-lg text-[#2b1e1b] shadow-[3px_3px_0_#120c0b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            {beat.button}
          </button>
        </>
      )}
    </div>
  );
}
