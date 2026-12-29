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
import AppShell from "../components/AppShell";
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

  if (typeof candidate === "string") {
    const isoMatch = candidate.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      return new Date(
        Number(isoMatch[1]),
        Number(isoMatch[2]) - 1,
        Number(isoMatch[3]),
      ).toLocaleDateString("sr-RS");
    }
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

function getCurrencyCode(tx, currencies) {
  if (tx?.currency?.code) return String(tx.currency.code).toUpperCase();
  if (tx?.currencyCode) return String(tx.currencyCode).toUpperCase();
  const match = (currencies || []).find(
    (c) => Number(c.id) === Number(tx?.currencyId),
  );
  return match?.code ? String(match.code).toUpperCase() : "RSD";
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

  const rateMap = useMemo(() => buildRateMap(currencies), [currencies]);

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
    <AppShell>
      <Stack
        spacing={1.75}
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
            gap: 1.5,
          }}
        >
          <Stack direction="row" spacing={1.25} alignItems="center">
            <Button
              variant="outlined"
              size="small"
              startIcon={<ArrowBackIcon />}
              onClick={() => navigate(-1)}
              sx={{ borderRadius: 1.5, flexShrink: 0 }}
            >
              Nazad
            </Button>
            <Box>
              <Stack direction="row" spacing={1} alignItems="center">
                <Typography variant="h5" fontWeight={700}>
                  {isIncome ? "Prihodi" : "Rashodi"}
                </Typography>
                <Chip
                  size="small"
                  label={PERIOD_LABELS[period]}
                  sx={{ height: 22, borderRadius: 1.5, fontWeight: 600 }}
                />
              </Stack>
              <Typography variant="body2" color="text.secondary">
                {items.length} {items.length === 1 ? "stavka" : "stavki"} •{" "}
                {displayCurrency}
              </Typography>
            </Box>
          </Stack>
        </Box>

        <Card
          sx={{
            borderRadius: 1.5,
            border: "1px solid",
            borderColor: "divider",
            background: `linear-gradient(135deg, ${alpha(accent, 0.08)}, ${alpha(
              theme.palette.background.paper,
              0.92,
            )})`,
          }}
        >
          <CardContent
            sx={{
              p: { xs: 1.5, sm: 2.25 },
              "&:last-child": { pb: { xs: 1.5, sm: 2.25 } },
            }}
          >
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              gap={1.5}
            >
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Ukupno u periodu ({PERIOD_LABELS[period]})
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

              <Chip
                size="small"
                color={isIncome ? "success" : "error"}
                variant="outlined"
                label={isIncome ? "Prihod" : "Rashod"}
                sx={{ borderRadius: 1.5, fontWeight: 600, marginLeft: "10px" }}
              />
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
          <Card
            sx={{
              borderRadius: 2,
              border: "1px solid",
              borderColor: "divider",
            }}
          >
            <CardContent sx={{ py: 4.5, textAlign: "center" }}>
              <Typography variant="body2" color="text.secondary">
                Nema {isIncome ? "prihoda" : "rashoda"} u izabranom periodu.
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <>
            <Stack spacing={1} sx={{ display: { xs: "flex", md: "none" } }}>
              {items.map((tx, idx) => {
                const origCode = getCurrencyCode(tx, currencies);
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
                      borderRadius: 2,
                      border: "1px solid",
                      borderColor: "divider",
                    }}
                  >
                    <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 } }}>
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "flex-start",
                          justifyContent: "space-between",
                          gap: 1.25,
                        }}
                      >
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1.15,
                            minWidth: 0,
                            flex: 1,
                          }}
                        >
                          <Box
                            sx={{
                              width: 36,
                              height: 36,
                              borderRadius: 1.5,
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
                          {origCode !== displayCurrency && (
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{ display: "block" }}
                            >
                              {formatMoney(tx.amount, origCode)}
                            </Typography>
                          )}
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: "block" }}
                          >
                            {formatTxDate(tx)}
                          </Typography>
                        </Box>
                      </Box>

                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          mt: 1,
                          pt: 0.85,
                          borderTop: "1px solid",
                          borderColor: alpha(theme.palette.divider, 0.6),
                        }}
                      >
                        <Chip
                          size="small"
                          color={isIncome ? "success" : "error"}
                          variant="outlined"
                          label={isIncome ? "Prihod" : "Rashod"}
                          sx={{
                            height: 21,
                            borderRadius: 1.5,
                            fontWeight: 600,
                          }}
                        />
                        <Typography variant="caption" color="text.secondary">
                          {origCode}
                        </Typography>
                      </Box>
                    </CardContent>
                  </Card>
                );
              })}
            </Stack>

            <Card
              sx={{
                display: { xs: "none", md: "block" },
                borderRadius: 2,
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
                      <TableCell align="right">Originalni iznos</TableCell>
                      <TableCell align="right">
                        Iznos ({displayCurrency})
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {items.map((tx, idx) => {
                      const origCode = getCurrencyCode(tx, currencies);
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
                              sx={{ borderRadius: 1.5, fontWeight: 600 }}
                            />
                          </TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>
                            {catName}
                          </TableCell>
                          <TableCell>{tx.description || "-"}</TableCell>
                          <TableCell>{formatTxDate(tx)}</TableCell>
                          <TableCell align="right">
                            {isIncome ? "+" : "-"}
                            {formatMoney(tx.amount, origCode)}
                          </TableCell>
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
    </AppShell>
  );
}
