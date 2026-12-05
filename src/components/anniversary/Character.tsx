"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import PixelHeart from "./PixelHeart";
import PixelSprite from "./PixelSprite";
import {
  characters,
  composeSprite,
  LAST_YEAR,
  type CharacterId,
  type Face,
  type Pose,
} from "./characters";

/** "still" stands completely still (no breathing, no blinking), e.g. for a statue. */
export type CharacterAction = "idle" | "walk" | "happy" | "still";

type Props = {
  id: CharacterId;
  action?: CharacterAction;
  facing?: "left" | "right";
  scale?: number;
  /** Show the name tag with a pointer above the head. */
  showName?: boolean;
  /** Which year of the relationship (1–10) to dress and age the character for. */
  year?: number;
};

const WALK_CYCLE: Pose[] = ["stepA", "stand", "stepB", "stand"];

function NameTag({ name, color }: { name: string; color: string }) {
  return (
    <motion.div
      className="mb-1.5 flex flex-col items-center"
      animate={{ y: [0, -3, 0] }}
      transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
    >
      <span
        className="border-2 border-[#2b1e1b] px-2 pb-0.5 text-sm leading-tight text-white"
        style={{ backgroundColor: color }}
      >
        {name}
      </span>
      {/* Pointer: a dark triangle with a coloured one on top, so it keeps the outline */}
      <span className="relative -mt-[2px] h-[9px] w-[14px]">
        <span
          className="absolute inset-0"
          style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)", backgroundColor: "#2b1e1b" }}
        />
        <span
          className="absolute left-[3px] top-0 h-[5px] w-[8px]"
          style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)", backgroundColor: color }}
        />
      </span>
    </motion.div>
  );
}

export default function Character({
  id,
  action = "idle",
  facing = "right",
  scale = 5,
  showName = false,
  year = LAST_YEAR,
}: Props) {
  const sprite = characters[id];
  const [frame, setFrame] = useState(0);
  const [blinking, setBlinking] = useState(false);

  // Walk cycle
  useEffect(() => {
    if (action !== "walk") return;
    const timer = setInterval(() => setFrame((f) => (f + 1) % WALK_CYCLE.length), 140);
    return () => clearInterval(timer);
  }, [action]);

  // Occasional blink, at slightly different rhythms per character so they don't blink in sync
  useEffect(() => {
    if (action === "happy" || action === "still") return;
    let closeTimer: ReturnType<typeof setTimeout>;
    const interval = setInterval(
      () => {
        setBlinking(true);
        closeTimer = setTimeout(() => setBlinking(false), 140);
      },
      id === "p1" ? 3200 : 2700
    );
    return () => {
      clearInterval(interval);
      clearTimeout(closeTimer);
    };
  }, [action, id]);

  const pose: Pose = action === "walk" ? WALK_CYCLE[frame] : "stand";
  const face: Face = action === "happy" ? "happy" : blinking ? "blink" : "normal";
  const { rows, palette } = composeSprite(sprite, pose, face, year);

  // Vertical motion: small bob while walking (on step frames), gentle breathing when idle, hops when happy
  const animate =
    action === "still"
      ? { y: 0 }
      : action === "happy"
      ? { y: [0, -8 * scale, 0, -5 * scale, 0] }
      : action === "walk"
        ? { y: pose === "stand" ? 0 : -scale }
        : { y: [0, -scale * 0.6, 0] };
  const transition =
    action === "still"
      ? { duration: 0 }
      : action === "happy"
      ? { duration: 0.9, repeat: Infinity, repeatDelay: 0.4, ease: "easeOut" as const }
      : action === "walk"
        ? { duration: 0.08 }
        : { duration: 2.4, repeat: Infinity, ease: "easeInOut" as const };

  return (
    <div className="relative flex flex-col items-center">
      <AnimatePresence>
        {action === "happy" && (
          <motion.div
            key="hearts"
            className="pointer-events-none absolute inset-x-0 -top-2 flex justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className="absolute"
                initial={{ y: 0, x: (i - 1) * 6 * scale, opacity: 0 }}
                animate={{ y: -14 * scale, opacity: [0, 1, 0] }}
                transition={{ duration: 1.6, delay: i * 0.45, repeat: Infinity, ease: "easeOut" }}
              >
                <PixelHeart scale={Math.max(2, Math.round(scale * 0.6))} />
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div animate={animate} transition={transition} className="flex flex-col items-center">
        {showName && <NameTag name={sprite.name} color={sprite.tagColor} />}
        {/* The flip lives on an inner element because framer-motion owns the outer transform */}
        <div style={{ transform: facing === "left" ? "scaleX(-1)" : undefined }}>
          <PixelSprite rows={rows} palette={palette} scale={scale} />
        </div>
      </motion.div>
    </div>
  );
}
