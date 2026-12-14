"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { apiFetch, AUTH_SESSION_KEY } from "@/lib/api";
import { deriveVaultKey, exportKeyFromJwkSafe, importKeyFromJwk } from "@/lib/authSessionHelpers";

export interface AuthSession {
  vaultId: string;
  maskedPhone: string;
  token: string;
  expiresAt: number;
}

interface StoredSessionPayload extends AuthSession {
  jwk: JsonWebKey;
}

interface AuthContextValue {
  session: AuthSession | null;
  cryptoKey: CryptoKey | null;
  loading: boolean;
  login: (phone: string, pin: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function maskPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length <= 4) return "••••";
  return `••••••${digits.slice(-4)}`;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [cryptoKey, setCryptoKey] = useState<CryptoKey | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function restore() {
      try {
        const raw = window.sessionStorage.getItem(AUTH_SESSION_KEY);
        if (!raw) {
          if (!cancelled) setLoading(false);
          return;
        }
        const parsed = JSON.parse(raw) as StoredSessionPayload;
        if (!parsed?.token || !parsed?.vaultId || !parsed?.jwk || Date.now() > parsed.expiresAt) {
          window.sessionStorage.removeItem(AUTH_SESSION_KEY);
          if (!cancelled) setLoading(false);
          return;
        }
        const key = await importKeyFromJwk(parsed.jwk);
        if (!cancelled) {
          setSession({
            vaultId: parsed.vaultId,
            maskedPhone: parsed.maskedPhone || "Account",
            token: parsed.token,
            expiresAt: parsed.expiresAt,
          });
          setCryptoKey(key);
        }
      } catch {
        window.sessionStorage.removeItem(AUTH_SESSION_KEY);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    restore();
    return () => {
      cancelled = true;
    };
  }, []);

  async function login(phone: string, pin: string): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await apiFetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone.trim(), pin: pin.trim() }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        token?: string;
        vaultId?: string;
        vaultSalt?: string;
        expiresAt?: number;
        error?: string;
      };

      if (!res.ok || !data.token || !data.vaultId || !data.vaultSalt) {
        return { ok: false, error: data.error || "Invalid mobile number or PIN." };
      }

      const key = await deriveVaultKey(phone, pin, data.vaultSalt);
      const jwk = await exportKeyFromJwkSafe(key);
      const nextSession: AuthSession = {
        vaultId: data.vaultId,
        maskedPhone: maskPhone(phone),
        token: data.token,
        expiresAt: data.expiresAt || Date.now() + 7 * 86400 * 1000,
      };

      const stored: StoredSessionPayload = { ...nextSession, jwk };
      window.sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(stored));
      setSession(nextSession);
      setCryptoKey(key);
      return { ok: true };
    } catch {
      return { ok: false, error: "Could not reach the server. Check your connection and try again." };
    }
  }

  function logout(): void {
    window.sessionStorage.removeItem(AUTH_SESSION_KEY);
    setSession(null);
    setCryptoKey(null);
  }

  return (
    <AuthContext.Provider value={{ session, cryptoKey, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth() must be used within an <AuthProvider>.");
  return ctx;
}
