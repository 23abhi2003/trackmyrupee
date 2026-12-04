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
  BellRing,
  CalendarPlus,
  CheckCircle2,
  LayoutGrid,
  List as ListIcon,
  Pencil,
  PlusCircle,
  Search,
  Trash2,
} from "lucide-react";
import Pagination from "@/components/Pagination";
import { useStore } from "@/lib/StoreContext";
import { formatDisplayDate, inr, parseAmt, todayLocalISO } from "@/lib/format";
import { MIN_PAGE_SIZE, clampPage, paginate } from "@/lib/pagination";
import type { ChittReminder } from "@/lib/types";

type StatusFilter = "all" | "pending" | "due_soon" | "paid";

function daysUntil(dateStr: string): number {
  const d = new Date(dateStr + "T00:00:00");
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - now.getTime()) / 86400000);
}

function addOneMonthISO(dateStr: string): string {
  const d = new Date((dateStr || todayLocalISO()) + "T00:00:00");
  d.setMonth(d.getMonth() + 1);
  return d.toLocaleDateString("en-CA");
}

function reminderMeta(c: ChittReminder): {
  label: string;
  color: "danger" | "warning" | "primary" | "secondary" | "success";
  days: number;
} {
  if (c.status === "paid") {
    return { label: "Paid", color: "success", days: Infinity };
  }
  const diff = daysUntil(c.date);
  if (diff < 0) {
    const abs = Math.abs(diff);
    return { label: `Overdue ${abs}d`, color: "danger", days: diff };
  }
  if (diff === 0) {
    return { label: "Due Today", color: "warning", days: 0 };
  }
  if (diff <= 3) {
    return { label: `In ${diff} day${diff === 1 ? "" : "s"}`, color: "primary", days: diff };
  }
  return { label: `In ${diff} days`, color: "secondary", days: diff };
}

