"use client";

import { Suspense } from "react";
import BackButton from "@/components/BackButton";
import LendClient from "@/components/LendClient";

export default function LendPage() {
  return (
    <div>
      <div className="mb-4">
        <BackButton href="/" label="Back to Dashboard" />
      </div>

      <h1 className="text-3xl font-semibold text-[#FAF7EF] mb-6" style={{ fontFamily: "var(--font-display)" }}>
        Lend / Borrow Notes
      </h1>

      <Suspense fallback={<div className="bg-content1 rounded-lg p-8 text-center">Loading lend records...</div>}>
        <LendClient />
      </Suspense>

      <div className="mt-8 pt-4 border-t border-[#EB9323]/25 flex items-center justify-between">
        <BackButton href="/" label="Back to Dashboard" />
      </div>
    </div>
  );
}
