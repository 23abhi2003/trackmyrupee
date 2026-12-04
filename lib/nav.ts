import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Wallet,
  TrendingUp,
  Percent,
  HandCoins,
  Calculator,
  BellRing,
  BarChart3,
  Database,
  PlusCircle,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Incoming", href: "/income", icon: TrendingUp },
  { label: "Spendings", href: "/expenses", icon: Wallet },
  { label: "Interests", href: "/interests", icon: Percent },
  { label: "Lend / Borrow", href: "/lend", icon: HandCoins },
  { label: "Calculator", href: "/calculator", icon: Calculator },
  { label: "Chitts", href: "/chitts", icon: BellRing },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
  { label: "Data & Backup", href: "/backup", icon: Database },
];

export const ADD_SPENDING_ITEM: NavItem = {
  label: "Add Spending",
  href: "/expenses?add=1",
  icon: PlusCircle,
};

export const ADD_INTEREST_ITEM: NavItem = {
  label: "Add Interest",
  href: "/interests?add=1",
  icon: PlusCircle,
};

export const ADD_LEND_ITEM: NavItem = {
  label: "Add Lend / Borrow",
  href: "/lend?add=1",
  icon: PlusCircle,
};

export const ADD_CHITT_ITEM: NavItem = {
  label: "Add Chitt Reminder",
  href: "/chitts?add=1",
  icon: PlusCircle,
};
