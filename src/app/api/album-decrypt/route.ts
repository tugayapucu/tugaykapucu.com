import { readFile } from "node:fs/promises";
import path from "node:path";
import { decryptWithPassphrase, type EncryptedAlbum } from "@/components/anniversary/album/crypto";

/**
 * Development only. Browsers have no WebCrypto on plain http (e.g. a phone opening the dev server
 * over the home network), so the dev server decrypts the album for them. In production this
 * answers 404 and the browser decrypts by itself over HTTPS.
 */
export async function POST(req: Request) {
  if (process.env.NODE_ENV !== "development") return new Response("Not found", { status: 404 });
  try {
    const { passphrase } = (await req.json()) as { passphrase?: string };
    const file = path.join(process.cwd(), "public", "10-yil", "album.enc.json");
    const blob = JSON.parse(await readFile(file, "utf8")) as EncryptedAlbum;
    const json = await decryptWithPassphrase(String(passphrase ?? ""), blob);
    return new Response(json, { headers: { "content-type": "application/json; charset=utf-8" } });
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }
}
