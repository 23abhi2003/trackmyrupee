"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { PlusCircle, Percent, Phone, MessageCircle, ArrowRight, BellRing, HandCoins, Calculator } from "lucide-react";
import { Button, Card, Chip } from "@heroui/react";
import DashboardSearch from "@/components/DashboardSearch";
import NavCard from "@/components/NavCard";
import { useStore } from "@/lib/StoreContext";
import {
  EXPENSE_CATEGORY_COLORS,
  EXPENSE_CATEGORY_LABELS,
  PAYMENT_MODE_LABELS,
  formatDisplayDate,
  inr,
} from "@/lib/format";
import { calculateInterest, formatRateLabel } from "@/lib/interest";

type DashboardFilter = "income" | "spent" | "net" | "principal" | "interest" | "due" | null;

export default function HomePage() {
  const { store } = useStore();
  const [filter, setFilter] = useState<DashboardFilter>(null);

  const totals = useMemo(() => {
    const totalIncome = store.incomes.reduce((s, i) => s + i.amount, 0);
    const totalSpent = store.expenses.reduce((s, e) => s + e.amount, 0);
    const netBalance = totalIncome - totalSpent;

    let activePrincipal = 0;
    let totalInterest = 0;
    let totalDue = 0;
    let totalInterestCollected = 0;

    for (const entry of store.interests) {
      const calc = calculateInterest(entry);
      if (entry.direction === "given") {
        if (entry.status === "active") {
          activePrincipal += calc.activePrincipal;
        }
        totalInterest += calc.effectiveInterest;
        totalDue += calc.remainingDue;
        totalInterestCollected += calc.totalPaid;
      }
    }

    return {
      totalIncome,
      totalSpent,
      netBalance,
      activePrincipal,
      totalInterest,
      totalDue,
      totalInterestCollected,
    };
  }, [store]);

  const sortedExpenses = useMemo(() => {
    return [...store.expenses].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  }, [store.expenses]);

  const activeInterests = useMemo(() => {
    return store.interests
      .filter((i) => i.status === "active")
      .map((entry) => ({ entry, calc: calculateInterest(entry) }))
      .sort((a, b) => b.calc.remainingDue - a.calc.remainingDue);
  }, [store.interests]);

  const pendingChitts = useMemo(() => {
    return store.chitts
      .filter((c) => c.status === "pending")
      .sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  }, [store.chitts]);

  const pendingLends = useMemo(() => {
    return store.lends.filter((l) => l.status === "pending");
  }, [store.lends]);

  const totalPendingLent = useMemo(() => {
    return pendingLends
      .filter((l) => l.direction === "lent")
      .reduce((sum, l) => {
        const extra = (l.payments || []).filter((p) => p.kind === "extra_given").reduce((s, p) => s + p.amount, 0);
        const rep = (l.payments || []).filter((p) => p.kind === "repayment").reduce((s, p) => s + p.amount, 0);
        return sum + Math.max(l.amount + extra - rep, 0);
      }, 0);
  }, [pendingLends]);

  const totalPendingChitts = useMemo(
    () => pendingChitts.reduce((sum, c) => sum + c.amount, 0),
    [pendingChitts]
  );

  function daysUntil(dateStr: string): number {
    const d = new Date(dateStr + "T00:00:00");
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return Math.round((d.getTime() - now.getTime()) / 86400000);
  }

  function toggleFilter(next: Exclude<DashboardFilter, null>): void {
    setFilter((cur) => (cur === next ? null : next));
  }

  const displayedExpenses = useMemo(() => {
    if (filter === "spent") {
      return [...store.expenses].sort((a, b) => b.amount - a.amount);
    }
    return sortedExpenses.slice(0, 6);
  }, [filter, store.expenses, sortedExpenses]);

  const displayedInterests = useMemo(() => {
    if (filter === "principal") {
      return [...activeInterests].sort((a, b) => b.entry.principal - a.entry.principal);
    }
    if (filter === "interest") {
      return [...activeInterests].sort((a, b) => b.calc.effectiveInterest - a.calc.effectiveInterest);
    }
    if (filter === "due") {
      return [...activeInterests].sort((a, b) => b.calc.remainingDue - a.calc.remainingDue);
    }
    return activeInterests.slice(0, 5);
  }, [filter, activeInterests]);

  return (
    <div className="space-y-10">
      {/* Hero section mirroring Anjaneya Decorations */}
      <section className="text-center py-6 flex flex-col items-center">
        <div className="relative w-44 h-32 sm:w-56 sm:h-40 rounded-2xl sm:rounded-3xl overflow-hidden border-3 border-[#EB9323] shadow-2xl bg-[#FAF7EF] mb-4 shrink-0">
          <Image
            src="/logo.png"
            alt="Track My Rupee Logo"
            fill
            className="object-cover"
            priority
          />
        </div>
        <h1
          className="text-3xl sm:text-5xl font-bold tracking-normal"
          style={{ fontFamily: "'Philosopher', var(--font-display), Georgia, serif" }}
        >
          <span className="text-[#EB9323]">Track</span>{" "}
          <span className="text-[#FAF7EF]">My Rupee</span>
        </h1>
        <p
          className="text-xs uppercase tracking-[0.28em] text-[#EB9323]/90 mt-1.5 font-semibold"
          style={{ fontFamily: "'Philosopher', var(--font-mono), sans-serif" }}
        >
          Income &bull; Tracking &bull; Growth
        </p>

        {/* Global Search Bar */}
        <div className="w-full max-w-xl mx-auto mt-6 px-2 sm:px-4">
          <DashboardSearch />
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
          <Button
            as={Link}
            href="/expenses?add=1"
            color="primary"
            size="lg"
            radius="full"
            className="font-bold text-[#061B68] bg-[#EB9323] shadow-md hover:bg-[#F2A538] px-7"
            style={{ fontFamily: "var(--font-display)" }}
            startContent={<PlusCircle size={20} />}
          >
            Add Spending
          </Button>
          <Button
            as={Link}
            href="/interests?add=1"
            variant="bordered"
            size="lg"
            radius="full"
            className="font-bold text-[#FAF7EF] border-2 border-[#EB9323]/80 hover:bg-[#EB9323]/15 px-6"
            style={{ fontFamily: "var(--font-display)" }}
            startContent={<Percent size={18} className="text-[#EB9323]" />}
          >
            Add Interest
          </Button>
          <Button
            as={Link}
            href="/lend?add=1"
            variant="bordered"
            size="lg"
            radius="full"
            className="font-bold text-[#FAF7EF] border-2 border-[#EB9323]/60 hover:bg-[#EB9323]/15 px-6"
            style={{ fontFamily: "var(--font-display)" }}
            startContent={<HandCoins size={18} className="text-[#EB9323]" />}
          >
            Add Lend
          </Button>
          <Button
            as={Link}
            href="/calculator"
            variant="bordered"
            size="lg"
            radius="full"
            className="font-bold text-[#FAF7EF] border-2 border-[#FAF7EF]/40 hover:bg-[#FAF7EF]/10 px-6"
            style={{ fontFamily: "var(--font-display)" }}
            startContent={<Calculator size={18} className="text-[#EB9323]" />}
          >
            Calculator
          </Button>
        </div>
      </section>

      {/* Top Quick Nav Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <NavCard
          href="/income"
          title="Incoming"
          count={store.incomes.length}
          sub={`${inr(totals.totalIncome)} earned`}
        />
        <NavCard
          href="/expenses"
          title="Spendings"
          count={store.expenses.length}
          sub={`${inr(totals.totalSpent)} spent by date`}
        />
        <NavCard
          href="/interests"
          title="Interests"
          count={activeInterests.length}
          sub={`${inr(totals.totalInterest)} auto-calculated`}
        />
        <NavCard
          href="/lend"
          title="Lend / Borrow"
          count={pendingLends.length}
          sub={`${inr(totalPendingLent)} pending`}
        />
        <NavCard
          href="/chitts"
          title="Chitts"
          count={pendingChitts.length}
          sub={`${inr(totalPendingChitts)} reminders due`}
        />
      </section>

      {/* 6 Clickable KPI Overview Cards (mirrors Anjaneya Decorations 6-card financial strip) */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card
          as={Link}
          href="/income"
          isPressable
          isHoverable
          className="bg-content1 p-5 text-left shadow-lg transition-all"
        >
          <p className="text-xs uppercase tracking-wide text-foreground/55" style={{ fontFamily: "var(--font-mono)" }}>
            Total incoming
          </p>
          <p className="text-2xl font-bold text-success mt-1" style={{ fontFamily: "var(--font-display)" }}>
            {inr(totals.totalIncome)}
          </p>
          <p className="text-xs text-foreground/45 mt-1" style={{ fontFamily: "var(--font-mono)" }}>
            {store.incomes.length} {store.incomes.length === 1 ? "entry" : "entries"} &middot; view
          </p>
        </Card>

        <Card
          isPressable
          isHoverable
          onPress={() => toggleFilter("spent")}
          className={`bg-content1 p-5 text-left shadow-lg transition-all ${
            filter === "spent" ? "ring-2 ring-[#EB9323]" : ""
          }`}
        >
          <p className="text-xs uppercase tracking-wide text-foreground/55" style={{ fontFamily: "var(--font-mono)" }}>
            Total spent
          </p>
          <p className="text-2xl font-bold text-[#C96F12] mt-1" style={{ fontFamily: "var(--font-display)" }}>
            {inr(totals.totalSpent)}
          </p>
          <p className="text-xs text-foreground/45 mt-1" style={{ fontFamily: "var(--font-mono)" }}>
            {store.expenses.length} items &middot; tap to sort
          </p>
        </Card>

        <Card
          as={Link}
          href="/analytics"
          isPressable
          isHoverable
          className="bg-content1 p-5 text-left shadow-lg transition-all"
        >
          <p className="text-xs uppercase tracking-wide text-foreground/55" style={{ fontFamily: "var(--font-mono)" }}>
            Net balance
          </p>
          <p
            className={`text-2xl font-bold mt-1 ${totals.netBalance < 0 ? "text-danger" : "text-success"}`}
            style={{ fontFamily: "var(--font-display)" }}
          >
            {inr(totals.netBalance)}
          </p>
          <p className="text-xs text-foreground/45 mt-1" style={{ fontFamily: "var(--font-mono)" }}>
            Income &minus; spent &middot; charts
          </p>
        </Card>

        <Card
          isPressable
          isHoverable
          onPress={() => toggleFilter("principal")}
          className={`bg-content1 p-5 text-left shadow-lg transition-all ${
            filter === "principal" ? "ring-2 ring-secondary" : ""
          }`}
        >
          <p className="text-xs uppercase tracking-wide text-foreground/55" style={{ fontFamily: "var(--font-mono)" }}>
            Principal given
          </p>
          <p className="text-2xl font-bold text-secondary mt-1" style={{ fontFamily: "var(--font-display)" }}>
            {inr(totals.activePrincipal)}
          </p>
          <p className="text-xs text-foreground/45 mt-1" style={{ fontFamily: "var(--font-mono)" }}>
            {activeInterests.length} active &middot; tap to sort
          </p>
        </Card>

        <Card
          isPressable
          isHoverable
          onPress={() => toggleFilter("interest")}
          className={`bg-content1 p-5 text-left shadow-lg transition-all ${
            filter === "interest" ? "ring-2 ring-primary" : ""
          }`}
        >
          <p className="text-xs uppercase tracking-wide text-foreground/55" style={{ fontFamily: "var(--font-mono)" }}>
            Auto interest
          </p>
          <p className="text-2xl font-bold text-[#EB9323] mt-1" style={{ fontFamily: "var(--font-display)" }}>
            {inr(totals.totalInterest)}
          </p>
          <p className="text-xs text-foreground/45 mt-1" style={{ fontFamily: "var(--font-mono)" }}>
            Date given &rarr; today
          </p>
        </Card>

        <Card
          isPressable
          isHoverable
          onPress={() => toggleFilter("due")}
          className={`bg-content1 p-5 text-left shadow-lg transition-all ${
            filter === "due" ? "ring-2 ring-[#061B68]" : ""
          }`}
        >
          <p className="text-xs uppercase tracking-wide text-foreground/55" style={{ fontFamily: "var(--font-mono)" }}>
            Interest due
          </p>
          <p className="text-2xl font-bold text-[#061B68] mt-1" style={{ fontFamily: "var(--font-display)" }}>
            {inr(totals.totalDue)}
          </p>
          <p className="text-xs text-foreground/45 mt-1" style={{ fontFamily: "var(--font-mono)" }}>
            Principal + int. &minus; paid
          </p>
        </Card>
      </section>

      {/* Chitts Reminders Section */}
      <section className="bg-content1 rounded-lg p-6 shadow-lg">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <BellRing size={19} className="text-[#EB9323]" />
            <h2 className="text-xl font-semibold text-foreground" style={{ fontFamily: "var(--font-display)" }}>
              Chitts Reminders (Date &amp; Amount)
            </h2>
            <Chip color="primary" variant="flat" size="sm" className="text-[#061B68] font-semibold">
              {pendingChitts.length} pending
            </Chip>
          </div>
          <Link
            href="/chitts"
            className="text-xs text-secondary hover:underline inline-flex items-center gap-1"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Manage reminders <ArrowRight size={13} />
          </Link>
        </div>

        {pendingChitts.length === 0 ? (
          <div className="text-center py-5 space-y-2">
            <p className="text-sm text-foreground/60">No pending chitt reminders.</p>
            <Button as={Link} href="/chitts?add=1" size="sm" color="primary" className="font-semibold text-[#061B68]">
              + Add Chitt Reminder
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {pendingChitts.slice(0, 5).map((c) => {
              const diff = daysUntil(c.date);
              const chipColor = diff < 0 ? "danger" : diff === 0 ? "warning" : diff <= 3 ? "primary" : "secondary";
              const chipText =
                diff < 0
                  ? `Overdue ${Math.abs(diff)}d`
                  : diff === 0
                    ? "Due Today"
                    : `In ${diff} day${diff === 1 ? "" : "s"}`;
              return (
                <Link
                  key={c.id}
                  href={`/chitts?search=${encodeURIComponent(c.title)}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:px-4 rounded-lg bg-content2 hover:brightness-95 transition-all gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <strong className="text-sm sm:text-base text-foreground font-bold truncate">{c.title}</strong>
                      <Chip size="sm" variant="flat" color={chipColor}>
                        {chipText}
                      </Chip>
                    </div>
                    <p className="text-xs text-foreground/60 font-mono mt-0.5">
                      Due Date: {formatDisplayDate(c.date)}
                      {c.note ? ` · ${c.note}` : ""}
                    </p>
                  </div>
                  <span className="text-sm sm:text-base font-bold font-mono text-[#C96F12] shrink-0">
                    {inr(c.amount)}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Active Interest Given Section */}
      <section className="bg-content1 rounded-lg p-6 shadow-lg">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-xl font-semibold text-foreground" style={{ fontFamily: "var(--font-display)" }}>
              Active Interest Given (Live to Present)
            </h2>
            <Chip color="primary" variant="flat" size="sm" className="text-[#061B68] font-semibold">
              {activeInterests.length} active
            </Chip>
          </div>
          <div className="flex items-center gap-3">
            {filter && filter !== "spent" && (
              <Button size="sm" variant="light" radius="sm" onPress={() => setFilter(null)}>
                Clear sort ✕
              </Button>
            )}
            <Link
              href="/interests"
              className="text-xs text-secondary hover:underline inline-flex items-center gap-1"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              Manage &amp; edit notes <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        {displayedInterests.length === 0 ? (
          <div className="text-center py-6 space-y-2">
            <p className="text-sm text-foreground/60">No active interest entries yet.</p>
            <Button as={Link} href="/interests?add=1" size="sm" color="primary" className="font-semibold text-[#061B68]">
              + Add Person Given Interest
            </Button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {displayedInterests.map(({ entry, calc }) => {
              const cleanPhone = (entry.phone || "").replace(/\D/g, "");
              return (
                <Link
                  key={entry.id}
                  href={`/interests?edit=${encodeURIComponent(entry.id)}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 sm:px-4 rounded-lg bg-content2 hover:brightness-95 transition-all gap-2 sm:gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <strong className="text-sm sm:text-base text-foreground font-bold truncate">
                        {entry.personName}
                      </strong>
                      <Chip size="sm" variant="flat" color="secondary">
                        {formatRateLabel(entry)}
                      </Chip>
                      {calc.isOverridden && (
                        <Chip size="sm" variant="flat" color="warning">
                          Edited Interest
                        </Chip>
                      )}
                    </div>
                    <div className="text-xs text-foreground/65 flex items-center gap-1.5 mt-1 flex-wrap" style={{ fontFamily: "var(--font-mono)" }}>
                      <span>Given: {formatDisplayDate(entry.dateGiven)}</span>
                      <span>&middot;</span>
                      <span className="text-[#C96F12] font-semibold">{calc.durationLabel}</span>
                      {entry.notes && (
                        <>
                          <span>&middot;</span>
                          <span className="truncate max-w-xs italic text-foreground/55">&ldquo;{entry.notes}&rdquo;</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-1.5 sm:pt-0 border-t sm:border-t-0 border-divider/30">
                    <div className="text-left sm:text-right font-mono">
                      <p className="text-xs text-foreground/60">
                        Principal {inr(calc.activePrincipal)} + Int <strong className="text-[#C96F12]">{inr(calc.effectiveInterest)}</strong>
                      </p>
                      <p className="text-sm font-bold text-[#061B68]">
                        Due: {inr(calc.remainingDue)}
                      </p>
                    </div>
                    {cleanPhone && (
                      <div
                        className="flex items-center gap-1.5 shrink-0"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                      >
                        <Button
                          as="a"
                          href={`tel:${cleanPhone}`}
                          size="sm"
                          isIconOnly
                          variant="flat"
                          color="primary"
                          radius="full"
                          aria-label={`Call ${entry.personName}`}
                          className="w-7 h-7 min-w-7"
                        >
                          <Phone size={13} />
                        </Button>
                        <Button
                          as="a"
                          href={`https://wa.me/91${cleanPhone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          size="sm"
                          isIconOnly
                          variant="flat"
                          color="success"
                          radius="full"
                          aria-label={`WhatsApp ${entry.personName}`}
                          className="w-7 h-7 min-w-7"
                        >
                          <MessageCircle size={13} />
                        </Button>
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Spendings by Date Section */}
      <section className="bg-content1 rounded-lg p-6 shadow-lg">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h2 className="text-xl font-semibold text-foreground" style={{ fontFamily: "var(--font-display)" }}>
            {filter === "spent" ? "Highest Spendings" : "Recent Spendings (by Date)"}
          </h2>
          <div className="flex items-center gap-3">
            {filter === "spent" && (
              <Button size="sm" variant="light" radius="sm" onPress={() => setFilter(null)}>
                Clear sort ✕
              </Button>
            )}
            <Link
              href="/expenses"
              className="text-xs text-secondary hover:underline inline-flex items-center gap-1"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              View all &amp; add by date <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        {displayedExpenses.length === 0 ? (
          <div className="text-center py-6 space-y-2">
            <p className="text-sm text-foreground/60">No spending entries recorded yet.</p>
            <Button as={Link} href="/expenses?add=1" size="sm" color="primary" className="font-semibold text-[#061B68]">
              + Add Your First Spending
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {displayedExpenses.map((e) => (
              <Link
                key={e.id}
                href={`/expenses?search=${encodeURIComponent(e.title)}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:px-4 sm:py-2.5 rounded-lg bg-content2 hover:brightness-95 transition-all gap-1.5 sm:gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <strong className="text-sm sm:text-base text-foreground font-bold truncate">{e.title}</strong>
                    <Chip size="sm" variant="flat" color={EXPENSE_CATEGORY_COLORS[e.category] || "default"}>
                      {EXPENSE_CATEGORY_LABELS[e.category]}
                    </Chip>
                  </div>
                  <div className="text-xs text-foreground/60 flex items-center gap-1.5 mt-0.5 flex-wrap" style={{ fontFamily: "var(--font-mono)" }}>
                    <span>{formatDisplayDate(e.date)}</span>
                    <span>&middot;</span>
                    <span>{PAYMENT_MODE_LABELS[e.paymentMode]}</span>
                    {e.notes && (
                      <>
                        <span>&middot;</span>
                        <span className="truncate max-w-sm">{e.notes}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-end shrink-0">
                  <span className="text-sm sm:text-base font-bold font-mono text-[#C96F12]">
                    -{inr(e.amount)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
