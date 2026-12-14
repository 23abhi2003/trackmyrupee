"use client";

import { useRef, useState } from "react";
import { Button, Card, CardBody, Chip, Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, useDisclosure } from "@heroui/react";
import { Download, Upload, Trash2, FileSpreadsheet } from "lucide-react";
import BackButton from "@/components/BackButton";
import { useStore } from "@/lib/StoreContext";
import { API_BASE, hasApiConfigured } from "@/lib/api";
import { todayLocalISO } from "@/lib/format";
import { calculateInterest } from "@/lib/interest";
import type { TrackMyRupeeStore } from "@/lib/types";

function downloadText(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function csvCell(v: string | number | undefined): string {
  const s = String(v ?? "");
  return `"${s.replace(/"/g, '""')}"`;
}

export default function BackupPage() {
  const { store, apiConnected, replaceStore, clearAllData } = useStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const { isOpen: clearOpen, onOpen: openClear, onOpenChange: onClearOpenChange } = useDisclosure();

  function exportJSON(): void {
    const filename = `track-my-rupee-backup-${todayLocalISO()}.json`;
    downloadText(filename, JSON.stringify(store, null, 2), "application/json");
    setNotice(`Exported backup to ${filename}.`);
  }

  function exportExpensesCSV(): void {
    const header = ["Date", "Title", "Category", "Amount", "Payment Mode", "Notes"];
    const rows = store.expenses.map((e) =>
      [csvCell(e.date), csvCell(e.title), csvCell(e.category), csvCell(e.amount), csvCell(e.paymentMode), csvCell(e.notes)].join(",")
    );
    downloadText(`track-my-rupee-spendings-${todayLocalISO()}.csv`, [header.join(","), ...rows].join("\n"), "text/csv");
    setNotice("Exported Spendings CSV.");
  }

  function exportInterestsCSV(): void {
    const header = [
      "Person",
      "Phone",
      "Direction",
      "Principal",
      "Rate",
      "Rate Unit",
      "Calc Type",
      "Date Given",
      "Duration",
      "Auto Interest",
      "Effective Interest",
      "Paid",
      "Remaining Due",
      "Status",
      "Notes",
    ];
    const rows = store.interests.map((entry) => {
      const calc = calculateInterest(entry);
      return [
        csvCell(entry.personName),
        csvCell(entry.phone),
        csvCell(entry.direction),
        csvCell(calc.activePrincipal),
        csvCell(entry.rate),
        csvCell(entry.rateUnit),
        csvCell(entry.calcType),
        csvCell(entry.dateGiven),
        csvCell(calc.durationLabel),
        csvCell(calc.autoInterest),
        csvCell(calc.effectiveInterest),
        csvCell(calc.totalPaid),
        csvCell(calc.remainingDue),
        csvCell(entry.status),
        csvCell(entry.notes),
      ].join(",");
    });
    downloadText(`track-my-rupee-interests-${todayLocalISO()}.csv`, [header.join(","), ...rows].join("\n"), "text/csv");
    setNotice("Exported Interests CSV.");
  }

  function exportChittsCSV(): void {
    const header = ["Title", "Date", "Amount", "Status", "Note"];
    const rows = store.chitts.map((c) =>
      [csvCell(c.title), csvCell(c.date), csvCell(c.amount), csvCell(c.status), csvCell(c.note)].join(",")
    );
    downloadText(`track-my-rupee-chitts-${todayLocalISO()}.csv`, [header.join(","), ...rows].join("\n"), "text/csv");
    setNotice("Exported Chitts CSV.");
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>): void {
    setError("");
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "")) as Partial<TrackMyRupeeStore>;
        if (!Array.isArray(parsed.expenses) || !Array.isArray(parsed.interests)) {
          setError("Invalid Track My Rupee backup file.");
          return;
        }
        replaceStore({
          expenses: parsed.expenses,
          incomes: Array.isArray(parsed.incomes) ? parsed.incomes : [],
          interests: parsed.interests,
          chitts: Array.isArray(parsed.chitts) ? parsed.chitts : [],
          lends: Array.isArray(parsed.lends) ? parsed.lends : [],
        });
        setNotice("Successfully restored backup into Track My Rupee.");
      } catch {
        setError("Could not parse JSON backup file.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  return (
    <div className="space-y-6">
      <div>
        <BackButton href="/" label="Back to Dashboard" />
      </div>

      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-3xl font-semibold text-[#FAF7EF]" style={{ fontFamily: "var(--font-display)" }}>
          Data &amp; Backup
        </h1>
        <Chip
          size="sm"
          variant="flat"
          color={apiConnected ? "success" : hasApiConfigured() ? "warning" : "primary"}
          className={!apiConnected && !hasApiConfigured() ? "text-[#061B68] bg-[#FAF7EF] font-semibold" : "font-semibold"}
        >
          {apiConnected
            ? `AES-256 Encrypted Vault Synced (${API_BASE})`
            : hasApiConfigured()
              ? `AES-256 Encrypted Local Vault (API Offline)`
              : "AES-256 Encrypted Browser Storage"}
        </Chip>
      </div>

      {notice && (
        <div className="bg-success/15 border border-success/40 text-[#FAF7EF] rounded-lg px-4 py-2.5 text-sm font-medium">
          {notice}
        </div>
      )}
      {error && (
        <div className="bg-danger/20 border border-danger/50 text-[#FAF7EF] rounded-lg px-4 py-2.5 text-sm font-medium">
          {error}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-5">
        <Card className="bg-content1 shadow-lg">
          <CardBody className="p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#061B68]" style={{ fontFamily: "var(--font-display)" }}>
              Export Your Data
            </h2>
            <p className="text-sm text-foreground/70">
              Download a full JSON backup or CSV spreadsheets of your Track My Rupee records anytime.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Button color="primary" radius="sm" className="font-bold text-[#061B68]" startContent={<Download size={16} />} onPress={exportJSON}>
                Export Full Backup (.json)
              </Button>
              <Button variant="bordered" color="secondary" radius="sm" startContent={<FileSpreadsheet size={16} />} onPress={exportExpensesCSV}>
                Spendings CSV
              </Button>
              <Button variant="bordered" color="secondary" radius="sm" startContent={<FileSpreadsheet size={16} />} onPress={exportInterestsCSV}>
                Interests CSV
              </Button>
              <Button variant="bordered" color="secondary" radius="sm" startContent={<FileSpreadsheet size={16} />} onPress={exportChittsCSV}>
                Chitts CSV
              </Button>
            </div>
          </CardBody>
        </Card>

        <Card className="bg-content1 shadow-lg">
          <CardBody className="p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#061B68]" style={{ fontFamily: "var(--font-display)" }}>
              Restore or Clear
            </h2>
            <p className="text-sm text-foreground/70">
              Currently storing <strong>{store.incomes.length}</strong> incoming,{" "}
              <strong>{store.expenses.length}</strong> spendings,{" "}
              <strong>{store.interests.length}</strong> interests,{" "}
              <strong>{store.lends.length}</strong> lend/borrow, and{" "}
              <strong>{store.chitts.length}</strong> chitt reminders.
            </p>
            <input ref={fileInputRef} type="file" accept="application/json" className="hidden" onChange={handleImportFile} />
            <div className="flex flex-wrap gap-2.5">
              <Button color="secondary" radius="sm" startContent={<Upload size={16} />} onPress={() => fileInputRef.current?.click()}>
                Import Backup (.json)
              </Button>
              <Button variant="flat" color="danger" radius="sm" startContent={<Trash2 size={16} />} onPress={openClear}>
                Clear All Data
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>

      <Modal isOpen={clearOpen} onOpenChange={onClearOpenChange} size="md">
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader style={{ fontFamily: "var(--font-display)" }}>Clear All Data</ModalHeader>
              <ModalBody>
                <p className="text-sm text-foreground/80">
                  This will remove all Incoming, Spendings, Interests, Lend/Borrow, and Chitts records. Export a backup
                  first if you want to keep them.
                </p>
              </ModalBody>
              <ModalFooter>
                <Button variant="bordered" radius="sm" onPress={onClose}>
                  Cancel
                </Button>
                <Button
                  color="danger"
                  radius="sm"
                  className="font-semibold"
                  onPress={() => {
                    clearAllData();
                    setNotice("Cleared all Track My Rupee data.");
                    onClose();
                  }}
                >
                  Clear Everything
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </div>
  );
}
