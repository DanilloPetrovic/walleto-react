import React, { useMemo } from "react";
import { Grid, Card, CardContent, Typography, Box } from "@mui/material";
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

const PIE_COLORS = [
  "#0f766e",
  "#2563eb",
  "#d97706",
  "#dc2626",
  "#7c3aed",
  "#059669",
  "#db2777",
  "#4f46e5",
];

export default function AnalyticsCharts({
  displayCurrency,
  rateMap,
  transactions,
  monthIncomes,
  monthExpenses,
  todayExpenseConverted,
  todayIncomeConverted,
  weekExpenseConverted,
  weekIncomeConverted,
  monthExpenseConverted,
  monthIncomeConverted,
}) {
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

  const categoryBreakdownData = useMemo(() => {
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

  const cumulativeTrendData = useMemo(() => {
    const ordered = [...transactions].sort(
      (a, b) => new Date(a.date) - new Date(b.date),
    );
    let runningBalance = 0;
    const byDay = {};

    ordered.forEach((tx) => {
      const converted = convertAmount(
        tx.amount,
        tx.currencyId,
        displayCurrency,
        rateMap,
      );
      runningBalance +=
        tx.transactionType === "income" ? converted : -converted;
      const dayKey = new Date(tx.date).toLocaleDateString("sr-RS", {
        day: "2-digit",
        month: "2-digit",
      });
      byDay[dayKey] = {
        date: dayKey,
        saldo: Number(runningBalance.toFixed(2)),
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

  return (
    <Grid container spacing={2.5} sx={{ mt: 0.5 }}>
      <Grid item xs={12} lg={7}>
        <Card sx={{ height: 380 }}>
          <CardContent
            sx={{ height: "100%", display: "flex", flexDirection: "column" }}
          >
            <Typography variant="h6" gutterBottom>
              Odnos prihoda i rashoda po periodima
            </Typography>
            <Box sx={{ flexGrow: 1, minHeight: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={periodComparisonData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="period" />
                  <YAxis />
                  <Tooltip
                    formatter={(val) => formatMoney(val, displayCurrency)}
                  />
                  <Legend />
                  <Bar
                    dataKey="prihodi"
                    name="Prihodi"
                    fill="#0f766e"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="rashodi"
                    name="Rashodi"
                    fill="#ef4444"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} lg={5}>
        <Card sx={{ height: 380 }}>
          <CardContent
            sx={{ height: "100%", display: "flex", flexDirection: "column" }}
          >
            <Typography variant="h6" gutterBottom>
              Struktura rashoda po kategorijama (mesec)
            </Typography>
            <Box sx={{ flexGrow: 1, minHeight: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryBreakdownData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={96}
                    paddingAngle={3}
                  >
                    {categoryBreakdownData.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={PIE_COLORS[idx % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => formatMoney(val, displayCurrency)}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} lg={8}>
        <Card sx={{ height: 360 }}>
          <CardContent
            sx={{ height: "100%", display: "flex", flexDirection: "column" }}
          >
            <Typography variant="h6" gutterBottom>
              Trend kumulativnog salda
            </Typography>
            <Box sx={{ flexGrow: 1, minHeight: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cumulativeTrendData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip
                    formatter={(val) => formatMoney(val, displayCurrency)}
                  />
                  <Area
                    type="monotone"
                    dataKey="saldo"
                    name="Saldo"
                    stroke="#2563eb"
                    fill="#2563eb"
                    fillOpacity={0.2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} lg={4}>
        <Card sx={{ height: 360 }}>
          <CardContent
            sx={{ height: "100%", display: "flex", flexDirection: "column" }}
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
                    outerRadius={88}
                  >
                    <Cell fill="#10b981" />
                    <Cell fill="#f97316" />
                  </Pie>
                  <Tooltip
                    formatter={(val) => formatMoney(val, displayCurrency)}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Box>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
}
