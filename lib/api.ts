/**
 * Base URL of the Cloudflare Worker backend (`D:\trackmyrupee-api`).
 * Set NEXT_PUBLIC_API_URL in `.env.local` for local dev (http://localhost:8787)
 * or in Cloudflare Pages environment variables for production.
 * When empty, the app runs purely on browser localStorage.
 */
export const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "https://trackmyruepee-api.vangaabhi766.workers.dev/").replace(/\/$/, "");

export function hasApiConfigured(): boolean {
  return API_BASE.length > 0;
}

export function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  if (!API_BASE) {
    return Promise.reject(new Error("API_BASE is not configured"));
  }
  return fetch(`${API_BASE}${path}`, init);
}
