import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Stack,
  Alert,
  alpha,
  useTheme,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import { useAuth } from "../context/AuthContext";
import { usePreferences } from "../context/PreferencesContext";
import {
  getTodayIE,
  getThisWeekIE,
  getThisMonthIE,
  getCurrencies,
} from "../api/transactionApi";
import {
  buildRateMap,
  convertAmount,
  sumTransactionsConverted,
  formatMoney,
} from "../utils/currency";
import LoadingScreen from "../components/LoadingScreen";

const PERIOD_LABELS = {
  day: "Dan",
  week: "Nedelja",
  month: "Mesec",
};

function formatTxDate(tx) {
  const candidate = tx?.transactionDate || tx?.date || tx?.createdAt;
  if (!candidate) return "Bez datuma";

  if (
    typeof candidate === "string" &&
    /^\d{2}\.\d{2}\.\d{4}$/.test(candidate.trim())
  ) {
    return candidate.trim();
  }

  const parsed = new Date(candidate);
  if (Number.isNaN(parsed.getTime())) {
    return String(candidate).slice(0, 10) || "Bez datuma";
  }

  return parsed.toLocaleDateString("sr-RS");
}

function getTxTime(tx) {
  const candidate = tx?.transactionDate || tx?.date || tx?.createdAt;
  if (!candidate) return 0;
  const time = new Date(candidate).getTime();
  return Number.isNaN(time) ? 0 : time;
}

