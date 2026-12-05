// Encryption for the album content: AES-GCM with a key derived from a passphrase (PBKDF2-SHA256).
// The same code runs in the encrypt script (Node's WebCrypto) and in the browser, so the formats match.
// The encrypted file is public; only someone with the passphrase can read it.

export type EncryptedAlbum = {
  v: 1;
  iter: number;
  /** base64 */
  salt: string;
  /** base64 */
  iv: string;
  /** base64 ciphertext with the 16-byte GCM tag at the end (WebCrypto's layout) */
  data: string;
};

export const ITERATIONS = 600_000;

const FOLD: Record<string, string> = { ç: "c", ğ: "g", ı: "i", i̇: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };

/** Lowercase, fold Turkish letters, drop everything but letters and digits ("05.12.2016" → "05122016"). */
export function normalizePassphrase(input: string): string {
  return input
    .normalize("NFC")
    .toLocaleLowerCase("tr")
    .replace(/i̇|[çğıöşüâîû]/g, (c) => FOLD[c] ?? c)
    .replace(/[^a-z0-9]/g, "");
}

export function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export function fromBase64(b64: string): Uint8Array<ArrayBuffer> {
  const s = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(s.length));
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

/** Derives the AES key. `extractable` lets the browser remember it, so she isn't asked again. */
export async function deriveKey(
  passphrase: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
  extractable = false
): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(normalizePassphrase(passphrase)),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    base,
    { name: "AES-GCM", length: 256 },
    extractable,
    ["encrypt", "decrypt"]
  );
}

export async function decryptWithKey(key: CryptoKey, blob: EncryptedAlbum): Promise<string> {
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(blob.iv) }, key, fromBase64(blob.data));
  return new TextDecoder().decode(plain);
}

export async function decryptWithPassphrase(passphrase: string, blob: EncryptedAlbum): Promise<string> {
  const key = await deriveKey(passphrase, fromBase64(blob.salt), blob.iter);
  return decryptWithKey(key, blob);
}

export async function encryptText(text: string, passphrase: string, iterations = ITERATIONS): Promise<EncryptedAlbum> {
  const salt = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(16)));
  const iv = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(12)));
  const key = await deriveKey(passphrase, salt, iterations);
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(text));
  return { v: 1, iter: iterations, salt: toBase64(salt), iv: toBase64(iv), data: toBase64(new Uint8Array(data)) };
}
