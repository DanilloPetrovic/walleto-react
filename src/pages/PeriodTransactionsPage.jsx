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
import { listUserTransactions, getCurrencies } from "../api/transactionApi";
import {
  buildRateMap,
  convertAmount,
  sumTransactionsConverted,
  formatMoney,
} from "../utils/currency";
import LoadingScreen from "../components/LoadingScreen";

const PERIOD_LABELS = {
  all: "Sve",
  day: "Dan",
  week: "Nedelja",
  month: "Mesec",
  range: "Raspon",
};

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
  const d = parseDateSafe(tx);
  return d ? d.getTime() : 0;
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

function getCurrencyCode(tx, currencies) {
  if (tx?.currency?.code) return String(tx.currency.code).toUpperCase();
  if (tx?.currencyCode) return String(tx.currencyCode).toUpperCase();
  const match = (currencies || []).find(
    (c) => Number(c.id) === Number(tx?.currencyId),
  );
  return match?.code ? String(match.code).toUpperCase() : "RSD";
}

function toLocalMonthKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function toLocalDayKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseLocalYmd(ymd) {
  if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export default function PeriodTransactionsPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { displayCurrency } = usePreferences();

  const txType = searchParams.get("type") === "income" ? "income" : "expense";
  const periodParam = searchParams.get("period");
  const period = ["all", "day", "week", "month", "range"].includes(periodParam)
    ? periodParam
    : "month";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [transactions, setTransactions] = useState([]);
  const [currencies, setCurrencies] = useState([]);

  const loadPeriodData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError("");
    try {
      const [txRes, currRes] = await Promise.all([
        listUserTransactions(user.id),
        getCurrencies(),
      ]);
      setTransactions(Array.isArray(txRes) ? txRes : []);
      setCurrencies(currRes?.currency || []);
    } catch (err) {
      setError(err.response?.data?.message || "Greska pri ucitavanju stavki.");
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadPeriodData();
  }, [loadPeriodData]);

  const rateMap = useMemo(() => buildRateMap(currencies), [currencies]);

  const items = useMemo(() => {
    const monthParam = searchParams.get("month");
    const dateParam = searchParams.get("date");
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");

    const fromBound = parseLocalYmd(fromParam);
    const toBound = parseLocalYmd(toParam);
    if (toBound) toBound.setHours(23, 59, 59, 999);

    const fallbackMonth = toLocalMonthKey(new Date());
    const targetMonth =
      monthParam && /^\d{4}-\d{2}$/.test(monthParam)
        ? monthParam
        : fallbackMonth;

    return transactions
      .map((tx) => ({
        ...tx,
        currencyId: normalizeCurrencyId(tx, currencies),
      }))
      .filter((tx) => {
        if (tx.transactionType !== txType) return false;
        if (period === "all") return true;

        const d = parseDateSafe(tx);
        if (!d) return false;

        if (period === "month") {
          return toLocalMonthKey(d) === targetMonth;
        }

        if (period === "day") {
          const targetDay = dateParam || toLocalDayKey(new Date());
          return toLocalDayKey(d) === targetDay;
        }

        if (fromBound && d < fromBound) return false;
        if (toBound && d > toBound) return false;
        return true;
      })
      .sort((a, b) => getTxTime(b) - getTxTime(a));
  }, [transactions, currencies, searchParams, txType, period]);

  const periodBadgeLabel = useMemo(() => {
    if (period === "month" && searchParams.get("month")) {
      return searchParams.get("month");
    }
    if (period === "day" && searchParams.get("date")) {
      return searchParams.get("date");
    }
    if (
      period === "range" &&
      searchParams.get("from") &&
      searchParams.get("to")
    ) {
      return `${searchParams.get("from")} - ${searchParams.get("to")}`;
    }
    return PERIOD_LABELS[period];
  }, [period, searchParams]);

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
                  label={periodBadgeLabel}
                  sx={{ height: 22, borderRadius: 1.5, fontWeight: 600 }}
                />
              </Stack>
              <Typography variant="body2" color="text.secondary">
                {items.length} {items.length === 1 ? "stavka" : "stavki"} /{" "}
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
                  Ukupno u periodu ({periodBadgeLabel})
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
            message="Ucitavanje transakcija za period..."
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
