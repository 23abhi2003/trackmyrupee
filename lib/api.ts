/**
 * Base URL of the Cloudflare Worker backend (`D:\trackmyrupee-api`).
 * Set NEXT_PUBLIC_API_URL in `.env.local` for local dev (http://localhost:8787)
 * or in Cloudflare Pages environment variables for production.
 */
export const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "https://trackmyruepee-api.vangaabhi766.workers.dev"
).replace(/\/$/, "");

/** Stored in sessionStorage (cleared when the browser closes) — never in localStorage or DB. */
export const AUTH_SESSION_KEY = "trackmyrupee_session_v1";

export function hasApiConfigured(): boolean {
  return API_BASE.length > 0;
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: string };
    return parsed?.token ?? null;
  } catch {
    return null;
  }
}

export function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  if (!API_BASE) {
    return Promise.reject(new Error("API_BASE is not configured"));
  }
  const headers = new Headers(init.headers);
  const token = getStoredToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return fetch(`${API_BASE}${path}`, { ...init, headers });
}
