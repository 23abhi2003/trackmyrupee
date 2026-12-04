import type { InterestCalcType, InterestEntry, InterestRateUnit } from "@/lib/types";
import { todayLocalISO } from "@/lib/format";

export interface InterestSegment {
  fromDate: string;
  toDate: string;
  principalActive: number;
  durationLabel: string;
  days: number;
  interest: number;
}

export interface InterestBreakdown {
  startDate: string;
  endDate: string;
  years: number;
  months: number;
  days: number;
  totalDays: number;
  exactMonths: number;
  durationLabel: string;
  originalPrincipal: number;
  activePrincipal: number;
  principalReturned: number;
  principalAdded: number;
  segments: InterestSegment[];
  autoInterest: number;
  effectiveInterest: number;
  isOverridden: boolean;
  totalPaid: number;
  interestPaid: number;
  principalPaid: number;
  remainingInterestDue: number;
  totalPayable: number;
  remainingDue: number;
}

function parseLocalDate(iso: string): Date | null {
  if (!iso) return null;
  const d = new Date(iso + "T00:00:00");
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Computes calendar years/months/days between two YYYY-MM-DD dates, clamped to >= 0.
 */
export function diffCalendar(startISO: string, endISO: string): {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  exactMonths: number;
  durationLabel: string;
} {
  const s = parseLocalDate(startISO);
  const e = parseLocalDate(endISO);
  if (!s || !e || e.getTime() <= s.getTime()) {
    return { years: 0, months: 0, days: 0, totalDays: 0, exactMonths: 0, durationLabel: "0 days" };
  }

  const totalDays = Math.round((e.getTime() - s.getTime()) / 86400000);

  let years = e.getFullYear() - s.getFullYear();
  let months = e.getMonth() - s.getMonth();
  let days = e.getDate() - s.getDate();

  if (days < 0) {
    const prevMonthLastDay = new Date(e.getFullYear(), e.getMonth(), 0).getDate();
    days += prevMonthLastDay;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  const exactMonths = years * 12 + months + days / 30;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} yr${years === 1 ? "" : "s"}`);
  if (months > 0) parts.push(`${months} mo${months === 1 ? "" : "s"}`);
  if (days > 0 || parts.length === 0) parts.push(`${days} day${days === 1 ? "" : "s"}`);

  return {
    years,
    months,
    days,
    totalDays,
    exactMonths,
    durationLabel: parts.join(" "),
  };
}

/** Raw interest formula for a single principal balance between two dates. */
export function computeRawInterest(
  principal: number,
  rate: number,
  rateUnit: InterestRateUnit,
  calcType: InterestCalcType,
  startISO: string,
  endISO: string
): { interest: number; totalDays: number; exactMonths: number; durationLabel: string } {
  const diff = diffCalendar(startISO, endISO);
  const P = Math.max(0, principal);
  const R = Math.max(0, rate);

  if (P <= 0 || R <= 0 || diff.totalDays <= 0) {
    return { interest: 0, totalDays: diff.totalDays, exactMonths: diff.exactMonths, durationLabel: diff.durationLabel };
  }

  let raw = 0;
  if (rateUnit === "monthly_per_100") {
    const monthlyRate = R / 100;
    if (calcType === "simple") {
      raw = P * monthlyRate * diff.exactMonths;
    } else if (calcType === "compound_monthly") {
      raw = P * (Math.pow(1 + monthlyRate, diff.exactMonths) - 1);
    } else {
      const annualRate = monthlyRate * 12;
      raw = P * (Math.pow(1 + annualRate, diff.exactMonths / 12) - 1);
    }
  } else {
    const annualRate = R / 100;
    const yearsFraction = diff.totalDays / 365;
    if (calcType === "simple") {
      raw = P * annualRate * yearsFraction;
    } else if (calcType === "compound_monthly") {
      raw = P * (Math.pow(1 + annualRate / 12, diff.exactMonths) - 1);
    } else {
      raw = P * (Math.pow(1 + annualRate, yearsFraction) - 1);
    }
  }

  return {
    interest: raw,
    totalDays: diff.totalDays,
    exactMonths: diff.exactMonths,
    durationLabel: diff.durationLabel,
  };
}

/**
 * Auto-calculates total interest from dateGiven to present (or entry.asOfDate if set).
 * Automatically segments the timeline whenever principal is returned ("principal")
 * or additional principal is given ("principal_add") on specific dates, so interest
 * always reflects the exact principal active during each date window.
 */
export function calculateInterest(entry: InterestEntry, referenceDateISO?: string): InterestBreakdown {
  const endDate = entry.asOfDate?.trim() || referenceDateISO || todayLocalISO();
  const diff = diffCalendar(entry.dateGiven, endDate);
  const originalPrincipal = Math.max(0, Number(entry.principal) || 0);
  const R = Math.max(0, Number(entry.rate) || 0);

  const payments = entry.payments || [];
  const principalChanges = payments
    .filter((p) => (p.kind === "principal" || p.kind === "principal_add") && p.date && Number(p.amount) > 0)
    .sort((a, b) => a.date.localeCompare(b.date));

  const segments: InterestSegment[] = [];
  let cursorDate = entry.dateGiven;
  let runningPrincipal = originalPrincipal;
  let totalRawAuto = 0;

  for (const chg of principalChanges) {
    const changeDate = chg.date < entry.dateGiven ? entry.dateGiven : chg.date > endDate ? endDate : chg.date;
    if (changeDate > cursorDate && runningPrincipal > 0) {
      const seg = computeRawInterest(runningPrincipal, R, entry.rateUnit, entry.calcType, cursorDate, changeDate);
      totalRawAuto += seg.interest;
      segments.push({
        fromDate: cursorDate,
        toDate: changeDate,
        principalActive: runningPrincipal,
        durationLabel: seg.durationLabel,
        days: seg.totalDays,
        interest: Math.round(seg.interest),
      });
      cursorDate = changeDate;
    }
    const amt = Math.max(0, Number(chg.amount) || 0);
    if (chg.kind === "principal") {
      runningPrincipal = Math.max(0, runningPrincipal - amt);
    } else {
      runningPrincipal += amt;
    }
  }

  if (endDate >= cursorDate) {
    const seg = computeRawInterest(runningPrincipal, R, entry.rateUnit, entry.calcType, cursorDate, endDate);
    totalRawAuto += seg.interest;
    if (seg.totalDays > 0 || segments.length === 0) {
      segments.push({
        fromDate: cursorDate,
        toDate: endDate,
        principalActive: runningPrincipal,
        durationLabel: seg.durationLabel,
        days: seg.totalDays,
        interest: Math.round(seg.interest),
      });
    }
  }

  const autoInterest = Math.round(totalRawAuto);
  const isOverridden =
    entry.customInterestOverride !== undefined &&
    entry.customInterestOverride !== null &&
    Number.isFinite(entry.customInterestOverride);

  const effectiveInterest = isOverridden ? Math.max(0, Number(entry.customInterestOverride)) : autoInterest;

  const interestPaid = payments
    .filter((p) => p.kind === "interest" || p.kind === "settlement")
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const principalReturned = payments
    .filter((p) => p.kind === "principal")
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const principalAdded = payments
    .filter((p) => p.kind === "principal_add")
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const activePrincipal = Math.max(0, originalPrincipal + principalAdded - principalReturned);
  const totalPaid = interestPaid + principalReturned;
  const remainingInterestDue = entry.status === "settled" ? 0 : Math.max(effectiveInterest - interestPaid, 0);
  const totalPayable = originalPrincipal + principalAdded + effectiveInterest;
  const remainingDue = entry.status === "settled" ? 0 : activePrincipal + remainingInterestDue;

  return {
    startDate: entry.dateGiven,
    endDate,
    years: diff.years,
    months: diff.months,
    days: diff.days,
    totalDays: diff.totalDays,
    exactMonths: diff.exactMonths,
    durationLabel: diff.durationLabel,
    originalPrincipal,
    activePrincipal,
    principalReturned,
    principalAdded,
    segments,
    autoInterest,
    effectiveInterest,
    isOverridden,
    totalPaid,
    interestPaid,
    principalPaid: principalReturned,
    remainingInterestDue,
    totalPayable,
    remainingDue,
  };
}

export function formatRateLabel(entry: Pick<InterestEntry, "rate" | "rateUnit" | "calcType">): string {
  const unit = entry.rateUnit === "monthly_per_100" ? `₹${entry.rate}/100/mo` : `${entry.rate}% p.a.`;
  const mode =
    entry.calcType === "simple"
      ? "Simple"
      : entry.calcType === "compound_monthly"
        ? "Comp. Monthly"
        : "Comp. Yearly";
  return `${unit} · ${mode}`;
}
