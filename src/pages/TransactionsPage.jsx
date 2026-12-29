import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Chip,
  Stack,
  Alert,
  Grid,
  alpha,
  useTheme,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import { useAuth } from "../context/AuthContext";
import { usePreferences } from "../context/PreferencesContext";
import {
  listUserTransactions,
  createTransaction,
  editTransaction,
  deleteTransaction,
  getTransactionCategories,
  getCurrencies,
} from "../api/transactionApi";
import { buildRateMap, convertAmount, formatMoney } from "../utils/currency";
import TransactionModal from "../components/TransactionModal";
import ConfirmDeleteDialog from "../components/ConfirmDeleteDialog";
import LoadingScreen from "../components/LoadingScreen";

function formatTxDate(tx) {
  const candidate = tx?.transactionDate || tx?.date || tx?.createdAt;
  if (!candidate) return "-";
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
  return Number.isNaN(parsed.getTime())
    ? "-"
    : parsed.toLocaleDateString("sr-RS");
}

export default function TransactionsPage() {
  const theme = useTheme();
  const { user } = useAuth();
  const { displayCurrency } = usePreferences();

  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState({ income: [], expense: [] });
  const [currencies, setCurrencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [deletingTx, setDeletingTx] = useState(null);
  const [deletingLoading, setDeletingLoading] = useState(false);

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError("");
    try {
      const [txRes, catRes, currRes] = await Promise.all([
        listUserTransactions(user.id),
        getTransactionCategories(user.id),
        getCurrencies(),
      ]);
      setTransactions(Array.isArray(txRes) ? txRes : []);
      setCategories({
        income: catRes?.incomeCategories || [],
        expense: catRes?.expenseCategories || [],
      });
      setCurrencies(currRes?.currency || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Greška pri učitavanju transakcija.",
      );
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const rateMap = buildRateMap(currencies);

  const allCategoryNames = useMemo(() => {
    const names = new Set();
    [...(categories.income || []), ...(categories.expense || [])].forEach((c) =>
      names.add(c.name),
    );
    transactions.forEach((t) => t.category && names.add(t.category));
    return Array.from(names);
  }, [categories, transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (typeFilter !== "all" && tx.transactionType !== typeFilter)
        return false;
      if (categoryFilter !== "all" && tx.category !== categoryFilter)
        return false;
      if (
        search.trim() &&
        !(tx.description || "").toLowerCase().includes(search.toLowerCase()) &&
        !(tx.category || "").toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [transactions, typeFilter, categoryFilter, search]);

  const handleSubmit = async (payload) => {
    if (editingTx) {
      await editTransaction(editingTx.id, {
        ...payload,
        transactionType: editingTx.transactionType,
      });
    } else {
      await createTransaction(payload);
    }
    setEditingTx(null);
    await loadData();
  };

  const handleConfirmDelete = async () => {
    if (!deletingTx) return;
    setDeletingLoading(true);
    setError("");
    try {
      await deleteTransaction(deletingTx.id, {
        userId: user.id,
        transactionType: deletingTx.transactionType,
      });
      setDeletingTx(null);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Brisanje nije uspelo.");
    } finally {
      setDeletingLoading(false);
    }
  };

  return (
    <Stack
      spacing={2.25}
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
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Transakcije
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {filteredTransactions.length} stavki • {displayCurrency}
          </Typography>
        </Box>
        <Button
          variant="contained"
          size="small"
          startIcon={<AddIcon />}
          onClick={() => {
            setEditingTx(null);
            setModalOpen(true);
          }}
        >
          Nova transakcija
        </Button>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}

      <Card sx={{ borderRadius: 1 }}>
        <CardContent sx={{ p: { xs: 1.5, sm: 2.5 } }}>
          <Grid container spacing={1.5}>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                size="small"
                label="Pretraga opisa ili kategorije"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </Grid>
            <Grid item xs={6} sm={4}>
              <TextField
                fullWidth
                size="small"
                select
                label="Tip"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <MenuItem value="all">Sve</MenuItem>
                <MenuItem value="income">Prihodi</MenuItem>
                <MenuItem value="expense">Rashodi</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={6} sm={4}>
              <TextField
                fullWidth
                size="small"
                select
                label="Kategorija"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <MenuItem value="all">Sve kategorije</MenuItem>
                {allCategoryNames.map((name) => (
                  <MenuItem key={name} value={name}>
                    {name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {loading ? (
        <LoadingScreen fullScreen={false} message="Učitavanje transakcija..." />
      ) : (
        <>
          <Stack spacing={1.25} sx={{ display: { xs: "flex", md: "none" } }}>
            {filteredTransactions.length === 0 ? (
              <Card sx={{ borderRadius: 3 }}>
                <CardContent sx={{ py: 4, textAlign: "center" }}>
                  <Typography variant="body2" color="text.secondary">
                    Nema transakcija za izabrane filtere.
                  </Typography>
                </CardContent>
              </Card>
            ) : (
              filteredTransactions.map((tx) => {
                const isIncome = tx.transactionType === "income";
                const accent = isIncome ? "#059669" : "#dc2626";
                const converted = convertAmount(
                  tx.amount,
                  tx.currencyId,
                  displayCurrency,
                  rateMap,
                );
                return (
                  <Card
                    key={`${tx.transactionType}-${tx.id}`}
                    sx={{
                      borderRadius: 1,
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
                              {tx.category}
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
                        <Stack direction="row" spacing={0.5}>
                          <IconButton
                            size="small"
                            onClick={() => {
                              setEditingTx(tx);
                              setModalOpen(true);
                            }}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => setDeletingTx(tx)}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Stack>
                      </Box>
                    </CardContent>
                  </Card>
                );
              })
            )}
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
                    <TableCell align="right">
                      Iznos ({displayCurrency})
                    </TableCell>
                    <TableCell align="right">Akcije</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredTransactions.map((tx) => {
                    const isIncome = tx.transactionType === "income";
                    const converted = convertAmount(
                      tx.amount,
                      tx.currencyId,
                      displayCurrency,
                      rateMap,
                    );
                    return (
                      <TableRow key={`${tx.transactionType}-${tx.id}`}>
                        <TableCell>
                          <Chip
                            size="small"
                            color={isIncome ? "success" : "error"}
                            label={isIncome ? "Prihod" : "Rashod"}
                          />
                        </TableCell>
                        <TableCell>{tx.category}</TableCell>
                        <TableCell>{tx.description || "-"}</TableCell>
                        <TableCell>{formatTxDate(tx)}</TableCell>
                        <TableCell align="right">
                          {formatMoney(converted, displayCurrency)}
                        </TableCell>
                        <TableCell align="right">
                          <IconButton
                            size="small"
                            onClick={() => {
                              setEditingTx(tx);
                              setModalOpen(true);
                            }}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => setDeletingTx(tx)}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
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

      <TransactionModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        onSubmit={handleSubmit}
        initialData={editingTx}
        categories={categories}
        currencies={currencies}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingTx)}
        title="Obriši transakciju"
        description={
          deletingTx
            ? `Da li ste sigurni da želite da obrišete transakciju "${deletingTx.category}" (${formatMoney(
                convertAmount(
                  deletingTx.amount,
                  deletingTx.currencyId,
                  displayCurrency,
                  rateMap,
                ),
                displayCurrency,
              )})?`
            : ""
        }
        loading={deletingLoading}
        onClose={() => {
          if (!deletingLoading) setDeletingTx(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </Stack>
  );
}
