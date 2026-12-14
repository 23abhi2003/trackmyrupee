import type { TrackMyRupeeStore } from "@/lib/types";

export interface EncryptedPayload {
  iv: string;
  ciphertext: string;
  version: number;
  updatedAt: string;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("91")) {
    return digits.slice(-10);
  }
  return digits;
}

/**
 * Derives a deterministic 256-bit AES-GCM CryptoKey from the user's phone, PIN,
 * and server-provided per-user salt using PBKDF2-SHA256 (100,000 iterations).
 * Neither the phone/PIN nor the derived key is ever persisted to localStorage or D1.
 */
export async function deriveVaultKey(phone: string, pin: string, vaultSalt: string): Promise<CryptoKey> {
  const normalized = normalizePhone(phone);
  const baseKey = await window.crypto.subtle.importKey(
    "raw",
    encoder.encode(`${normalized}:${pin.trim()}`),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: encoder.encode(`trackmyrupee:v1:${vaultSalt}`),
      iterations: 100000,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
}

export async function exportKeyToJwk(key: CryptoKey): Promise<JsonWebKey> {
  return window.crypto.subtle.exportKey("jwk", key);
}

export async function importKeyFromJwk(jwk: JsonWebKey): Promise<CryptoKey> {
  return window.crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
}

export async function encryptStore(key: CryptoKey, store: TrackMyRupeeStore): Promise<EncryptedPayload> {
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const plaintext = encoder.encode(JSON.stringify(store));
  const encryptedBuffer = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    plaintext
  );
  return {
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(encryptedBuffer)),
    version: 1,
    updatedAt: new Date().toISOString(),
  };
}

export async function decryptStore(key: CryptoKey, payload: EncryptedPayload): Promise<TrackMyRupeeStore> {
  const iv = fromBase64(payload.iv);
  const ciphertext = fromBase64(payload.ciphertext);
  const decryptedBuffer = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv as BufferSource },
    key,
    ciphertext as BufferSource
  );
  const parsed = JSON.parse(decoder.decode(decryptedBuffer)) as Partial<TrackMyRupeeStore>;
  return {
    expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
    incomes: Array.isArray(parsed.incomes) ? parsed.incomes : [],
    interests: Array.isArray(parsed.interests) ? parsed.interests : [],
    chitts: Array.isArray(parsed.chitts) ? parsed.chitts : [],
    lends: Array.isArray(parsed.lends) ? parsed.lends : [],
    profile: parsed.profile && typeof parsed.profile === "object" ? parsed.profile : undefined,
  };
}
