// Encrypts the album content for /10-yil.
//
//   ALBUM_PASSPHRASE=... node scripts/anniversary-encrypt.mjs
//
// Reads the local, git-excluded content file and writes public/10-yil/album.enc.json, which is
// safe to commit: without the passphrase it is unreadable. Node runs the .ts files directly
// (type stripping, Node 23.6+). The passphrase is never written anywhere.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const passphrase = process.env.ALBUM_PASSPHRASE;
if (!passphrase) {
  console.error("Set ALBUM_PASSPHRASE.");
  process.exit(1);
}

const { realAlbum } = await import("../src/components/anniversary/album/content.local.ts");
const { encryptText, decryptWithPassphrase, normalizePassphrase } = await import(
  "../src/components/anniversary/album/crypto.ts"
);

if (normalizePassphrase(passphrase).length < 6) {
  console.error("Passphrase too short after normalising.");
  process.exit(1);
}

// Photos live in a local, git-excluded folder; they travel inside the encrypted blob as data URLs
const photoDir = path.join(root, "src", "components", "anniversary", "album", "photos.local");
let photoCount = 0;
for (const page of realAlbum.pages) {
  for (const moment of page.moments) {
    for (const beat of moment.beats) {
      if (beat.type === "puzzle" && !beat.src.startsWith("data:")) {
        beat.src = `data:image/jpeg;base64,${(await readFile(path.join(photoDir, beat.src))).toString("base64")}`;
        photoCount++;
      }
      if (beat.type !== "photo") continue;
      for (const p of beat.photos) {
        if (p.src.startsWith("data:")) continue;
        const bytes = await readFile(path.join(photoDir, p.src));
        p.src = `data:image/jpeg;base64,${bytes.toString("base64")}`;
        photoCount++;
      }
    }
  }
}

const json = JSON.stringify(realAlbum);
const blob = await encryptText(json, passphrase);

// Round-trip check before writing anything
if ((await decryptWithPassphrase(passphrase, blob)) !== json) {
  console.error("Round-trip check failed.");
  process.exit(1);
}

const out = path.join(root, "public", "10-yil", "album.enc.json");
await mkdir(path.dirname(out), { recursive: true });
await writeFile(out, JSON.stringify(blob));
console.log(`Wrote ${path.relative(root, out)}: ${json.length} chars of content, ${realAlbum.pages.length} pages, ${photoCount} photos.`);
