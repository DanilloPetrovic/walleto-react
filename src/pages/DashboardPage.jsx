import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  Typography,
  Stack,
  LinearProgress,
  Alert,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { useAuth } from "../context/AuthContext";
import { usePreferences } from "../context/PreferencesContext";
import {
  getCurrentMoney,
  getTopExpenseCategoryThisMonth,
  listUserTransactions,
  getTransactionCategories,
  getCurrencies,
  createTransaction,
} from "../api/transactionApi";
import {
  buildRateMap,
  convertAmount,
  sumTransactionsConverted,
} from "../utils/currency";
import DashboardFilterBar from "../components/DashboardFilterBar";
import DashboardStatsGrid from "../components/DashboardStatsGrid";
import CategoryDonutCard from "../components/CategoryDonutCard";
import TransactionModal from "../components/TransactionModal";
import LoadingScreen from "../components/LoadingScreen";

const STORAGE_KEY = "walleto_dashboard_filters_v1";

const PALETTE = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#10b981",
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
];

function toIsoDate(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function toIsoMonth(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function loadSavedFilters(now) {
  const defaults = {
    mode: "all",
    selectedMonth: toIsoMonth(now),
    selectedWeekDate: toIsoDate(now),
    selectedDay: toIsoDate(now),
    rangeFrom: toIsoDate(now),
    rangeTo: toIsoDate(now),
  };
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      mode: ["all", "month", "week", "day", "range"].includes(parsed?.mode)
        ? parsed.mode
        : defaults.mode,
      selectedMonth: parsed?.selectedMonth || defaults.selectedMonth,
      selectedWeekDate: parsed?.selectedWeekDate || defaults.selectedWeekDate,
      selectedDay: parsed?.selectedDay || defaults.selectedDay,
      rangeFrom: parsed?.rangeFrom || defaults.rangeFrom,
      rangeTo: parsed?.rangeTo || defaults.rangeTo,
    };
  } catch {
    return defaults;
  }
}

