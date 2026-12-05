"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import PixelHeart from "./PixelHeart";
import { ANNIVERSARY_ROUTE, isUnlocked, syncPreviewFlagFromUrl } from "./unlock";

const TAPS_NEEDED = 10;
const BURST_SIZE = 12;
const BURST_MS = 750;

type Heart = { id: number; x: number; y: number; scale: number; delay: number };

/**
 * Counts taps on the navbar logo. Every tap still does what the logo always did (the caller
 * scrolls to the top); once the date has unlocked, each tap also pops a pixel heart, and the
 * tenth tap bursts into hearts and opens the anniversary page. There is no speed requirement.
 */
export function useLogoEasterEgg() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const taps = useRef(0);
  const leaving = useRef(false);
  const nextId = useRef(0);
  const [hearts, setHearts] = useState<Heart[]>([]);

  useEffect(() => {
    syncPreviewFlagFromUrl();
  }, []);

  const spawn = useCallback((items: Omit<Heart, "id">[]) => {
    const withIds = items.map((item) => ({ ...item, id: nextId.current++ }));
    setHearts((current) => [...current, ...withIds]);
  }, []);

  const removeHeart = useCallback((id: number) => {
    setHearts((current) => current.filter((heart) => heart.id !== id));
  }, []);

  const onTap = useCallback(() => {
    if (leaving.current || !isUnlocked()) return;
    taps.current += 1;
    const count = taps.current;

    if (count === TAPS_NEEDED / 2) router.prefetch(ANNIVERSARY_ROUTE);

    if (count >= TAPS_NEEDED) {
      leaving.current = true;
      try {
        navigator.vibrate?.(40);
      } catch {
        // Vibration isn't available everywhere (e.g. iOS); that's fine.
      }
      if (reduceMotion) {
        router.push(ANNIVERSARY_ROUTE);
        return;
      }
      // A fan of hearts below the logo (the logo sits at the very top of the screen).
      spawn(
        Array.from({ length: BURST_SIZE }, (_, i) => {
          const angle = ((-15 + (210 * i) / (BURST_SIZE - 1)) * Math.PI) / 180;
          const radius = 44 + (i % 3) * 12;
          return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius, scale: 3, delay: i * 0.02 };
        }),
      );
      window.setTimeout(() => router.push(ANNIVERSARY_ROUTE), BURST_MS);
      return;
    }

    if (reduceMotion) return;
    // More and bigger hearts as she gets closer.
    const near = count >= 7;
    spawn(
      Array.from({ length: near ? 2 : 1 }, () => ({
        x: (Math.random() - 0.5) * 48,
        y: 26 + Math.random() * 20,
        scale: near ? 3 : 2,
        delay: 0,
      })),
    );
  }, [reduceMotion, router, spawn]);

  const layer = (
    <span aria-hidden className="pointer-events-none absolute left-[18px] top-1/2 z-10 h-0 w-0">
      {hearts.map((heart) => (
        <motion.span
          key={heart.id}
          className="absolute block"
          style={{ marginLeft: -3.5 * heart.scale, marginTop: -3 * heart.scale }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
          animate={{ x: heart.x, y: heart.y, opacity: [0, 1, 1, 0], scale: [0.4, 1.15, 1, 0.9] }}
          transition={{ duration: 0.9, delay: heart.delay, ease: "easeOut" }}
          onAnimationComplete={() => removeHeart(heart.id)}
        >
          <PixelHeart scale={heart.scale} />
        </motion.span>
      ))}
    </span>
  );

  return { onTap, layer };
}
