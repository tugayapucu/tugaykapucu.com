"use client";

import dynamic from "next/dynamic";

// The album reads the clock, saved progress and the encrypted content in the browser, so it only
// renders there. The placeholder is plain white, like the 404 page, so nothing hints at the album
// before it opens. The content comes from public/10-yil/album.enc.json (see scripts/anniversary-encrypt.mjs).
const GatedAlbum = dynamic(() => import("./GatedAlbum"), {
  ssr: false,
  loading: () => <div className="h-dvh w-full bg-white" />,
});

export default function AlbumClient() {
  return <GatedAlbum />;
}