export default function ChittsClient() {
  const searchParams = useSearchParams();
  const { store, addChitt, updateChitt, deleteChitt } = useStore();
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  // ---- Add form ----
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayLocalISO());
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  // ---- Filters & view ----
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(MIN_PAGE_SIZE);

  // ---- Edit modal ----
  const [editTarget, setEditTarget] = useState<ChittReminder | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editStatus, setEditStatus] = useState<ChittReminder["status"]>("pending");
  const [editError, setEditError] = useState("");
  const { isOpen: editOpen, onOpen: openEdit, onOpenChange: onEditOpenChange } = useDisclosure();

  // ---- Delete modal ----
  const [deleteTarget, setDeleteTarget] = useState<ChittReminder | null>(null);
  const { isOpen: deleteOpen, onOpen: openDelete, onOpenChange: onDeleteOpenChange } = useDisclosure();

  useEffect(() => {
    if (searchParams.get("add") === "1") {
      titleInputRef.current?.focus();
    }
    const q = searchParams.get("search");
    if (q !== null) setSearch(q);
  }, [searchParams]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  function handleAdd(): void {
    setFormError("");
    const amt = parseAmt(amount);
    if (amt <= 0) {
      setFormError("Enter a valid chitt amount greater than 0.");
      return;
    }
    if (!date) {
      setFormError("Select a reminder date.");
      return;
    }
    const cleanTitle = title.trim() || `Chitt (${formatDisplayDate(date)})`;
    addChitt({
      title: cleanTitle,
      date,
      amount: amt,
      note: note.trim() || undefined,
      status: "pending",
    });
    setNotice(`Added reminder "${cleanTitle}" — ${inr(amt)} on ${formatDisplayDate(date)}.`);
    setTitle("");
    setAmount("");
    setNote("");
    setDate(todayLocalISO());
  }

  function startEdit(item: ChittReminder): void {
    setEditTarget(item);
    setEditTitle(item.title);
    setEditDate(item.date);
    setEditAmount(String(item.amount));
    setEditNote(item.note || "");
    setEditStatus(item.status);
    setEditError("");
    openEdit();
  }

  function saveEdit(close: () => void): void {
    if (!editTarget) return;
    const amt = parseAmt(editAmount);
    if (amt <= 0) {
      setEditError("Enter a valid amount greater than 0.");
      return;
    }
    if (!editDate) {
      setEditError("Choose a reminder date.");
      return;
    }
    updateChitt(editTarget.id, {
      title: editTitle.trim() || `Chitt (${formatDisplayDate(editDate)})`,
      date: editDate,
      amount: amt,
      note: editNote.trim() || undefined,
      status: editStatus,
    });
    setNotice(`Updated chitt reminder.`);
    close();
  }

  function togglePaid(c: ChittReminder): void {
    const next = c.status === "paid" ? "pending" : "paid";
    updateChitt(c.id, { status: next });
    setNotice(next === "paid" ? `Marked "${c.title}" as Paid.` : `Reopened "${c.title}" as Pending.`);
  }

  function advanceNextMonth(c: ChittReminder): void {
    const nextDate = addOneMonthISO(c.date);
    updateChitt(c.id, { date: nextDate, status: "pending" });
    setNotice(`Moved "${c.title}" reminder to ${formatDisplayDate(nextDate)}.`);
  }

  function confirmDelete(close: () => void): void {
    if (!deleteTarget) return;
    deleteChitt(deleteTarget.id);
    setNotice(`Deleted "${deleteTarget.title}".`);
    setDeleteTarget(null);
    close();
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.chitts
      .filter((c) => {
        if (!q) return true;
        return [c.title, c.note, c.date, String(c.amount)]
          .filter(Boolean)
          .some((f) => f!.toLowerCase().includes(q));
      })
      .filter((c) => {
        if (statusFilter === "pending") return c.status === "pending";
        if (statusFilter === "paid") return c.status === "paid";
        if (statusFilter === "due_soon") return c.status === "pending" && daysUntil(c.date) <= 7;
        return true;
      })
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === "pending" ? -1 : 1;
        return (a.date || "").localeCompare(b.date || "");
      });
  }, [store.chitts, search, statusFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  const currentPage = clampPage(page, filtered.length, pageSize);
  const paged = useMemo(() => paginate(filtered, currentPage, pageSize), [filtered, currentPage, pageSize]);

  const summary = useMemo(() => {
    let pendingCount = 0;
    let pendingAmount = 0;
    let paidAmount = 0;
    for (const c of filtered) {
      if (c.status === "pending") {
        pendingCount += 1;
        pendingAmount += c.amount;
      } else {
        paidAmount += c.amount;
      }
    }
    return { pendingCount, pendingAmount, paidAmount };
  }, [filtered]);

  const filtersActive = !!search || statusFilter !== "all";

  return (
    <div className="space-y-6">
      {notice && (
        <div className="bg-success/15 border border-success/40 text-[#FAF7EF] rounded-lg px-4 py-2.5 text-sm font-medium no-print">
          {notice}
        </div>
      )}

      {/* ---- Add Chitt Reminder (Date & Amount) ---- */}
      <div className="bg-content1 rounded-lg p-5 shadow-lg space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-base font-semibold text-foreground" style={{ fontFamily: "var(--font-display)" }}>
            Add Chitt Reminder
          </h2>
          <span className="text-xs text-foreground/55 font-mono">
            Reminders only for Date &amp; Amount
          </span>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <Input
            ref={titleInputRef}
            label="Chitt Name (optional)"
            placeholder="e.g. Monthly Chit, Kiran Group"
            variant="bordered"
            value={title}
            onValueChange={setTitle}
            className="min-w-[200px] flex-1"
          />
          <Input
            label="Reminder Date"
            type="date"
            variant="bordered"
            value={date}
            onValueChange={setDate}
            className="w-44"
          />
          <Input
            label="Amount (₹)"
            variant="bordered"
            inputMode="decimal"
            value={amount}
            onValueChange={(v) => setAmount(v.replace(/[^\d.]/g, ""))}
            className="w-40"
          />
          <Input
            label="Note (optional)"
            placeholder="e.g. Every 10th"
            variant="bordered"
            value={note}
            onValueChange={setNote}
            className="min-w-[160px] flex-1"
          />
          <Button
            color="primary"
            radius="sm"
            onPress={handleAdd}
            className="font-bold text-[#061B68]"
            startContent={<PlusCircle size={17} />}
          >
            Add Reminder
          </Button>
        </div>
        {formError && <p className="text-sm text-danger">{formError}</p>}
      </div>

      {/* ---- Filters ---- */}
      <div className="bg-content1 rounded-lg p-4 flex flex-wrap items-end gap-3 shadow-md">
        <Input
          label="Search reminders"
          placeholder="Name, date, amount, or note..."
          variant="bordered"
          value={search}
          onValueChange={setSearch}
          isClearable
          onClear={() => setSearch("")}
          startContent={<Search size={16} className="text-foreground/50" />}
          className="max-w-xs"
        />
        <Select
          label="Reminder Status"
          variant="bordered"
          selectedKeys={[statusFilter]}
          onSelectionChange={(keys) => {
            const next = Array.from(keys)[0] as StatusFilter | undefined;
            if (next) setStatusFilter(next);
          }}
          disallowEmptySelection
          className="w-48"
        >
          <SelectItem key="all">All reminders</SelectItem>
          <SelectItem key="pending">Pending only</SelectItem>
          <SelectItem key="due_soon">Due / Within 7 days</SelectItem>
          <SelectItem key="paid">Paid</SelectItem>
        </Select>
        {filtersActive && (
          <Button
            size="sm"
            variant="light"
            onPress={() => {
              setSearch("");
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
          {filtered.length} {filtered.length === 1 ? "reminder" : "reminders"} &middot; {summary.pendingCount} pending ({inr(summary.pendingAmount)})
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
      {filtered.length === 0 ? (
        <div className="bg-content1 rounded-lg py-16 text-center text-sm text-foreground/55 shadow-lg">
          No chitt reminders match these filters.
        </div>
      ) : view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {paged.map((c) => {
            const meta = reminderMeta(c);
            return (
              <Card key={c.id} className="bg-content1 border border-[#EB9323]/30 shadow-lg">
                <CardBody className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <BellRing size={18} className="text-[#EB9323] shrink-0" />
                      <p className="font-bold text-[#061B68] truncate" style={{ fontFamily: "var(--font-display)" }}>
                        {c.title}
                      </p>
                    </div>
                    <Chip
                      size="sm"
                      variant="flat"
                      color={meta.color}
                      className={meta.color === "primary" ? "text-[#061B68] font-semibold" : "font-semibold"}
                    >
                      {meta.label}
                    </Chip>
                  </div>

                  <div className="flex items-baseline justify-between gap-2 bg-content2 rounded-md px-3.5 py-2.5">
                    <div>
                      <p className="text-[11px] uppercase font-mono text-foreground/55">Date</p>
                      <p className="text-sm font-bold font-mono text-[#061B68]">{formatDisplayDate(c.date)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] uppercase font-mono text-foreground/55">Amount</p>
                      <p className="text-xl font-bold font-mono text-[#C96F12]">{inr(c.amount)}</p>
                    </div>
                  </div>

                  {c.note && <p className="text-xs text-foreground/70 italic">{c.note}</p>}

                  <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-divider/60 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="flat"
                        color={c.status === "paid" ? "warning" : "success"}
                        radius="sm"
                        startContent={<CheckCircle2 size={14} />}
                        onPress={() => togglePaid(c)}
                      >
                        {c.status === "paid" ? "Reopen" : "Mark Paid"}
                      </Button>
                      <Button
                        size="sm"
                        variant="flat"
                        color="secondary"
                        radius="sm"
                        title="Move reminder to next month"
                        startContent={<CalendarPlus size={14} />}
                        onPress={() => advanceNextMonth(c)}
                      >
                        +1 Mo
                      </Button>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button size="sm" isIconOnly variant="flat" color="secondary" radius="sm" onPress={() => startEdit(c)}>
                        <Pencil size={14} />
                      </Button>
                      <Button
                        size="sm"
                        isIconOnly
                        variant="flat"
                        color="danger"
                        radius="sm"
                        onPress={() => {
                          setDeleteTarget(c);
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
          <Table removeWrapper aria-label="Chitt reminders" className="min-w-[680px]">
            <TableHeader>
              <TableColumn>REMINDER DATE</TableColumn>
              <TableColumn>CHITT NAME</TableColumn>
              <TableColumn>AMOUNT</TableColumn>
              <TableColumn>STATUS</TableColumn>
              <TableColumn>ACTIONS</TableColumn>
            </TableHeader>
            <TableBody>
              {paged.map((c) => {
                const meta = reminderMeta(c);
                return (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono text-xs whitespace-nowrap">{formatDisplayDate(c.date)}</TableCell>
                    <TableCell>
                      <p className="font-semibold text-[#061B68]">{c.title}</p>
                      {c.note && <p className="text-xs text-foreground/55 truncate max-w-xs">{c.note}</p>}
                    </TableCell>
                    <TableCell className="font-bold font-mono text-[#C96F12]">{inr(c.amount)}</TableCell>
                    <TableCell>
                      <Chip size="sm" variant="flat" color={meta.color}>
                        {meta.label}
                      </Chip>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Button size="sm" variant="flat" color={c.status === "paid" ? "warning" : "success"} radius="sm" onPress={() => togglePaid(c)}>
                          {c.status === "paid" ? "Reopen" : "Paid"}
                        </Button>
                        <Button size="sm" variant="flat" color="secondary" radius="sm" onPress={() => advanceNextMonth(c)}>
                          +1 Mo
                        </Button>
                        <Button size="sm" isIconOnly variant="flat" color="secondary" radius="sm" onPress={() => startEdit(c)}>
                          <Pencil size={14} />
                        </Button>
                        <Button
                          size="sm"
                          isIconOnly
                          variant="flat"
                          color="danger"
                          radius="sm"
                          onPress={() => {
                            setDeleteTarget(c);
                            openDelete();
                          }}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <Pagination
        page={currentPage}
        pageSize={pageSize}
        total={filtered.length}
        itemLabel="chitt reminders"
        onPageChange={setPage}
        onPageSizeChange={(next) => {
          setPageSize(next);
          setPage(1);
        }}
      />

      {/* ---- Summary Card ---- */}
      <div className="bg-content1 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 shadow-lg">
        <div>
          <p className="text-xs uppercase font-mono text-foreground/55">Pending Reminders</p>
          <p className="text-xl font-bold text-[#061B68] mt-0.5" style={{ fontFamily: "var(--font-display)" }}>
            {summary.pendingCount}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase font-mono text-foreground/55">Pending Chitt Amount</p>
          <p className="text-xl font-bold text-[#C96F12] mt-0.5" style={{ fontFamily: "var(--font-display)" }}>
            {inr(summary.pendingAmount)}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase font-mono text-foreground/55">Paid Amount</p>
          <p className="text-xl font-bold text-success mt-0.5" style={{ fontFamily: "var(--font-display)" }}>
            {inr(summary.paidAmount)}
          </p>
        </div>
      </div>

      {/* ---- Edit Modal ---- */}
      <Modal isOpen={editOpen} onOpenChange={onEditOpenChange} size="md">
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader style={{ fontFamily: "var(--font-display)" }}>Edit Chitt Reminder</ModalHeader>
              <ModalBody className="space-y-3">
                <Input label="Chitt Name" variant="bordered" value={editTitle} onValueChange={setEditTitle} />
                <div className="grid sm:grid-cols-2 gap-3">
                  <Input label="Reminder Date" type="date" variant="bordered" value={editDate} onValueChange={setEditDate} />
                  <Input
                    label="Amount (₹)"
                    variant="bordered"
                    inputMode="decimal"
                    value={editAmount}
                    onValueChange={(v) => setEditAmount(v.replace(/[^\d.]/g, ""))}
                  />
                </div>
                <Select
                  label="Status"
                  variant="bordered"
                  selectedKeys={[editStatus]}
                  onSelectionChange={(keys) => {
                    const next = Array.from(keys)[0] as ChittReminder["status"] | undefined;
                    if (next) setEditStatus(next);
                  }}
                  disallowEmptySelection
                >
                  <SelectItem key="pending">Pending</SelectItem>
                  <SelectItem key="paid">Paid</SelectItem>
                </Select>
                <Textarea label="Note (optional)" variant="bordered" value={editNote} onValueChange={setEditNote} minRows={2} />
                {editError && <p className="text-sm text-danger">{editError}</p>}
              </ModalBody>
              <ModalFooter>
                <Button variant="bordered" radius="sm" onPress={onClose}>
                  Cancel
                </Button>
                <Button color="primary" radius="sm" className="font-bold text-[#061B68]" onPress={() => saveEdit(onClose)}>
                  Save Reminder
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>

      {/* ---- Delete Modal ---- */}
      <Modal isOpen={deleteOpen} onOpenChange={onDeleteOpenChange} size="md">
        <ModalContent>
          {(onClose) => {
            if (!deleteTarget) return null;
            return (
              <>
                <ModalHeader style={{ fontFamily: "var(--font-display)" }}>Delete Chitt Reminder</ModalHeader>
                <ModalBody>
                  <p className="text-sm text-foreground/80">
                    Delete reminder <span className="font-semibold">{deleteTarget.title}</span> ({inr(deleteTarget.amount)})?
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
