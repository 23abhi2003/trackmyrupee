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
import { LayoutGrid, List as ListIcon, Pencil, PlusCircle, Search, Trash2 } from "lucide-react";
import Pagination from "@/components/Pagination";
import { useStore } from "@/lib/StoreContext";
import {
  INCOME_CATEGORY_LABELS,
  PAYMENT_MODE_LABELS,
  formatDisplayDate,
  inr,
  parseAmt,
  todayLocalISO,
} from "@/lib/format";
import { MIN_PAGE_SIZE, clampPage, paginate } from "@/lib/pagination";
import {
  INCOME_CATEGORIES,
  PAYMENT_MODES,
  type Income,
  type IncomeCategory,
  type PaymentMode,
} from "@/lib/types";

type CategoryFilter = "all" | IncomeCategory;

function withinRange(dateStr: string | null | undefined, fromDate: string, toDateStr: string): boolean {
  if (!fromDate && !toDateStr) return true;
  if (!dateStr) return false;
  if (fromDate && dateStr < fromDate) return false;
  if (toDateStr && dateStr > toDateStr) return false;
  return true;
}

export default function IncomeClient() {
  const searchParams = useSearchParams();
  const { store, addIncome, updateIncome, deleteIncome } = useStore();

  const [source, setSource] = useState("");
  const [category, setCategory] = useState<IncomeCategory>("salary");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayLocalISO());
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("bank");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [view, setView] = useState<"list" | "grid">("list");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(MIN_PAGE_SIZE);

  // Edit modal
  const [editTarget, setEditTarget] = useState<Income | null>(null);
  const [editSource, setEditSource] = useState("");
  const [editCategory, setEditCategory] = useState<IncomeCategory>("salary");
  const [editAmount, setEditAmount] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editMode, setEditMode] = useState<PaymentMode>("bank");
  const [editNotes, setEditNotes] = useState("");
  const [editError, setEditError] = useState("");
  const { isOpen: editOpen, onOpen: openEdit, onOpenChange: onEditOpenChange } = useDisclosure();

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<Income | null>(null);
  const { isOpen: deleteOpen, onOpen: openDelete, onOpenChange: onDeleteOpenChange } = useDisclosure();

  useEffect(() => {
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
    if (!source.trim()) {
      setFormError("Enter income source.");
      return;
    }
    const amt = parseAmt(amount);
    if (amt <= 0) {
      setFormError("Enter a valid amount greater than 0.");
      return;
    }
    addIncome({
      source: source.trim(),
      category,
      amount: amt,
      date: date || todayLocalISO(),
      paymentMode,
      notes: notes.trim() || undefined,
    });
    setNotice(`Added "${source.trim()}" (+${inr(amt)}).`);
    setSource("");
    setAmount("");
    setNotes("");
    setDate(todayLocalISO());
  }

  function startEdit(inc: Income): void {
    setEditTarget(inc);
    setEditSource(inc.source);
    setEditCategory(inc.category);
    setEditAmount(String(inc.amount));
    setEditDate(inc.date);
    setEditMode(inc.paymentMode);
    setEditNotes(inc.notes || "");
    setEditError("");
    openEdit();
  }

  function saveEdit(close: () => void): void {
    if (!editTarget) return;
    if (!editSource.trim()) {
      setEditError("Enter an income source.");
      return;
    }
    const amt = parseAmt(editAmount);
    if (amt <= 0) {
      setEditError("Enter a valid amount greater than 0.");
      return;
    }
    updateIncome(editTarget.id, {
      source: editSource.trim(),
      category: editCategory,
      amount: amt,
      date: editDate || todayLocalISO(),
      paymentMode: editMode,
      notes: editNotes.trim() || undefined,
    });
    setNotice(`Updated "${editSource.trim()}".`);
    close();
  }

  function confirmDelete(close: () => void): void {
    if (!deleteTarget) return;
    deleteIncome(deleteTarget.id);
    setNotice(`Deleted "${deleteTarget.source}".`);
    setDeleteTarget(null);
    close();
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.incomes
      .filter((i) => {
        if (!q) return true;
        return [i.source, INCOME_CATEGORY_LABELS[i.category], i.notes, i.date]
          .filter(Boolean)
          .some((f) => f!.toLowerCase().includes(q));
      })
      .filter((i) => categoryFilter === "all" || i.category === categoryFilter)
      .filter((i) => withinRange(i.date, fromDate, toDate))
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  }, [store.incomes, search, categoryFilter, fromDate, toDate]);

  const currentPage = clampPage(page, filtered.length, pageSize);
  const paged = useMemo(() => paginate(filtered, currentPage, pageSize), [filtered, currentPage, pageSize]);
  const totalEarned = useMemo(() => filtered.reduce((sum, i) => sum + i.amount, 0), [filtered]);
  const filtersActive = !!search || categoryFilter !== "all" || !!fromDate || !!toDate;

  return (
    <div className="space-y-6">
      {notice && (
        <div className="bg-success/15 border border-success/40 text-[#FAF7EF] rounded-lg px-4 py-2.5 text-sm font-medium">
          {notice}
        </div>
      )}

      {/* Add Income Bar */}
      <div className="bg-content1 rounded-lg p-5 shadow-lg space-y-3">
        <h2 className="text-base font-semibold text-foreground" style={{ fontFamily: "var(--font-display)" }}>
          Add Incoming Entry
        </h2>
        <div className="flex flex-wrap items-end gap-3">
          <Input
            label="Income source"
            placeholder="e.g. Salary, Freelance, Interest"
            variant="bordered"
            value={source}
            onValueChange={setSource}
            className="min-w-[200px] flex-1"
          />
          <Select
            label="Category"
            variant="bordered"
            selectedKeys={[category]}
            onSelectionChange={(keys) => {
              const next = Array.from(keys)[0] as IncomeCategory | undefined;
              if (next) setCategory(next);
            }}
            disallowEmptySelection
            className="w-44"
          >
            {INCOME_CATEGORIES.map((cat) => (
              <SelectItem key={cat}>{INCOME_CATEGORY_LABELS[cat]}</SelectItem>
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
          <Input label="Date" type="date" variant="bordered" value={date} onValueChange={setDate} className="w-44" />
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
          <Input label="Note (optional)" variant="bordered" value={notes} onValueChange={setNotes} className="min-w-[160px] flex-1" />
          <Button
            color="primary"
            radius="sm"
            onPress={handleAdd}
            className="font-bold text-[#061B68]"
            startContent={<PlusCircle size={17} />}
          >
            Add income
          </Button>
        </div>
        {formError && <p className="text-sm text-danger">{formError}</p>}
      </div>

      {/* Filters */}
      <div className="bg-content1 rounded-lg p-4 flex flex-wrap items-end gap-3 shadow-md">
        <Input
          label="Search"
          placeholder="Source, note, or date"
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
          {(["all", ...INCOME_CATEGORIES] as CategoryFilter[]).map((cat) => (
            <SelectItem key={cat}>{cat === "all" ? "All categories" : INCOME_CATEGORY_LABELS[cat]}</SelectItem>
          ))}
        </Select>
        <Input label="From date" type="date" variant="bordered" value={fromDate} onValueChange={setFromDate} className="w-40" />
        <Input label="To date" type="date" variant="bordered" value={toDate} onValueChange={setToDate} className="w-40" />
        {filtersActive && (
          <Button
            size="sm"
            variant="light"
            onPress={() => {
              setSearch("");
              setCategoryFilter("all");
              setFromDate("");
              setToDate("");
            }}
          >
            Clear filters
          </Button>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-[#FAF7EF]/85" style={{ fontFamily: "var(--font-mono)" }}>
          {filtered.length} {filtered.length === 1 ? "income" : "incomes"} &middot; Total +{inr(totalEarned)}
        </p>
        <div className="flex items-center gap-1 bg-content1 rounded-md p-1 shadow">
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
        </div>
      </div>

      {view === "list" ? (
        <div className="bg-content1 rounded-lg p-2 overflow-x-auto shadow-lg">
          <Table removeWrapper aria-label="Income entries" className="min-w-[660px]">
            <TableHeader>
              <TableColumn>DATE</TableColumn>
              <TableColumn>SOURCE</TableColumn>
              <TableColumn>CATEGORY</TableColumn>
              <TableColumn>MODE</TableColumn>
              <TableColumn>AMOUNT</TableColumn>
              <TableColumn>ACTIONS</TableColumn>
            </TableHeader>
            <TableBody emptyContent="No income entries match these filters.">
              {paged.map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="font-mono text-xs whitespace-nowrap">{formatDisplayDate(i.date)}</TableCell>
                  <TableCell>
                    <p className="font-semibold text-[#061B68]">{i.source}</p>
                    {i.notes && <p className="text-xs text-foreground/55 truncate max-w-xs">{i.notes}</p>}
                  </TableCell>
                  <TableCell>
                    <Chip size="sm" variant="flat" color="success">
                      {INCOME_CATEGORY_LABELS[i.category]}
                    </Chip>
                  </TableCell>
                  <TableCell className="text-xs font-mono">{PAYMENT_MODE_LABELS[i.paymentMode]}</TableCell>
                  <TableCell className="font-bold font-mono text-success">+{inr(i.amount)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <Button size="sm" isIconOnly variant="flat" color="secondary" radius="sm" onPress={() => startEdit(i)}>
                        <Pencil size={14} />
                      </Button>
                      <Button
                        size="sm"
                        isIconOnly
                        variant="flat"
                        color="danger"
                        radius="sm"
                        onPress={() => {
                          setDeleteTarget(i);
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
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {paged.map((i) => (
            <Card key={i.id} className="bg-content1 border border-divider shadow-md">
              <CardBody className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-[#061B68] truncate">{i.source}</p>
                  <Chip size="sm" variant="flat" color="success">
                    {INCOME_CATEGORY_LABELS[i.category]}
                  </Chip>
                </div>
                <p className="text-xl font-bold text-success" style={{ fontFamily: "var(--font-display)" }}>
                  +{inr(i.amount)}
                </p>
                {i.notes && <p className="text-xs text-foreground/65 line-clamp-2">{i.notes}</p>}
                <div className="flex items-center justify-between pt-2 border-t border-divider/60">
                  <span className="text-xs text-foreground/55 font-mono">
                    {formatDisplayDate(i.date)} &middot; {PAYMENT_MODE_LABELS[i.paymentMode]}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" isIconOnly variant="flat" color="secondary" radius="sm" onPress={() => startEdit(i)}>
                      <Pencil size={14} />
                    </Button>
                    <Button
                      size="sm"
                      isIconOnly
                      variant="flat"
                      color="danger"
                      radius="sm"
                      onPress={() => {
                        setDeleteTarget(i);
                        openDelete();
                      }}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      <Pagination
        page={currentPage}
        pageSize={pageSize}
        total={filtered.length}
        itemLabel="income entries"
        onPageChange={setPage}
        onPageSizeChange={(next) => {
          setPageSize(next);
          setPage(1);
        }}
      />

      <div className="bg-content1 rounded-lg p-5 flex items-center justify-between flex-wrap gap-2 shadow-lg">
        <p className="text-sm text-foreground/65" style={{ fontFamily: "var(--font-mono)" }}>
          {filtersActive ? "Total incoming (filtered)" : "Total incoming"}
        </p>
        <p className="text-2xl font-bold text-success" style={{ fontFamily: "var(--font-display)" }}>
          +{inr(totalEarned)}
        </p>
      </div>

      {/* Edit Modal */}
      <Modal isOpen={editOpen} onOpenChange={onEditOpenChange} size="lg">
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader style={{ fontFamily: "var(--font-display)" }}>Edit Income</ModalHeader>
              <ModalBody className="space-y-3">
                <Input label="Source" variant="bordered" value={editSource} onValueChange={setEditSource} />
                <div className="grid sm:grid-cols-2 gap-3">
                  <Select
                    label="Category"
                    variant="bordered"
                    selectedKeys={[editCategory]}
                    onSelectionChange={(keys) => {
                      const next = Array.from(keys)[0] as IncomeCategory | undefined;
                      if (next) setEditCategory(next);
                    }}
                    disallowEmptySelection
                  >
                    {INCOME_CATEGORIES.map((cat) => (
                      <SelectItem key={cat}>{INCOME_CATEGORY_LABELS[cat]}</SelectItem>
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
                    label="Mode"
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

      {/* Delete Modal */}
      <Modal isOpen={deleteOpen} onOpenChange={onDeleteOpenChange} size="md">
        <ModalContent>
          {(onClose) => {
            if (!deleteTarget) return null;
            return (
              <>
                <ModalHeader style={{ fontFamily: "var(--font-display)" }}>Delete Income</ModalHeader>
                <ModalBody>
                  <p className="text-sm text-foreground/80">
                    Delete <span className="font-semibold">{deleteTarget.source}</span> ({inr(deleteTarget.amount)})?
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