export default function PeriodTransactionsPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { displayCurrency } = usePreferences();

  const txType = searchParams.get("type") === "income" ? "income" : "expense";
  const periodParam = searchParams.get("period");
  const period = ["day", "week", "month"].includes(periodParam)
    ? periodParam
    : "month";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [todayData, setTodayData] = useState({ incomes: [], expenses: [] });
  const [weekData, setWeekData] = useState({ incomes: [], expenses: [] });
  const [monthData, setMonthData] = useState({ incomes: [], expenses: [] });
  const [currencies, setCurrencies] = useState([]);

  const loadPeriodData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError("");
    try {
      const [todayRes, weekRes, monthRes, currRes] = await Promise.all([
        getTodayIE(user.id),
        getThisWeekIE(user.id),
        getThisMonthIE(user.id),
        getCurrencies(),
      ]);
      setTodayData(todayRes || { incomes: [], expenses: [] });
      setWeekData(weekRes || { incomes: [], expenses: [] });
      setMonthData(monthRes || { incomes: [], expenses: [] });
      setCurrencies(currRes?.currency || []);
    } catch (err) {
      setError(err.response?.data?.message || "Greška pri učitavanju stavki.");
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadPeriodData();
  }, [loadPeriodData]);

  const rateMap = buildRateMap(currencies);

  const items = useMemo(() => {
    const source =
      period === "day" ? todayData : period === "week" ? weekData : monthData;
    const list =
      txType === "income" ? source?.incomes || [] : source?.expenses || [];
    return [...list].sort((a, b) => getTxTime(b) - getTxTime(a));
  }, [period, txType, todayData, weekData, monthData]);

  const totalConverted = useMemo(
    () => sumTransactionsConverted(items, displayCurrency, rateMap),
    [items, displayCurrency, rateMap],
  );

  const isIncome = txType === "income";
  const accent = isIncome ? "#059669" : "#dc2626";

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: 960,
        mx: "auto",
        px: { xs: 0.5, sm: 1 },
        pb: { xs: "calc(96px + env(safe-area-inset-bottom))", md: 4 },
      }}
    >
      <Stack spacing={2.5}>
        <Card
          sx={{
            borderRadius: 3,
            border: "1px solid",
            borderColor: "divider",
            background: `linear-gradient(135deg, ${alpha(accent, 0.09)}, ${alpha(
              theme.palette.background.paper,
              0.9,
            )})`,
          }}
        >
          <CardContent sx={{ p: { xs: 2, sm: 2.75 } }}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", sm: "center" }}
              spacing={2}
            >
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<ArrowBackIcon />}
                  onClick={() => navigate(-1)}
                  sx={{ borderRadius: 2, flexShrink: 0 }}
                >
                  Nazad
                </Button>
                <Box>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="h6" fontWeight={700}>
                      {isIncome ? "Prihodi" : "Rashodi"}
                    </Typography>
                    <Chip
                      size="small"
                      label={PERIOD_LABELS[period]}
                      sx={{ fontWeight: 600 }}
                    />
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    {items.length} {items.length === 1 ? "stavka" : "stavki"} u
                    izabranom periodu
                  </Typography>
                </Box>
              </Stack>

              <Box sx={{ textAlign: { xs: "left", sm: "right" } }}>
                <Typography variant="caption" color="text.secondary">
                  Ukupno ({displayCurrency})
                </Typography>
                <Typography
                  variant="h6"
                  fontWeight={700}
                  sx={{ color: accent, lineHeight: 1.2 }}
                >
                  {isIncome ? "+" : "-"}
                  {formatMoney(totalConverted, displayCurrency)}
                </Typography>
              </Box>
            </Stack>
          </CardContent>
        </Card>

        {error && <Alert severity="error">{error}</Alert>}

        {loading ? (
          <LoadingScreen
            fullScreen={false}
            message="Učitavanje transakcija za period..."
          />
        ) : items.length === 0 ? (
          <Card sx={{ borderRadius: 3 }}>
            <CardContent sx={{ py: 5, textAlign: "center" }}>
              <Typography variant="body2" color="text.secondary">
                Nema {isIncome ? "prihoda" : "rashoda"} u izabranom periodu.
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <>
            <Stack spacing={1.25} sx={{ display: { xs: "flex", md: "none" } }}>
              {items.map((tx, idx) => {
                const converted = convertAmount(
                  tx.amount,
                  tx.currencyId,
                  displayCurrency,
                  rateMap,
                );
                const catName =
                  tx.category?.name ||
                  tx.categoryName ||
                  tx.category ||
                  "Ostalo";
                return (
                  <Card
                    key={`${txType}-${tx.id ?? idx}`}
                    sx={{
                      borderRadius: 3,
                      border: "1px solid",
                      borderColor: "divider",
                    }}
                  >
                    <CardContent sx={{ p: 1.75, "&:last-child": { pb: 1.75 } }}>
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 1.5,
                        }}
                      >
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1.25,
                            minWidth: 0,
                            flex: 1,
                          }}
                        >
                          <Box
                            sx={{
                              width: 38,
                              height: 38,
                              borderRadius: 2,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              flexShrink: 0,
                              bgcolor: alpha(accent, 0.14),
                              color: accent,
                            }}
                          >
                            {isIncome ? (
                              <ArrowUpwardIcon fontSize="small" />
                            ) : (
                              <ArrowDownwardIcon fontSize="small" />
                            )}
                          </Box>
                          <Box sx={{ minWidth: 0, flex: 1 }}>
                            <Typography
                              variant="subtitle2"
                              fontWeight={700}
                              noWrap
                            >
                              {catName}
                            </Typography>
                            <Typography
                              variant="body2"
                              color="text.secondary"
                              noWrap
                              sx={{ fontSize: "0.78rem" }}
                            >
                              {tx.description || "Bez opisa"}
                            </Typography>
                          </Box>
                        </Box>

                        <Box sx={{ textAlign: "right", flexShrink: 0 }}>
                          <Typography
                            variant="subtitle2"
                            fontWeight={700}
                            sx={{ color: accent, whiteSpace: "nowrap" }}
                          >
                            {isIncome ? "+" : "-"}
                            {formatMoney(converted, displayCurrency)}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {formatTxDate(tx)}
                          </Typography>
                        </Box>
                      </Box>
                    </CardContent>
                  </Card>
                );
              })}
            </Stack>

            <Card
              sx={{
                display: { xs: "none", md: "block" },
                borderRadius: 3,
                border: "1px solid",
                borderColor: "divider",
              }}
            >
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Tip</TableCell>
                      <TableCell>Kategorija</TableCell>
                      <TableCell>Opis</TableCell>
                      <TableCell>Datum</TableCell>
                      <TableCell align="right">
                        Iznos ({displayCurrency})
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {items.map((tx, idx) => {
                      const converted = convertAmount(
                        tx.amount,
                        tx.currencyId,
                        displayCurrency,
                        rateMap,
                      );
                      const catName =
                        tx.category?.name ||
                        tx.categoryName ||
                        tx.category ||
                        "Ostalo";
                      return (
                        <TableRow key={`${txType}-${tx.id ?? idx}`} hover>
                          <TableCell>
                            <Chip
                              size="small"
                              color={isIncome ? "success" : "error"}
                              variant="outlined"
                              label={isIncome ? "Prihod" : "Rashod"}
                            />
                          </TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>
                            {catName}
                          </TableCell>
                          <TableCell>{tx.description || "-"}</TableCell>
                          <TableCell>{formatTxDate(tx)}</TableCell>
                          <TableCell
                            align="right"
                            sx={{ fontWeight: 700, color: accent }}
                          >
                            {isIncome ? "+" : "-"}
                            {formatMoney(converted, displayCurrency)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </Card>
          </>
        )}
      </Stack>
    </Box>
  );
}
