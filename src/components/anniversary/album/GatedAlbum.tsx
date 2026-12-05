"use client";

import { useEffect, useState } from "react";
import { isUnlocked, syncPreviewFlagFromUrl } from "../unlock";
import AlbumLoader from "./AlbumLoader";

/**
 * Same rule as the logo easter egg: before the unlock time (in production, without the preview
 * flag) the route looks like any missing page, so opening the URL directly gives nothing away.
 */
export default function GatedAlbum() {
  // Client-only (loaded with ssr: false), so the clock and localStorage can be read on first render.
  const [open, setOpen] = useState(() => {
    syncPreviewFlagFromUrl();
    return isUnlocked();
  });

  // A tab left open from before the unlock time opens by itself once it passes.
  useEffect(() => {
    if (open) return;
    const t = setInterval(() => {
      if (isUnlocked()) setOpen(true);
    }, 15_000);
    return () => clearInterval(t);
  }, [open]);
  // Past the date gate comes the passphrase: the content itself is encrypted
  return open ? <AlbumLoader /> : <NotFound />;
}

/** Mirrors the plain Next.js 404 page. */
function NotFound() {
  return (
    <div className="flex h-dvh items-center justify-center bg-white font-sans text-black">
      <h1 className="mr-5 border-r border-black/30 pr-6 text-2xl font-medium leading-[49px]">404</h1>
      <h2 className="text-sm leading-[49px]">This page could not be found.</h2>
    </div>
  );
}
