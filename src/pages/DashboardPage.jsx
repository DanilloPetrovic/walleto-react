import React, { useState, useEffect, useCallback, useMemo } from "react";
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
} from "../utils/currency";
import KpiCards from "../components/KpiCards";
import AnalyticsCharts from "../components/AnalyticsCharts";
import TransactionModal from "../components/TransactionModal";
import LoadingScreen from "../components/LoadingScreen";

export default function DashboardPage() {
  const { user } = useAuth();
  const { displayCurrency } = usePreferences();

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

  const topCategoryConverted = topCategory
    ? {
        ...topCategory,
        totalConverted: convertAmount(
          topCategory.totalSpent,
          1,
          displayCurrency,
          rateMap,
        ),
      }
    : null;

  const topIncomeCategoryConverted = useMemo(() => {
    const grouped = {};
    (monthData.incomes || []).forEach((inc) => {
      const name = inc.category?.name || "Ostalo";
      const val = convertAmount(
        inc.amount,
        inc.currencyId,
        displayCurrency,
        rateMap,
      );
      grouped[name] = (grouped[name] || 0) + val;
    });
    const entries = Object.entries(grouped).sort((a, b) => b[1] - a[1]);
    if (!entries.length) return null;
    return { category: entries[0][0], totalConverted: entries[0][1] };
  }, [monthData.incomes, displayCurrency, rateMap]);

  const handleCreate = async (payload) => {
    await createTransaction(payload);
    await loadAllStats();
  };

  return (
    <Stack spacing={2.5}>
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

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setModalOpen(true)}
        >
          Dodaj transakciju
        </Button>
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
          <KpiCards
            displayCurrency={displayCurrency}
            balanceConverted={balanceConverted || money.currentMoney}
            todayExpenseConverted={todayExpenseConverted}
            todayIncomeConverted={todayIncomeConverted}
            weekExpenseConverted={weekExpenseConverted}
            weekIncomeConverted={weekIncomeConverted}
            monthExpenseConverted={monthExpenseConverted}
            monthIncomeConverted={monthIncomeConverted}
            topCategory={topCategoryConverted}
            topIncomeCategory={topIncomeCategoryConverted}
          />

          <AnalyticsCharts
            displayCurrency={displayCurrency}
            rateMap={rateMap}
            transactions={transactions}
            monthIncomes={monthData.incomes}
            monthExpenses={monthData.expenses}
            todayExpenseConverted={todayExpenseConverted}
            todayIncomeConverted={todayIncomeConverted}
            weekExpenseConverted={weekExpenseConverted}
            weekIncomeConverted={weekIncomeConverted}
            monthExpenseConverted={monthExpenseConverted}
            monthIncomeConverted={monthIncomeConverted}
          />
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