function parseDateSafe(tx) {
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

function getIsoWeekBounds(dateStr) {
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

function normalizeCurrencyId(item, currencies) {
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

function getBucketKey(dateValue, period) {
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");

  if (period === "day") return `${year}-${month}-${day}`;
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

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { displayCurrency } = usePreferences();

  const now = useMemo(() => new Date(), []);
  const initialFilters = useMemo(() => loadSavedFilters(now), [now]);

  const [mode, setMode] = useState(initialFilters.mode);
  const [selectedMonth, setSelectedMonth] = useState(
    initialFilters.selectedMonth,
  );
  const [selectedWeekDate, setSelectedWeekDate] = useState(
    initialFilters.selectedWeekDate,
  );
  const [selectedDay, setSelectedDay] = useState(initialFilters.selectedDay);
  const [rangeFrom, setRangeFrom] = useState(initialFilters.rangeFrom);
  const [rangeTo, setRangeTo] = useState(initialFilters.rangeTo);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [money, setMoney] = useState({
    totalIncome: 0,
    totalExpense: 0,
    currentMoney: 0,
  });
  const [topCategory, setTopCategory] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState({ income: [], expense: [] });
  const [currencies, setCurrencies] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          mode,
          selectedMonth,
          selectedWeekDate,
          selectedDay,
          rangeFrom,
          rangeTo,
        }),
      );
    } catch {}
  }, [mode, selectedMonth, selectedWeekDate, selectedDay, rangeFrom, rangeTo]);

  const loadAllStats = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError("");
    try {
      const [moneyRes, topRes, txRes, catRes, currRes] = await Promise.all([
        getCurrentMoney(user.id),
        getTopExpenseCategoryThisMonth(user.id),
        listUserTransactions(user.id),
        getTransactionCategories(user.id),
        getCurrencies(),
      ]);

      setMoney(moneyRes);
      setTopCategory(topRes);
      setTransactions(Array.isArray(txRes) ? txRes : []);
      setCategories({
        income: catRes?.incomeCategories || [],
        expense: catRes?.expenseCategories || [],
      });
      setCurrencies(currRes?.currency || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Greska pri ucitavanju statistike.",
      );
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadAllStats();
  }, [loadAllStats]);

  const rateMap = useMemo(() => buildRateMap(currencies), [currencies]);

  const normalizedTransactions = useMemo(
    () =>
      transactions.map((tx) => ({
        ...tx,
        currencyId: normalizeCurrencyId(tx, currencies),
      })),
    [transactions, currencies],
  );

  const balanceConverted = useMemo(
    () =>
      sumTransactionsConverted(
        normalizedTransactions.filter((t) => t.transactionType === "income"),
        displayCurrency,
        rateMap,
      ) -
      sumTransactionsConverted(
        normalizedTransactions.filter((t) => t.transactionType === "expense"),
        displayCurrency,
        rateMap,
      ),
    [normalizedTransactions, displayCurrency, rateMap],
  );

  const rangeBounds = useMemo(() => {
    if (mode === "all") return { startBound: null, endBound: null };

    if (mode === "month") {
      const [yStr, mStr] = (selectedMonth || toIsoMonth(now)).split("-");
      const y = Number(yStr);
      const m = Number(mStr) - 1;
      return {
        startBound: new Date(y, m, 1, 0, 0, 0, 0),
        endBound: new Date(y, m + 1, 0, 23, 59, 59, 999),
      };
    }

    if (mode === "week") {
      const bounds = getIsoWeekBounds(selectedWeekDate);
      return { startBound: bounds.start, endBound: bounds.end };
    }

    if (mode === "day") {
      const base = selectedDay ? new Date(`${selectedDay}T00:00:00`) : now;
      return {
        startBound: new Date(
          base.getFullYear(),
          base.getMonth(),
          base.getDate(),
          0,
          0,
          0,
          0,
        ),
        endBound: new Date(
          base.getFullYear(),
          base.getMonth(),
          base.getDate(),
          23,
          59,
          59,
          999,
        ),
      };
    }

    return {
      startBound: rangeFrom ? new Date(`${rangeFrom}T00:00:00`) : null,
      endBound: rangeTo ? new Date(`${rangeTo}T23:59:59.999`) : null,
    };
  }, [
    mode,
    selectedMonth,
    selectedWeekDate,
    selectedDay,
    rangeFrom,
    rangeTo,
    now,
  ]);

  const filteredByPeriod = useMemo(() => {
    if (mode === "all") return normalizedTransactions;
    const { startBound, endBound } = rangeBounds;

    return normalizedTransactions.filter((tx) => {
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
    });
  }, [normalizedTransactions, mode, rangeBounds]);

  const periodIncome = useMemo(
    () =>
      sumTransactionsConverted(
        filteredByPeriod.filter((t) => t.transactionType === "income"),
        displayCurrency,
        rateMap,
      ),
    [filteredByPeriod, displayCurrency, rateMap],
  );

  const periodExpense = useMemo(
    () =>
      sumTransactionsConverted(
        filteredByPeriod.filter((t) => t.transactionType === "expense"),
        displayCurrency,
        rateMap,
      ),
    [filteredByPeriod, displayCurrency, rateMap],
  );

  const { averageSpent, bucketCount } = useMemo(() => {
    const sourceTx =
      mode === "range"
        ? filteredByPeriod.filter((t) => t.transactionType === "expense")
        : normalizedTransactions.filter((t) => t.transactionType === "expense");

    if (!sourceTx.length) return { averageSpent: 0, bucketCount: 0 };

    const bucketMode =
      mode === "day" || mode === "week" || mode === "month" ? mode : "day";
    const buckets = new Map();
    let totalExpenses = 0;

    for (const tx of sourceTx) {
      const converted = convertAmount(
        tx.amount,
        tx.currencyId,
        displayCurrency,
        rateMap,
      );
      totalExpenses += converted;
      const dateValue = tx.transactionDate || tx.date || tx.createdAt;
      const key = getBucketKey(dateValue, bucketMode);
      if (key) buckets.set(key, (buckets.get(key) || 0) + converted);
    }

    const count = Math.max(1, buckets.size);
    return { averageSpent: totalExpenses / count, bucketCount: buckets.size };
  }, [
    filteredByPeriod,
    normalizedTransactions,
    mode,
    displayCurrency,
    rateMap,
  ]);

  const categoryBreakdown = useMemo(() => {
    const grouped = new Map();
    for (const exp of filteredByPeriod.filter(
      (t) => t.transactionType === "expense",
    )) {
      const name =
        exp.category?.name || exp.categoryName || exp.category || "Ostalo";
      const val = convertAmount(
        exp.amount,
        exp.currencyId,
        displayCurrency,
        rateMap,
      );
      grouped.set(name, (grouped.get(name) || 0) + val);
    }
    return Array.from(grouped.entries())
      .map(([name, value], idx) => ({
        name,
        value,
        color: PALETTE[idx % PALETTE.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, [filteredByPeriod, displayCurrency, rateMap]);

  const activeTopExpenseCategory = useMemo(() => {
    if (categoryBreakdown.length > 0) {
      return {
        name: categoryBreakdown[0].name,
        value: categoryBreakdown[0].value,
      };
    }
    const currentMonthIso = toIsoMonth(now);
    if (
      mode === "month" &&
      selectedMonth === currentMonthIso &&
      topCategory?.category
    ) {
      const topCurrencyId = normalizeCurrencyId(topCategory, currencies);
      return {
        name: topCategory.category,
        value: topCurrencyId
          ? convertAmount(
              topCategory.totalSpent,
              topCurrencyId,
              displayCurrency,
              rateMap,
            )
          : Number(topCategory.totalSpent || 0),
      };
    }
    return null;
  }, [
    categoryBreakdown,
    mode,
    selectedMonth,
    now,
    topCategory,
    currencies,
    displayCurrency,
    rateMap,
  ]);

  const periodLabel = useMemo(() => {
    if (mode === "all") return "sve vreme";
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
  }, [
    mode,
    selectedMonth,
    selectedWeekDate,
    selectedDay,
    rangeFrom,
    rangeTo,
    now,
  ]);

  const averageSubtitle = useMemo(() => {
    if (mode === "range") {
      return `Prosek u rasponu (${bucketCount} ${bucketCount === 1 ? "dan" : "dana"})`;
    }
    if (mode === "day") {
      return `Prosek po danu (${bucketCount} ${bucketCount === 1 ? "dan" : "dana"})`;
    }
    if (mode === "week") {
      return `Prosek po nedelji (${bucketCount} ${bucketCount === 1 ? "nedelja" : "nedelja"})`;
    }
    return `Prosek po mesecu (${bucketCount} ${bucketCount === 1 ? "mesec" : "meseci"})`;
  }, [mode, bucketCount]);

  const handleSelectType = useCallback(
    (type) => {
      const params = new URLSearchParams();
      params.set("type", type);
      params.set("period", mode);

      if (mode === "day" && selectedDay) {
        params.set("date", selectedDay);
      } else if (mode === "week" && selectedWeekDate) {
        const { start, end } = getIsoWeekBounds(selectedWeekDate);
        params.set("date", selectedWeekDate);
        params.set("from", toIsoDate(start));
        params.set("to", toIsoDate(end));
      } else if (mode === "month" && selectedMonth) {
        params.set("month", selectedMonth);
      } else if (mode === "range") {
        if (rangeFrom) params.set("from", rangeFrom);
        if (rangeTo) params.set("to", rangeTo);
      }

      navigate(`/transactions/period?${params.toString()}`);
    },
    [
      navigate,
      mode,
      selectedDay,
      selectedWeekDate,
      selectedMonth,
      rangeFrom,
      rangeTo,
    ],
  );

  const handleCreate = async (payload) => {
    await createTransaction(payload);
    await loadAllStats();
  };

  return (
    <Stack
      spacing={2}
      sx={{
        width: "100%",
        maxWidth: "100%",
        overflowX: "hidden",
        pb: { xs: "calc(96px + env(safe-area-inset-bottom))", md: 3 },
      }}
    >
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h5">Finansijski pregled</Typography>
          <Typography variant="body2" color="text.secondary">
            {displayCurrency} • {filteredByPeriod.length} unosa
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setModalOpen(true)}
        >
          Dodaj transakciju
        </Button>
      </Box>

      <DashboardFilterBar
        mode={mode}
        onModeChange={setMode}
        selectedMonth={selectedMonth}
        onMonthChange={setSelectedMonth}
        selectedWeekDate={selectedWeekDate}
        onWeekDateChange={setSelectedWeekDate}
        selectedDay={selectedDay}
        onDayChange={setSelectedDay}
        rangeFrom={rangeFrom}
        onRangeFromChange={setRangeFrom}
        rangeTo={rangeTo}
        onRangeToChange={setRangeTo}
      />

      {loading && transactions.length > 0 && <LinearProgress />}
      {error && <Alert severity="error">{error}</Alert>}

      {loading && transactions.length === 0 ? (
        <LoadingScreen
          fullScreen={false}
          message="Ucitavanje salda i statistike..."
        />
      ) : (
        <Stack spacing={2}>
          <DashboardStatsGrid
            displayCurrency={displayCurrency}
            totalBalance={
              normalizedTransactions.length > 0
                ? balanceConverted
                : money.currentMoney
            }
            periodIncome={periodIncome}
            periodExpense={periodExpense}
            activeTopExpenseCategory={activeTopExpenseCategory}
            averageSpent={averageSpent}
            averageSubtitle={averageSubtitle}
            onSelectType={handleSelectType}
          />

          <CategoryDonutCard
            categoryBreakdown={categoryBreakdown}
            periodExpense={periodExpense}
            periodLabel={periodLabel}
            displayCurrency={displayCurrency}
          />
        </Stack>
      )}

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreate}
        categories={categories}
        currencies={currencies}
      />
    </Stack>
  );
}
