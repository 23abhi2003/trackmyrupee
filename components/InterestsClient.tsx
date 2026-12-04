"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  Input,
  Textarea,
  Button,
  Chip,
  Card,
  CardBody,
  Select,
  SelectItem,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
} from "@heroui/react";
import {
  Calendar,
  LayoutGrid,
  List as ListIcon,
  MessageCircle,
  Pencil,
  Phone,
  PlusCircle,
  RotateCcw,
  Search,
  StickyNote,
  Trash2,
  CheckCircle2,
  IndianRupee,
} from "lucide-react";
import Pagination from "@/components/Pagination";
import { useStore } from "@/lib/StoreContext";
import { formatDisplayDate, inr, parseAmt, todayLocalISO, uid } from "@/lib/format";
import { calculateInterest, formatRateLabel } from "@/lib/interest";
import { MIN_PAGE_SIZE, clampPage, paginate } from "@/lib/pagination";
import type {
  InterestCalcType,
  InterestDirection,
  InterestEntry,
  InterestPayment,
  InterestRateUnit,
  InterestStatus,
} from "@/lib/types";

type StatusFilter = "all" | InterestStatus;
type DirectionFilter = "all" | InterestDirection;

const KIND_LABELS: Record<InterestPayment["kind"], string> = {
  interest: "Interest Paid",
  principal: "Principal Returned",
  principal_add: "Extra Principal Given",
  settlement: "Settlement",
};

const KIND_COLORS: Record<InterestPayment["kind"], "success" | "secondary" | "warning" | "primary"> = {
  interest: "success",
  principal: "secondary",
  principal_add: "warning",
  settlement: "primary",
};

