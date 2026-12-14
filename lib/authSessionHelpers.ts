import { deriveVaultKey, exportKeyToJwk, importKeyFromJwk } from "@/lib/crypto";

export { deriveVaultKey, importKeyFromJwk };

export async function exportKeyFromJwkSafe(key: CryptoKey): Promise<JsonWebKey> {
  return exportKeyToJwk(key);
}
