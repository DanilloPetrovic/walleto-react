import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  Typography,
  Stack,
  LinearProgress,
  Alert,
  FormControl,
  Select,
  MenuItem,
  Grid,
  Card,
  CardContent,
  Chip,
  alpha,
  useTheme,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import { useAuth } from "../context/AuthContext";
import { usePreferences } from "../context/PreferencesContext";
import {
  getCurrentMoney,
  getTodayIE,
  getThisWeekIE,
  getThisMonthIE,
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
  formatMoney,
} from "../utils/currency";
import TransactionModal from "../components/TransactionModal";
import LoadingScreen from "../components/LoadingScreen";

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

function getBucketKey(dateValue, period) {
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

export default function DashboardPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { displayCurrency } = usePreferences();

  const [period, setPeriod] = useState("month");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [money, setMoney] = useState({
    totalIncome: 0,
    totalExpense: 0,
    currentMoney: 0,
  });
  const [todayData, setTodayData] = useState({ incomes: [], expenses: [] });
  const [weekData, setWeekData] = useState({ incomes: [], expenses: [] });
  const [monthData, setMonthData] = useState({ incomes: [], expenses: [] });
  const [topCategory, setTopCategory] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState({ income: [], expense: [] });
  const [currencies, setCurrencies] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);

  const loadAllStats = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError("");
    try {
      const [
        moneyRes,
        todayRes,
        weekRes,
        monthRes,
        topRes,
        txRes,
        catRes,
        currRes,
      ] = await Promise.all([
        getCurrentMoney(user.id),
        getTodayIE(user.id),
        getThisWeekIE(user.id),
        getThisMonthIE(user.id),
        getTopExpenseCategoryThisMonth(user.id),
        listUserTransactions(user.id),
        getTransactionCategories(user.id),
        getCurrencies(),
      ]);

      setMoney(moneyRes);
      setTodayData(todayRes);
      setWeekData(weekRes);
      setMonthData(monthRes);
      setTopCategory(topRes);
      setTransactions(Array.isArray(txRes) ? txRes : []);
      setCategories({
        income: catRes?.incomeCategories || [],
        expense: catRes?.expenseCategories || [],
      });
      setCurrencies(currRes?.currency || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Greška pri učitavanju statistike.",
      );
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadAllStats();
  }, [loadAllStats]);

  const rateMap = buildRateMap(currencies);

  const balanceConverted =
    sumTransactionsConverted(
      transactions.filter((t) => t.transactionType === "income"),
      displayCurrency,
      rateMap,
    ) -
    sumTransactionsConverted(
      transactions.filter((t) => t.transactionType === "expense"),
      displayCurrency,
      rateMap,
    );

  const todayExpenseConverted = sumTransactionsConverted(
    todayData.expenses,
    displayCurrency,
    rateMap,
  );
  const todayIncomeConverted = sumTransactionsConverted(
    todayData.incomes,
    displayCurrency,
    rateMap,
  );
  const weekExpenseConverted = sumTransactionsConverted(
    weekData.expenses,
    displayCurrency,
    rateMap,
  );
  const weekIncomeConverted = sumTransactionsConverted(
    weekData.incomes,
    displayCurrency,
    rateMap,
  );
  const monthExpenseConverted = sumTransactionsConverted(
    monthData.expenses,
    displayCurrency,
    rateMap,
  );
  const monthIncomeConverted = sumTransactionsConverted(
    monthData.incomes,
    displayCurrency,
    rateMap,
  );

  const periodSource = useMemo(() => {
    if (period === "day") {
      return {
        incomes: todayData.incomes || [],
        expenses: todayData.expenses || [],
      };
    }
    if (period === "week") {
      return {
        incomes: weekData.incomes || [],
        expenses: weekData.expenses || [],
      };
    }
    return {
      incomes: monthData.incomes || [],
      expenses: monthData.expenses || [],
    };
  }, [period, todayData, weekData, monthData]);

  const periodIncome =
    period === "day"
      ? todayIncomeConverted
      : period === "week"
        ? weekIncomeConverted
        : monthIncomeConverted;

  const periodExpense =
    period === "day"
      ? todayExpenseConverted
      : period === "week"
        ? weekExpenseConverted
        : monthExpenseConverted;

  const { averageSpent, bucketCount } = useMemo(() => {
    const expenseTx = transactions.filter(
      (t) => t.transactionType === "expense",
    );
    if (!expenseTx.length) {
      return { averageSpent: 0, bucketCount: 0 };
    }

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
      const key = getBucketKey(tx.date, period);
      if (key) {
        buckets.set(key, (buckets.get(key) || 0) + converted);
      }
    }

    const count = Math.max(1, buckets.size);
    return {
      averageSpent: totalExpenses / count,
      bucketCount: buckets.size,
    };
  }, [transactions, period, displayCurrency, rateMap]);

  const categoryBreakdown = useMemo(() => {
    const grouped = new Map();
    for (const exp of periodSource.expenses) {
      const name = exp.category?.name || exp.categoryName || "Ostalo";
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
  }, [periodSource.expenses, displayCurrency, rateMap]);

  const activeTopExpenseCategory = useMemo(() => {
    if (period === "month" && topCategory) {
      return {
        name: topCategory.category,
        value: convertAmount(
          topCategory.totalSpent,
          1,
          displayCurrency,
          rateMap,
        ),
      };
    }
    if (!categoryBreakdown.length) return null;
    return {
      name: categoryBreakdown[0].name,
      value: categoryBreakdown[0].value,
    };
  }, [period, topCategory, categoryBreakdown, displayCurrency, rateMap]);

  const donutBackground = useMemo(() => {
    if (!categoryBreakdown.length || periodExpense <= 0) {
      return alpha(theme.palette.text.secondary, 0.16);
    }
    let deg = 0;
    const stops = categoryBreakdown.map((cat) => {
      const start = deg;
      const end = deg + (cat.value / periodExpense) * 360;
      deg = end;
      return `${cat.color} ${start.toFixed(2)}deg ${end.toFixed(2)}deg`;
    });
    return `conic-gradient(${stops.join(", ")})`;
  }, [categoryBreakdown, periodExpense, theme.palette.text.secondary]);

  const periodLabel =
    period === "day" ? "danu" : period === "week" ? "nedelji" : "mesecu";

  const averageSubtitle =
    period === "day"
      ? `Prosek po danu (${bucketCount} ${bucketCount === 1 ? "dan" : "dana"})`
      : period === "week"
        ? `Prosek po nedelji (${bucketCount} ${bucketCount === 1 ? "nedelja" : "nedelja"})`
        : `Prosek po mesecu (${bucketCount} ${bucketCount === 1 ? "mesec" : "meseci"})`;

  const handleCreate = async (payload) => {
    await createTransaction(payload);
    await loadAllStats();
  };

  const statIconBoxSx = (accentColor) => ({
    width: 34,
    height: 34,
    borderRadius: 2,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    ml: 1,
    bgcolor: alpha(accentColor, 0.14),
    color: accentColor,
  });

  const statHeaderSx = {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 1,
    mb: 1,
  };

  const totalCard = (
    <Card
      sx={{
        height: "100%",
        minWidth: 0,
        background: `linear-gradient(135deg, ${alpha(
          theme.palette.primary.main,
          0.14,
        )}, ${alpha(theme.palette.secondary.main, 0.06)})`,
      }}
    >
      <CardContent sx={{ p: { xs: 1.5, sm: 2.5 } }}>
        <Box sx={statHeaderSx}>
          <Typography
            variant="body2"
            color="text.secondary"
            fontWeight={600}
            sx={{ flex: 1, minWidth: 0 }}
          >
            Ukupno
          </Typography>
          <Box sx={statIconBoxSx(theme.palette.primary.main)}>
            <AccountBalanceWalletIcon fontSize="small" />
          </Box>
        </Box>
        <Typography
          variant="h5"
          fontWeight={700}
          sx={{ wordBreak: "break-word" }}
        >
          {formatMoney(balanceConverted || money.currentMoney, displayCurrency)}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Ukupan saldo
        </Typography>
      </CardContent>
    </Card>
  );

  const incomeCard = (
    <Card
      onClick={() =>
        navigate(`/transactions/period?type=income&period=${period}`)
      }
      sx={{
        height: "100%",
        minWidth: 0,
        cursor: "pointer",
        transition: "transform 0.15s ease, border-color 0.15s ease",
        "&:hover": { transform: "translateY(-2px)", borderColor: "#059669" },
      }}
    >
      <CardContent sx={{ p: { xs: 1.5, sm: 2.5 } }}>
        <Box sx={statHeaderSx}>
          <Typography
            variant="body2"
            color="text.secondary"
            fontWeight={600}
            sx={{ flex: 1, minWidth: 0 }}
          >
            Prihod ({periodLabel})
          </Typography>
          <Box sx={statIconBoxSx("#059669")}>
            <TrendingUpIcon fontSize="small" />
          </Box>
        </Box>
        <Typography
          variant="h5"
          fontWeight={700}
          sx={{
            fontSize: { xs: "1.05rem", sm: "1.5rem" },
            wordBreak: "break-word",
          }}
        >
          {formatMoney(periodIncome, displayCurrency)}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Priliv u periodu
        </Typography>
      </CardContent>
    </Card>
  );

  const expenseCard = (
    <Card
      onClick={() =>
        navigate(`/transactions/period?type=expense&period=${period}`)
      }
      sx={{
        height: "100%",
        minWidth: 0,
        cursor: "pointer",
        transition: "transform 0.15s ease, border-color 0.15s ease",
        "&:hover": { transform: "translateY(-2px)", borderColor: "#dc2626" },
      }}
    >
      <CardContent sx={{ p: { xs: 1.5, sm: 2.5 } }}>
        <Box sx={statHeaderSx}>
          <Typography
            variant="body2"
            color="text.secondary"
            fontWeight={600}
            sx={{ flex: 1, minWidth: 0 }}
          >
            Potrošnja ({periodLabel})
          </Typography>
          <Box sx={statIconBoxSx("#dc2626")}>
            <TrendingDownIcon fontSize="small" />
          </Box>
        </Box>
        <Typography
          variant="h5"
          fontWeight={700}
          sx={{
            fontSize: { xs: "1.05rem", sm: "1.5rem" },
            wordBreak: "break-word",
          }}
        >
          {formatMoney(periodExpense, displayCurrency)}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Odliv u periodu
        </Typography>
      </CardContent>
    </Card>
  );

  const topCategoryCard = (
    <Card sx={{ height: "100%", minWidth: 0 }}>
      <CardContent sx={{ p: { xs: 1.5, sm: 2.5 } }}>
        <Box sx={statHeaderSx}>
          <Typography
            variant="body2"
            color="text.secondary"
            fontWeight={600}
            sx={{ flex: 1, minWidth: 0 }}
          >
            Top kategorija potrošnje
          </Typography>
          <Box sx={statIconBoxSx("#d97706")}>
            <EmojiEventsIcon fontSize="small" />
          </Box>
        </Box>
        <Typography
          variant="h6"
          fontWeight={700}
          noWrap
          sx={{ fontSize: { xs: "0.95rem", sm: "1.25rem" } }}
        >
          {activeTopExpenseCategory
            ? activeTopExpenseCategory.name
            : "Nema rashoda"}
        </Typography>
        {activeTopExpenseCategory && (
          <Chip
            size="small"
            color="error"
            sx={{ mt: 0.75, fontWeight: 700 }}
            label={formatMoney(activeTopExpenseCategory.value, displayCurrency)}
          />
        )}
      </CardContent>
    </Card>
  );

  const avgSpentCard = (
    <Card sx={{ height: "100%", minWidth: 0 }}>
      <CardContent sx={{ p: { xs: 1.5, sm: 2.5 } }}>
        <Box sx={statHeaderSx}>
          <Typography
            variant="body2"
            color="text.secondary"
            fontWeight={600}
            sx={{ flex: 1, minWidth: 0 }}
          >
            Prosečno potrošeno ({periodLabel})
          </Typography>
          <Box sx={statIconBoxSx("#7c3aed")}>
            <ShowChartIcon fontSize="small" />
          </Box>
        </Box>
        <Typography
          variant="h5"
          fontWeight={700}
          sx={{
            fontSize: { xs: "1.05rem", sm: "1.5rem" },
            wordBreak: "break-word",
          }}
        >
          {formatMoney(averageSpent, displayCurrency)}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {averageSubtitle}
        </Typography>
      </CardContent>
    </Card>
  );

  const chartCard = (
    <Card sx={{ width: "100%", minWidth: 0 }}>
      <CardContent sx={{ p: { xs: 1.5, sm: 2.5 } }}>
        <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
          Potrošnja po kategorijama ({periodLabel})
        </Typography>

        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            alignItems: "center",
            gap: { xs: 2.5, sm: 4 },
          }}
        >
          <Box
            sx={{
              width: { xs: 170, sm: 200 },
              height: { xs: 170, sm: 200 },
              borderRadius: "50%",
              background: donutBackground,
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Box
              sx={{
                width: "62%",
                height: "62%",
                borderRadius: "50%",
                bgcolor: "background.paper",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                px: 1,
              }}
            >
              <Typography variant="caption" color="text.secondary">
                Ukupno
              </Typography>
              <Typography variant="body2" fontWeight={700} noWrap>
                {formatMoney(periodExpense, displayCurrency)}
              </Typography>
            </Box>
          </Box>

          <Stack spacing={1.25} sx={{ flex: 1, width: "100%", minWidth: 0 }}>
            {categoryBreakdown.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                Nema rashoda u izabranom periodu.
              </Typography>
            ) : (
              categoryBreakdown.map((cat) => {
                const pct =
                  periodExpense > 0
                    ? Math.round((cat.value / periodExpense) * 100)
                    : 0;
                return (
                  <Box
                    key={cat.name}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1.5,
                    }}
                  >
                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={1.25}
                      sx={{ minWidth: 0 }}
                    >
                      <Box
                        sx={{
                          width: 12,
                          height: 12,
                          borderRadius: "50%",
                          bgcolor: cat.color,
                          flexShrink: 0,
                        }}
                      />
                      <Typography variant="body2" fontWeight={600} noWrap>
                        {cat.name}
                      </Typography>
                    </Stack>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ whiteSpace: "nowrap" }}
                    >
                      {formatMoney(cat.value, displayCurrency)} ({pct}%)
                    </Typography>
                  </Box>
                );
              })
            )}
          </Stack>
        </Box>
      </CardContent>
    </Card>
  );

  return (
    <Stack
      spacing={2.5}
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
            Prikaz u {displayCurrency} • Ukupno unosa: {transactions.length}
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.25} alignItems="center">
          <FormControl size="small" sx={{ minWidth: 130 }}>
            <Select value={period} onChange={(e) => setPeriod(e.target.value)}>
              <MenuItem value="day">Dan</MenuItem>
              <MenuItem value="week">Nedelja</MenuItem>
              <MenuItem value="month">Mesec</MenuItem>
            </Select>
          </FormControl>

          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setModalOpen(true)}
          >
            Dodaj transakciju
          </Button>
        </Stack>
      </Box>

      {loading && transactions.length > 0 && <LinearProgress />}
      {error && <Alert severity="error">{error}</Alert>}

      {loading && transactions.length === 0 ? (
        <LoadingScreen
          fullScreen={false}
          message="Učitavanje salda i statistike..."
        />
      ) : (
        <>
          <Stack
            spacing={1.25}
            sx={{ display: { xs: "flex", md: "none" }, width: "100%" }}
          >
            <Box sx={{ width: "100%" }}>{totalCard}</Box>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
                gap: 1.25,
                width: "100%",
              }}
            >
              {incomeCard}
              {expenseCard}
            </Box>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
                gap: 1.25,
                width: "100%",
              }}
            >
              {topCategoryCard}
              {avgSpentCard}
            </Box>
            <Box sx={{ width: "100%" }}>{chartCard}</Box>
          </Stack>

          <Box sx={{ display: { xs: "none", md: "block" }, width: "100%" }}>
            <Grid container spacing={2.25}>
              <Grid item md={4}>
                {totalCard}
              </Grid>
              <Grid item md={4}>
                {incomeCard}
              </Grid>
              <Grid item md={4}>
                {expenseCard}
              </Grid>
              <Grid item md={6}>
                {topCategoryCard}
              </Grid>
              <Grid item md={6}>
                {avgSpentCard}
              </Grid>
              <Grid item md={12}>
                {chartCard}
              </Grid>
            </Grid>
          </Box>
        </>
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
