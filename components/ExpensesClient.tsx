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
import { CalendarDays, LayoutGrid, List as ListIcon, Pencil, PlusCircle, Search, Trash2 } from "lucide-react";
import Pagination from "@/components/Pagination";
import { useStore } from "@/lib/StoreContext";
import {
  EXPENSE_CATEGORY_COLORS,
  EXPENSE_CATEGORY_LABELS,
  PAYMENT_MODE_LABELS,
  formatDisplayDate,
  inr,
  parseAmt,
  todayLocalISO,
} from "@/lib/format";
import { MIN_PAGE_SIZE, clampPage, paginate } from "@/lib/pagination";
import {
  EXPENSE_CATEGORIES,
  PAYMENT_MODES,
  type Expense,
  type ExpenseCategory,
  type PaymentMode,
} from "@/lib/types";

type CategoryFilter = "all" | ExpenseCategory;
type ModeFilter = "all" | PaymentMode;
type ViewMode = "list" | "grid" | "by_date";

function withinRange(dateStr: string | null | undefined, fromDate: string, toDateStr: string): boolean {
  if (!fromDate && !toDateStr) return true;
  if (!dateStr) return false;
  if (fromDate && dateStr < fromDate) return false;
  if (toDateStr && dateStr > toDateStr) return false;
  return true;
}

