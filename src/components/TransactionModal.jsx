import React, { useState, useEffect, useRef } from "react";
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
} from "@mui/material";
import QrCodeScannerIcon from "@mui/icons-material/QrCodeScanner";
import { useAuth } from "../context/AuthContext";
import { scanReceiptQrFromFile } from "../utils/receiptQrParser";

const getTodayDateInputValue = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const toDateInputValue = (dateValue) => {
  if (!dateValue) return getTodayDateInputValue();
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return getTodayDateInputValue();
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const resolveDefaultRsdCurrencyId = (currencies = []) => {
  const rsdCurrency = currencies.find(
    (c) => String(c.code).toUpperCase() === "RSD",
  );
  return rsdCurrency ? rsdCurrency.id : 1;
};

export default function TransactionModal({
  open,
  onClose,
  onSubmit,
  initialData,
  categories,
  currencies,
}) {
  const { user } = useAuth();
  const fileInputRef = useRef(null);
  const [transactionType, setTransactionType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [currencyId, setCurrencyId] = useState(() =>
    resolveDefaultRsdCurrencyId(currencies),
  );
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [createdAt, setCreatedAt] = useState(getTodayDateInputValue);
  const [error, setError] = useState("");
  const [scanInfo, setScanInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [scanning, setScanning] = useState(false);

  const activeCategories =
    transactionType === "income"
      ? categories?.income || []
      : categories?.expense || [];

  useEffect(() => {
    if (initialData) {
      setTransactionType(initialData.transactionType || "expense");
      setAmount(String(initialData.amount ?? ""));
      setCurrencyId(
        initialData.currencyId ?? resolveDefaultRsdCurrencyId(currencies),
      );
      setCategoryId(initialData.categoryId ?? "");
      setDescription(initialData.description ?? "");
      setCreatedAt(toDateInputValue(initialData.date || initialData.createdAt));
    } else {
      setTransactionType("expense");
      setAmount("");
      setCurrencyId(resolveDefaultRsdCurrencyId(currencies));
      setCategoryId(categories?.expense?.[0]?.id || "");
      setDescription("");
      setCreatedAt(getTodayDateInputValue());
    }
    setError("");
    setScanInfo("");
  }, [initialData, open, categories, currencies]);

  useEffect(() => {
    if (!initialData && activeCategories.length > 0) {
      const exists = activeCategories.some((c) => c.id === categoryId);
      if (!exists) setCategoryId(activeCategories[0].id);
    }
  }, [transactionType, activeCategories, initialData, categoryId]);

  const handleQrFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setScanning(true);
    setError("");
    setScanInfo("");
    try {
      const parsed = await scanReceiptQrFromFile(file, currencies);
      if (parsed.amount) setAmount(String(parsed.amount));
      if (parsed.currencyId) setCurrencyId(parsed.currencyId);
      if (parsed.date) setCreatedAt(parsed.date);
      if (parsed.description) setDescription(parsed.description);
      setScanInfo(
        parsed.amount
          ? "QR kod je učitan i polja su popunjena. Proveri iznos i kategoriju pre čuvanja."
          : "QR kod je učitan, ali iznos nije bio u samom kodu — upiši ga ručno.",
      );
    } catch (err) {
      setError(err.message || "Nije uspelo čitanje QR koda sa slike.");
    } finally {
      setScanning(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setError("Unesi ispravan iznos veći od 0.");
      return;
    }
    if (!categoryId) {
      setError("Izaberi kategoriju.");
      return;
    }
    if (!createdAt) {
      setError("Izaberi datum transakcije.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const selectedCurrency = currencies.find(
        (c) => c.id === Number(currencyId),
      );
      const toEurValue = Math.round(
        numericAmount * (selectedCurrency?.toEUR ?? 1 / 117),
      );
      const selectedDateIso = new Date(`${createdAt}T12:00:00`).toISOString();

      await onSubmit({
        userId: user.id,
        amount: numericAmount,
        currencyId: Number(currencyId),
        transactionType,
        categoryId: Number(categoryId),
        description: description.trim(),
        toEUR: toEurValue,
        createdAt: selectedDateIso,
      });
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message || "Greška pri čuvanju transakcije.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSave}>
        <DialogTitle>
          {initialData ? "Izmeni transakciju" : "Nova transakcija"}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {!initialData && (
              <Box>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  style={{ display: "none" }}
                  onChange={handleQrFileChange}
                />
                <Button
                  type="button"
                  variant="outlined"
                  startIcon={<QrCodeScannerIcon />}
                  disabled={scanning || submitting}
                  onClick={() => fileInputRef.current?.click()}
                  fullWidth
                >
                  {scanning
                    ? "Skeniram QR kod..."
                    : "Skeniraj QR kod računa (slika)"}
                </Button>
              </Box>
            )}

            {scanInfo && <Alert severity="info">{scanInfo}</Alert>}
            {error && <Alert severity="error">{error}</Alert>}

            <TextField
              select
              label="Tip transakcije"
              value={transactionType}
              disabled={Boolean(initialData)}
              onChange={(e) => setTransactionType(e.target.value)}
            >
              <MenuItem value="expense">Rashod</MenuItem>
              <MenuItem value="income">Prihod</MenuItem>
            </TextField>

            <TextField
              label="Iznos"
              type="number"
              inputProps={{ step: "0.01", min: "0.01" }}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />

            <TextField
              select
              label="Valuta"
              value={currencyId}
              onChange={(e) => setCurrencyId(Number(e.target.value))}
            >
              {(currencies.length
                ? currencies
                : [
                    { id: 1, code: "RSD", symbol: "RSD" },
                    { id: 2, code: "EUR", symbol: "€" },
                    { id: 3, code: "USD", symbol: "$" },
                  ]
              ).map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.code} ({c.symbol})
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Kategorija"
              value={categoryId}
              onChange={(e) => setCategoryId(Number(e.target.value))}
              required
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
              value={createdAt}
              onChange={(e) => setCreatedAt(e.target.value)}
              InputLabelProps={{ shrink: true }}
              required
            />

            <TextField
              label="Opis"
              multiline
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={submitting}>
            Otkaži
          </Button>
          <Button type="submit" variant="contained" disabled={submitting}>
            Sačuvaj
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
