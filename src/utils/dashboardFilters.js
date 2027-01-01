import { convertAmount } from "./currency";

export const PERIOD_MODES = [
  { value: "month", label: "Mesec" },
  { value: "week", label: "Nedelja" },
  { value: "day", label: "Dan" },
  { value: "all", label: "Sve" },
  { value: "range", label: "Raspon" },
];

export const PALETTE = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#10b981",
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
];

export function toIsoDate(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function toIsoMonth(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function parseDateSafe(tx) {
  const candidate =
    tx?.transactionDate ||
    tx?.date ||
    tx?.createdAt ||
    tx?.timestamp ||
    tx?.updatedAt;
  if (!candidate) return null;
  if (typeof candidate === "string") {
    const euMatch = candidate.trim().match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    if (euMatch) {
      return new Date(
        Number(euMatch[3]),
        Number(euMatch[2]) - 1,
        Number(euMatch[1]),
      );
    }
  }
  const parsed = new Date(candidate);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function getIsoWeekBounds(dateStr) {
  const base = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date();
  const d = Number.isNaN(base.getTime()) ? new Date() : base;
  const dayOfWeek = d.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const start = new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate() + diffToMonday,
  );
  start.setHours(0, 0, 0, 0);
  const end = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate() + 6,
  );
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

export function normalizeCurrencyId(item, currencies) {
  const raw = item?.currencyId ?? item?.currency_id ?? item?.currency;
  if (typeof raw === "number") return raw;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed !== "" && !Number.isNaN(Number(trimmed)))
      return Number(trimmed);
    const found = (currencies || []).find(
      (c) =>
        c?.code?.toUpperCase() === trimmed.toUpperCase() ||
        c?.symbol?.toUpperCase() === trimmed.toUpperCase(),
    );
    if (found?.id != null) return found.id;
  }
  return null;
}

export function getBucketKey(dateValue, period) {
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");

  if (period === "day") {
    return `${year}-${month}-${day}`;
  }

  if (period === "week") {
    const utcDate = new Date(Date.UTC(year, d.getMonth(), d.getDate()));
    const dayNum = utcDate.getUTCDay() || 7;
    utcDate.setUTCDate(utcDate.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((utcDate - yearStart) / 86400000 + 1) / 7);
    return `${utcDate.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
  }

  return `${year}-${month}`;
}

export function formatPeriodLabel({
  mode,
  selectedMonth,
  selectedWeekDate,
  selectedDay,
  rangeFrom,
  rangeTo,
  now,
}) {
  if (mode === "all") return "Sve vreme";
  if (mode === "month") {
    const [y, m] = (selectedMonth || toIsoMonth(now)).split("-");
    return `${m}.${y}`;
  }
  if (mode === "week") {
    const { start, end } = getIsoWeekBounds(selectedWeekDate);
    return `${start.toLocaleDateString("sr-RS")} - ${end.toLocaleDateString("sr-RS")}`;
  }
  if (mode === "day") {
    const d = selectedDay ? new Date(`${selectedDay}T00:00:00`) : now;
    return Number.isNaN(d.getTime())
      ? selectedDay
      : d.toLocaleDateString("sr-RS");
  }
  const fromLabel = rangeFrom
    ? new Date(`${rangeFrom}T00:00:00`).toLocaleDateString("sr-RS")
    : "...";
  const toLabel = rangeTo
    ? new Date(`${rangeTo}T00:00:00`).toLocaleDateString("sr-RS")
    : "...";
  return `${fromLabel} - ${toLabel}`;
}

export function filterTransactionsByPeriod(
  transactions,
  {
    mode,
    selectedMonth,
    selectedWeekDate,
    selectedDay,
    rangeFrom,
    rangeTo,
    typeFilter,
    now,
  },
) {
  let startBound = null;
  let endBound = null;

  if (mode === "month") {
    const [yStr, mStr] = (selectedMonth || toIsoMonth(now)).split("-");
    const y = Number(yStr);
    const m = Number(mStr) - 1;
    startBound = new Date(y, m, 1, 0, 0, 0, 0);
    endBound = new Date(y, m + 1, 0, 23, 59, 59, 999);
  } else if (mode === "week") {
    const bounds = getIsoWeekBounds(selectedWeekDate);
    startBound = bounds.start;
    endBound = bounds.end;
  } else if (mode === "day") {
    const base = selectedDay ? new Date(`${selectedDay}T00:00:00`) : now;
    startBound = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate(),
      0,
      0,
      0,
      0,
    );
    endBound = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate(),
      23,
      59,
      59,
      999,
    );
  } else if (mode === "range") {
    startBound = rangeFrom ? new Date(`${rangeFrom}T00:00:00`) : null;
    endBound = rangeTo ? new Date(`${rangeTo}T23:59:59.999`) : null;
  }

  return transactions
    .filter((tx) => {
      if (
        typeFilter &&
        typeFilter !== "all" &&
        tx.transactionType !== typeFilter
      ) {
        return false;
      }
      if (mode === "all") return true;
      const txDate = parseDateSafe(tx);
      if (!txDate) return false;
      if (
        startBound &&
        !Number.isNaN(startBound.getTime()) &&
        txDate < startBound
      ) {
        return false;
      }
      if (endBound && !Number.isNaN(endBound.getTime()) && txDate > endBound) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const da = parseDateSafe(a)?.getTime() || 0;
      const db = parseDateSafe(b)?.getTime() || 0;
      return db - da;
    });
}

export function computeExpenseAverage(
  expenseTx,
  mode,
  displayCurrency,
  rateMap,
) {
  if (!expenseTx.length) {
    return { averageSpent: 0, bucketCount: 0 };
  }
  const bucketMode = mode === "all" || mode === "range" ? "month" : mode;
  const buckets = new Map();
  let totalExpenses = 0;

  for (const tx of expenseTx) {
    const converted = convertAmount(
      tx.amount,
      tx.currencyId,
      displayCurrency,
      rateMap,
    );
    totalExpenses += converted;
    const dateValue = tx.transactionDate || tx.date || tx.createdAt;
    const key = getBucketKey(dateValue, bucketMode);
    if (key) {
      buckets.set(key, (buckets.get(key) || 0) + converted);
    }
  }

  const count = Math.max(1, buckets.size);
  return {
    averageSpent: totalExpenses / count,
    bucketCount: buckets.size,
  };
}
