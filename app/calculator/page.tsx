"use client";

import BackButton from "@/components/BackButton";
import CalculatorClient from "@/components/CalculatorClient";

export default function CalculatorPage() {
  return (
    <div>
      <div className="mb-4">
        <BackButton href="/" label="Back to Dashboard" />
      </div>

      <h1 className="text-3xl font-semibold text-[#FAF7EF] mb-6" style={{ fontFamily: "var(--font-display)" }}>
        Interest Calculator
      </h1>

      <CalculatorClient />

      <div className="mt-8 pt-4 border-t border-[#EB9323]/25 flex items-center justify-between">
        <BackButton href="/" label="Back to Dashboard" />
      </div>
    </div>
  );
}
