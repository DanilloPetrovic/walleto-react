import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Tabs,
  Tab,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Stack,
  Alert,
  Grid,
  alpha,
  useTheme,
} from "@mui/material";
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

function formatTxDate(tx) {
  const parsed = parseDateSafe(tx);
  if (!parsed) return "Bez datuma";
  return parsed.toLocaleDateString("sr-RS");
}

function getCurrencyCode(tx, currencies) {
  if (tx?.currency?.code) return String(tx.currency.code).toUpperCase();
  if (tx?.currencyCode) return String(tx.currencyCode).toUpperCase();
  const match = (currencies || []).find(
    (c) => Number(c.id) === Number(tx?.currencyId),
  );
  return match?.code ? String(match.code).toUpperCase() : "RSD";
}

export default function HistoryPage() {
  const theme = useTheme();
  const { user } = useAuth();
  const { displayCurrency } = usePreferences();

  const now = useMemo(() => new Date(), []);
  const [mode, setMode] = useState("month");
  const [selectedMonth, setSelectedMonth] = useState(() => toIsoMonth(now));
  const [selectedWeekDate, setSelectedWeekDate] = useState(() =>
    toIsoDate(now),
  );
  const [selectedDay, setSelectedDay] = useState(() => toIsoDate(now));
  const [rangeFrom, setRangeFrom] = useState(() => toIsoDate(now));
  const [rangeTo, setRangeTo] = useState(() => toIsoDate(now));
  const [typeFilter, setTypeFilter] = useState("all");

  const [transactions, setTransactions] = useState([]);
  const [currencies, setCurrencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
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
      setError(
        err.response?.data?.message || "Greška pri učitavanju istorije.",
      );
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const rateMap = useMemo(() => buildRateMap(currencies), [currencies]);

  const periodRangeLabel = useMemo(() => {
    if (mode === "month") {
      const [y, m] = (selectedMonth || toIsoMonth(now)).split("-");
      return `${m}.${y}`;
    }
    if (mode === "week") {
      const { start, end } = getIsoWeekBounds(selectedWeekDate);
      return `${start.toLocaleDateString("sr-RS")} – ${end.toLocaleDateString("sr-RS")}`;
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
    return `${fromLabel} – ${toLabel}`;
  }, [
    mode,
    selectedMonth,
    selectedWeekDate,
    selectedDay,
    rangeFrom,
    rangeTo,
    now,
  ]);

  const filteredTransactions = useMemo(() => {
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
    } else {
      startBound = rangeFrom ? new Date(`${rangeFrom}T00:00:00`) : null;
      endBound = rangeTo ? new Date(`${rangeTo}T23:59:59.999`) : null;
    }

    return transactions
      .filter((tx) => {
        if (typeFilter !== "all" && tx.transactionType !== typeFilter) {
          return false;
        }
        const txDate = parseDateSafe(tx);
        if (!txDate) return false;
        if (
          startBound &&
          !Number.isNaN(startBound.getTime()) &&
          txDate < startBound
        ) {
          return false;
        }
        if (
          endBound &&
          !Number.isNaN(endBound.getTime()) &&
          txDate > endBound
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const da = parseDateSafe(a)?.getTime() || 0;
        const db = parseDateSafe(b)?.getTime() || 0;
        return db - da;
      });
  }, [
    transactions,
    mode,
    selectedMonth,
    selectedWeekDate,
    selectedDay,
    rangeFrom,
    rangeTo,
    typeFilter,
    now,
  ]);

  const incomeTotal = useMemo(
    () =>
      sumTransactionsConverted(
        filteredTransactions.filter((t) => t.transactionType === "income"),
        displayCurrency,
        rateMap,
      ),
    [filteredTransactions, displayCurrency, rateMap],
  );

  const expenseTotal = useMemo(
    () =>
      sumTransactionsConverted(
        filteredTransactions.filter((t) => t.transactionType === "expense"),
        displayCurrency,
        rateMap,
      ),
    [filteredTransactions, displayCurrency, rateMap],
  );

  const netTotal = incomeTotal - expenseTotal;

  return (
    <AppShell>
      <Stack
        spacing={2.25}
        sx={{
          width: "100%",
          maxWidth: "100%",
          overflowX: "hidden",
          pb: { xs: "calc(96px + env(safe-area-inset-bottom))", md: 3 },
        }}
      >
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Istorija transakcija
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {filteredTransactions.length} stavki • {periodRangeLabel} •{" "}
            {displayCurrency}
          </Typography>
        </Box>

        <Card sx={{ borderRadius: 3 }}>
          <CardContent sx={{ p: { xs: 1.5, sm: 2.5 } }}>
            <Stack spacing={2}>
              <Tabs
                value={mode}
                onChange={(_, val) => setMode(val)}
                variant="scrollable"
                scrollButtons="auto"
              >
                <Tab value="month" label="Mesec" />
                <Tab value="week" label="Nedelja" />
                <Tab value="day" label="Dan" />
                <Tab value="range" label="Raspon od–do" />
              </Tabs>

              <Grid container spacing={1.5} alignItems="center">
                {mode === "month" && (
                  <Grid item xs={12} sm={6} md={4}>
                    <TextField
                      fullWidth
                      size="small"
                      type="month"
                      label="Izaberi mesec"
                      InputLabelProps={{ shrink: true }}
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(e.target.value)}
                    />
                  </Grid>
                )}

                {mode === "week" && (
                  <Grid item xs={12} sm={6} md={4}>
                    <TextField
                      fullWidth
                      size="small"
                      type="date"
                      label="Datum u nedelji (Pon–Ned)"
                      InputLabelProps={{ shrink: true }}
                      value={selectedWeekDate}
                      onChange={(e) => setSelectedWeekDate(e.target.value)}
                    />
                  </Grid>
                )}

                {mode === "day" && (
                  <Grid item xs={12} sm={6} md={4}>
                    <TextField
                      fullWidth
                      size="small"
                      type="date"
                      label="Izaberi dan"
                      InputLabelProps={{ shrink: true }}
                      value={selectedDay}
                      onChange={(e) => setSelectedDay(e.target.value)}
                    />
                  </Grid>
                )}

                {mode === "range" && (
                  <>
                    <Grid item xs={6} sm={4} md={3}>
                      <TextField
                        fullWidth
                        size="small"
                        type="date"
                        label="Od"
                        InputLabelProps={{ shrink: true }}
                        value={rangeFrom}
                        onChange={(e) => setRangeFrom(e.target.value)}
                      />
                    </Grid>
                    <Grid item xs={6} sm={4} md={3}>
                      <TextField
                        fullWidth
                        size="small"
                        type="date"
                        label="Do"
                        InputLabelProps={{ shrink: true }}
                        value={rangeTo}
                        onChange={(e) => setRangeTo(e.target.value)}
                      />
                    </Grid>
                  </>
                )}

                <Grid item xs={12} sm={6} md={mode === "range" ? 6 : 8}>
                  <Stack
                    direction="row"
                    justifyContent={{ xs: "flex-start", md: "flex-end" }}
                  >
                    <ToggleButtonGroup
                      exclusive
                      size="small"
                      value={typeFilter}
                      onChange={(_, val) => val && setTypeFilter(val)}
                    >
                      <ToggleButton value="all">Sve</ToggleButton>
                      <ToggleButton value="income">Prihodi</ToggleButton>
                      <ToggleButton value="expense">Rashodi</ToggleButton>
                    </ToggleButtonGroup>
                  </Stack>
                </Grid>
              </Grid>
            </Stack>
          </CardContent>
        </Card>

        <Grid container spacing={1.5}>
          <Grid item xs={12} sm={4}>
            <Card sx={{ borderRadius: 3 }}>
              <CardContent sx={{ p: { xs: 1.5, sm: 2.25 } }}>
                <Typography variant="caption" color="text.secondary">
                  Prihodi u periodu
                </Typography>
                <Typography
                  variant="h6"
                  fontWeight={700}
                  sx={{ color: "#059669" }}
                >
                  +{formatMoney(incomeTotal, displayCurrency)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Card sx={{ borderRadius: 3 }}>
              <CardContent sx={{ p: { xs: 1.5, sm: 2.25 } }}>
                <Typography variant="caption" color="text.secondary">
                  Rashodi u periodu
                </Typography>
                <Typography
                  variant="h6"
                  fontWeight={700}
                  sx={{ color: "#dc2626" }}
                >
                  -{formatMoney(expenseTotal, displayCurrency)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Card sx={{ borderRadius: 3 }}>
              <CardContent sx={{ p: { xs: 1.5, sm: 2.25 } }}>
                <Typography variant="caption" color="text.secondary">
                  Neto razlika
                </Typography>
                <Typography
                  variant="h6"
                  fontWeight={700}
                  sx={{ color: netTotal >= 0 ? "#059669" : "#dc2626" }}
                >
                  {netTotal >= 0 ? "+" : ""}
                  {formatMoney(netTotal, displayCurrency)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {error && <Alert severity="error">{error}</Alert>}

        {loading ? (
          <LoadingScreen fullScreen={false} message="Učitavanje istorije..." />
        ) : filteredTransactions.length === 0 ? (
          <Card sx={{ borderRadius: 3 }}>
            <CardContent sx={{ py: 4, textAlign: "center" }}>
              <Typography variant="body2" color="text.secondary">
                Nema transakcija za izabrani period i filter.
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <>
            <Stack spacing={1.25} sx={{ display: { xs: "flex", md: "none" } }}>
              {filteredTransactions.map((tx, idx) => {
                const isIncome = tx.transactionType === "income";
                const accent = isIncome ? "#059669" : "#dc2626";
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
                    key={`${tx.transactionType}-${tx.id ?? idx}`}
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
                          alignItems: "flex-start",
                          justifyContent: "space-between",
                          gap: 1.25,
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
                              width: 40,
                              height: 40,
                              borderRadius: 2.25,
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
                            {formatMoney(tx.amount, origCode)}
                          </Typography>
                          {origCode !== displayCurrency && (
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{ display: "block" }}
                            >
                              ≈ {formatMoney(converted, displayCurrency)}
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
                          mt: 1.25,
                          pt: 1,
                          borderTop: "1px solid",
                          borderColor: alpha(theme.palette.divider, 0.6),
                        }}
                      >
                        <Chip
                          size="small"
                          color={isIncome ? "success" : "error"}
                          variant="outlined"
                          label={isIncome ? "Prihod" : "Rashod"}
                          sx={{ height: 22, fontWeight: 600 }}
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
                borderRadius: 3,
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
                        Preračunato ({displayCurrency})
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredTransactions.map((tx, idx) => {
                      const isIncome = tx.transactionType === "income";
                      const accent = isIncome ? "#059669" : "#dc2626";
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
                        <TableRow key={`${tx.transactionType}-${tx.id ?? idx}`}>
                          <TableCell>
                            <Chip
                              size="small"
                              color={isIncome ? "success" : "error"}
                              label={isIncome ? "Prihod" : "Rashod"}
                            />
                          </TableCell>
                          <TableCell>{catName}</TableCell>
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
