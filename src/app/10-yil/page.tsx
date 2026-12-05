import type { Metadata } from "next";
import { Pixelify_Sans, Press_Start_2P } from "next/font/google";
import AlbumClient from "@/components/anniversary/album/AlbumClient";

const pixelFont = Pixelify_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-pixel",
});

// Pixel font with unmistakable digits, for clocks and times
const digitsFont = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-digits",
});

export const metadata: Metadata = {
  title: "Tugay Kapucu",
  robots: { index: false, follow: false },
};

export default function AlbumPage() {
  return (
    <div className={`${pixelFont.variable} ${digitsFont.variable} font-[family-name:var(--font-pixel)]`}>
      <AlbumClient />
    </div>
  );
}
