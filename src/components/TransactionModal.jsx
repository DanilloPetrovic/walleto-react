import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  MenuItem,
  Stack,
  Alert,
  Box,
  CircularProgress,
} from "@mui/material";
import QrCodeScannerIcon from "@mui/icons-material/QrCodeScanner";
import { useAuth } from "../context/AuthContext";
import { usePreferences } from "../context/PreferencesContext";
import { scanReceiptQrFromFile } from "../utils/receiptQrParser";

export default function TransactionModal({
  open,
  onClose,
  onSubmit,
  initialData = null,
  categories = { income: [], expense: [] },
  currencies = [],
}) {
  const { user } = useAuth();
  const { displayCurrency } = usePreferences();
  const fileInputRef = useRef(null);

  const [transactionType, setTransactionType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [currencyId, setCurrencyId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState("");
  const [error, setError] = useState("");

  const incomeCategories = useMemo(
    () => categories?.income || [],
    [categories?.income],
  );

  const expenseCategories = useMemo(
    () => categories?.expense || [],
    [categories?.expense],
  );

  const activeCategories = useMemo(
    () => (transactionType === "income" ? incomeCategories : expenseCategories),
    [transactionType, incomeCategories, expenseCategories],
  );

  useEffect(() => {
    if (!open) return;
    setError("");
    setScanMessage("");
    if (initialData) {
      setTransactionType(initialData.transactionType || "expense");
      setAmount(initialData.amount ?? "");
      setCurrencyId(initialData.currencyId ?? currencies[0]?.id ?? "");
      setCategoryId(initialData.categoryId ?? "");
      setDescription(initialData.description || "");
      setDate(
        initialData.date
          ? new Date(initialData.date).toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10),
      );
    } else {
      setTransactionType("expense");
      setAmount("");
      const preferred =
        currencies.find((c) => c.code === displayCurrency) || currencies[0];
      setCurrencyId(preferred?.id ?? "");
      setCategoryId(expenseCategories[0]?.id ?? "");
      setDescription("");
      setDate(new Date().toISOString().slice(0, 10));
    }
  }, [open, initialData, currencies, displayCurrency, expenseCategories]);

  useEffect(() => {
    if (!activeCategories.length) return;
    if (
      !activeCategories.some((cat) => String(cat.id) === String(categoryId))
    ) {
      setCategoryId(activeCategories[0].id);
    }
  }, [activeCategories, categoryId]);

  const handleReceiptFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError("");
    setScanMessage("");
    setScanning(true);

    try {
      const parsed = await scanReceiptQrFromFile(file, currencies);
      setTransactionType("expense");
      if (parsed.amount) {
        setAmount(String(parsed.amount));
      }
      if (parsed.currencyId) {
        setCurrencyId(parsed.currencyId);
      }
      if (parsed.date) {
        setDate(parsed.date);
      }
      if (parsed.description) {
        setDescription(parsed.description);
      }
      setScanMessage("Podaci sa QR koda su učitani u formu.");
    } catch (err) {
      setError(err.message || "Greška pri skeniranju QR koda.");
    } finally {
      setScanning(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setError("Unesi ispravan iznos veći od 0.");
      return;
    }
    if (!categoryId) {
      setError("Izaberi kategoriju.");
      return;
    }
    if (!currencyId) {
      setError("Izaberi valutu.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        userId: user.id,
        transactionType,
        amount: numericAmount,
        currencyId: Number(currencyId),
        categoryId: Number(categoryId),
        description: description.trim(),
        date: new Date(date).toISOString(),
      });
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message || "Čuvanje transakcije nije uspelo.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit}>
        <DialogTitle>
          {initialData ? "Izmeni transakciju" : "Nova transakcija"}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            {scanMessage && <Alert severity="success">{scanMessage}</Alert>}

            <Box>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                onChange={handleReceiptFileChange}
              />
              <Button
                type="button"
                variant="outlined"
                startIcon={
                  scanning ? (
                    <CircularProgress size={18} />
                  ) : (
                    <QrCodeScannerIcon />
                  )
                }
                onClick={() => fileInputRef.current?.click()}
                disabled={submitting || scanning}
                fullWidth
              >
                {scanning
                  ? "Skeniranje QR koda..."
                  : "Skeniraj QR kod sa računa"}
              </Button>
            </Box>

            <TextField
              select
              label="Tip transakcije"
              value={transactionType}
              onChange={(e) => setTransactionType(e.target.value)}
              fullWidth
            >
              <MenuItem value="expense">Rashod</MenuItem>
              <MenuItem value="income">Prihod</MenuItem>
            </TextField>

            <TextField
              label="Iznos"
              type="number"
              inputProps={{ step: "any", min: "0" }}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              fullWidth
            />

            <TextField
              select
              label="Valuta"
              value={currencyId}
              onChange={(e) => setCurrencyId(e.target.value)}
              required
              fullWidth
            >
              {currencies.map((curr) => (
                <MenuItem key={curr.id} value={curr.id}>
                  {curr.code} ({curr.symbol})
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Kategorija"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              required
              fullWidth
            >
              {activeCategories.map((cat) => (
                <MenuItem key={cat.id} value={cat.id}>
                  {cat.name}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Datum"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              required
              fullWidth
            />

            <TextField
              label="Opis"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              multiline
              rows={2}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} disabled={submitting || scanning}>
            Otkaži
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting || scanning}
          >
            {submitting ? "Čuvanje..." : "Sačuvaj"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
