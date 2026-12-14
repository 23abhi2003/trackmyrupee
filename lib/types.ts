export const EXPENSE_CATEGORIES = [
  "food",
  "travel",
  "bills",
  "shopping",
  "health",
  "home",
  "entertainment",
  "business",
  "others",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const INCOME_CATEGORIES = [
  "salary",
  "business",
  "interest",
  "freelance",
  "gift",
  "others",
] as const;

export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];

export const PAYMENT_MODES = ["upi", "cash", "bank", "card"] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

export interface Expense {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string; // YYYY-MM-DD
  paymentMode: PaymentMode;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Income {
  id: string;
  source: string;
  category: IncomeCategory;
  amount: number;
  date: string; // YYYY-MM-DD
  paymentMode: PaymentMode;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type InterestRateUnit = "monthly_per_100" | "yearly_percent";
export type InterestCalcType = "simple" | "compound_yearly" | "compound_monthly";
export type InterestDirection = "given" | "taken";
export type InterestStatus = "active" | "settled";

export interface InterestPayment {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number;
  kind: "interest" | "principal" | "principal_add" | "settlement";
  note: string;
}

export interface LendPayment {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number;
  kind: "repayment" | "extra_given";
  note: string;
}

export interface LendEntry {
  id: string;
  personName: string;
  phone?: string;
  direction: "lent" | "borrowed"; // "lent" = someone took from me; "borrowed" = I took from someone
  amount: number;
  date: string; // YYYY-MM-DD
  dueDate?: string;
  notes: string;
  payments: LendPayment[];
  status: "pending" | "settled";
  createdAt: string;
  updatedAt: string;
}

export interface InterestEntry {
  id: string;
  personName: string;
  phone?: string;
  direction: InterestDirection;
  principal: number;
  rate: number;
  rateUnit: InterestRateUnit;
  calcType: InterestCalcType;
  dateGiven: string; // YYYY-MM-DD
  asOfDate?: string; // Optional fixed end/settled date; blank = auto up to present day
  customInterestOverride?: number | null;
  notes: string;
  payments: InterestPayment[];
  status: InterestStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ChittReminder {
  id: string;
  title: string;
  amount: number;
  date: string; // YYYY-MM-DD reminder date
  note?: string;
  status: "pending" | "paid";
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  name: string;
  email?: string;
  phone: string;
  dp?: string; // compressed base64 data URL stored inside AES-256-GCM encrypted vault
}

export interface TrackMyRupeeStore {
  expenses: Expense[];
  incomes: Income[];
  interests: InterestEntry[];
  chitts: ChittReminder[];
  lends: LendEntry[];
  profile?: UserProfile;
}
