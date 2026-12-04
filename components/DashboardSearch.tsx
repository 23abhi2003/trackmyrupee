"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Input } from "@heroui/react";
import { Search } from "lucide-react";
import { useStore } from "@/lib/StoreContext";
import { EXPENSE_CATEGORY_LABELS, INCOME_CATEGORY_LABELS, formatDisplayDate, inr } from "@/lib/format";
import { calculateInterest } from "@/lib/interest";

interface SearchResult {
  id: string;
  kind: "Spending" | "Incoming" | "Interest" | "Lend" | "Chitt";
  title: string;
  sub: string;
  amount: string;
  href: string;
  badgeClass: string;
}

export default function DashboardSearch() {
  const { store } = useStore();
  const [q, setQ] = useState("");

  const results = useMemo<SearchResult[]>(() => {
    const query = q.trim().toLowerCase();
    if (!query) return [];

    const out: SearchResult[] = [];

    for (const e of store.expenses) {
      if (
        [e.title, EXPENSE_CATEGORY_LABELS[e.category], e.notes, e.date, e.paymentMode]
          .filter(Boolean)
          .some((f) => f!.toLowerCase().includes(query))
      ) {
        out.push({
          id: e.id,
          kind: "Spending",
          title: e.title,
          sub: `${EXPENSE_CATEGORY_LABELS[e.category]} · ${formatDisplayDate(e.date)}`,
          amount: `-${inr(e.amount)}`,
          href: `/expenses?search=${encodeURIComponent(e.title)}`,
          badgeClass: "bg-[#EB9323]/20 text-[#C96F12]",
        });
      }
    }

    for (const i of store.interests) {
      if (
        [i.personName, i.phone, i.notes, i.dateGiven]
          .filter(Boolean)
          .some((f) => f!.toLowerCase().includes(query))
      ) {
        const calc = calculateInterest(i);
        out.push({
          id: i.id,
          kind: "Interest",
          title: i.personName,
          sub: `Principal ${inr(i.principal)} · Interest ${inr(calc.effectiveInterest)} (${calc.durationLabel})`,
          amount: inr(calc.remainingDue),
          href: `/interests?search=${encodeURIComponent(i.personName)}`,
          badgeClass: "bg-[#0A2484]/15 text-[#061B68]",
        });
      }
    }

    for (const inc of store.incomes) {
      if (
        [inc.source, INCOME_CATEGORY_LABELS[inc.category], inc.notes, inc.date]
          .filter(Boolean)
          .some((f) => f!.toLowerCase().includes(query))
      ) {
        out.push({
          id: inc.id,
          kind: "Incoming",
          title: inc.source,
          sub: `${INCOME_CATEGORY_LABELS[inc.category]} · ${formatDisplayDate(inc.date)}`,
          amount: `+${inr(inc.amount)}`,
          href: `/income?search=${encodeURIComponent(inc.source)}`,
          badgeClass: "bg-success/15 text-success",
        });
      }
    }

    for (const l of store.lends) {
      if (
        [l.personName, l.phone, l.notes, l.date]
          .filter(Boolean)
          .some((f) => f!.toLowerCase().includes(query))
      ) {
        const repaid = (l.payments || [])
          .filter((p) => p.kind === "repayment")
          .reduce((s, p) => s + p.amount, 0);
        const extra = (l.payments || [])
          .filter((p) => p.kind === "extra_given")
          .reduce((s, p) => s + p.amount, 0);
        const bal = l.status === "settled" ? 0 : Math.max(l.amount + extra - repaid, 0);
        out.push({
          id: l.id,
          kind: "Lend",
          title: l.personName,
          sub: `${l.direction === "lent" ? "Lent" : "Borrowed"} on ${formatDisplayDate(l.date)} · ${l.status}`,
          amount: inr(bal),
          href: `/lend?search=${encodeURIComponent(l.personName)}`,
          badgeClass: "bg-[#EB9323]/25 text-[#061B68]",
        });
      }
    }

    for (const c of store.chitts) {
      if (
        [c.title, c.note, c.date, String(c.amount)]
          .filter(Boolean)
          .some((f) => f!.toLowerCase().includes(query))
      ) {
        out.push({
          id: c.id,
          kind: "Chitt",
          title: c.title,
          sub: `Reminder: ${formatDisplayDate(c.date)} · ${c.status}`,
          amount: inr(c.amount),
          href: `/chitts?search=${encodeURIComponent(c.title)}`,
          badgeClass: "bg-[#EB9323]/20 text-[#061B68]",
        });
      }
    }

    return out.slice(0, 7);
  }, [q, store]);

  return (
    <div className="relative text-left w-full">
      <Input
        aria-label="Search spendings, incoming, interests, lend, or chitts"
        placeholder="Search spendings, incoming, interests, lend, or chitts…"
        value={q}
        onValueChange={setQ}
        variant="flat"
        radius="full"
        size="lg"
        startContent={<Search className="text-[#C96F12] shrink-0 ml-1" size={20} />}
        isClearable
        onClear={() => setQ("")}
        classNames={{
          base: "w-full",
          mainWrapper: "h-12",
          input: "text-sm sm:text-base text-[#061B68] placeholder:text-[#061B68]/45 pl-1",
          inputWrapper:
            "h-12 bg-[#FAF7EF] border-2 border-[#EB9323]/80 shadow-lg hover:border-[#EB9323] focus-within:!border-[#EB9323] focus-within:!ring-2 focus-within:!ring-[#EB9323]/30 transition-all",
        }}
      />
      {results.length > 0 && (
        <div className="absolute z-30 left-0 right-0 mt-2 bg-white rounded-2xl overflow-hidden shadow-2xl border-2 border-[#EB9323]/45 divide-y divide-gray-100">
          {results.map((r) => (
            <Link
              key={r.id}
              href={r.href}
              className="flex items-center justify-between px-4 py-3 text-sm text-[#061B68] hover:bg-[#EB9323]/10 transition-colors gap-3"
            >
              <div className="min-w-0">
                <p className="font-bold text-[#061B68] text-sm sm:text-base truncate">{r.title}</p>
                <p className="text-xs text-[#061B68]/60 font-mono mt-0.5 truncate">{r.sub}</p>
              </div>
              <div className="text-right shrink-0">
                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold font-mono ${r.badgeClass}`}>
                  {r.kind}
                </span>
                <p className="text-xs font-bold font-mono text-[#061B68] mt-1">{r.amount}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
