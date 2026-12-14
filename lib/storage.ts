import type { EncryptedPayload } from "@/lib/crypto";
import type { TrackMyRupeeStore } from "@/lib/types";

const LEGACY_PLAIN_KEYS = ["track_my_rupee_store_v1", "track_my_rupee_store_v2"];
const VAULT_PREFIX = "trackmyrupee_enc_vault_";

export function emptyStore(): TrackMyRupeeStore {
  return { expenses: [], incomes: [], interests: [], chitts: [], lends: [] };
}

export function vaultStorageKey(vaultId: string): string {
  return `${VAULT_PREFIX}${vaultId}`;
}

/** Purges any legacy plaintext localStorage keys so unencrypted data never lingers. */
export function purgeLegacyPlainStorage(): void {
  if (typeof window === "undefined") return;
  for (const key of LEGACY_PLAIN_KEYS) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }
}

export function loadEncryptedVault(vaultId: string): EncryptedPayload | null {
  if (typeof window === "undefined" || !vaultId) return null;
  purgeLegacyPlainStorage();
  try {
    const raw = window.localStorage.getItem(vaultStorageKey(vaultId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<EncryptedPayload>;
    if (!parsed?.iv || !parsed?.ciphertext) return null;
    return {
      iv: parsed.iv,
      ciphertext: parsed.ciphertext,
      version: typeof parsed.version === "number" ? parsed.version : 1,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : "",
    };
  } catch {
    return null;
  }
}

export function saveEncryptedVault(vaultId: string, payload: EncryptedPayload): void {
  if (typeof window === "undefined" || !vaultId) return;
  purgeLegacyPlainStorage();
  window.localStorage.setItem(vaultStorageKey(vaultId), JSON.stringify(payload));
}

export function deleteEncryptedVault(vaultId: string): void {
  if (typeof window === "undefined" || !vaultId) return;
  window.localStorage.removeItem(vaultStorageKey(vaultId));
}
