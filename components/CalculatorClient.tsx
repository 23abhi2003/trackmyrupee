"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Card, CardBody, Input, Select, SelectItem, Button, Chip } from "@heroui/react";
import { ArrowRight, Calculator as CalcIcon, Calendar, Percent, RotateCcw } from "lucide-react";
import { formatDisplayDate, inr, parseAmt, todayLocalISO } from "@/lib/format";
import { computeRawInterest, diffCalendar } from "@/lib/interest";
import type { InterestCalcType, InterestRateUnit } from "@/lib/types";

const PRESET_AMOUNTS = [10000, 25000, 50000, 100000, 250000];
const PRESET_RATES_MONTHLY = ["1", "1.5", "2", "2.5", "3"];
const PRESET_RATES_YEARLY = ["10", "12", "18", "24"];

export default function CalculatorClient() {
  const [amount, setAmount] = useState("50000");
  const [rate, setRate] = useState("2");
  const [rateUnit, setRateUnit] = useState<InterestRateUnit>("monthly_per_100");
  const [calcType, setCalcType] = useState<InterestCalcType>("simple");
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 6);
    return d.toLocaleDateString("en-CA");
  });
  const [toDate, setToDate] = useState(todayLocalISO());

  const result = useMemo(() => {
    const P = Math.max(0, parseAmt(amount));
    const R = Math.max(0, parseAmt(rate));
    const diff = diffCalendar(fromDate, toDate);
    const raw = computeRawInterest(P, R, rateUnit, calcType, fromDate, toDate);
    const totalInterest = Math.round(raw.interest);
    const totalPayable = P + totalInterest;

    const monthlyInterest =
      rateUnit === "monthly_per_100" ? P * (R / 100) : (P * (R / 100)) / 12;
    const dailyInterest =
      raw.totalDays > 0 ? raw.interest / raw.totalDays : monthlyInterest / 30;

    const principalPct = totalPayable > 0 ? Math.round((P / totalPayable) * 100) : 100;
    const interestPct = totalPayable > 0 ? 100 - principalPct : 0;

    return {
      P,
      R,
      diff,
      totalInterest,
      totalPayable,
      monthlyInterest: Math.round(monthlyInterest),
      dailyInterest: Math.round(dailyInterest * 100) / 100,
      principalPct,
      interestPct,
    };
  }, [amount, rate, rateUnit, calcType, fromDate, toDate]);

  function resetCalculator(): void {
    const d = new Date();
    d.setMonth(d.getMonth() - 6);
    setAmount("50000");
    setRate("2");
    setRateUnit("monthly_per_100");
    setCalcType("simple");
    setFromDate(d.toLocaleDateString("en-CA"));
    setToDate(todayLocalISO());
  }

  const saveHref = `/interests?add=1&principal=${encodeURIComponent(String(result.P))}&rate=${encodeURIComponent(
    String(result.R)
  )}&rateUnit=${encodeURIComponent(rateUnit)}&calcType=${encodeURIComponent(calcType)}&dateGiven=${encodeURIComponent(
    fromDate
  )}`;

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Left: Inputs */}
      <Card className="lg:col-span-7 bg-content1 shadow-lg">
        <CardBody className="p-6 space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <CalcIcon size={20} className="text-[#EB9323]" />
              <h2 className="text-xl font-bold text-[#061B68]" style={{ fontFamily: "var(--font-display)" }}>
                Interest Calculator
              </h2>
            </div>
            <Button size="sm" variant="light" startContent={<RotateCcw size={14} />} onPress={resetCalculator}>
              Reset
            </Button>
          </div>

          {/* Amount + quick chips */}
          <div className="space-y-2">
            <Input
              label="Principal Amount (₹)"
              variant="bordered"
              size="lg"
              inputMode="decimal"
              value={amount}
              onValueChange={(v) => setAmount(v.replace(/[^\d.]/g, ""))}
            />
            <div className="flex flex-wrap gap-1.5">
              {PRESET_AMOUNTS.map((p) => (
                <Button
                  key={p}
                  size="sm"
                  radius="full"
                  variant={parseAmt(amount) === p ? "solid" : "flat"}
                  color={parseAmt(amount) === p ? "primary" : "default"}
                  className={parseAmt(amount) === p ? "font-bold text-[#061B68]" : "font-mono text-xs"}
                  onPress={() => setAmount(String(p))}
                >
                  {inr(p)}
                </Button>
              ))}
            </div>
          </div>

          {/* Rate + Unit + Method */}
          <div className="space-y-2">
            <div className="grid sm:grid-cols-3 gap-3">
              <Input
                label="Rate of Interest"
                variant="bordered"
                inputMode="decimal"
                value={rate}
                onValueChange={(v) => setRate(v.replace(/[^\d.]/g, ""))}
                endContent={<Percent size={15} className="text-foreground/45" />}
              />
              <Select
                label="Rate Type"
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
                label="Method"
                variant="bordered"
                selectedKeys={[calcType]}
                onSelectionChange={(keys) => {
                  const next = Array.from(keys)[0] as InterestCalcType | undefined;
                  if (next) setCalcType(next);
                }}
                disallowEmptySelection
              >
                <SelectItem key="simple">Simple Interest</SelectItem>
                <SelectItem key="compound_monthly">Compound Monthly</SelectItem>
                <SelectItem key="compound_yearly">Compound Yearly</SelectItem>
              </Select>
            </div>
            <div className="flex flex-wrap gap-1.5 items-center">
              <span className="text-xs font-mono text-foreground/55 mr-1">Quick rate:</span>
              {(rateUnit === "monthly_per_100" ? PRESET_RATES_MONTHLY : PRESET_RATES_YEARLY).map((r) => (
                <Button
                  key={r}
                  size="sm"
                  radius="full"
                  variant={rate === r ? "solid" : "flat"}
                  color={rate === r ? "secondary" : "default"}
                  className="font-mono text-xs"
                  onPress={() => setRate(r)}
                >
                  {rateUnit === "monthly_per_100" ? `₹${r}/100` : `${r}%`}
                </Button>
              ))}
            </div>
          </div>

          {/* From Date & To Date */}
          <div className="grid sm:grid-cols-2 gap-3">
            <Input
              label="From Date (Date Given)"
              type="date"
              variant="bordered"
              value={fromDate}
              onValueChange={setFromDate}
            />
            <div className="space-y-1.5">
              <Input
                label="To Date (Present / End Date)"
                type="date"
                variant="bordered"
                value={toDate}
                onValueChange={setToDate}
              />
              <Button
                size="sm"
                variant="light"
                color="secondary"
                className="h-6 px-2 text-xs font-mono"
                onPress={() => setToDate(todayLocalISO())}
              >
                Set to Today ({formatDisplayDate(todayLocalISO())})
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Right: Live Result Summary */}
      <Card className="lg:col-span-5 bg-content1 shadow-lg border-2 border-[#EB9323]/40">
        <CardBody className="p-6 space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-lg font-bold text-[#061B68]" style={{ fontFamily: "var(--font-display)" }}>
              Calculated Result
            </h3>
            <Chip color="primary" variant="flat" size="sm" className="font-bold text-[#061B68]">
              {result.diff.durationLabel}
            </Chip>
          </div>

          <div className="bg-content2 rounded-lg p-3.5 text-xs font-mono flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-foreground/75">
              <Calendar size={14} className="text-[#EB9323]" />
              {formatDisplayDate(fromDate)} &rarr; {formatDisplayDate(toDate)}
            </span>
            <span className="font-bold text-[#061B68]">{result.diff.totalDays} days</span>
          </div>

          <div className="space-y-3">
            <div className="flex items-baseline justify-between border-b border-divider pb-2.5">
              <span className="text-xs uppercase font-mono text-foreground/60">Principal Amount</span>
              <span className="text-lg font-bold font-mono text-[#061B68]">{inr(result.P)}</span>
            </div>
            <div className="flex items-baseline justify-between border-b border-divider pb-2.5">
              <span className="text-xs uppercase font-mono text-[#C96F12]">Total Interest</span>
              <span className="text-2xl font-bold font-mono text-[#C96F12]">{inr(result.totalInterest)}</span>
            </div>
            <div className="flex items-baseline justify-between pt-1">
              <span className="text-xs uppercase font-mono font-bold text-[#061B68]">Total Payable</span>
              <span className="text-3xl font-bold text-[#061B68]" style={{ fontFamily: "var(--font-display)" }}>
                {inr(result.totalPayable)}
              </span>
            </div>
          </div>

          {/* Visual Split Bar */}
          <div className="space-y-1.5">
            <div className="h-3 w-full rounded-full overflow-hidden flex bg-content2">
              <div className="bg-[#0A2484] h-full transition-all" style={{ width: `${result.principalPct}%` }} />
              <div className="bg-[#EB9323] h-full transition-all" style={{ width: `${result.interestPct}%` }} />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-foreground/70">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0A2484] inline-block" />
                Principal ({result.principalPct}%)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#EB9323] inline-block" />
                Interest ({result.interestPct}%)
              </span>
            </div>
          </div>

          {/* Per Month / Per Day helper */}
          <div className="grid grid-cols-2 gap-3 text-xs font-mono">
            <div className="bg-content2 rounded-md p-3">
              <p className="text-foreground/55 uppercase">Interest / Month</p>
              <p className="text-base font-bold text-[#061B68] mt-0.5">{inr(result.monthlyInterest)}</p>
            </div>
            <div className="bg-content2 rounded-md p-3">
              <p className="text-foreground/55 uppercase">Avg Interest / Day</p>
              <p className="text-base font-bold text-[#061B68] mt-0.5">{inr(result.dailyInterest)}</p>
            </div>
          </div>

          <Button
            as={Link}
            href={saveHref}
            color="primary"
            radius="sm"
            className="w-full font-bold text-[#061B68]"
            endContent={<ArrowRight size={16} />}
          >
            Save This to Interests Ledger
          </Button>
        </CardBody>
      </Card>
    </div>
  );
}
