import PixelSprite from "./PixelSprite";

const HEART = [".rr.rr.", "rRrrrrr", "rrrrrrr", ".rrrrr.", "..rrr..", "...r..."];
const HEART_PALETTE = { r: "#ff5d8f", R: "#ffd1df" };

/** A 7×6 pixel heart. Kept in its own module so the homepage can use it without loading the characters. */
export default function PixelHeart({ scale = 3 }: { scale?: number }) {
  return <PixelSprite rows={HEART} palette={HEART_PALETTE} scale={scale} />;
}
