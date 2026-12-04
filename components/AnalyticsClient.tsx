"use client";

import { useMemo, useState } from "react";
import { Card, CardBody, Input, Button } from "@heroui/react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useStore } from "@/lib/StoreContext";
import { EXPENSE_CATEGORY_LABELS, formatDisplayDate, inr } from "@/lib/format";
import { calculateInterest } from "@/lib/interest";
import type { ExpenseCategory } from "@/lib/types";

const CHART_COLORS = ["#EB9323", "#0A2484", "#16803C", "#C96F12", "#C82333", "#3A64C9", "#F2A538", "#061B68", "#6B7280"];

function toDate(d?: string | null): Date | null {
  if (!d) return null;
  const parsed = new Date(d + "T00:00:00");
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function withinRange(dateStr: string | null | undefined, fromDate: string, toDateStr: string): boolean {
  if (!fromDate && !toDateStr) return true;
  if (!dateStr) return false;
  if (fromDate && dateStr < fromDate) return false;
  if (toDateStr && dateStr > toDateStr) return false;
  return true;
}

export default function AnalyticsClient() {
  const { store } = useStore();
  const [fromDate, setFromDate] = useState("");
  const [toDateStr, setToDateStr] = useState("");

  const expenses = useMemo(() => store.expenses.filter((e) => withinRange(e.date, fromDate, toDateStr)), [store.expenses, fromDate, toDateStr]);
  const incomes = useMemo(() => store.incomes.filter((i) => withinRange(i.date, fromDate, toDateStr)), [store.incomes, fromDate, toDateStr]);

  const totals = useMemo(() => {
    const totalIncome = incomes.reduce((s, i) => s + i.amount, 0);
    const totalSpent = expenses.reduce((s, e) => s + e.amount, 0);
    let totalInterest = 0;
    let totalPrincipal = 0;
    for (const entry of store.interests) {
      const calc = calculateInterest(entry);
      totalPrincipal += entry.principal;
      totalInterest += calc.effectiveInterest;
    }
    return {
      totalIncome,
      totalSpent,
      net: totalIncome - totalSpent,
      totalPrincipal,
      totalInterest,
    };
  }, [incomes, expenses, store.interests]);

  const monthlyCashflow = useMemo(() => {
    const map = new Map<string, { key: string; month: string; income: number; spent: number }>();
    for (const i of incomes) {
      const d = toDate(i.date);
      if (!d) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
      const cur = map.get(key) || { key, month: label, income: 0, spent: 0 };
      cur.income += i.amount;
      map.set(key, cur);
    }
    for (const e of expenses) {
      const d = toDate(e.date);
      if (!d) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
      const cur = map.get(key) || { key, month: label, income: 0, spent: 0 };
      cur.spent += e.amount;
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
  }, [incomes, expenses]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<ExpenseCategory, number>();
    for (const e of expenses) {
      map.set(e.category, (map.get(e.category) || 0) + e.amount);
    }
    return Array.from(map.entries())
      .map(([cat, value]) => ({ name: EXPENSE_CATEGORY_LABELS[cat], value }))
      .sort((a, b) => b.value - a.value);
  }, [expenses]);

  const dailySpend = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of expenses) {
      map.set(e.date, (map.get(e.date) || 0) + e.amount);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, amount]) => ({ date: formatDisplayDate(date), amount }));
  }, [expenses]);

  const interestByPerson = useMemo(() => {
    return store.interests.map((entry) => {
      const calc = calculateInterest(entry);
      return {
        person: entry.personName,
        principal: entry.principal,
        interest: calc.effectiveInterest,
        paid: calc.totalPaid,
      };
    });
  }, [store.interests]);

  return (
    <div className="space-y-6">
      <div className="bg-content1 rounded-lg p-4 flex flex-wrap items-end justify-between gap-3 shadow-md">
        <div className="flex flex-wrap items-end gap-3">
          <Input label="From date" type="date" variant="bordered" value={fromDate} onValueChange={setFromDate} className="w-40" />
          <Input label="To date" type="date" variant="bordered" value={toDateStr} onValueChange={setToDateStr} className="w-40" />
        </div>
        {(fromDate || toDateStr) && (
          <Button
            size="sm"
            variant="light"
            onPress={() => {
              setFromDate("");
              setToDateStr("");
            }}
          >
            Clear date range
          </Button>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-content1 p-4 shadow-md">
          <p className="text-xs uppercase font-mono text-foreground/55">Income</p>
          <p className="text-2xl font-bold text-success mt-1" style={{ fontFamily: "var(--font-display)" }}>
            {inr(totals.totalIncome)}
          </p>
        </Card>
        <Card className="bg-content1 p-4 shadow-md">
          <p className="text-xs uppercase font-mono text-foreground/55">Spendings</p>
          <p className="text-2xl font-bold text-[#C96F12] mt-1" style={{ fontFamily: "var(--font-display)" }}>
            {inr(totals.totalSpent)}
          </p>
        </Card>
        <Card className="bg-content1 p-4 shadow-md">
          <p className="text-xs uppercase font-mono text-foreground/55">Net Balance</p>
          <p
            className={`text-2xl font-bold mt-1 ${totals.net < 0 ? "text-danger" : "text-[#061B68]"}`}
            style={{ fontFamily: "var(--font-display)" }}
          >
            {inr(totals.net)}
          </p>
        </Card>
        <Card className="bg-content1 p-4 shadow-md">
          <p className="text-xs uppercase font-mono text-foreground/55">Total Interest Accrued</p>
          <p className="text-2xl font-bold text-[#EB9323] mt-1" style={{ fontFamily: "var(--font-display)" }}>
            {inr(totals.totalInterest)}
          </p>
        </Card>
      </div>

      {/* Monthly Cashflow & Category Pie */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="bg-content1 shadow-lg">
          <CardBody className="p-5">
            <h2 className="text-lg font-semibold text-[#061B68] mb-4" style={{ fontFamily: "var(--font-display)" }}>
              Monthly Income vs Spendings
            </h2>
            {monthlyCashflow.length === 0 ? (
              <p className="text-sm text-foreground/55 py-16 text-center">No cashflow data in range.</p>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyCashflow}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(6,27,104,0.1)" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(val: number) => inr(val)} />
                    <Legend />
                    <Area type="monotone" dataKey="income" name="Income" stroke="#16803C" fill="#16803C" fillOpacity={0.2} />
                    <Area type="monotone" dataKey="spent" name="Spent" stroke="#EB9323" fill="#EB9323" fillOpacity={0.25} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardBody>
        </Card>

        <Card className="bg-content1 shadow-lg">
          <CardBody className="p-5">
            <h2 className="text-lg font-semibold text-[#061B68] mb-4" style={{ fontFamily: "var(--font-display)" }}>
              Spending by Category
            </h2>
            {categoryBreakdown.length === 0 ? (
              <p className="text-sm text-foreground/55 py-16 text-center">No spendings in range.</p>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categoryBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={95} label>
                      {categoryBreakdown.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: number) => inr(val)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Daily Spend & Person Interest Portfolio */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="bg-content1 shadow-lg">
          <CardBody className="p-5">
            <h2 className="text-lg font-semibold text-[#061B68] mb-4" style={{ fontFamily: "var(--font-display)" }}>
              Daily Spending Trend (Recent Dates)
            </h2>
            {dailySpend.length === 0 ? (
              <p className="text-sm text-foreground/55 py-16 text-center">No daily spendings recorded.</p>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailySpend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(6,27,104,0.1)" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(val: number) => inr(val)} />
                    <Bar dataKey="amount" name="Spent" fill="#EB9323" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardBody>
        </Card>

        <Card className="bg-content1 shadow-lg">
          <CardBody className="p-5">
            <h2 className="text-lg font-semibold text-[#061B68] mb-4" style={{ fontFamily: "var(--font-display)" }}>
              Interest Portfolio by Person
            </h2>
            {interestByPerson.length === 0 ? (
              <p className="text-sm text-foreground/55 py-16 text-center">No interest entries yet.</p>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={interestByPerson}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(6,27,104,0.1)" />
                    <XAxis dataKey="person" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(val: number) => inr(val)} />
                    <Legend />
                    <Bar dataKey="principal" name="Principal" fill="#0A2484" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="interest" name="Total Interest" fill="#EB9323" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="paid" name="Received" fill="#16803C" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
