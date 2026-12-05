"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import Album from "./Album";
import { decryptWithKey, deriveKey, fromBase64, toBase64, type EncryptedAlbum } from "./crypto";
import type { Album as AlbumData } from "./types";

const BLOB_URL = "/10-yil/album.enc.json";
const KEY_STORE = "tk-10yil-key-v1";

type Saved = { salt: string; key?: string; pass?: string };
type State =
  | { kind: "checking" }
  | { kind: "ask"; error?: string; busy?: boolean }
  | { kind: "ready"; album: AlbumData }
  | { kind: "missing" };

const hasWebCrypto = () => typeof crypto !== "undefined" && !!crypto.subtle;

function save(saved: Saved) {
  try {
    localStorage.setItem(KEY_STORE, JSON.stringify(saved));
  } catch {
    // Not remembered; she is asked again next time.
  }
}

/**
 * WebCrypto only exists on HTTPS (and localhost). When the dev server is opened from a phone over
 * the home network, a development-only route decrypts instead. In production it doesn't exist.
 */
async function decryptViaDevServer(passphrase: string): Promise<AlbumData> {
  const res = await fetch("/api/album-decrypt", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ passphrase }),
  });
  if (!res.ok) throw new Error("wrong");
  return (await res.json()) as AlbumData;
}

/** Opens the album with what this device remembered, or returns null. */
async function openWithSaved(blob: EncryptedAlbum): Promise<AlbumData | null> {
  try {
    const raw = localStorage.getItem(KEY_STORE);
    if (!raw) return null;
    const saved = JSON.parse(raw) as Saved;
    // A new version of the album (new salt) needs the passphrase again; progress is kept separately
    if (saved.salt === blob.salt) {
      if (saved.key && hasWebCrypto()) {
        const key = await crypto.subtle.importKey("raw", fromBase64(saved.key), "AES-GCM", false, ["decrypt"]);
        return JSON.parse(await decryptWithKey(key, blob)) as AlbumData;
      }
      if (saved.pass && process.env.NODE_ENV !== "production") return await decryptViaDevServer(saved.pass);
    }
  } catch {
    // Fall through: forget it and ask
  }
  try {
    localStorage.removeItem(KEY_STORE);
  } catch {
    // ignore
  }
  return null;
}

async function openWithPassphrase(passphrase: string, blob: EncryptedAlbum): Promise<AlbumData> {
  if (hasWebCrypto()) {
    const key = await deriveKey(passphrase, fromBase64(blob.salt), blob.iter, true);
    const album = JSON.parse(await decryptWithKey(key, blob)) as AlbumData; // throws on a wrong passphrase
    save({ salt: blob.salt, key: toBase64(new Uint8Array(await crypto.subtle.exportKey("raw", key))) });
    return album;
  }
  const album = await decryptViaDevServer(passphrase);
  if (process.env.NODE_ENV !== "production") save({ salt: blob.salt, pass: passphrase });
  return album;
}

export default function AlbumLoader() {
  const [state, setState] = useState<State>({ kind: "checking" });
  const blobRef = useRef<EncryptedAlbum | null>(null);
  const [input, setInput] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(BLOB_URL, { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const blob = (await res.json()) as EncryptedAlbum;
        blobRef.current = blob;
        const album = await openWithSaved(blob);
        if (!cancelled) setState(album ? { kind: "ready", album } : { kind: "ask" });
      } catch {
        if (!cancelled) setState({ kind: "missing" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const blob = blobRef.current;
    if (!blob || !input.trim()) return;
    setState({ kind: "ask", busy: true });
    try {
      const album = await openWithPassphrase(input, blob);
      setState({ kind: "ready", album });
    } catch {
      setState({ kind: "ask", error: "Bir daha dene 🙂" });
    }
  };

  if (state.kind === "ready") return <Album album={state.album} />;

  return (
    <div className="flex h-dvh w-full justify-center bg-[#140e1f]">
      <main
        lang="tr"
        className="relative flex h-full w-full max-w-[430px] flex-col items-center justify-center gap-6 bg-[linear-gradient(#1b1330,#3a2150_55%,#a0526b)] px-6 text-[#fff4e8] sm:border-x-4 sm:border-[#2b1e1b]"
      >
        {state.kind === "checking" ? (
          <motion.span
            className="text-4xl"
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 0.9, repeat: Infinity }}
            aria-label="Yükleniyor"
          >
            💗
          </motion.span>
        ) : state.kind === "missing" ? (
          <p className="text-center text-lg">Albüm şu an açılamadı. Sayfayı yenilemeyi dene.</p>
        ) : (
          <form
            onSubmit={submit}
            className="flex w-full max-w-xs flex-col items-stretch gap-4 border-4 border-[#2b1e1b] bg-[#fff4e8] p-5 text-[#2b1e1b] shadow-[6px_6px_0_#2b1e1b]"
          >
            <p className="text-center text-4xl">10 Yıl</p>
            <label htmlFor="album-pass" className="text-center text-sm text-[#2b1e1b]/70">
              Albümün parolası
            </label>
            <input
              id="album-pass"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              inputMode="numeric"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              autoFocus
              disabled={state.busy}
              className="border-4 border-[#2b1e1b] bg-white px-3 py-2 text-center font-[family-name:var(--font-digits)] text-lg tracking-widest outline-none focus:border-[#ff5d8f]"
            />
            <button
              type="submit"
              disabled={state.busy}
              className="min-h-12 cursor-pointer border-4 border-[#2b1e1b] bg-[#ff5d8f] px-5 py-2 text-xl text-[#2b1e1b] shadow-[4px_4px_0_#2b1e1b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-60"
            >
              {state.busy ? "Açılıyor…" : "Aç 🔓"}
            </button>
            <p className="min-h-5 text-center text-sm text-[#d6336c]" role="status">
              {state.error ?? ""}
            </p>
          </form>
        )}
      </main>
    </div>
  );
}
