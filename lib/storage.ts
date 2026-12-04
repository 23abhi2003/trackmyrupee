import type {
  ChittReminder,
  Expense,
  Income,
  InterestEntry,
  LendEntry,
  TrackMyRupeeStore,
} from "@/lib/types";
import { uid } from "@/lib/format";

export const LEGACY_STORAGE_KEY = "track_my_rupee_store_v1";
export const STORAGE_KEY = "track_my_rupee_store_v2";

export function emptyStore(): TrackMyRupeeStore {
  return { expenses: [], incomes: [], interests: [], chitts: [], lends: [] };
}

export function loadStore(): TrackMyRupeeStore {
  if (typeof window === "undefined") return emptyStore();
  try {
    // Ensure any old seeded demo store is cleared so the app starts completely empty.
    if (window.localStorage.getItem(LEGACY_STORAGE_KEY)) {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return emptyStore();
    }
    const parsed = JSON.parse(raw) as Partial<TrackMyRupeeStore>;
    return {
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      incomes: Array.isArray(parsed.incomes) ? parsed.incomes : [],
      interests: Array.isArray(parsed.interests) ? parsed.interests : [],
      chitts: Array.isArray(parsed.chitts) ? parsed.chitts : [],
      lends: Array.isArray(parsed.lends) ? parsed.lends : [],
    };
  } catch {
    return emptyStore();
  }
}

export function saveStore(store: TrackMyRupeeStore): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  window.dispatchEvent(new CustomEvent("trackmyrupee:store-updated"));
}

export function createExpenseRecord(item: Omit<Expense, "id" | "createdAt" | "updatedAt">): Expense {
  const now = new Date().toISOString();
  return { ...item, id: uid("exp"), createdAt: now, updatedAt: now };
}

export function addExpenseItem(item: Omit<Expense, "id" | "createdAt" | "updatedAt">, fixed?: Expense): TrackMyRupeeStore {
  const store = loadStore();
  const created = fixed ?? createExpenseRecord(item);
  const next = { ...store, expenses: [created, ...store.expenses] };
  saveStore(next);
  return next;
}

export function updateExpenseItem(id: string, patch: Partial<Expense>): TrackMyRupeeStore {
  const store = loadStore();
  const now = new Date().toISOString();
  const next = {
    ...store,
    expenses: store.expenses.map((e) => (e.id === id ? { ...e, ...patch, updatedAt: now } : e)),
  };
  saveStore(next);
  return next;
}

export function deleteExpenseItem(id: string): TrackMyRupeeStore {
  const store = loadStore();
  const next = { ...store, expenses: store.expenses.filter((e) => e.id !== id) };
  saveStore(next);
  return next;
}

export function createIncomeRecord(item: Omit<Income, "id" | "createdAt" | "updatedAt">): Income {
  const now = new Date().toISOString();
  return { ...item, id: uid("inc"), createdAt: now, updatedAt: now };
}

export function addIncomeItem(item: Omit<Income, "id" | "createdAt" | "updatedAt">, fixed?: Income): TrackMyRupeeStore {
  const store = loadStore();
  const created = fixed ?? createIncomeRecord(item);
  const next = { ...store, incomes: [created, ...store.incomes] };
  saveStore(next);
  return next;
}

export function updateIncomeItem(id: string, patch: Partial<Income>): TrackMyRupeeStore {
  const store = loadStore();
  const now = new Date().toISOString();
  const next = {
    ...store,
    incomes: store.incomes.map((i) => (i.id === id ? { ...i, ...patch, updatedAt: now } : i)),
  };
  saveStore(next);
  return next;
}

export function deleteIncomeItem(id: string): TrackMyRupeeStore {
  const store = loadStore();
  const next = { ...store, incomes: store.incomes.filter((i) => i.id !== id) };
  saveStore(next);
  return next;
}

export function createInterestRecord(
  item: Omit<InterestEntry, "id" | "createdAt" | "updatedAt">
): InterestEntry {
  const now = new Date().toISOString();
  return { ...item, id: uid("int"), createdAt: now, updatedAt: now };
}

export function addInterestEntry(
  item: Omit<InterestEntry, "id" | "createdAt" | "updatedAt">,
  fixed?: InterestEntry
): TrackMyRupeeStore {
  const store = loadStore();
  const created = fixed ?? createInterestRecord(item);
  const next = { ...store, interests: [created, ...store.interests] };
  saveStore(next);
  return next;
}

export function updateInterestEntry(id: string, patch: Partial<InterestEntry>): TrackMyRupeeStore {
  const store = loadStore();
  const now = new Date().toISOString();
  const next = {
    ...store,
    interests: store.interests.map((entry) =>
      entry.id === id ? { ...entry, ...patch, updatedAt: now } : entry
    ),
  };
  saveStore(next);
  return next;
}

export function deleteInterestEntry(id: string): TrackMyRupeeStore {
  const store = loadStore();
  const next = { ...store, interests: store.interests.filter((e) => e.id !== id) };
  saveStore(next);
  return next;
}

export function createChittRecord(
  item: Omit<ChittReminder, "id" | "createdAt" | "updatedAt">
): ChittReminder {
  const now = new Date().toISOString();
  return { ...item, id: uid("cht"), createdAt: now, updatedAt: now };
}

export function addChittReminder(
  item: Omit<ChittReminder, "id" | "createdAt" | "updatedAt">,
  fixed?: ChittReminder
): TrackMyRupeeStore {
  const store = loadStore();
  const created = fixed ?? createChittRecord(item);
  const next = { ...store, chitts: [created, ...store.chitts] };
  saveStore(next);
  return next;
}

export function updateChittReminder(id: string, patch: Partial<ChittReminder>): TrackMyRupeeStore {
  const store = loadStore();
  const now = new Date().toISOString();
  const next = {
    ...store,
    chitts: store.chitts.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: now } : c)),
  };
  saveStore(next);
  return next;
}

export function deleteChittReminder(id: string): TrackMyRupeeStore {
  const store = loadStore();
  const next = { ...store, chitts: store.chitts.filter((c) => c.id !== id) };
  saveStore(next);
  return next;
}

export function createLendRecord(item: Omit<LendEntry, "id" | "createdAt" | "updatedAt">): LendEntry {
  const now = new Date().toISOString();
  return { ...item, id: uid("lnd"), createdAt: now, updatedAt: now };
}

export function addLendEntry(
  item: Omit<LendEntry, "id" | "createdAt" | "updatedAt">,
  fixed?: LendEntry
): TrackMyRupeeStore {
  const store = loadStore();
  const created = fixed ?? createLendRecord(item);
  const next = { ...store, lends: [created, ...store.lends] };
  saveStore(next);
  return next;
}

export function updateLendEntry(id: string, patch: Partial<LendEntry>): TrackMyRupeeStore {
  const store = loadStore();
  const now = new Date().toISOString();
  const next = {
    ...store,
    lends: store.lends.map((l) => (l.id === id ? { ...l, ...patch, updatedAt: now } : l)),
  };
  saveStore(next);
  return next;
}

export function deleteLendEntry(id: string): TrackMyRupeeStore {
  const store = loadStore();
  const next = { ...store, lends: store.lends.filter((l) => l.id !== id) };
  saveStore(next);
  return next;
}
