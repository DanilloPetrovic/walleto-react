import React, { useMemo } from "react";
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  useTheme,
} from "@mui/material";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  Legend,
} from "recharts";
import { convertAmount, formatMoney } from "../utils/currency";

const EXPENSE_COLORS = [
  "#ef4444",
  "#f97316",
  "#f59e0b",
  "#e11d48",
  "#8b5cf6",
  "#ec4899",
  "#6366f1",
  "#be123c",
];

const INCOME_COLORS = [
  "#10b981",
  "#0d9488",
  "#2563eb",
  "#059669",
  "#84cc16",
  "#14b8a6",
  "#06b6d4",
  "#3b82f6",
];

export default function AnalyticsCharts({
  displayCurrency,
  rateMap,
  transactions,
  monthIncomes = [],
  monthExpenses = [],
  todayExpenseConverted,
  todayIncomeConverted,
  weekExpenseConverted,
  weekIncomeConverted,
  monthExpenseConverted,
  monthIncomeConverted,
}) {
  const theme = useTheme();
  const axisColor = theme.palette.text.secondary;
  const tooltipBg = theme.palette.background.paper;
  const tooltipBorder = theme.palette.divider;

  const periodComparisonData = useMemo(
    () => [
      {
        period: "Danas",
        prihodi: todayIncomeConverted,
        rashodi: todayExpenseConverted,
      },
      {
        period: "Nedelja",
        prihodi: weekIncomeConverted,
        rashodi: weekExpenseConverted,
      },
      {
        period: "Mesec",
        prihodi: monthIncomeConverted,
        rashodi: monthExpenseConverted,
      },
    ],
    [
      todayIncomeConverted,
      todayExpenseConverted,
      weekIncomeConverted,
      weekExpenseConverted,
      monthIncomeConverted,
      monthExpenseConverted,
    ],
  );

  const expenseCategoryData = useMemo(() => {
    const grouped = {};
    monthExpenses.forEach((exp) => {
      const name = exp.category?.name || "Ostalo";
      const val = convertAmount(
        exp.amount,
        exp.currencyId,
        displayCurrency,
        rateMap,
      );
      grouped[name] = (grouped[name] || 0) + val;
    });
    return Object.entries(grouped)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [monthExpenses, displayCurrency, rateMap]);

  const incomeCategoryData = useMemo(() => {
    const grouped = {};
    monthIncomes.forEach((inc) => {
      const name = inc.category?.name || "Ostalo";
      const val = convertAmount(
        inc.amount,
        inc.currencyId,
        displayCurrency,
        rateMap,
      );
      grouped[name] = (grouped[name] || 0) + val;
    });
    return Object.entries(grouped)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [monthIncomes, displayCurrency, rateMap]);

  const cumulativeTrendData = useMemo(() => {
    const ordered = [...transactions].sort(
      (a, b) => new Date(a.date) - new Date(b.date),
    );
    let runningBalance = 0;
    let runningIncome = 0;
    let runningExpense = 0;
    const byDay = {};

    ordered.forEach((tx) => {
      const converted = convertAmount(
        tx.amount,
        tx.currencyId,
        displayCurrency,
        rateMap,
      );
      if (tx.transactionType === "income") {
        runningIncome += converted;
        runningBalance += converted;
      } else {
        runningExpense += converted;
        runningBalance -= converted;
      }
      const dayKey = new Date(tx.date).toLocaleDateString("sr-RS", {
        day: "2-digit",
        month: "2-digit",
      });
      byDay[dayKey] = {
        date: dayKey,
        saldo: Number(runningBalance.toFixed(2)),
        prihodi: Number(runningIncome.toFixed(2)),
        rashodi: Number(runningExpense.toFixed(2)),
      };
    });

    return Object.values(byDay);
  }, [transactions, displayCurrency, rateMap]);

  const ratioData = useMemo(
    () => [
      { name: "Prihodi (mesec)", value: monthIncomeConverted },
      { name: "Rashodi (mesec)", value: monthExpenseConverted },
    ],
    [monthIncomeConverted, monthExpenseConverted],
  );

  const tooltipStyle = {
    backgroundColor: tooltipBg,
    border: `1px solid ${tooltipBorder}`,
    borderRadius: 12,
    boxShadow: "0 12px 24px rgba(0,0,0,0.12)",
  };

  return (
    <Grid container spacing={2.5} sx={{ mt: 0.25 }}>
      <Grid item xs={12} lg={7}>
        <Card sx={{ height: 390 }}>
          <CardContent
            sx={{
              height: "100%",
              p: 2.5,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Typography variant="h6" gutterBottom>
              Odnos prihoda i rashoda po periodima
            </Typography>
            <Box sx={{ flexGrow: 1, minHeight: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={periodComparisonData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={tooltipBorder}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="period"
                    tick={{ fill: axisColor, fontSize: 12 }}
                  />
                  <YAxis tick={{ fill: axisColor, fontSize: 12 }} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val) => formatMoney(val, displayCurrency)}
                  />
                  <Legend />
                  <Bar
                    dataKey="prihodi"
                    name="Prihodi"
                    fill="#10b981"
                    radius={[8, 8, 0, 0]}
                  />
                  <Bar
                    dataKey="rashodi"
                    name="Rashodi"
                    fill="#ef4444"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} lg={5}>
        <Card sx={{ height: 390 }}>
          <CardContent
            sx={{
              height: "100%",
              p: 2.5,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Typography variant="h6" gutterBottom>
              Odnos prihod / rashod (mesec)
            </Typography>
            <Box sx={{ flexGrow: 1, minHeight: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={ratioData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={96}
                    paddingAngle={4}
                  >
                    <Cell fill="#10b981" />
                    <Cell fill="#ef4444" />
                  </Pie>
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val) => formatMoney(val, displayCurrency)}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} lg={6}>
        <Card sx={{ height: 390 }}>
          <CardContent
            sx={{
              height: "100%",
              p: 2.5,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Typography variant="h6" gutterBottom>
              Rashodi po kategorijama (mesec)
            </Typography>
            <Box sx={{ flexGrow: 1, minHeight: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseCategoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={96}
                    paddingAngle={4}
                  >
                    {expenseCategoryData.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={EXPENSE_COLORS[idx % EXPENSE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val) => formatMoney(val, displayCurrency)}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} lg={6}>
        <Card sx={{ height: 390 }}>
          <CardContent
            sx={{
              height: "100%",
              p: 2.5,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Typography variant="h6" gutterBottom>
              Prihodi po kategorijama (mesec)
            </Typography>
            <Box sx={{ flexGrow: 1, minHeight: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={incomeCategoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={96}
                    paddingAngle={4}
                  >
                    {incomeCategoryData.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={INCOME_COLORS[idx % INCOME_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val) => formatMoney(val, displayCurrency)}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} lg={6}>
        <Card sx={{ height: 370 }}>
          <CardContent
            sx={{
              height: "100%",
              p: 2.5,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Typography variant="h6" gutterBottom>
              Rashodi po kategorijama (stubičasti prikaz)
            </Typography>
            <Box sx={{ flexGrow: 1, minHeight: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={expenseCategoryData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={tooltipBorder}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: axisColor, fontSize: 12 }}
                  />
                  <YAxis tick={{ fill: axisColor, fontSize: 12 }} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val) => formatMoney(val, displayCurrency)}
                  />
                  <Bar
                    dataKey="value"
                    name="Rashodi"
                    fill="#ef4444"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} lg={6}>
        <Card sx={{ height: 370 }}>
          <CardContent
            sx={{
              height: "100%",
              p: 2.5,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Typography variant="h6" gutterBottom>
              Prihodi po kategorijama (stubičasti prikaz)
            </Typography>
            <Box sx={{ flexGrow: 1, minHeight: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={incomeCategoryData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={tooltipBorder}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: axisColor, fontSize: 12 }}
                  />
                  <YAxis tick={{ fill: axisColor, fontSize: 12 }} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val) => formatMoney(val, displayCurrency)}
                  />
                  <Bar
                    dataKey="value"
                    name="Prihodi"
                    fill="#10b981"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12}>
        <Card sx={{ height: 370 }}>
          <CardContent
            sx={{
              height: "100%",
              p: 2.5,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Typography variant="h6" gutterBottom>
              Kumulativni trend prihoda, rashoda i salda
            </Typography>
            <Box sx={{ flexGrow: 1, minHeight: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cumulativeTrendData}>
                  <defs>
                    <linearGradient id="saldoFill" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor="#2563eb"
                        stopOpacity={0.35}
                      />
                      <stop
                        offset="95%"
                        stopColor="#2563eb"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={tooltipBorder}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: axisColor, fontSize: 12 }}
                  />
                  <YAxis tick={{ fill: axisColor, fontSize: 12 }} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val) => formatMoney(val, displayCurrency)}
                  />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="prihodi"
                    name="Prihodi"
                    stroke="#10b981"
                    strokeWidth={2}
                    fill="none"
                  />
                  <Area
                    type="monotone"
                    dataKey="rashodi"
                    name="Rashodi"
                    stroke="#ef4444"
                    strokeWidth={2}
                    fill="none"
                  />
                  <Area
                    type="monotone"
                    dataKey="saldo"
                    name="Saldo"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    fill="url(#saldoFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </Box>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
}
