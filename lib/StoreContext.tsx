"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { ChittReminder, Expense, Income, InterestEntry, LendEntry, TrackMyRupeeStore } from "@/lib/types";
import { apiFetch, hasApiConfigured } from "@/lib/api";
import {
  addChittReminder,
  addExpenseItem,
  addIncomeItem,
  addInterestEntry,
  addLendEntry,
  createChittRecord,
  createExpenseRecord,
  createIncomeRecord,
  createInterestRecord,
  createLendRecord,
  deleteChittReminder,
  deleteExpenseItem,
  deleteIncomeItem,
  deleteInterestEntry,
  deleteLendEntry,
  emptyStore,
  loadStore,
  saveStore,
  updateChittReminder,
  updateExpenseItem,
  updateIncomeItem,
  updateInterestEntry,
  updateLendEntry,
} from "@/lib/storage";

interface StoreContextValue {
  store: TrackMyRupeeStore;
  ready: boolean;
  apiConnected: boolean;
  addExpense: (item: Omit<Expense, "id" | "createdAt" | "updatedAt">) => void;
  updateExpense: (id: string, patch: Partial<Expense>) => void;
  deleteExpense: (id: string) => void;
  addIncome: (item: Omit<Income, "id" | "createdAt" | "updatedAt">) => void;
  updateIncome: (id: string, patch: Partial<Income>) => void;
  deleteIncome: (id: string) => void;
  addInterest: (item: Omit<InterestEntry, "id" | "createdAt" | "updatedAt">) => void;
  updateInterest: (id: string, patch: Partial<InterestEntry>) => void;
  deleteInterest: (id: string) => void;
  addChitt: (item: Omit<ChittReminder, "id" | "createdAt" | "updatedAt">) => void;
  updateChitt: (id: string, patch: Partial<ChittReminder>) => void;
  deleteChitt: (id: string) => void;
  addLend: (item: Omit<LendEntry, "id" | "createdAt" | "updatedAt">) => void;
  updateLend: (id: string, patch: Partial<LendEntry>) => void;
  deleteLend: (id: string) => void;
  replaceStore: (next: TrackMyRupeeStore) => void;
  clearAllData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function syncRemote(path: string, method: "POST" | "PUT" | "DELETE", body?: unknown): void {
  if (!hasApiConfigured()) return;
  void apiFetch(path, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  }).catch(() => {
    // Keep optimistic local state if offline; next reload reconciles with API.
  });
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<TrackMyRupeeStore>(emptyStore);
  const [ready, setReady] = useState(false);
  const [apiConnected, setApiConnected] = useState(false);

  const reloadLocal = useCallback(() => {
    setStore(loadStore());
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      const local = loadStore();
      setStore(local);

      if (hasApiConfigured()) {
        try {
          const res = await apiFetch("/api/store");
          if (res.ok) {
            const remote = (await res.json()) as Partial<TrackMyRupeeStore>;
            const normalized: TrackMyRupeeStore = {
              expenses: Array.isArray(remote.expenses) ? remote.expenses : [],
              incomes: Array.isArray(remote.incomes) ? remote.incomes : [],
              interests: Array.isArray(remote.interests) ? remote.interests : [],
              chitts: Array.isArray(remote.chitts) ? remote.chitts : [],
              lends: Array.isArray(remote.lends) ? remote.lends : [],
            };
            if (!cancelled) {
              saveStore(normalized);
              setStore(normalized);
              setApiConnected(true);
            }
          }
        } catch {
          if (!cancelled) setApiConnected(false);
        }
      }
      if (!cancelled) setReady(true);
    }

    init();

    const handler = () => reloadLocal();
    window.addEventListener("trackmyrupee:store-updated", handler);
    window.addEventListener("storage", handler);
    return () => {
      cancelled = true;
      window.removeEventListener("trackmyrupee:store-updated", handler);
      window.removeEventListener("storage", handler);
    };
  }, [reloadLocal]);

  const value: StoreContextValue = {
    store,
    ready,
    apiConnected,
    addExpense: (item) => {
      const created = createExpenseRecord(item);
      setStore(addExpenseItem(item, created));
      syncRemote("/api/expenses", "POST", created);
    },
    updateExpense: (id, patch) => {
      setStore(updateExpenseItem(id, patch));
      syncRemote(`/api/expenses/${encodeURIComponent(id)}`, "PUT", patch);
    },
    deleteExpense: (id) => {
      setStore(deleteExpenseItem(id));
      syncRemote(`/api/expenses/${encodeURIComponent(id)}`, "DELETE");
    },
    addIncome: (item) => {
      const created = createIncomeRecord(item);
      setStore(addIncomeItem(item, created));
      syncRemote("/api/incomes", "POST", created);
    },
    updateIncome: (id, patch) => {
      setStore(updateIncomeItem(id, patch));
      syncRemote(`/api/incomes/${encodeURIComponent(id)}`, "PUT", patch);
    },
    deleteIncome: (id) => {
      setStore(deleteIncomeItem(id));
      syncRemote(`/api/incomes/${encodeURIComponent(id)}`, "DELETE");
    },
    addInterest: (item) => {
      const created = createInterestRecord(item);
      setStore(addInterestEntry(item, created));
      syncRemote("/api/interests", "POST", created);
    },
    updateInterest: (id, patch) => {
      setStore(updateInterestEntry(id, patch));
      syncRemote(`/api/interests/${encodeURIComponent(id)}`, "PUT", patch);
    },
    deleteInterest: (id) => {
      setStore(deleteInterestEntry(id));
      syncRemote(`/api/interests/${encodeURIComponent(id)}`, "DELETE");
    },
    addChitt: (item) => {
      const created = createChittRecord(item);
      setStore(addChittReminder(item, created));
      syncRemote("/api/chitts", "POST", created);
    },
    updateChitt: (id, patch) => {
      setStore(updateChittReminder(id, patch));
      syncRemote(`/api/chitts/${encodeURIComponent(id)}`, "PUT", patch);
    },
    deleteChitt: (id) => {
      setStore(deleteChittReminder(id));
      syncRemote(`/api/chitts/${encodeURIComponent(id)}`, "DELETE");
    },
    addLend: (item) => {
      const created = createLendRecord(item);
      setStore(addLendEntry(item, created));
      syncRemote("/api/lends", "POST", created);
    },
    updateLend: (id, patch) => {
      setStore(updateLendEntry(id, patch));
      syncRemote(`/api/lends/${encodeURIComponent(id)}`, "PUT", patch);
    },
    deleteLend: (id) => {
      setStore(deleteLendEntry(id));
      syncRemote(`/api/lends/${encodeURIComponent(id)}`, "DELETE");
    },
    replaceStore: (next) => {
      saveStore(next);
      setStore(next);
      syncRemote("/api/store", "PUT", next);
    },
    clearAllData: () => {
      const empty = emptyStore();
      saveStore(empty);
      setStore(empty);
      syncRemote("/api/store", "DELETE");
    },
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore() must be used inside <StoreProvider>.");
  return ctx;
}