export default function ExpensesClient() {
  const searchParams = useSearchParams();
  const { store, addExpense, updateExpense, deleteExpense } = useStore();
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  // ---- Add form ----
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("food");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayLocalISO());
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("upi");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  // ---- Filters & view ----
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [modeFilter, setModeFilter] = useState<ModeFilter>("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [view, setView] = useState<ViewMode>("list");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(MIN_PAGE_SIZE);

  // ---- Edit modal ----
  const [editTarget, setEditTarget] = useState<Expense | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState<ExpenseCategory>("food");
  const [editAmount, setEditAmount] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editMode, setEditMode] = useState<PaymentMode>("upi");
  const [editNotes, setEditNotes] = useState("");
  const [editError, setEditError] = useState("");
  const { isOpen: editOpen, onOpen: openEdit, onOpenChange: onEditOpenChange } = useDisclosure();

  // ---- Delete modal ----
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);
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

  const filtersActive = !!search || categoryFilter !== "all" || modeFilter !== "all" || !!fromDate || !!toDate;

  function clearFilters(): void {
    setSearch("");
    setCategoryFilter("all");
    setModeFilter("all");
    setFromDate("");
    setToDate("");
    setPage(1);
  }

  function handleAdd(): void {
    setFormError("");
    if (!title.trim()) {
      setFormError("Enter what you spent money on.");
      return;
    }
    const parsedAmt = parseAmt(amount);
    if (!amount.trim() || parsedAmt <= 0) {
      setFormError("Enter a valid amount greater than 0.");
      return;
    }
    addExpense({
      title: title.trim(),
      category,
      amount: parsedAmt,
      date: date || todayLocalISO(),
      paymentMode,
      notes: notes.trim() || undefined,
    });
    setNotice(`Added "${title.trim()}" (${inr(parsedAmt)}) on ${formatDisplayDate(date || todayLocalISO())}.`);
    setTitle("");
    setAmount("");
    setNotes("");
    setDate(todayLocalISO());
  }

  function startEdit(exp: Expense): void {
    setEditTarget(exp);
    setEditTitle(exp.title);
    setEditCategory(exp.category);
    setEditAmount(String(exp.amount));
    setEditDate(exp.date);
    setEditMode(exp.paymentMode);
    setEditNotes(exp.notes || "");
    setEditError("");
    openEdit();
  }

  function saveEdit(close: () => void): void {
    if (!editTarget) return;
    if (!editTitle.trim()) {
      setEditError("Enter a spending description.");
      return;
    }
    const parsedAmt = parseAmt(editAmount);
    if (parsedAmt <= 0) {
      setEditError("Enter a valid amount greater than 0.");
      return;
    }
    updateExpense(editTarget.id, {
      title: editTitle.trim(),
      category: editCategory,
      amount: parsedAmt,
      date: editDate || todayLocalISO(),
      paymentMode: editMode,
      notes: editNotes.trim() || undefined,
    });
    setNotice(`Updated "${editTitle.trim()}".`);
    close();
  }

  function askDelete(exp: Expense): void {
    setDeleteTarget(exp);
    openDelete();
  }

  function confirmDelete(close: () => void): void {
    if (!deleteTarget) return;
    deleteExpense(deleteTarget.id);
    setNotice(`Deleted "${deleteTarget.title}".`);
    setDeleteTarget(null);
    close();
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.expenses
      .filter((e) => {
        if (!q) return true;
        return [e.title, EXPENSE_CATEGORY_LABELS[e.category], e.notes, e.date, PAYMENT_MODE_LABELS[e.paymentMode]]
          .filter(Boolean)
          .some((f) => f!.toLowerCase().includes(q));
      })
      .filter((e) => categoryFilter === "all" || e.category === categoryFilter)
      .filter((e) => modeFilter === "all" || e.paymentMode === modeFilter)
      .filter((e) => withinRange(e.date, fromDate, toDate))
      .sort((a, b) => (b.date || "").localeCompare(a.date || "") || b.createdAt.localeCompare(a.createdAt));
  }, [store.expenses, search, categoryFilter, modeFilter, fromDate, toDate]);

  useEffect(() => {
    setPage(1);
  }, [search, categoryFilter, modeFilter, fromDate, toDate]);

  const currentPage = clampPage(page, filtered.length, pageSize);
  const paged = useMemo(() => paginate(filtered, currentPage, pageSize), [filtered, currentPage, pageSize]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, { date: string; total: number; items: Expense[] }>();
    for (const exp of filtered) {
      const key = exp.date || "No date";
      const cur = map.get(key) || { date: key, total: 0, items: [] };
      cur.total += exp.amount;
      cur.items.push(exp);
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [filtered]);

  const totalSpent = useMemo(() => filtered.reduce((sum, e) => sum + e.amount, 0), [filtered]);

  return (
    <div className="space-y-6">
      {notice && (
        <div className="bg-success/15 border border-success/40 text-[#FAF7EF] rounded-lg px-4 py-2.5 text-sm font-medium no-print">
          {notice}
        </div>
      )}

      {/* ---- Add Spending by Date Form ---- */}
      <div className="bg-content1 rounded-lg p-5 shadow-lg space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-base font-semibold text-foreground" style={{ fontFamily: "var(--font-display)" }}>
            Add Spending by Date
          </h2>
          <span className="text-xs text-foreground/50" style={{ fontFamily: "var(--font-mono)" }}>
            Record where your money was spent
          </span>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <Input
            ref={titleInputRef}
            label="Spent on"
            placeholder="e.g. Groceries, Petrol, Rent"
            variant="bordered"
            value={title}
            onValueChange={setTitle}
            className="min-w-[200px] flex-1"
          />
          <Select
            label="Category"
            variant="bordered"
            selectedKeys={[category]}
            onSelectionChange={(keys) => {
              const next = Array.from(keys)[0] as ExpenseCategory | undefined;
              if (next) setCategory(next);
            }}
            disallowEmptySelection
            className="w-44"
          >
            {EXPENSE_CATEGORIES.map((cat) => (
              <SelectItem key={cat}>{EXPENSE_CATEGORY_LABELS[cat]}</SelectItem>
            ))}
          </Select>
          <Input
            label="Amount (₹)"
            variant="bordered"
            inputMode="decimal"
            value={amount}
            onValueChange={(v) => setAmount(v.replace(/[^\d.]/g, ""))}
            className="w-36"
          />
          <Input
            label="Date"
            type="date"
            variant="bordered"
            value={date}
            onValueChange={setDate}
            className="w-44"
          />
          <Select
            label="Mode"
            variant="bordered"
            selectedKeys={[paymentMode]}
            onSelectionChange={(keys) => {
              const next = Array.from(keys)[0] as PaymentMode | undefined;
              if (next) setPaymentMode(next);
            }}
            disallowEmptySelection
            className="w-36"
          >
            {PAYMENT_MODES.map((m) => (
              <SelectItem key={m}>{PAYMENT_MODE_LABELS[m]}</SelectItem>
            ))}
          </Select>
          <Input
            label="Note (optional)"
            placeholder="Details or place"
            variant="bordered"
            value={notes}
            onValueChange={setNotes}
            className="min-w-[180px] flex-1"
          />
          <Button
            color="primary"
            radius="sm"
            onPress={handleAdd}
            className="font-bold text-[#061B68]"
            startContent={<PlusCircle size={17} />}
          >
            Add spending
          </Button>
        </div>
        {formError && <p className="text-sm text-danger">{formError}</p>}
      </div>

      {/* ---- Filters ---- */}
      <div className="bg-content1 rounded-lg p-4 flex flex-wrap items-end gap-3 no-print shadow-md">
        <Input
          label="Search"
          placeholder="Item, note, date, or mode"
          variant="bordered"
          value={search}
          onValueChange={setSearch}
          isClearable
          onClear={() => setSearch("")}
          startContent={<Search size={16} className="text-foreground/50" />}
          className="max-w-xs"
        />
        <Select
          label="Category"
          variant="bordered"
          selectedKeys={[categoryFilter]}
          onSelectionChange={(keys) => {
            const next = Array.from(keys)[0] as CategoryFilter | undefined;
            if (next) setCategoryFilter(next);
          }}
          disallowEmptySelection
          className="w-44"
        >
          {(["all", ...EXPENSE_CATEGORIES] as CategoryFilter[]).map((cat) => (
            <SelectItem key={cat}>{cat === "all" ? "All categories" : EXPENSE_CATEGORY_LABELS[cat]}</SelectItem>
          ))}
        </Select>
        <Select
          label="Payment Mode"
          variant="bordered"
          selectedKeys={[modeFilter]}
          onSelectionChange={(keys) => {
            const next = Array.from(keys)[0] as ModeFilter | undefined;
            if (next) setModeFilter(next);
          }}
          disallowEmptySelection
          className="w-40"
        >
          {(["all", ...PAYMENT_MODES] as ModeFilter[]).map((m) => (
            <SelectItem key={m}>{m === "all" ? "All modes" : PAYMENT_MODE_LABELS[m]}</SelectItem>
          ))}
        </Select>
        <Input
          label="From date"
          type="date"
          variant="bordered"
          value={fromDate}
          onValueChange={setFromDate}
          className="w-40"
        />
        <Input
          label="To date"
          type="date"
          variant="bordered"
          value={toDate}
          onValueChange={setToDate}
          className="w-40"
        />
        {filtersActive && (
          <Button size="sm" variant="light" onPress={clearFilters}>
            Clear filters
          </Button>
        )}
      </div>

      {/* ---- Count + View Mode Toggle (List / Grid / By Date) ---- */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-[#FAF7EF]/80" style={{ fontFamily: "var(--font-mono)" }}>
          {filtered.length} {filtered.length === 1 ? "spending" : "spendings"} &middot; Total {inr(totalSpent)}
        </p>
        <div className="flex items-center gap-1 bg-content1 rounded-md p-1 no-print shadow">
          <Button
            size="sm"
            radius="sm"
            variant={view === "list" ? "solid" : "light"}
            color={view === "list" ? "primary" : "default"}
            onPress={() => setView("list")}
            startContent={<ListIcon size={15} />}
            className={view === "list" ? "font-semibold text-[#061B68]" : ""}
          >
            List
          </Button>
          <Button
            size="sm"
            radius="sm"
            variant={view === "grid" ? "solid" : "light"}
            color={view === "grid" ? "primary" : "default"}
            onPress={() => setView("grid")}
            startContent={<LayoutGrid size={15} />}
            className={view === "grid" ? "font-semibold text-[#061B68]" : ""}
          >
            Grid
          </Button>
          <Button
            size="sm"
            radius="sm"
            variant={view === "by_date" ? "solid" : "light"}
            color={view === "by_date" ? "primary" : "default"}
            onPress={() => setView("by_date")}
            startContent={<CalendarDays size={15} />}
            className={view === "by_date" ? "font-semibold text-[#061B68]" : ""}
          >
            By Date
          </Button>
        </div>
      </div>

      {/* ---- List / Grid / Grouped By Date ---- */}
      {view === "list" ? (
        <div className="bg-content1 rounded-lg p-2 overflow-x-auto shadow-lg">
          <Table removeWrapper aria-label="Spendings" className="min-w-[680px]">
            <TableHeader>
              <TableColumn>DATE</TableColumn>
              <TableColumn>SPENT ON</TableColumn>
              <TableColumn>CATEGORY</TableColumn>
              <TableColumn>MODE</TableColumn>
              <TableColumn>AMOUNT</TableColumn>
              <TableColumn>ACTIONS</TableColumn>
            </TableHeader>
            <TableBody emptyContent="No spendings match these filters.">
              {paged.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="font-mono text-xs whitespace-nowrap">{formatDisplayDate(e.date)}</TableCell>
                  <TableCell>
                    <p className="font-semibold text-[#061B68]">{e.title}</p>
                    {e.notes && <p className="text-xs text-foreground/55 truncate max-w-xs">{e.notes}</p>}
                  </TableCell>
                  <TableCell>
                    <Chip size="sm" variant="flat" color={EXPENSE_CATEGORY_COLORS[e.category] || "default"}>
                      {EXPENSE_CATEGORY_LABELS[e.category]}
                    </Chip>
                  </TableCell>
                  <TableCell className="text-xs font-mono">{PAYMENT_MODE_LABELS[e.paymentMode]}</TableCell>
                  <TableCell className="font-bold font-mono text-[#C96F12]">{inr(e.amount)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5 no-print">
                      <Button size="sm" isIconOnly variant="flat" color="secondary" radius="sm" aria-label="Edit spending" onPress={() => startEdit(e)}>
                        <Pencil size={14} />
                      </Button>
                      <Button size="sm" isIconOnly variant="flat" color="danger" radius="sm" aria-label="Delete spending" onPress={() => askDelete(e)}>
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : view === "grid" ? (
        paged.length === 0 ? (
          <div className="bg-content1 rounded-lg py-16 text-center text-sm text-foreground/50">
            No spendings match these filters.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {paged.map((e) => (
              <Card key={e.id} className="bg-content1 border border-divider shadow-md">
                <CardBody className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-[#061B68] truncate">{e.title}</p>
                    <Chip size="sm" variant="flat" color={EXPENSE_CATEGORY_COLORS[e.category] || "default"}>
                      {EXPENSE_CATEGORY_LABELS[e.category]}
                    </Chip>
                  </div>
                  <p className="text-xl font-bold text-[#C96F12]" style={{ fontFamily: "var(--font-display)" }}>
                    {inr(e.amount)}
                  </p>
                  {e.notes && <p className="text-xs text-foreground/65 line-clamp-2">{e.notes}</p>}
                  <div className="flex items-center justify-between pt-2 border-t border-divider/60">
                    <span className="text-xs text-foreground/55 font-mono">
                      {formatDisplayDate(e.date)} &middot; {PAYMENT_MODE_LABELS[e.paymentMode]}
                    </span>
                    <div className="flex items-center gap-1.5 no-print">
                      <Button size="sm" isIconOnly variant="flat" color="secondary" radius="sm" onPress={() => startEdit(e)}>
                        <Pencil size={14} />
                      </Button>
                      <Button size="sm" isIconOnly variant="flat" color="danger" radius="sm" onPress={() => askDelete(e)}>
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        )
      ) : groupedByDate.length === 0 ? (
        <div className="bg-content1 rounded-lg py-16 text-center text-sm text-foreground/50">
          No spendings match these filters.
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByDate.map((group) => (
            <div key={group.date} className="bg-content1 rounded-lg p-4 shadow-md space-y-2.5">
              <div className="flex items-center justify-between border-b border-divider pb-2">
                <div className="flex items-center gap-2">
                  <CalendarDays size={16} className="text-[#EB9323]" />
                  <h3 className="font-bold text-[#061B68]" style={{ fontFamily: "var(--font-display)" }}>
                    {formatDisplayDate(group.date)}
                  </h3>
                  <Chip size="sm" variant="flat">
                    {group.items.length} {group.items.length === 1 ? "item" : "items"}
                  </Chip>
                </div>
                <span className="font-bold font-mono text-[#C96F12]">{inr(group.total)}</span>
              </div>
              <div className="space-y-1.5">
                {group.items.map((e) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-md bg-content2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-[#061B68]">{e.title}</span>
                        <Chip size="sm" variant="flat" color={EXPENSE_CATEGORY_COLORS[e.category] || "default"}>
                          {EXPENSE_CATEGORY_LABELS[e.category]}
                        </Chip>
                        <span className="text-[11px] font-mono text-foreground/55">
                          {PAYMENT_MODE_LABELS[e.paymentMode]}
                        </span>
                      </div>
                      {e.notes && <p className="text-xs text-foreground/60 mt-0.5">{e.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono font-bold text-sm text-[#C96F12]">{inr(e.amount)}</span>
                      <Button size="sm" isIconOnly variant="light" color="secondary" onPress={() => startEdit(e)}>
                        <Pencil size={14} />
                      </Button>
                      <Button size="sm" isIconOnly variant="light" color="danger" onPress={() => askDelete(e)}>
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {view !== "by_date" && (
        <Pagination
          page={currentPage}
          pageSize={pageSize}
          total={filtered.length}
          itemLabel="spendings"
          onPageChange={setPage}
          onPageSizeChange={(next) => {
            setPageSize(next);
            setPage(1);
          }}
        />
      )}

      {/* ---- Total card ---- */}
      <div className="bg-content1 rounded-lg p-5 flex items-center justify-between flex-wrap gap-2 shadow-lg">
        <p className="text-sm text-foreground/65" style={{ fontFamily: "var(--font-mono)" }}>
          {filtersActive ? "Total spent (filtered)" : "Total spent"}
        </p>
        <p className="text-2xl font-bold text-[#C96F12]" style={{ fontFamily: "var(--font-display)" }}>
          {inr(totalSpent)}
        </p>
      </div>

      {/* ---- Edit Modal ---- */}
      <Modal isOpen={editOpen} onOpenChange={onEditOpenChange} size="lg">
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader style={{ fontFamily: "var(--font-display)" }}>Edit Spending</ModalHeader>
              <ModalBody className="space-y-3">
                <Input label="Spent on" variant="bordered" value={editTitle} onValueChange={setEditTitle} />
                <div className="grid sm:grid-cols-2 gap-3">
                  <Select
                    label="Category"
                    variant="bordered"
                    selectedKeys={[editCategory]}
                    onSelectionChange={(keys) => {
                      const next = Array.from(keys)[0] as ExpenseCategory | undefined;
                      if (next) setEditCategory(next);
                    }}
                    disallowEmptySelection
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <SelectItem key={cat}>{EXPENSE_CATEGORY_LABELS[cat]}</SelectItem>
                    ))}
                  </Select>
                  <Input
                    label="Amount (₹)"
                    variant="bordered"
                    inputMode="decimal"
                    value={editAmount}
                    onValueChange={(v) => setEditAmount(v.replace(/[^\d.]/g, ""))}
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <Input label="Date" type="date" variant="bordered" value={editDate} onValueChange={setEditDate} />
                  <Select
                    label="Payment Mode"
                    variant="bordered"
                    selectedKeys={[editMode]}
                    onSelectionChange={(keys) => {
                      const next = Array.from(keys)[0] as PaymentMode | undefined;
                      if (next) setEditMode(next);
                    }}
                    disallowEmptySelection
                  >
                    {PAYMENT_MODES.map((m) => (
                      <SelectItem key={m}>{PAYMENT_MODE_LABELS[m]}</SelectItem>
                    ))}
                  </Select>
                </div>
                <Textarea label="Notes" variant="bordered" value={editNotes} onValueChange={setEditNotes} minRows={2} />
                {editError && <p className="text-sm text-danger">{editError}</p>}
              </ModalBody>
              <ModalFooter>
                <Button variant="bordered" radius="sm" onPress={onClose}>
                  Cancel
                </Button>
                <Button color="primary" radius="sm" className="font-bold text-[#061B68]" onPress={() => saveEdit(onClose)}>
                  Save changes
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
                <ModalHeader style={{ fontFamily: "var(--font-display)" }}>Delete spending</ModalHeader>
                <ModalBody>
                  <p className="text-sm text-foreground/80">
                    Delete <span className="font-semibold">{deleteTarget.title}</span> ({inr(deleteTarget.amount)})? This
                    cannot be undone.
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