export default function InterestsClient() {
  const searchParams = useSearchParams();
  const { store, addInterest, updateInterest, deleteInterest } = useStore();

  // ---- Add form state ----
  const [personName, setPersonName] = useState("");
  const [phone, setPhone] = useState("");
  const [direction, setDirection] = useState<InterestDirection>("given");
  const [principal, setPrincipal] = useState("");
  const [rate, setRate] = useState("2");
  const [rateUnit, setRateUnit] = useState<InterestRateUnit>("monthly_per_100");
  const [calcType, setCalcType] = useState<InterestCalcType>("simple");
  const [dateGiven, setDateGiven] = useState(todayLocalISO());
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  // ---- Filters & view ----
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [directionFilter, setDirectionFilter] = useState<DirectionFilter>("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(MIN_PAGE_SIZE);

  // ---- Add Modal ----
  const { isOpen: addOpen, onOpen: openAdd, onOpenChange: onAddOpenChange } = useDisclosure();

  // ---- Quick Record Payment / Principal + Interest Modal ----
  const [quickTargetId, setQuickTargetId] = useState<string | null>(null);
  const quickEntry = useMemo(
    () => store.interests.find((e) => e.id === quickTargetId) || null,
    [store.interests, quickTargetId]
  );
  const [quickMode, setQuickMode] = useState<"interest" | "principal_and_interest" | "principal_add">("interest");
  const [quickDate, setQuickDate] = useState(todayLocalISO());
  const [quickPrincipalAmt, setQuickPrincipalAmt] = useState("");
  const [quickInterestAmt, setQuickInterestAmt] = useState("");
  const [quickNote, setQuickNote] = useState("");
  const [quickError, setQuickError] = useState("");
  const { isOpen: quickOpen, onOpen: openQuick, onOpenChange: onQuickOpenChange } = useDisclosure();

  // ---- Edit / Interest Override / Notes & Payments Modal ----
  const [activeId, setActiveId] = useState<string | null>(null);
  const activeEntry = useMemo(
    () => store.interests.find((e) => e.id === activeId) || null,
    [store.interests, activeId]
  );

  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editDirection, setEditDirection] = useState<InterestDirection>("given");
  const [editPrincipal, setEditPrincipal] = useState("");
  const [editRate, setEditRate] = useState("");
  const [editRateUnit, setEditRateUnit] = useState<InterestRateUnit>("monthly_per_100");
  const [editCalcType, setEditCalcType] = useState<InterestCalcType>("simple");
  const [editDateGiven, setEditDateGiven] = useState("");
  const [editAsOfDate, setEditAsOfDate] = useState("");
  const [editStatus, setEditStatus] = useState<InterestStatus>("active");
  const [editInterestInput, setEditInterestInput] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editError, setEditError] = useState("");

  // New payment / note inside Edit modal
  const [payDate, setPayDate] = useState(todayLocalISO());
  const [payAmount, setPayAmount] = useState("");
  const [payKind, setPayKind] = useState<InterestPayment["kind"]>("interest");
  const [payNote, setPayNote] = useState("");
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);

  const { isOpen: editOpen, onOpen: openEdit, onOpenChange: onEditOpenChange } = useDisclosure();

  // ---- Delete confirmation modal ----
  const [deleteTarget, setDeleteTarget] = useState<InterestEntry | null>(null);
  const { isOpen: deleteOpen, onOpen: openDelete, onOpenChange: onDeleteOpenChange } = useDisclosure();

  useEffect(() => {
    if (searchParams.get("add") === "1") {
      openAdd();
    }
    const q = searchParams.get("search");
    if (q !== null) setSearch(q);
    const editId = searchParams.get("edit");
    if (editId) {
      const found = store.interests.find((i) => i.id === editId);
      if (found) startEdit(found);
    }
    const pAmt = searchParams.get("principal");
    const pRate = searchParams.get("rate");
    const pUnit = searchParams.get("rateUnit") as InterestRateUnit | null;
    const pCalc = searchParams.get("calcType") as InterestCalcType | null;
    const pDate = searchParams.get("dateGiven");
    if (pAmt) setPrincipal(pAmt);
    if (pRate) setRate(pRate);
    if (pUnit === "monthly_per_100" || pUnit === "yearly_percent") setRateUnit(pUnit);
    if (pCalc === "simple" || pCalc === "compound_monthly" || pCalc === "compound_yearly") setCalcType(pCalc);
    if (pDate) setDateGiven(pDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const addPreview = useMemo(() => {
    const p = parseAmt(principal);
    const r = parseAmt(rate);
    const dummy: InterestEntry = {
      id: "preview",
      personName: personName || "Person",
      direction,
      principal: p,
      rate: r,
      rateUnit,
      calcType,
      dateGiven: dateGiven || todayLocalISO(),
      notes: "",
      payments: [],
      status: "active",
      createdAt: "",
      updatedAt: "",
    };
    return calculateInterest(dummy);
  }, [personName, direction, principal, rate, rateUnit, calcType, dateGiven]);

  const editDraftAuto = useMemo(() => {
    const dummy: InterestEntry = {
      id: activeEntry?.id || "draft",
      personName: editName,
      direction: editDirection,
      principal: parseAmt(editPrincipal),
      rate: parseAmt(editRate),
      rateUnit: editRateUnit,
      calcType: editCalcType,
      dateGiven: editDateGiven || todayLocalISO(),
      asOfDate: editAsOfDate.trim() || undefined,
      notes: editNotes,
      payments: activeEntry?.payments || [],
      status: editStatus,
      createdAt: "",
      updatedAt: "",
    };
    return calculateInterest(dummy);
  }, [
    activeEntry,
    editName,
    editDirection,
    editPrincipal,
    editRate,
    editRateUnit,
    editCalcType,
    editDateGiven,
    editAsOfDate,
    editNotes,
    editStatus,
  ]);

  function handleAdd(close: () => void): void {
    setFormError("");
    if (!personName.trim()) {
      setFormError("Enter the person's name.");
      return;
    }
    const p = parseAmt(principal);
    if (p <= 0) {
      setFormError("Enter a valid principal amount greater than 0.");
      return;
    }
    const r = parseAmt(rate);
    if (r < 0) {
      setFormError("Interest rate cannot be negative.");
      return;
    }

    addInterest({
      personName: personName.trim(),
      phone: phone.trim() || undefined,
      direction,
      principal: p,
      rate: r,
      rateUnit,
      calcType,
      dateGiven: dateGiven || todayLocalISO(),
      customInterestOverride: null,
      notes: notes.trim(),
      payments: [],
      status: "active",
    });

    setNotice(`Added interest record for "${personName.trim()}" (${inr(p)}).`);
    setPersonName("");
    setPhone("");
    setPrincipal("");
    setRate("2");
    setRateUnit("monthly_per_100");
    setCalcType("simple");
    setDateGiven(todayLocalISO());
    setNotes("");
    close();
  }

  function startQuickRecord(entry: InterestEntry): void {
    setQuickTargetId(entry.id);
    setQuickMode("interest");
    setQuickDate(todayLocalISO());
    setQuickPrincipalAmt("");
    setQuickInterestAmt("");
    setQuickNote("");
    setQuickError("");
    openQuick();
  }

  function saveQuickRecord(close: () => void): void {
    if (!quickEntry) return;
    setQuickError("");
    const dateStr = quickDate || todayLocalISO();
    const pAmt = parseAmt(quickPrincipalAmt);
    const iAmt = parseAmt(quickInterestAmt);
    const existing = quickEntry.payments || [];
    const additions: InterestPayment[] = [];

    if (quickMode === "interest") {
      if (iAmt <= 0 && !quickNote.trim()) {
        setQuickError("Enter the interest amount given or a note.");
        return;
      }
      additions.push({
        id: uid("pay"),
        date: dateStr,
        amount: Math.max(0, iAmt),
        kind: "interest",
        note: quickNote.trim() || `Interest paid on ${formatDisplayDate(dateStr)}`,
      });
    } else if (quickMode === "principal_and_interest") {
      if (pAmt <= 0 && iAmt <= 0) {
        setQuickError("Enter the principal returned and/or interest amount taken.");
        return;
      }
      if (pAmt > 0) {
        additions.push({
          id: uid("pay"),
          date: dateStr,
          amount: pAmt,
          kind: "principal",
          note:
            quickNote.trim() ||
            `Principal returned ${inr(pAmt)}${iAmt > 0 ? ` (with ${inr(iAmt)} interest)` : ""}`,
        });
      }
      if (iAmt > 0) {
        additions.push({
          id: uid("pay"),
          date: dateStr,
          amount: iAmt,
          kind: "interest",
          note:
            quickNote.trim() ||
            (pAmt > 0
              ? `Interest taken for principal returned (${inr(pAmt)})`
              : `Interest paid on ${formatDisplayDate(dateStr)}`),
        });
      }
    } else {
      if (pAmt <= 0) {
        setQuickError("Enter the extra principal amount given.");
        return;
      }
      additions.push({
        id: uid("pay"),
        date: dateStr,
        amount: pAmt,
        kind: "principal_add",
        note: quickNote.trim() || `Additional principal given on ${formatDisplayDate(dateStr)}`,
      });
    }

    updateInterest(quickEntry.id, {
      payments: [...additions, ...existing],
    });
    setNotice(`Recorded update on ${formatDisplayDate(dateStr)} for "${quickEntry.personName}".`);
    close();
  }

  function startEdit(entry: InterestEntry): void {
    const calc = calculateInterest(entry);
    setActiveId(entry.id);
    setEditName(entry.personName);
    setEditPhone(entry.phone || "");
    setEditDirection(entry.direction);
    setEditPrincipal(String(entry.principal));
    setEditRate(String(entry.rate));
    setEditRateUnit(entry.rateUnit);
    setEditCalcType(entry.calcType);
    setEditDateGiven(entry.dateGiven);
    setEditAsOfDate(entry.asOfDate || "");
    setEditStatus(entry.status);
    setEditInterestInput(String(calc.effectiveInterest));
    setEditNotes(entry.notes || "");
    setEditError("");
    setPayDate(todayLocalISO());
    setPayAmount("");
    setPayKind("interest");
    setPayNote("");
    setEditingPaymentId(null);
    openEdit();
  }

  function saveEdit(close: () => void): void {
    if (!activeEntry) return;
    setEditError("");
    if (!editName.trim()) {
      setEditError("Person name cannot be empty.");
      return;
    }
    const p = parseAmt(editPrincipal);
    if (p <= 0) {
      setEditError("Principal must be greater than 0.");
      return;
    }
    const r = parseAmt(editRate);
    const enteredInterest = parseAmt(editInterestInput);
    const isCustomInterest =
      editInterestInput.trim() !== "" && Math.round(enteredInterest) !== Math.round(editDraftAuto.autoInterest);

    updateInterest(activeEntry.id, {
      personName: editName.trim(),
      phone: editPhone.trim() || undefined,
      direction: editDirection,
      principal: p,
      rate: r,
      rateUnit: editRateUnit,
      calcType: editCalcType,
      dateGiven: editDateGiven || todayLocalISO(),
      asOfDate: editAsOfDate.trim() || undefined,
      status: editStatus,
      customInterestOverride: isCustomInterest ? Math.max(0, enteredInterest) : null,
      notes: editNotes.trim(),
    });

    setNotice(`Saved changes & notes for "${editName.trim()}".`);
    close();
  }

  function resetToAutoInterest(): void {
    setEditInterestInput(String(editDraftAuto.autoInterest));
  }

  function savePaymentOrNote(): void {
    if (!activeEntry) return;
    const amt = parseAmt(payAmount);
    if (amt <= 0 && !payNote.trim()) return;

    const currentPayments = activeEntry.payments || [];
    let nextPayments: InterestPayment[];

    if (editingPaymentId) {
      nextPayments = currentPayments.map((p) =>
        p.id === editingPaymentId
          ? {
              ...p,
              date: payDate || todayLocalISO(),
              amount: Math.max(0, amt),
              kind: payKind,
              note: payNote.trim(),
            }
          : p
      );
      setEditingPaymentId(null);
    } else {
      const created: InterestPayment = {
        id: uid("pay"),
        date: payDate || todayLocalISO(),
        amount: Math.max(0, amt),
        kind: payKind,
        note: payNote.trim() || KIND_LABELS[payKind],
      };
      nextPayments = [created, ...currentPayments];
    }

    updateInterest(activeEntry.id, { payments: nextPayments });
    setPayAmount("");
    setPayNote("");
    setPayDate(todayLocalISO());
  }

  function startEditPayment(p: InterestPayment): void {
    setEditingPaymentId(p.id);
    setPayDate(p.date);
    setPayAmount(String(p.amount));
    setPayKind(p.kind);
    setPayNote(p.note);
  }

  function deletePayment(paymentId: string): void {
    if (!activeEntry) return;
    updateInterest(activeEntry.id, {
      payments: (activeEntry.payments || []).filter((p) => p.id !== paymentId),
    });
    if (editingPaymentId === paymentId) {
      setEditingPaymentId(null);
      setPayAmount("");
      setPayNote("");
    }
  }

  function toggleSettled(entry: InterestEntry): void {
    const nextStatus: InterestStatus = entry.status === "settled" ? "active" : "settled";
    updateInterest(entry.id, {
      status: nextStatus,
      asOfDate: nextStatus === "settled" ? entry.asOfDate || todayLocalISO() : undefined,
    });
    setNotice(
      nextStatus === "settled"
        ? `Marked "${entry.personName}" as Settled.`
        : `Reopened "${entry.personName}" as Active.`
    );
  }

  function askDelete(entry: InterestEntry): void {
    setDeleteTarget(entry);
    openDelete();
  }

  function confirmDelete(close: () => void): void {
    if (!deleteTarget) return;
    deleteInterest(deleteTarget.id);
    setNotice(`Deleted interest record for "${deleteTarget.personName}".`);
    setDeleteTarget(null);
    close();
  }

  const enriched = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.interests
      .map((entry) => ({ entry, calc: calculateInterest(entry) }))
      .filter(({ entry }) => {
        if (!q) return true;
        const payNotes = (entry.payments || []).map((p) => `${p.date} ${p.note}`).join(" ");
        return [entry.personName, entry.phone, entry.notes, entry.dateGiven, payNotes]
          .filter(Boolean)
          .some((f) => f!.toLowerCase().includes(q));
      })
      .filter(({ entry }) => statusFilter === "all" || entry.status === statusFilter)
      .filter(({ entry }) => directionFilter === "all" || entry.direction === directionFilter)
      .sort((a, b) => {
        if (a.entry.status !== b.entry.status) return a.entry.status === "active" ? -1 : 1;
        return b.calc.remainingDue - a.calc.remainingDue;
      });
  }, [store.interests, search, statusFilter, directionFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, directionFilter]);

  const currentPage = clampPage(page, enriched.length, pageSize);
  const paged = useMemo(() => paginate(enriched, currentPage, pageSize), [enriched, currentPage, pageSize]);

  const summary = useMemo(() => {
    return enriched.reduce(
      (acc, { calc }) => {
        acc.principal += calc.activePrincipal;
        acc.interest += calc.effectiveInterest;
        acc.paid += calc.totalPaid;
        acc.due += calc.remainingDue;
        return acc;
      },
      { principal: 0, interest: 0, paid: 0, due: 0 }
    );
  }, [enriched]);

  const filtersActive = !!search || statusFilter !== "all" || directionFilter !== "all";

  return (
    <div className="space-y-6">
      {notice && (
        <div className="bg-success/15 border border-success/40 text-[#FAF7EF] rounded-lg px-4 py-2.5 text-sm font-medium no-print">
          {notice}
        </div>
      )}

      {/* ---- Top Action & Filter Bar ---- */}
      <div className="bg-content1 rounded-lg p-4 sm:p-5 flex flex-wrap items-end justify-between gap-3 shadow-lg">
        <div className="flex flex-wrap items-end gap-3 flex-1">
          <Input
            label="Search person or notes"
            placeholder="Name, phone, date, or note..."
            variant="bordered"
            value={search}
            onValueChange={setSearch}
            isClearable
            onClear={() => setSearch("")}
            startContent={<Search size={16} className="text-foreground/50" />}
            className="max-w-xs"
          />
          <Select
            label="Status"
            variant="bordered"
            selectedKeys={[statusFilter]}
            onSelectionChange={(keys) => {
              const next = Array.from(keys)[0] as StatusFilter | undefined;
              if (next) setStatusFilter(next);
            }}
            disallowEmptySelection
            className="w-36"
          >
            <SelectItem key="all">All</SelectItem>
            <SelectItem key="active">Active</SelectItem>
            <SelectItem key="settled">Settled</SelectItem>
          </Select>
          <Select
            label="Type"
            variant="bordered"
            selectedKeys={[directionFilter]}
            onSelectionChange={(keys) => {
              const next = Array.from(keys)[0] as DirectionFilter | undefined;
              if (next) setDirectionFilter(next);
            }}
            disallowEmptySelection
            className="w-40"
          >
            <SelectItem key="all">All</SelectItem>
            <SelectItem key="given">Given (Lent)</SelectItem>
            <SelectItem key="taken">Taken (Borrowed)</SelectItem>
          </Select>
          {filtersActive && (
            <Button
              size="sm"
              variant="light"
              onPress={() => {
                setSearch("");
                setStatusFilter("all");
                setDirectionFilter("all");
              }}
            >
              Clear filters
            </Button>
          )}
        </div>

        <Button
          color="primary"
          radius="sm"
          onPress={openAdd}
          className="font-bold text-[#061B68] shrink-0"
          startContent={<PlusCircle size={18} />}
        >
          Add Person Interest
        </Button>
      </div>

      {/* ---- Summary Strip + View Toggle ---- */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-[#FAF7EF]/85" style={{ fontFamily: "var(--font-mono)" }}>
          {enriched.length} {enriched.length === 1 ? "person" : "people"} &middot; Auto-calculated to Today (
          {formatDisplayDate(todayLocalISO())})
        </p>
        <div className="flex items-center gap-1 bg-content1 rounded-md p-1 no-print shadow">
          <Button
            isIconOnly
            size="sm"
            radius="sm"
            variant={view === "grid" ? "solid" : "light"}
            color={view === "grid" ? "primary" : "default"}
            onPress={() => setView("grid")}
            aria-label="Grid view"
          >
            <LayoutGrid size={16} />
          </Button>
          <Button
            isIconOnly
            size="sm"
            radius="sm"
            variant={view === "list" ? "solid" : "light"}
            color={view === "list" ? "primary" : "default"}
            onPress={() => setView("list")}
            aria-label="List view"
          >
            <ListIcon size={16} />
          </Button>
        </div>
      </div>

      {/* ---- Grid / List Display ---- */}
      {enriched.length === 0 ? (
        <div className="bg-content1 rounded-lg py-16 text-center space-y-3 shadow-lg">
          <p className="text-sm text-foreground/60">No person interest entries found.</p>
          <Button color="primary" radius="sm" className="font-bold text-[#061B68]" onPress={openAdd}>
            + Add Person Given Interest
          </Button>
        </div>
      ) : view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {paged.map(({ entry, calc }) => {
            const cleanPhone = (entry.phone || "").replace(/\D/g, "");
            const recentLogs = [...(entry.payments || [])].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
            return (
              <Card key={entry.id} className="bg-content1 border border-[#EB9323]/30 shadow-lg">
                <CardBody className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-lg font-bold text-[#061B68] truncate" style={{ fontFamily: "var(--font-display)" }}>
                        {entry.personName}
                      </p>
                      <p className="text-xs text-foreground/60 font-mono">{formatRateLabel(entry)}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <Chip
                        size="sm"
                        variant="flat"
                        color={entry.status === "settled" ? "success" : "primary"}
                        className={entry.status === "active" ? "text-[#061B68] font-semibold" : ""}
                      >
                        {entry.status === "settled" ? "Settled" : "Active"}
                      </Chip>
                      <Chip size="sm" variant="flat" color={entry.direction === "given" ? "secondary" : "warning"}>
                        {entry.direction === "given" ? "Given" : "Taken"}
                      </Chip>
                    </div>
                  </div>

                  {/* Date range & elapsed time */}
                  <div className="flex items-center justify-between text-xs bg-content2 rounded-md px-3 py-2 font-mono">
                    <span className="flex items-center gap-1.5 text-foreground/75">
                      <Calendar size={13} className="text-[#EB9323]" />
                      {formatDisplayDate(entry.dateGiven)} &rarr; {entry.asOfDate ? formatDisplayDate(entry.asOfDate) : "Present"}
                    </span>
                    <span className="font-bold text-[#C96F12]">{calc.durationLabel}</span>
                  </div>

                  {/* Numbers grid */}
                  <div className="grid grid-cols-2 gap-2.5 text-sm">
                    <div className="bg-content2/60 rounded-md p-2.5">
                      <p className="text-[11px] uppercase font-mono text-foreground/55">
                        {calc.principalReturned > 0 || calc.principalAdded > 0 ? "Active Principal" : "Principal"}
                      </p>
                      <p className="font-bold font-mono text-[#061B68]">{inr(calc.activePrincipal)}</p>
                      {(calc.principalReturned > 0 || calc.principalAdded > 0) && (
                        <p className="text-[10px] font-mono text-foreground/55">
                          Orig: {inr(calc.originalPrincipal)}
                          {calc.principalReturned > 0 ? ` · Ret: ${inr(calc.principalReturned)}` : ""}
                        </p>
                      )}
                    </div>
                    <div className="bg-[#EB9323]/12 border border-[#EB9323]/30 rounded-md p-2.5">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-[11px] uppercase font-mono text-[#C96F12]">Total Interest</p>
                        {calc.isOverridden && (
                          <span className="text-[10px] px-1 rounded bg-[#EB9323] text-[#061B68] font-bold">Edited</span>
                        )}
                      </div>
                      <p className="font-bold font-mono text-[#C96F12]">{inr(calc.effectiveInterest)}</p>
                      <p className="text-[10px] font-mono text-foreground/55">
                        Int Due: {inr(calc.remainingInterestDue)}
                      </p>
                    </div>
                    <div className="bg-content2/60 rounded-md p-2.5">
                      <p className="text-[11px] uppercase font-mono text-foreground/55">Interest Paid</p>
                      <p className="font-bold font-mono text-success">{inr(calc.interestPaid)}</p>
                    </div>
                    <div className="bg-[#0A2484]/8 border border-[#0A2484]/20 rounded-md p-2.5">
                      <p className="text-[11px] uppercase font-mono text-[#061B68]/70">Total Due</p>
                      <p className="font-bold font-mono text-[#061B68]">{inr(calc.remainingDue)}</p>
                    </div>
                  </div>

                  {/* Notes & recent dated transactions */}
                  <div className="rounded-md bg-content2/80 px-3 py-2 text-xs text-foreground/80 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-foreground/55 flex items-center gap-1">
                        <StickyNote size={12} className="text-[#EB9323]" /> Notes &amp; Dated Log
                      </span>
                      <span className="text-[10px] font-mono text-foreground/50">
                        {(entry.payments || []).length} log{(entry.payments || []).length === 1 ? "" : "s"}
                      </span>
                    </div>
                    {entry.notes && <p className="line-clamp-2 italic text-foreground/80">{entry.notes}</p>}
                    {recentLogs.length > 0 ? (
                      <div className="space-y-1 pt-1 border-t border-divider/40">
                        {recentLogs.map((log) => (
                          <div key={log.id} className="flex items-center justify-between gap-2 text-[11px] font-mono">
                            <span className="truncate text-foreground/75">
                              {formatDisplayDate(log.date)} &middot; {KIND_LABELS[log.kind]}
                              {log.note ? ` (${log.note})` : ""}
                            </span>
                            {log.amount > 0 && (
                              <span className="font-bold text-[#061B68] shrink-0">{inr(log.amount)}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      !entry.notes && <p className="italic text-foreground/55">No payments or notes logged yet.</p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-divider/60 flex-wrap">
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        color="primary"
                        variant="flat"
                        radius="sm"
                        startContent={<IndianRupee size={13} />}
                        onPress={() => startQuickRecord(entry)}
                        className="font-bold text-[#061B68]"
                      >
                        Pay / Principal
                      </Button>
                      {cleanPhone && (
                        <>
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
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="flat"
                        color="secondary"
                        radius="sm"
                        startContent={<Pencil size={13} />}
                        onPress={() => startEdit(entry)}
                        className="font-semibold"
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        isIconOnly
                        variant="flat"
                        color={entry.status === "settled" ? "warning" : "success"}
                        radius="sm"
                        title={entry.status === "settled" ? "Reopen Active" : "Mark Settled"}
                        onPress={() => toggleSettled(entry)}
                      >
                        <CheckCircle2 size={15} />
                      </Button>
                      <Button
                        size="sm"
                        isIconOnly
                        variant="flat"
                        color="danger"
                        radius="sm"
                        aria-label="Delete"
                        onPress={() => askDelete(entry)}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="bg-content1 rounded-lg p-2 overflow-x-auto shadow-lg">
          <Table removeWrapper aria-label="Interests ledger" className="min-w-[860px]">
            <TableHeader>
              <TableColumn>PERSON</TableColumn>
              <TableColumn>DATE GIVEN &rarr; PRESENT</TableColumn>
              <TableColumn>ACTIVE PRINCIPAL</TableColumn>
              <TableColumn>TOTAL INTEREST</TableColumn>
              <TableColumn>INT. PAID</TableColumn>
              <TableColumn>TOTAL DUE</TableColumn>
              <TableColumn>NOTES</TableColumn>
              <TableColumn>ACTIONS</TableColumn>
            </TableHeader>
            <TableBody>
              {paged.map(({ entry, calc }) => (
                <TableRow key={entry.id}>
                  <TableCell>
                    <p className="font-bold text-[#061B68]">{entry.personName}</p>
                    <p className="text-[11px] font-mono text-foreground/55">{formatRateLabel(entry)}</p>
                  </TableCell>
                  <TableCell className="text-xs font-mono">
                    <p>{formatDisplayDate(entry.dateGiven)}</p>
                    <p className="text-[#C96F12] font-semibold">{calc.durationLabel}</p>
                  </TableCell>
                  <TableCell className="font-mono font-semibold">
                    {inr(calc.activePrincipal)}
                    {calc.principalReturned > 0 && (
                      <p className="text-[10px] text-foreground/55">Orig {inr(calc.originalPrincipal)}</p>
                    )}
                  </TableCell>
                  <TableCell className="font-mono">
                    <span className="font-bold text-[#C96F12]">{inr(calc.effectiveInterest)}</span>
                    {calc.isOverridden && (
                      <Chip size="sm" variant="flat" color="warning" className="ml-1.5">
                        Edited
                      </Chip>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-success">{inr(calc.interestPaid)}</TableCell>
                  <TableCell className="font-mono font-bold text-[#061B68]">{inr(calc.remainingDue)}</TableCell>
                  <TableCell className="max-w-[180px]">
                    <p className="text-xs text-foreground/70 truncate">{entry.notes || "—"}</p>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <Button size="sm" variant="flat" color="primary" radius="sm" className="font-semibold text-[#061B68]" onPress={() => startQuickRecord(entry)}>
                        + Pay
                      </Button>
                      <Button size="sm" variant="flat" color="secondary" radius="sm" onPress={() => startEdit(entry)}>
                        Edit
                      </Button>
                      <Button size="sm" isIconOnly variant="flat" color="danger" radius="sm" onPress={() => askDelete(entry)}>
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Pagination
        page={currentPage}
        pageSize={pageSize}
        total={enriched.length}
        itemLabel="interest entries"
        onPageChange={setPage}
        onPageSizeChange={(next) => {
          setPageSize(next);
          setPage(1);
        }}
      />

      {/* ---- Summary Totals Card ---- */}
      <div className="bg-content1 rounded-lg p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 shadow-lg">
        <div>
          <p className="text-xs uppercase font-mono text-foreground/55">Active Principal</p>
          <p className="text-xl font-bold text-secondary mt-0.5" style={{ fontFamily: "var(--font-display)" }}>
            {inr(summary.principal)}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase font-mono text-foreground/55">Total Interest (Auto / Edited)</p>
          <p className="text-xl font-bold text-[#C96F12] mt-0.5" style={{ fontFamily: "var(--font-display)" }}>
            {inr(summary.interest)}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase font-mono text-foreground/55">Total Received / Paid</p>
          <p className="text-xl font-bold text-success mt-0.5" style={{ fontFamily: "var(--font-display)" }}>
            {inr(summary.paid)}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase font-mono text-foreground/55">Total Remaining Due</p>
          <p className="text-xl font-bold text-[#061B68] mt-0.5" style={{ fontFamily: "var(--font-display)" }}>
            {inr(summary.due)}
          </p>
        </div>
      </div>

      {/* ---- Quick Pay / Principal + Interest Modal ---- */}
      <Modal isOpen={quickOpen} onOpenChange={onQuickOpenChange} size="lg">
        <ModalContent>
          {(onClose) => {
            if (!quickEntry) return null;
            const qCalc = calculateInterest(quickEntry);
            return (
              <>
                <ModalHeader style={{ fontFamily: "var(--font-display)" }}>
                  Record Payment / Principal &mdash; {quickEntry.personName}
                </ModalHeader>
                <ModalBody className="space-y-4">
                  <div className="grid grid-cols-3 gap-2 bg-content2 p-3 rounded-lg text-xs font-mono">
                    <div>
                      <span className="text-foreground/55 block">Active Principal</span>
                      <strong className="text-[#061B68]">{inr(qCalc.activePrincipal)}</strong>
                    </div>
                    <div>
                      <span className="text-foreground/55 block">Interest Due</span>
                      <strong className="text-[#C96F12]">{inr(qCalc.remainingInterestDue)}</strong>
                    </div>
                    <div>
                      <span className="text-foreground/55 block">Total Due</span>
                      <strong className="text-[#061B68]">{inr(qCalc.remainingDue)}</strong>
                    </div>
                  </div>

                  <Select
                    label="What happened on this date?"
                    variant="bordered"
                    selectedKeys={[quickMode]}
                    onSelectionChange={(keys) => {
                      const next = Array.from(keys)[0] as typeof quickMode | undefined;
                      if (next) setQuickMode(next);
                    }}
                    disallowEmptySelection
                  >
                    <SelectItem key="interest">Person gave Interest Amount (with Date)</SelectItem>
                    <SelectItem key="principal_and_interest">
                      Person returned Principal + Interest taken for that Principal
                    </SelectItem>
                    <SelectItem key="principal_add">Person took Extra Principal Amount</SelectItem>
                  </Select>

                  <Input
                    label="Date"
                    type="date"
                    variant="bordered"
                    value={quickDate}
                    onValueChange={setQuickDate}
                  />

                  {quickMode !== "interest" && (
                    <Input
                      label={
                        quickMode === "principal_and_interest"
                          ? "Principal Amount Returned (₹)"
                          : "Extra Principal Amount Given (₹)"
                      }
                      variant="bordered"
                      inputMode="decimal"
                      value={quickPrincipalAmt}
                      onValueChange={(v) => setQuickPrincipalAmt(v.replace(/[^\d.]/g, ""))}
                    />
                  )}

                  {quickMode !== "principal_add" && (
                    <Input
                      label={
                        quickMode === "principal_and_interest"
                          ? "Interest Amount Taken for this Principal (₹)"
                          : "Interest Amount Given (₹)"
                      }
                      variant="bordered"
                      inputMode="decimal"
                      value={quickInterestAmt}
                      onValueChange={(v) => setQuickInterestAmt(v.replace(/[^\d.]/g, ""))}
                    />
                  )}

                  <Textarea
                    label="Note (saved in Interest Given log)"
                    placeholder="e.g. Paid 2 months interest via UPI / Returned ₹10,000 principal + ₹1,200 interest"
                    variant="bordered"
                    value={quickNote}
                    onValueChange={setQuickNote}
                    minRows={2}
                  />

                  {quickError && <p className="text-sm text-danger">{quickError}</p>}
                </ModalBody>
                <ModalFooter>
                  <Button variant="bordered" radius="sm" onPress={onClose}>
                    Cancel
                  </Button>
                  <Button
                    color="primary"
                    radius="sm"
                    className="font-bold text-[#061B68]"
                    onPress={() => saveQuickRecord(onClose)}
                  >
                    Save with Date
                  </Button>
                </ModalFooter>
              </>
            );
          }}
        </ModalContent>
      </Modal>

      {/* ---- Add Interest Modal ---- */}
      <Modal isOpen={addOpen} onOpenChange={onAddOpenChange} size="lg" scrollBehavior="inside">
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader style={{ fontFamily: "var(--font-display)" }}>Add Person Given Interest</ModalHeader>
              <ModalBody className="space-y-3">
                <div className="grid sm:grid-cols-2 gap-3">
                  <Input
                    label="Person Name"
                    placeholder="e.g. Ramesh Kumar"
                    variant="bordered"
                    value={personName}
                    onValueChange={setPersonName}
                  />
                  <Input
                    label="Phone (optional)"
                    placeholder="e.g. 9848012345"
                    variant="bordered"
                    value={phone}
                    onValueChange={setPhone}
                  />
                </div>
                <div className="grid sm:grid-cols-3 gap-3">
                  <Select
                    label="Direction"
                    variant="bordered"
                    selectedKeys={[direction]}
                    onSelectionChange={(keys) => {
                      const next = Array.from(keys)[0] as InterestDirection | undefined;
                      if (next) setDirection(next);
                    }}
                    disallowEmptySelection
                  >
                    <SelectItem key="given">Given (You Lent)</SelectItem>
                    <SelectItem key="taken">Taken (You Borrowed)</SelectItem>
                  </Select>
                  <Input
                    label="Principal Amount (₹)"
                    variant="bordered"
                    inputMode="decimal"
                    value={principal}
                    onValueChange={(v) => setPrincipal(v.replace(/[^\d.]/g, ""))}
                  />
                  <Input
                    label="Date Given"
                    type="date"
                    variant="bordered"
                    value={dateGiven}
                    onValueChange={setDateGiven}
                  />
                </div>
                <div className="grid sm:grid-cols-3 gap-3">
                  <Input
                    label="Interest Rate"
                    variant="bordered"
                    inputMode="decimal"
                    value={rate}
                    onValueChange={(v) => setRate(v.replace(/[^\d.]/g, ""))}
                  />
                  <Select
                    label="Rate Unit"
                    variant="bordered"
                    selectedKeys={[rateUnit]}
                    onSelectionChange={(keys) => {
                      const next = Array.from(keys)[0] as InterestRateUnit | undefined;
                      if (next) setRateUnit(next);
                    }}
                    disallowEmptySelection
                  >
                    <SelectItem key="monthly_per_100">₹ per ₹100 / month</SelectItem>
                    <SelectItem key="yearly_percent">% per annum (yearly)</SelectItem>
                  </Select>
                  <Select
                    label="Calculation"
                    variant="bordered"
                    selectedKeys={[calcType]}
                    onSelectionChange={(keys) => {
                      const next = Array.from(keys)[0] as InterestCalcType | undefined;
                      if (next) setCalcType(next);
                    }}
                    disallowEmptySelection
                  >
                    <SelectItem key="simple">Simple Interest</SelectItem>
                    <SelectItem key="compound_yearly">Compound Yearly</SelectItem>
                    <SelectItem key="compound_monthly">Compound Monthly</SelectItem>
                  </Select>
                </div>

                {/* Live Preview */}
                <div className="rounded-lg bg-content2 p-3 border border-[#EB9323]/40 flex items-center justify-between flex-wrap gap-2 text-xs font-mono">
                  <span>
                    Duration to Today: <strong className="text-[#061B68]">{addPreview.durationLabel}</strong>
                  </span>
                  <span>
                    Auto Interest: <strong className="text-[#C96F12]">{inr(addPreview.autoInterest)}</strong>
                  </span>
                  <span>
                    Total Payable: <strong className="text-[#061B68]">{inr(addPreview.totalPayable)}</strong>
                  </span>
                </div>

                <Textarea
                  label="Notes in Interest Given"
                  placeholder="Agreement terms, reminders, or details..."
                  variant="bordered"
                  value={notes}
                  onValueChange={setNotes}
                  minRows={2}
                />
                {formError && <p className="text-sm text-danger">{formError}</p>}
              </ModalBody>
              <ModalFooter>
                <Button variant="bordered" radius="sm" onPress={onClose}>
                  Cancel
                </Button>
                <Button color="primary" radius="sm" className="font-bold text-[#061B68]" onPress={() => handleAdd(onClose)}>
                  Save Interest Entry
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>

      {/* ---- Edit Interest, Segmented Breakdown, Override Total Interest & Notes / Payment Log Modal ---- */}
      <Modal isOpen={editOpen} onOpenChange={onEditOpenChange} size="2xl" scrollBehavior="inside">
        <ModalContent>
          {(onClose) => {
            if (!activeEntry) return null;
            return (
              <>
                <ModalHeader style={{ fontFamily: "var(--font-display)" }}>
                  Edit Interest &amp; Notes &mdash; {activeEntry.personName}
                </ModalHeader>
                <ModalBody className="space-y-5">
                  <div className="grid sm:grid-cols-3 gap-3">
                    <Input label="Person Name" variant="bordered" value={editName} onValueChange={setEditName} />
                    <Input label="Phone" variant="bordered" value={editPhone} onValueChange={setEditPhone} />
                    <Select
                      label="Status"
                      variant="bordered"
                      selectedKeys={[editStatus]}
                      onSelectionChange={(keys) => {
                        const next = Array.from(keys)[0] as InterestStatus | undefined;
                        if (next) setEditStatus(next);
                      }}
                      disallowEmptySelection
                    >
                      <SelectItem key="active">Active</SelectItem>
                      <SelectItem key="settled">Settled</SelectItem>
                    </Select>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3">
                    <Input
                      label="Original Principal (₹)"
                      variant="bordered"
                      inputMode="decimal"
                      value={editPrincipal}
                      onValueChange={(v) => setEditPrincipal(v.replace(/[^\d.]/g, ""))}
                    />
                    <Input
                      label="Date Given"
                      type="date"
                      variant="bordered"
                      value={editDateGiven}
                      onValueChange={setEditDateGiven}
                    />
                    <Input
                      label="End / Settled Date (blank = today)"
                      type="date"
                      variant="bordered"
                      value={editAsOfDate}
                      onValueChange={setEditAsOfDate}
                    />
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3">
                    <Input
                      label="Rate"
                      variant="bordered"
                      inputMode="decimal"
                      value={editRate}
                      onValueChange={(v) => setEditRate(v.replace(/[^\d.]/g, ""))}
                    />
                    <Select
                      label="Rate Unit"
                      variant="bordered"
                      selectedKeys={[editRateUnit]}
                      onSelectionChange={(keys) => {
                        const next = Array.from(keys)[0] as InterestRateUnit | undefined;
                        if (next) setEditRateUnit(next);
                      }}
                      disallowEmptySelection
                    >
                      <SelectItem key="monthly_per_100">₹ per ₹100 / month</SelectItem>
                      <SelectItem key="yearly_percent">% per annum (yearly)</SelectItem>
                    </Select>
                    <Select
                      label="Calculation"
                      variant="bordered"
                      selectedKeys={[editCalcType]}
                      onSelectionChange={(keys) => {
                        const next = Array.from(keys)[0] as InterestCalcType | undefined;
                        if (next) setEditCalcType(next);
                      }}
                      disallowEmptySelection
                    >
                      <SelectItem key="simple">Simple Interest</SelectItem>
                      <SelectItem key="compound_yearly">Compound Yearly</SelectItem>
                      <SelectItem key="compound_monthly">Compound Monthly</SelectItem>
                    </Select>
                  </div>

                  {/* Auto-Generated & Editable Total Interest Box (including Principal Segments) */}
                  <div className="rounded-lg bg-[#EB9323]/10 border border-[#EB9323]/40 p-4 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2 text-xs font-mono">
                      <span>
                        Elapsed ({formatDisplayDate(editDateGiven)} &rarr; {editAsOfDate ? formatDisplayDate(editAsOfDate) : "Present"}):{" "}
                        <strong className="text-[#061B68]">{editDraftAuto.durationLabel}</strong> ({editDraftAuto.totalDays} days)
                      </span>
                      <span>
                        Auto Interest: <strong className="text-[#C96F12]">{inr(editDraftAuto.autoInterest)}</strong>
                      </span>
                    </div>

                    {editDraftAuto.segments.length > 1 && (
                      <div className="bg-white/75 rounded-md p-2.5 space-y-1 text-[11px] font-mono">
                        <p className="font-bold text-[#061B68]">Date-by-Date Principal Segments:</p>
                        {editDraftAuto.segments.map((seg, idx) => (
                          <div key={idx} className="flex items-center justify-between gap-2">
                            <span>
                              {formatDisplayDate(seg.fromDate)} &rarr; {formatDisplayDate(seg.toDate)} ({seg.durationLabel}) on{" "}
                              <strong>{inr(seg.principalActive)}</strong>
                            </span>
                            <span className="font-bold text-[#C96F12]">{inr(seg.interest)}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-end gap-3">
                      <Input
                        label="Editable Total Interest (₹)"
                        description="Auto-generated by default. Edit directly if you agreed on a custom interest total."
                        variant="bordered"
                        inputMode="decimal"
                        value={editInterestInput}
                        onValueChange={(v) => setEditInterestInput(v.replace(/[^\d.]/g, ""))}
                        className="flex-1 min-w-[220px]"
                      />
                      <Button
                        size="sm"
                        variant="flat"
                        color="secondary"
                        startContent={<RotateCcw size={14} />}
                        onPress={resetToAutoInterest}
                      >
                        Use Auto ({inr(editDraftAuto.autoInterest)})
                      </Button>
                    </div>
                  </div>

                  {/* Editable Notes in Interest Given */}
                  <Textarea
                    label="Notes in Interest Given (Editable)"
                    placeholder="Write or update notes for this person's interest..."
                    variant="bordered"
                    value={editNotes}
                    onValueChange={setEditNotes}
                    minRows={2}
                  />

                  {/* Dated Interest Payments, Principal Returns & Notes Log */}
                  <div className="border-t border-divider pt-4 space-y-3">
                    <h3 className="text-sm font-bold text-[#061B68]" style={{ fontFamily: "var(--font-display)" }}>
                      Interest Paid / Principal Returned / Dated Notes Log
                    </h3>
                    <div className="grid sm:grid-cols-4 gap-2 items-end bg-content2 p-3 rounded-lg">
                      <Input label="Date" type="date" size="sm" variant="bordered" value={payDate} onValueChange={setPayDate} />
                      <Input
                        label="Amount (₹)"
                        size="sm"
                        variant="bordered"
                        inputMode="decimal"
                        placeholder="0 for note only"
                        value={payAmount}
                        onValueChange={(v) => setPayAmount(v.replace(/[^\d.]/g, ""))}
                      />
                      <Select
                        label="Type"
                        size="sm"
                        variant="bordered"
                        selectedKeys={[payKind]}
                        onSelectionChange={(keys) => {
                          const next = Array.from(keys)[0] as InterestPayment["kind"] | undefined;
                          if (next) setPayKind(next);
                        }}
                        disallowEmptySelection
                      >
                        <SelectItem key="interest">Interest Paid</SelectItem>
                        <SelectItem key="principal">Principal Returned</SelectItem>
                        <SelectItem key="principal_add">Extra Principal Given</SelectItem>
                        <SelectItem key="settlement">Settlement</SelectItem>
                      </Select>
                      <Input
                        label="Note"
                        size="sm"
                        variant="bordered"
                        placeholder="e.g. Paid on date via UPI"
                        value={payNote}
                        onValueChange={setPayNote}
                      />
                      <div className="sm:col-span-4 flex justify-end gap-2">
                        {editingPaymentId && (
                          <Button
                            size="sm"
                            variant="light"
                            onPress={() => {
                              setEditingPaymentId(null);
                              setPayAmount("");
                              setPayNote("");
                            }}
                          >
                            Cancel edit
                          </Button>
                        )}
                        <Button size="sm" color="secondary" onPress={savePaymentOrNote}>
                          {editingPaymentId ? "Update Entry" : "+ Add Payment / Note"}
                        </Button>
                      </div>
                    </div>

                    {(activeEntry.payments || []).length === 0 ? (
                      <p className="text-xs text-foreground/55 italic">No payments or dated notes logged yet.</p>
                    ) : (
                      <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                        {[...(activeEntry.payments || [])]
                          .sort((a, b) => b.date.localeCompare(a.date))
                          .map((p) => (
                            <div
                              key={p.id}
                              className="flex items-center justify-between gap-2 bg-content2/70 rounded-md px-3 py-2 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 font-mono flex-wrap">
                                  <span className="font-semibold text-[#061B68]">{formatDisplayDate(p.date)}</span>
                                  <Chip size="sm" variant="flat" color={KIND_COLORS[p.kind] || "success"}>
                                    {KIND_LABELS[p.kind] || p.kind}
                                  </Chip>
                                  {p.amount > 0 && <strong className="text-[#061B68]">{inr(p.amount)}</strong>}
                                </div>
                                {p.note && <p className="text-foreground/75 mt-0.5">{p.note}</p>}
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <Button size="sm" isIconOnly variant="light" color="secondary" onPress={() => startEditPayment(p)}>
                                  <Pencil size={13} />
                                </Button>
                                <Button size="sm" isIconOnly variant="light" color="danger" onPress={() => deletePayment(p.id)}>
                                  <Trash2 size={13} />
                                </Button>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>

                  {editError && <p className="text-sm text-danger">{editError}</p>}
                </ModalBody>
                <ModalFooter>
                  <Button variant="bordered" radius="sm" onPress={onClose}>
                    Cancel
                  </Button>
                  <Button color="primary" radius="sm" className="font-bold text-[#061B68]" onPress={() => saveEdit(onClose)}>
                    Save Changes
                  </Button>
                </ModalFooter>
              </>
            );
          }}
        </ModalContent>
      </Modal>

      {/* ---- Delete Modal ---- */}
      <Modal isOpen={deleteOpen} onOpenChange={onDeleteOpenChange} size="md">
        <ModalContent>
          {(onClose) => {
            if (!deleteTarget) return null;
            return (
              <>
                <ModalHeader style={{ fontFamily: "var(--font-display)" }}>Delete Interest Entry</ModalHeader>
                <ModalBody>
                  <p className="text-sm text-foreground/80">
                    Delete interest ledger for <span className="font-semibold">{deleteTarget.personName}</span> (
                    {inr(deleteTarget.principal)})? This cannot be undone.
                  </p>
                </ModalBody>
                <ModalFooter>
                  <Button variant="bordered" radius="sm" onPress={onClose}>
                    Cancel
                  </Button>
                  <Button color="danger" radius="sm" className="font-semibold" onPress={() => confirmDelete(onClose)}>
                    Delete
                  </Button>
                </ModalFooter>
              </>
            );
          }}
        </ModalContent>
      </Modal>
    </div>
  );
}
