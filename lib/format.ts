import type { ExpenseCategory, IncomeCategory, PaymentMode } from "@/lib/types";

export function parseAmt(v: string | number | undefined | null): number {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? n : 0;
}

/** ₹12,500 style (Indian digit grouping). Negatives read as -₹500. */
export function inr(n: number): string {
  const abs = Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  return n < 0 ? `-₹${abs}` : `₹${abs}`;
}

/** Today's date as YYYY-MM-DD in the user's own time zone. */
export function todayLocalISO(): string {
  return new Date().toLocaleDateString("en-CA");
}

/** Format YYYY-MM-DD nicely as e.g. "01 Dec 2026". */
export function formatDisplayDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr + "T00:00:00");
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function uid(prefix = "id"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  food: "Food & Groceries",
  travel: "Travel & Fuel",
  bills: "Bills & Utilities",
  shopping: "Shopping",
  health: "Health & Medical",
  home: "Home & Rent",
  entertainment: "Entertainment",
  business: "Business",
  others: "Others",
};

export const EXPENSE_CATEGORY_COLORS: Record<
  ExpenseCategory,
  "primary" | "secondary" | "success" | "warning" | "danger" | "default"
> = {
  food: "primary",
  travel: "secondary",
  bills: "warning",
  shopping: "danger",
  health: "success",
  home: "secondary",
  entertainment: "primary",
  business: "warning",
  others: "default",
};

export const INCOME_CATEGORY_LABELS: Record<IncomeCategory, string> = {
  salary: "Salary",
  business: "Business",
  interest: "Interest Received",
  freelance: "Freelance",
  gift: "Gift / Bonus",
  others: "Others",
};

export const PAYMENT_MODE_LABELS: Record<PaymentMode, string> = {
  upi: "UPI",
  cash: "Cash",
  bank: "Bank Transfer",
  card: "Card",
};
