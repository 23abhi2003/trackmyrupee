"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  CheckCircle2,
  HandCoins,
  IndianRupee,
  LayoutGrid,
  List as ListIcon,
  MessageCircle,
  Pencil,
  Phone,
  PlusCircle,
  Search,
  StickyNote,
  Trash2,
} from "lucide-react";
import Pagination from "@/components/Pagination";
import { useStore } from "@/lib/StoreContext";
import { formatDisplayDate, inr, parseAmt, todayLocalISO, uid } from "@/lib/format";
import { MIN_PAGE_SIZE, clampPage, paginate } from "@/lib/pagination";
import type { LendEntry, LendPayment } from "@/lib/types";

type DirectionFilter = "all" | LendEntry["direction"];
type StatusFilter = "all" | LendEntry["status"];

function lendSummary(entry: LendEntry) {
  const payments = entry.payments || [];
  const extraGiven = payments
    .filter((p) => p.kind === "extra_given")
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const repaid = payments
    .filter((p) => p.kind === "repayment")
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const totalAmount = entry.amount + extraGiven;
  const remaining = entry.status === "settled" ? 0 : Math.max(totalAmount - repaid, 0);
  return { totalAmount, extraGiven, repaid, remaining };
}

export default function LendClient() {
  const searchParams = useSearchParams();
  const { store, addLend, updateLend, deleteLend } = useStore();
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  // ---- Quick Add form ----
  const [personName, setPersonName] = useState("");
  const [phone, setPhone] = useState("");
  const [direction, setDirection] = useState<LendEntry["direction"]>("lent");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayLocalISO());
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  // ---- Filters & view ----
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [directionFilter, setDirectionFilter] = useState<DirectionFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(MIN_PAGE_SIZE);

  // ---- Quick Repayment / Top-up Modal ----
  const [payTargetId, setPayTargetId] = useState<string | null>(null);
  const payTarget = useMemo(
    () => store.lends.find((l) => l.id === payTargetId) || null,
    [store.lends, payTargetId]
  );
  const [payKind, setPayKind] = useState<LendPayment["kind"]>("repayment");
  const [payDate, setPayDate] = useState(todayLocalISO());
  const [payAmount, setPayAmount] = useState("");
  const [payNote, setPayNote] = useState("");
  const [payError, setPayError] = useState("");
  const { isOpen: payOpen, onOpen: openPay, onOpenChange: onPayOpenChange } = useDisclosure();

  // ---- Edit Modal ----
  const [editId, setEditId] = useState<string | null>(null);
  const editTarget = useMemo(
    () => store.lends.find((l) => l.id === editId) || null,
    [store.lends, editId]
  );
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editDirection, setEditDirection] = useState<LendEntry["direction"]>("lent");
  const [editAmount, setEditAmount] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editDueDate, setEditDueDate] = useState("");
  const [editStatus, setEditStatus] = useState<LendEntry["status"]>("pending");
  const [editNotes, setEditNotes] = useState("");
  const [editError, setEditError] = useState("");
  const { isOpen: editOpen, onOpen: openEdit, onOpenChange: onEditOpenChange } = useDisclosure();

  // ---- Delete Modal ----
  const [deleteTarget, setDeleteTarget] = useState<LendEntry | null>(null);
  const { isOpen: deleteOpen, onOpen: openDelete, onOpenChange: onDeleteOpenChange } = useDisclosure();

  useEffect(() => {
    if (searchParams.get("add") === "1") {
      nameInputRef.current?.focus();
    }
    const q = searchParams.get("search");
    if (q !== null) setSearch(q);
  }, [searchParams]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(t);
  }, [notice]);

  function handleAdd(): void {
    setFormError("");
    if (!personName.trim()) {
      setFormError("Enter the person's name.");
      return;
    }
    const amt = parseAmt(amount);
    if (amt <= 0) {
      setFormError("Enter a valid amount greater than 0.");
      return;
    }
    addLend({
      personName: personName.trim(),
      phone: phone.trim() || undefined,
      direction,
      amount: amt,
      date: date || todayLocalISO(),
      dueDate: dueDate || undefined,
      notes: notes.trim(),
      payments: [],
      status: "pending",
    });
    setNotice(
      direction === "lent"
        ? `Noted: ${personName.trim()} borrowed ${inr(amt)} from you.`
        : `Noted: You borrowed ${inr(amt)} from ${personName.trim()}.`
    );
    setPersonName("");
    setPhone("");
    setAmount("");
    setDate(todayLocalISO());
    setDueDate("");
    setNotes("");
  }

  function startQuickPay(entry: LendEntry): void {
    setPayTargetId(entry.id);
    setPayKind("repayment");
    setPayDate(todayLocalISO());
    setPayAmount("");
    setPayNote("");
    setPayError("");
    openPay();
  }

  function saveQuickPay(close: () => void): void {
    if (!payTarget) return;
    const amt = parseAmt(payAmount);
    if (amt <= 0) {
      setPayError("Enter a valid amount greater than 0.");
      return;
    }
    const created: LendPayment = {
      id: uid("lp"),
      date: payDate || todayLocalISO(),
      amount: amt,
      kind: payKind,
      note:
        payNote.trim() ||
        (payKind === "repayment"
          ? `Returned ${inr(amt)} on ${formatDisplayDate(payDate)}`
          : `Borrowed extra ${inr(amt)} on ${formatDisplayDate(payDate)}`),
    };
    const nextPayments = [created, ...(payTarget.payments || [])];
    const nextCalc = lendSummary({ ...payTarget, payments: nextPayments });
    updateLend(payTarget.id, {
      payments: nextPayments,
      status: nextCalc.remaining === 0 ? "settled" : "pending",
    });
    setNotice(`Logged ${payKind === "repayment" ? "repayment" : "extra amount"} (${inr(amt)}) for ${payTarget.personName}.`);
    close();
  }

  function startEdit(entry: LendEntry): void {
    setEditId(entry.id);
    setEditName(entry.personName);
    setEditPhone(entry.phone || "");
    setEditDirection(entry.direction);
    setEditAmount(String(entry.amount));
    setEditDate(entry.date);
    setEditDueDate(entry.dueDate || "");
    setEditStatus(entry.status);
    setEditNotes(entry.notes || "");
    setEditError("");
    openEdit();
  }

  function saveEdit(close: () => void): void {
    if (!editTarget) return;
    if (!editName.trim()) {
      setEditError("Enter the person's name.");
      return;
    }
    const amt = parseAmt(editAmount);
    if (amt <= 0) {
      setEditError("Enter a valid amount greater than 0.");
      return;
    }
    updateLend(editTarget.id, {
      personName: editName.trim(),
      phone: editPhone.trim() || undefined,
      direction: editDirection,
      amount: amt,
      date: editDate || todayLocalISO(),
      dueDate: editDueDate || undefined,
      status: editStatus,
      notes: editNotes.trim(),
    });
    setNotice(`Updated record for "${editName.trim()}".`);
    close();
  }

  function deletePaymentLog(entry: LendEntry, paymentId: string): void {
    updateLend(entry.id, {
      payments: (entry.payments || []).filter((p) => p.id !== paymentId),
    });
  }

  function toggleSettled(entry: LendEntry): void {
    const next: LendEntry["status"] = entry.status === "settled" ? "pending" : "settled";
    updateLend(entry.id, { status: next });
    setNotice(next === "settled" ? `Marked "${entry.personName}" as Settled.` : `Reopened "${entry.personName}".`);
  }

  function confirmDelete(close: () => void): void {
    if (!deleteTarget) return;
    deleteLend(deleteTarget.id);
    setNotice(`Deleted lend/borrow record for "${deleteTarget.personName}".`);
    setDeleteTarget(null);
    close();
  }

  const enriched = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.lends
      .map((entry) => ({ entry, calc: lendSummary(entry) }))
      .filter(({ entry }) => {
        if (!q) return true;
        const payNotes = (entry.payments || []).map((p) => `${p.date} ${p.note}`).join(" ");
        return [entry.personName, entry.phone, entry.notes, entry.date, payNotes]
          .filter(Boolean)
          .some((f) => f!.toLowerCase().includes(q));
      })
      .filter(({ entry }) => directionFilter === "all" || entry.direction === directionFilter)
      .filter(({ entry }) => statusFilter === "all" || entry.status === statusFilter)
      .sort((a, b) => {
        if (a.entry.status !== b.entry.status) return a.entry.status === "pending" ? -1 : 1;
        return (b.entry.date || "").localeCompare(a.entry.date || "");
      });
  }, [store.lends, search, directionFilter, statusFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, directionFilter, statusFilter]);

  const currentPage = clampPage(page, enriched.length, pageSize);
  const paged = useMemo(() => paginate(enriched, currentPage, pageSize), [enriched, currentPage, pageSize]);

  const totals = useMemo(() => {
    return enriched.reduce(
      (acc, { entry, calc }) => {
        if (entry.direction === "lent") acc.lentRemaining += calc.remaining;
        else acc.borrowedRemaining += calc.remaining;
        acc.repaid += calc.repaid;
        return acc;
      },
      { lentRemaining: 0, borrowedRemaining: 0, repaid: 0 }
    );
  }, [enriched]);

  const filtersActive = !!search || directionFilter !== "all" || statusFilter !== "all";

  return (
    <div className="space-y-6">
      {notice && (
        <div className="bg-success/15 border border-success/40 text-[#FAF7EF] rounded-lg px-4 py-2.5 text-sm font-medium no-print">
          {notice}
        </div>
      )}

      {/* ---- Add Lend / Borrow Entry Form ---- */}
      <div className="bg-content1 rounded-lg p-5 shadow-lg space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <HandCoins size={19} className="text-[#EB9323]" />
            <h2 className="text-base font-semibold text-foreground" style={{ fontFamily: "var(--font-display)" }}>
              Note Borrow / Lend Amount
            </h2>
          </div>
          <span className="text-xs text-foreground/55 font-mono">
            Track money someone borrowed from you (or you borrowed)
          </span>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <Input
            ref={nameInputRef}
            label="Person Name"
            placeholder="e.g. Karthik, Raju"
            variant="bordered"
            value={personName}
            onValueChange={setPersonName}
            className="min-w-[180px] flex-1"
          />
          <Select
            label="Type"
            variant="bordered"
            selectedKeys={[direction]}
            onSelectionChange={(keys) => {
              const next = Array.from(keys)[0] as LendEntry["direction"] | undefined;
              if (next) setDirection(next);
            }}
            disallowEmptySelection
            className="w-52"
          >
            <SelectItem key="lent">Someone Borrowed (I Lent)</SelectItem>
            <SelectItem key="borrowed">I Borrowed (To Repay)</SelectItem>
          </Select>
          <Input
            label="Amount (₹)"
            variant="bordered"
            inputMode="decimal"
            value={amount}
            onValueChange={(v) => setAmount(v.replace(/[^\d.]/g, ""))}
            className="w-36"
          />
          <Input label="Date Taken" type="date" variant="bordered" value={date} onValueChange={setDate} className="w-40" />
          <Input label="Return Date (opt)" type="date" variant="bordered" value={dueDate} onValueChange={setDueDate} className="w-40" />
          <Input label="Phone (opt)" variant="bordered" value={phone} onValueChange={setPhone} className="w-36" />
          <Input
            label="Note"
            placeholder="Reason or promise..."
            variant="bordered"
            value={notes}
            onValueChange={setNotes}
            className="min-w-[200px] flex-1"
          />
          <Button
            color="primary"
            radius="sm"
            onPress={handleAdd}
            className="font-bold text-[#061B68]"
            startContent={<PlusCircle size={17} />}
          >
            Save Note
          </Button>
        </div>
        {formError && <p className="text-sm text-danger">{formError}</p>}
      </div>

      {/* ---- Filters ---- */}
      <div className="bg-content1 rounded-lg p-4 flex flex-wrap items-end gap-3 shadow-md">
        <Input
          label="Search person or note"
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
          label="Type"
          variant="bordered"
          selectedKeys={[directionFilter]}
          onSelectionChange={(keys) => {
            const next = Array.from(keys)[0] as DirectionFilter | undefined;
            if (next) setDirectionFilter(next);
          }}
          disallowEmptySelection
          className="w-44"
        >
          <SelectItem key="all">All</SelectItem>
          <SelectItem key="lent">Lent (To Receive)</SelectItem>
          <SelectItem key="borrowed">Borrowed (To Pay)</SelectItem>
        </Select>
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
          <SelectItem key="pending">Pending</SelectItem>
          <SelectItem key="settled">Settled</SelectItem>
        </Select>
        {filtersActive && (
          <Button
            size="sm"
            variant="light"
            onPress={() => {
              setSearch("");
              setDirectionFilter("all");
              setStatusFilter("all");
            }}
          >
            Clear filters
          </Button>
        )}
      </div>

      {/* ---- Count + View Toggle ---- */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-[#FAF7EF]/85 font-mono">
          {enriched.length} {enriched.length === 1 ? "person" : "people"} &middot; Pending to receive: {inr(totals.lentRemaining)}
        </p>
        <div className="flex items-center gap-1 bg-content1 rounded-md p-1 shadow">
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

      {/* ---- Grid / List ---- */}
      {enriched.length === 0 ? (
        <div className="bg-content1 rounded-lg py-16 text-center text-sm text-foreground/55 shadow-lg">
          No lend or borrow notes match these filters.
        </div>
      ) : view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {paged.map(({ entry, calc }) => {
            const cleanPhone = (entry.phone || "").replace(/\D/g, "");
            return (
              <Card key={entry.id} className="bg-content1 border border-[#EB9323]/30 shadow-lg">
                <CardBody className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-lg font-bold text-[#061B68] truncate" style={{ fontFamily: "var(--font-display)" }}>
                        {entry.personName}
                      </p>
                      <p className="text-xs text-foreground/60 font-mono flex items-center gap-1">
                        <Calendar size={12} className="text-[#EB9323]" />
                        {formatDisplayDate(entry.date)}
                        {entry.dueDate ? ` · Due ${formatDisplayDate(entry.dueDate)}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <Chip size="sm" variant="flat" color={entry.direction === "lent" ? "secondary" : "warning"}>
                        {entry.direction === "lent" ? "Lent" : "Borrowed"}
                      </Chip>
                      <Chip
                        size="sm"
                        variant="flat"
                        color={entry.status === "settled" ? "success" : "primary"}
                        className={entry.status === "pending" ? "text-[#061B68] font-semibold" : ""}
                      >
                        {entry.status === "settled" ? "Settled" : "Pending"}
                      </Chip>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                    <div className="bg-content2 rounded-md p-2.5">
                      <p className="text-[10px] uppercase text-foreground/55">Total</p>
                      <p className="font-bold text-[#061B68] text-sm">{inr(calc.totalAmount)}</p>
                    </div>
                    <div className="bg-content2 rounded-md p-2.5">
                      <p className="text-[10px] uppercase text-foreground/55">Returned</p>
                      <p className="font-bold text-success text-sm">{inr(calc.repaid)}</p>
                    </div>
                    <div className="bg-[#EB9323]/14 border border-[#EB9323]/30 rounded-md p-2.5">
                      <p className="text-[10px] uppercase text-[#C96F12]">Balance</p>
                      <p className="font-bold text-[#C96F12] text-sm">{inr(calc.remaining)}</p>
                    </div>
                  </div>

                  <div className="rounded-md bg-content2/80 px-3 py-2 text-xs space-y-1">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-foreground/55 flex items-center gap-1">
                      <StickyNote size={12} className="text-[#EB9323]" /> Notes
                    </span>
                    <p className="text-foreground/80 italic line-clamp-2">
                      {entry.notes || "No note added."}
                    </p>
                    {(entry.payments || []).length > 0 && (
                      <div className="pt-1 border-t border-divider/40 space-y-0.5 font-mono text-[11px]">
                        {(entry.payments || []).slice(0, 2).map((p) => (
                          <div key={p.id} className="flex items-center justify-between gap-2">
                            <span className="truncate text-foreground/70">
                              {formatDisplayDate(p.date)} · {p.kind === "repayment" ? "Returned" : "Extra"}
                            </span>
                            <span className={p.kind === "repayment" ? "text-success font-bold" : "text-[#C96F12] font-bold"}>
                              {inr(p.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-divider/60 flex-wrap">
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        color="primary"
                        variant="flat"
                        radius="sm"
                        startContent={<IndianRupee size={13} />}
                        onPress={() => startQuickPay(entry)}
                        className="font-bold text-[#061B68]"
                      >
                        Repay / Add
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
                            className="w-7 h-7 min-w-7"
                          >
                            <MessageCircle size={13} />
                          </Button>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <Button size="sm" isIconOnly variant="flat" color="secondary" radius="sm" onPress={() => startEdit(entry)}>
                        <Pencil size={14} />
                      </Button>
                      <Button
                        size="sm"
                        isIconOnly
                        variant="flat"
                        color={entry.status === "settled" ? "warning" : "success"}
                        radius="sm"
                        title={entry.status === "settled" ? "Reopen" : "Mark Settled"}
                        onPress={() => toggleSettled(entry)}
                      >
                        <CheckCircle2 size={14} />
                      </Button>
                      <Button
                        size="sm"
                        isIconOnly
                        variant="flat"
                        color="danger"
                        radius="sm"
                        onPress={() => {
                          setDeleteTarget(entry);
                          openDelete();
                        }}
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
          <Table removeWrapper aria-label="Lend and borrow list" className="min-w-[760px]">
            <TableHeader>
              <TableColumn>DATE</TableColumn>
              <TableColumn>PERSON</TableColumn>
              <TableColumn>TYPE</TableColumn>
              <TableColumn>TOTAL</TableColumn>
              <TableColumn>REPAID</TableColumn>
              <TableColumn>BALANCE</TableColumn>
              <TableColumn>STATUS</TableColumn>
              <TableColumn>ACTIONS</TableColumn>
            </TableHeader>
            <TableBody>
              {paged.map(({ entry, calc }) => (
                <TableRow key={entry.id}>
                  <TableCell className="font-mono text-xs whitespace-nowrap">{formatDisplayDate(entry.date)}</TableCell>
                  <TableCell>
                    <p className="font-bold text-[#061B68]">{entry.personName}</p>
                    {entry.notes && <p className="text-xs text-foreground/55 truncate max-w-xs">{entry.notes}</p>}
                  </TableCell>
                  <TableCell>
                    <Chip size="sm" variant="flat" color={entry.direction === "lent" ? "secondary" : "warning"}>
                      {entry.direction === "lent" ? "Lent" : "Borrowed"}
                    </Chip>
                  </TableCell>
                  <TableCell className="font-mono font-semibold">{inr(calc.totalAmount)}</TableCell>
                  <TableCell className="font-mono text-success">{inr(calc.repaid)}</TableCell>
                  <TableCell className="font-mono font-bold text-[#C96F12]">{inr(calc.remaining)}</TableCell>
                  <TableCell>
                    <Chip size="sm" variant="flat" color={entry.status === "settled" ? "success" : "primary"}>
                      {entry.status}
                    </Chip>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <Button size="sm" variant="flat" color="primary" radius="sm" className="font-semibold text-[#061B68]" onPress={() => startQuickPay(entry)}>
                        + Repay
                      </Button>
                      <Button size="sm" isIconOnly variant="flat" color="secondary" radius="sm" onPress={() => startEdit(entry)}>
                        <Pencil size={14} />
                      </Button>
                      <Button
                        size="sm"
                        isIconOnly
                        variant="flat"
                        color="danger"
                        radius="sm"
                        onPress={() => {
                          setDeleteTarget(entry);
                          openDelete();
                        }}
                      >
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
        itemLabel="lend/borrow entries"
        onPageChange={setPage}
        onPageSizeChange={(next) => {
          setPageSize(next);
          setPage(1);
        }}
      />

      {/* ---- Summary Card ---- */}
      <div className="bg-content1 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 shadow-lg">
        <div>
          <p className="text-xs uppercase font-mono text-foreground/55">Pending to Receive (Lent)</p>
          <p className="text-xl font-bold text-[#061B68] mt-0.5" style={{ fontFamily: "var(--font-display)" }}>
            {inr(totals.lentRemaining)}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase font-mono text-foreground/55">Pending to Repay (Borrowed)</p>
          <p className="text-xl font-bold text-[#C96F12] mt-0.5" style={{ fontFamily: "var(--font-display)" }}>
            {inr(totals.borrowedRemaining)}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase font-mono text-foreground/55">Total Returned / Repaid</p>
          <p className="text-xl font-bold text-success mt-0.5" style={{ fontFamily: "var(--font-display)" }}>
            {inr(totals.repaid)}
          </p>
        </div>
      </div>

      {/* ---- Quick Repayment / Top-up Modal ---- */}
      <Modal isOpen={payOpen} onOpenChange={onPayOpenChange} size="md">
        <ModalContent>
          {(onClose) => {
            if (!payTarget) return null;
            return (
              <>
                <ModalHeader style={{ fontFamily: "var(--font-display)" }}>
                  Update Amount &mdash; {payTarget.personName}
                </ModalHeader>
                <ModalBody className="space-y-3">
                  <Select
                    label="Action"
                    variant="bordered"
                    selectedKeys={[payKind]}
                    onSelectionChange={(keys) => {
                      const next = Array.from(keys)[0] as LendPayment["kind"] | undefined;
                      if (next) setPayKind(next);
                    }}
                    disallowEmptySelection
                  >
                    <SelectItem key="repayment">Returned / Repaid Amount</SelectItem>
                    <SelectItem key="extra_given">Took Additional Borrow Amount</SelectItem>
                  </Select>
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Date" type="date" variant="bordered" value={payDate} onValueChange={setPayDate} />
                    <Input
                      label="Amount (₹)"
                      variant="bordered"
                      inputMode="decimal"
                      value={payAmount}
                      onValueChange={(v) => setPayAmount(v.replace(/[^\d.]/g, ""))}
                    />
                  </div>
                  <Textarea label="Note" variant="bordered" value={payNote} onValueChange={setPayNote} minRows={2} />
                  {payError && <p className="text-sm text-danger">{payError}</p>}
                </ModalBody>
                <ModalFooter>
                  <Button variant="bordered" radius="sm" onPress={onClose}>
                    Cancel
                  </Button>
                  <Button color="primary" radius="sm" className="font-bold text-[#061B68]" onPress={() => saveQuickPay(onClose)}>
                    Save
                  </Button>
                </ModalFooter>
              </>
            );
          }}
        </ModalContent>
      </Modal>

      {/* ---- Edit Modal (with payment log list) ---- */}
      <Modal isOpen={editOpen} onOpenChange={onEditOpenChange} size="lg" scrollBehavior="inside">
        <ModalContent>
          {(onClose) => {
            if (!editTarget) return null;
            return (
              <>
                <ModalHeader style={{ fontFamily: "var(--font-display)" }}>
                  Edit Lend / Borrow &mdash; {editTarget.personName}
                </ModalHeader>
                <ModalBody className="space-y-3">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <Input label="Person Name" variant="bordered" value={editName} onValueChange={setEditName} />
                    <Input label="Phone" variant="bordered" value={editPhone} onValueChange={setEditPhone} />
                  </div>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <Select
                      label="Type"
                      variant="bordered"
                      selectedKeys={[editDirection]}
                      onSelectionChange={(keys) => {
                        const next = Array.from(keys)[0] as LendEntry["direction"] | undefined;
                        if (next) setEditDirection(next);
                      }}
                      disallowEmptySelection
                    >
                      <SelectItem key="lent">Someone Borrowed (Lent)</SelectItem>
                      <SelectItem key="borrowed">I Borrowed</SelectItem>
                    </Select>
                    <Input
                      label="Initial Amount (₹)"
                      variant="bordered"
                      inputMode="decimal"
                      value={editAmount}
                      onValueChange={(v) => setEditAmount(v.replace(/[^\d.]/g, ""))}
                    />
                    <Select
                      label="Status"
                      variant="bordered"
                      selectedKeys={[editStatus]}
                      onSelectionChange={(keys) => {
                        const next = Array.from(keys)[0] as LendEntry["status"] | undefined;
                        if (next) setEditStatus(next);
                      }}
                      disallowEmptySelection
                    >
                      <SelectItem key="pending">Pending</SelectItem>
                      <SelectItem key="settled">Settled</SelectItem>
                    </Select>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <Input label="Date Taken" type="date" variant="bordered" value={editDate} onValueChange={setEditDate} />
                    <Input label="Return Date (opt)" type="date" variant="bordered" value={editDueDate} onValueChange={setEditDueDate} />
                  </div>
                  <Textarea label="Notes" variant="bordered" value={editNotes} onValueChange={setEditNotes} minRows={2} />

                  {(editTarget.payments || []).length > 0 && (
                    <div className="border-t border-divider pt-3 space-y-1.5">
                      <p className="text-xs font-bold font-mono text-[#061B68]">Repayments &amp; Top-ups</p>
                      {(editTarget.payments || []).map((p) => (
                        <div key={p.id} className="flex items-center justify-between gap-2 bg-content2 px-3 py-1.5 rounded text-xs font-mono">
                          <span className="truncate">
                            {formatDisplayDate(p.date)} &middot; {p.kind === "repayment" ? "Returned" : "Extra"} &middot;{" "}
                            <strong>{inr(p.amount)}</strong> {p.note ? `(${p.note})` : ""}
                          </span>
                          <Button size="sm" isIconOnly variant="light" color="danger" onPress={() => deletePaymentLog(editTarget, p.id)}>
                            <Trash2 size={13} />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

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
                <ModalHeader style={{ fontFamily: "var(--font-display)" }}>Delete Lend / Borrow Entry</ModalHeader>
                <ModalBody>
                  <p className="text-sm text-foreground/80">
                    Delete record for <span className="font-semibold">{deleteTarget.personName}</span> ({inr(deleteTarget.amount)})?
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
