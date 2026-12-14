"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { apiFetch, AUTH_SESSION_KEY, hasApiConfigured } from "@/lib/api";
import { deriveVaultKey, encryptStore, exportKeyToJwk, importKeyFromJwk } from "@/lib/crypto";
import { emptyStore, saveEncryptedVault } from "@/lib/storage";

export interface AuthSession {
  vaultId: string;
  maskedLabel: string;
  token: string;
  expiresAt: number;
}

interface StoredSessionPayload extends AuthSession {
  jwk: JsonWebKey;
}

interface RegisterParams {
  name: string;
  email: string;
  phone: string;
  password: string;
  otp: string;
  otpToken: string;
}

interface AuthContextValue {
  session: AuthSession | null;
  cryptoKey: CryptoKey | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  sendOtp: (
    email: string,
    name?: string
  ) => Promise<{ ok: boolean; otpToken?: string; demoOtp?: string; emailSent?: boolean; error?: string }>;
  verifyOtp: (email: string, otp: string, otpToken: string) => Promise<{ ok: boolean; error?: string }>;
  register: (params: RegisterParams) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function maskIdentifier(raw: string): string {
  const s = raw.trim();
  if (s.includes("@")) {
    const [local, domain] = s.split("@");
    const visible = local.slice(0, 2);
    return `${visible}•••@${domain}`;
  }
  const digits = s.replace(/\D/g, "");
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
            maskedLabel: parsed.maskedLabel || "Account",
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

  async function finalizeSession(
    identifier: string,
    password: string,
    data: { token: string; vaultId: string; vaultSalt: string; expiresAt?: number }
  ): Promise<{ key: CryptoKey; nextSession: AuthSession }> {
    const key = await deriveVaultKey(data.vaultId, password, data.vaultSalt);
    const jwk = await exportKeyToJwk(key);
    const nextSession: AuthSession = {
      vaultId: data.vaultId,
      maskedLabel: maskIdentifier(identifier),
      token: data.token,
      expiresAt: data.expiresAt || Date.now() + 7 * 86400 * 1000,
    };
    const stored: StoredSessionPayload = { ...nextSession, jwk };
    window.sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(stored));
    return { key, nextSession };
  }

  async function login(identifier: string, password: string): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await apiFetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim(), password: password.trim() }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        token?: string;
        vaultId?: string;
        vaultSalt?: string;
        expiresAt?: number;
        error?: string;
      };

      if (!res.ok || !data.token || !data.vaultId || !data.vaultSalt) {
        return { ok: false, error: data.error || "Invalid email/mobile number or password." };
      }

      const { key, nextSession } = await finalizeSession(identifier, password, {
        token: data.token,
        vaultId: data.vaultId,
        vaultSalt: data.vaultSalt,
        expiresAt: data.expiresAt,
      });
      setSession(nextSession);
      setCryptoKey(key);
      return { ok: true };
    } catch {
      return { ok: false, error: "Could not reach the server. Check your connection and try again." };
    }
  }

  async function sendOtp(email: string, name?: string) {
    try {
      const res = await apiFetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), name: name?.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        otpToken?: string;
        demoOtp?: string;
        emailSent?: boolean;
        error?: string;
      };
      if (!res.ok || !data.otpToken) {
        return { ok: false, error: data.error || "Could not send email OTP." };
      }
      return { ok: true, otpToken: data.otpToken, demoOtp: data.demoOtp, emailSent: data.emailSent };
    } catch {
      return { ok: false, error: "Could not reach the server. Check your connection and try again." };
    }
  }

  async function verifyOtp(email: string, otp: string, otpToken: string) {
    try {
      const res = await apiFetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), otp: otp.trim(), otpToken }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error || "Invalid OTP." };
      }
      return { ok: true };
    } catch {
      return { ok: false, error: "Could not verify OTP. Check your connection and try again." };
    }
  }

  async function register(params: RegisterParams): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await apiFetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: params.email.trim().toLowerCase(),
          phone: params.phone.trim(),
          password: params.password.trim(),
          otp: params.otp.trim(),
          otpToken: params.otpToken,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        token?: string;
        vaultId?: string;
        vaultSalt?: string;
        expiresAt?: number;
        error?: string;
      };
      if (!res.ok || !data.token || !data.vaultId || !data.vaultSalt) {
        return { ok: false, error: data.error || "Could not create account." };
      }

      const { key, nextSession } = await finalizeSession(params.email, params.password, {
        token: data.token,
        vaultId: data.vaultId,
        vaultSalt: data.vaultSalt,
        expiresAt: data.expiresAt,
      });

      const initialStore = {
        ...emptyStore(),
        profile: {
          name: params.name.trim(),
          email: params.email.trim().toLowerCase(),
          phone: params.phone.replace(/\D/g, "").slice(-10),
          dp: "",
        },
      };
      const encrypted = await encryptStore(key, initialStore);
      saveEncryptedVault(nextSession.vaultId, encrypted);
      if (hasApiConfigured()) {
        await apiFetch("/api/vault", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${nextSession.token}`,
          },
          body: JSON.stringify(encrypted),
        }).catch(() => {});
      }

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
    <AuthContext.Provider value={{ session, cryptoKey, loading, login, sendOtp, verifyOtp, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth() must be used within an <AuthProvider>.");
  return ctx;
}
