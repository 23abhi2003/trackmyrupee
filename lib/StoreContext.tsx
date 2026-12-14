"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { ChittReminder, Expense, Income, InterestEntry, LendEntry, TrackMyRupeeStore, UserProfile } from "@/lib/types";
import { apiFetch, hasApiConfigured } from "@/lib/api";
import { useAuth } from "@/lib/Auth";
import { decryptStore, encryptStore, type EncryptedPayload } from "@/lib/crypto";
import { uid } from "@/lib/format";
import {
  deleteEncryptedVault,
  emptyStore,
  loadEncryptedVault,
  purgeLegacyPlainStorage,
  saveEncryptedVault,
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
  updateProfile: (patch: Partial<UserProfile>) => void;
  clearAllData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { session, cryptoKey, loading: authLoading } = useAuth();
  const [store, setStore] = useState<TrackMyRupeeStore>(emptyStore);
  const storeRef = useRef<TrackMyRupeeStore>(emptyStore());
  const [ready, setReady] = useState(false);
  const [apiConnected, setApiConnected] = useState(false);

  const commitStore = useCallback(
    (updater: (prev: TrackMyRupeeStore) => TrackMyRupeeStore) => {
      const next = updater(storeRef.current);
      storeRef.current = next;
      setStore(next);

      if (!session?.vaultId || !cryptoKey) return;

      void (async () => {
        const encrypted = await encryptStore(cryptoKey, next);
        saveEncryptedVault(session.vaultId, encrypted);
        if (hasApiConfigured()) {
          try {
            const res = await apiFetch("/api/vault", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(encrypted),
            });
            setApiConnected(res.ok);
          } catch {
            setApiConnected(false);
          }
        }
      })();
    },
    [session?.vaultId, cryptoKey]
  );

  useEffect(() => {
    purgeLegacyPlainStorage();
    if (authLoading) return;

    if (!session?.vaultId || !cryptoKey) {
      const empty = emptyStore();
      storeRef.current = empty;
      setStore(empty);
      setApiConnected(false);
      setReady(true);
      return;
    }

    const activeVaultId = session.vaultId;
    const activeKey = cryptoKey;
    let cancelled = false;
    setReady(false);

    async function loadVault() {
      const localEnc = loadEncryptedVault(activeVaultId);
      let remoteEnc: EncryptedPayload | null = null;
      let remoteOk = false;

      if (hasApiConfigured()) {
        try {
          const res = await apiFetch("/api/vault");
          if (res.ok) {
            remoteOk = true;
            const data = (await res.json()) as Partial<EncryptedPayload> & { empty?: boolean };
            if (!data.empty && data.iv && data.ciphertext) {
              remoteEnc = {
                iv: data.iv,
                ciphertext: data.ciphertext,
                version: typeof data.version === "number" ? data.version : 1,
                updatedAt: typeof data.updatedAt === "string" ? data.updatedAt : "",
              };
            }
          }
        } catch {
          remoteOk = false;
        }
      }

      // Pick whichever encrypted snapshot is newer (or remote if local is absent).
      let chosen: EncryptedPayload | null = null;
      if (remoteEnc && localEnc) {
        chosen = remoteEnc.updatedAt >= localEnc.updatedAt ? remoteEnc : localEnc;
      } else {
        chosen = remoteEnc ?? localEnc;
      }

      let decrypted = emptyStore();
      if (chosen) {
        try {
          decrypted = await decryptStore(activeKey, chosen);
          saveEncryptedVault(activeVaultId, chosen);
        } catch {
          decrypted = emptyStore();
        }
      }

      if (!cancelled) {
        storeRef.current = decrypted;
        setStore(decrypted);
        setApiConnected(remoteOk);
        setReady(true);
      }
    }

    void loadVault();
    return () => {
      cancelled = true;
    };
  }, [authLoading, session?.vaultId, cryptoKey]);

  const value: StoreContextValue = {
    store,
    ready,
    apiConnected,
    addExpense: (item) => {
      const now = new Date().toISOString();
      const created: Expense = { ...item, id: uid("exp"), createdAt: now, updatedAt: now };
      commitStore((prev) => ({ ...prev, expenses: [created, ...prev.expenses] }));
    },
    updateExpense: (id, patch) => {
      const now = new Date().toISOString();
      commitStore((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) => (e.id === id ? { ...e, ...patch, updatedAt: now } : e)),
      }));
    },
    deleteExpense: (id) => {
      commitStore((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));
    },
    addIncome: (item) => {
      const now = new Date().toISOString();
      const created: Income = { ...item, id: uid("inc"), createdAt: now, updatedAt: now };
      commitStore((prev) => ({ ...prev, incomes: [created, ...prev.incomes] }));
    },
    updateIncome: (id, patch) => {
      const now = new Date().toISOString();
      commitStore((prev) => ({
        ...prev,
        incomes: prev.incomes.map((i) => (i.id === id ? { ...i, ...patch, updatedAt: now } : i)),
      }));
    },
    deleteIncome: (id) => {
      commitStore((prev) => ({ ...prev, incomes: prev.incomes.filter((i) => i.id !== id) }));
    },
    addInterest: (item) => {
      const now = new Date().toISOString();
      const created: InterestEntry = { ...item, id: uid("int"), createdAt: now, updatedAt: now };
      commitStore((prev) => ({ ...prev, interests: [created, ...prev.interests] }));
    },
    updateInterest: (id, patch) => {
      const now = new Date().toISOString();
      commitStore((prev) => ({
        ...prev,
        interests: prev.interests.map((entry) =>
          entry.id === id ? { ...entry, ...patch, updatedAt: now } : entry
        ),
      }));
    },
    deleteInterest: (id) => {
      commitStore((prev) => ({ ...prev, interests: prev.interests.filter((e) => e.id !== id) }));
    },
    addChitt: (item) => {
      const now = new Date().toISOString();
      const created: ChittReminder = { ...item, id: uid("cht"), createdAt: now, updatedAt: now };
      commitStore((prev) => ({ ...prev, chitts: [created, ...prev.chitts] }));
    },
    updateChitt: (id, patch) => {
      const now = new Date().toISOString();
      commitStore((prev) => ({
        ...prev,
        chitts: prev.chitts.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: now } : c)),
      }));
    },
    deleteChitt: (id) => {
      commitStore((prev) => ({ ...prev, chitts: prev.chitts.filter((c) => c.id !== id) }));
    },
    addLend: (item) => {
      const now = new Date().toISOString();
      const created: LendEntry = { ...item, id: uid("lnd"), createdAt: now, updatedAt: now };
      commitStore((prev) => ({ ...prev, lends: [created, ...prev.lends] }));
    },
    updateLend: (id, patch) => {
      const now = new Date().toISOString();
      commitStore((prev) => ({
        ...prev,
        lends: prev.lends.map((l) => (l.id === id ? { ...l, ...patch, updatedAt: now } : l)),
      }));
    },
    deleteLend: (id) => {
      commitStore((prev) => ({ ...prev, lends: prev.lends.filter((l) => l.id !== id) }));
    },
    replaceStore: (next) => {
      commitStore((prev) => ({ ...next, profile: next.profile ?? prev.profile }));
    },
    updateProfile: (patch) => {
      commitStore((prev) => ({
        ...prev,
        profile: {
          name: patch.name ?? prev.profile?.name ?? "",
          email: patch.email ?? prev.profile?.email,
          phone: patch.phone ?? prev.profile?.phone ?? "",
          dp: patch.dp !== undefined ? patch.dp : prev.profile?.dp,
        },
      }));
    },
    clearAllData: () => {
      const empty = emptyStore();
      storeRef.current = empty;
      setStore(empty);
      if (session?.vaultId) {
        deleteEncryptedVault(session.vaultId);
      }
      if (hasApiConfigured() && session?.token) {
        void apiFetch("/api/vault", { method: "DELETE" }).catch(() => {});
      }
    },
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore() must be used inside <StoreProvider>.");
  return ctx;
}
