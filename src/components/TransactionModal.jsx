import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  MenuItem,
  Stack,
  Alert,
  Box,
} from "@mui/material";
import QrCodeScannerIcon from "@mui/icons-material/QrCodeScanner";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import { useAuth } from "../context/AuthContext";
import { usePreferences } from "../context/PreferencesContext";
import LiveQrScannerDialog from "./LiveQrScannerDialog";
import {
  parseReceiptQrText,
  scanReceiptQrFromFile,
} from "../utils/receiptQrParser";

function toInputDate(value) {
  if (!value) {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  if (typeof value === "string") {
    const isoMatch = value.match(/^(\d{4}-\d{2}-\d{2})/);
    if (isoMatch) return isoMatch[1];
    const euMatch = value.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    if (euMatch) return `${euMatch[3]}-${euMatch[2]}-${euMatch[1]}`;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function TransactionModal({
  open,
  onClose,
  onSubmit,
  initialData,
  categories,
  currencies,
}) {
  const { user } = useAuth();
  const { displayCurrency } = usePreferences();
  const fileInputRef = useRef(null);

  const [transactionType, setTransactionType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [currencyId, setCurrencyId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(() => toInputDate(null));
  const [submitting, setSubmitting] = useState(false);
  const [scanningFile, setScanningFile] = useState(false);
  const [formError, setFormError] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFormError("");

    if (initialData) {
      const nextType = initialData.transactionType || "expense";
      setTransactionType(nextType);
      setAmount(initialData.amount ?? "");
      setDescription(initialData.description || "");
      setDate(
        toInputDate(
          initialData.transactionDate ||
            initialData.date ||
            initialData.createdAt,
        ),
      );

      const matchedCurr =
        currencies.find(
          (c) => Number(c.id) === Number(initialData.currencyId),
        ) ||
        currencies.find((c) => c.code === displayCurrency) ||
        currencies[0];
      setCurrencyId(
        matchedCurr ? matchedCurr.id : initialData.currencyId || "",
      );

      const list =
        nextType === "income"
          ? categories?.income || []
          : categories?.expense || [];
      const catName =
        typeof initialData.category === "string"
          ? initialData.category
          : initialData.category?.name;
      const matchedCat =
        list.find((c) => Number(c.id) === Number(initialData.categoryId)) ||
        list.find((c) => c.name === catName) ||
        list[0];
      setCategoryId(matchedCat ? matchedCat.id : initialData.categoryId || "");
    } else {
      setTransactionType("expense");
      setAmount("");
      setDescription("");
      setDate(toInputDate(null));

      const defaultCurr =
        currencies.find((c) => c.code === displayCurrency) || currencies[0];
      setCurrencyId(defaultCurr ? defaultCurr.id : "");

      const firstExpense = (categories?.expense || [])[0];
      setCategoryId(firstExpense ? firstExpense.id : "");
    }
  }, [open, initialData, categories, currencies, displayCurrency]);

  const activeCategories =
    transactionType === "income"
      ? categories?.income || []
      : categories?.expense || [];

  const handleTypeChange = (nextType) => {
    setTransactionType(nextType);
    const list =
      nextType === "income"
        ? categories?.income || []
        : categories?.expense || [];
    setCategoryId(list[0]?.id || "");
  };

  const applyParsedQr = useCallback(
    (parsed) => {
      if (!parsed) return;
      if (parsed.amount && Number(parsed.amount) > 0) {
        setAmount(String(parsed.amount));
      }
      if (parsed.date) {
        setDate(parsed.date);
      }
      if (parsed.description) {
        setDescription(parsed.description);
      }
      if (parsed.currencyId && (currencies || []).length > 0) {
        setCurrencyId(parsed.currencyId);
      }
    },
    [currencies],
  );

  const handleQrDetected = useCallback(
    (payload) => {
      const rawText =
        typeof payload === "string"
          ? payload
          : payload?.rawText || payload?.text || "";
      if (!rawText) {
        setFormError("QR kod nije vratio tekstualne podatke.");
        return;
      }
      setFormError("");
      const parsed = parseReceiptQrText(rawText, currencies);
      applyParsedQr(parsed);
      setScannerOpen(false);
    },
    [currencies, applyParsedQr],
  );

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setFormError("");
    setScanningFile(true);
    try {
      const parsed = await scanReceiptQrFromFile(file, currencies);
      applyParsedQr(parsed);
    } catch (err) {
      setFormError(err?.message || "QR kod nije prepoznat na slici.");
    } finally {
      setScanningFile(false);
    }
  };

  const handleSave = async () => {
    setFormError("");
    if (!user?.id) {
      setFormError("Korisnik nije prijavljen.");
      return;
    }
    if (!amount || Number(amount) <= 0) {
      setFormError("Unesite ispravan iznos.");
      return;
    }
    if (!date) {
      setFormError("Izaberite datum.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        userId: user.id,
        transactionType,
        amount: Number(amount),
        currencyId: Number(currencyId),
        categoryId: categoryId ? Number(categoryId) : undefined,
        description: description.trim(),
        transactionDate: date,
        date,
      });
      onClose();
    } catch (err) {
      setFormError(
        err?.response?.data?.message ||
          err?.message ||
          "Čuvanje transakcije nije uspelo.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
        <DialogTitle>
          {initialData ? "Izmeni transakciju" : "Nova transakcija"}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {formError && <Alert severity="error">{formError}</Alert>}

            {/* <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                gap: 1,
                flexWrap: "wrap",
              }}
            >
              <Button
                variant="outlined"
                size="small"
                startIcon={<QrCodeScannerIcon />}
                onClick={() => setScannerOpen(true)}
                disabled={scanningFile}
              >
                Skeniraj QR kamerom
              </Button>
              <Button
                variant="outlined"
                size="small"
                startIcon={<UploadFileIcon />}
                onClick={() => fileInputRef.current?.click()}
                disabled={scanningFile}
              >
                {scanningFile ? "Čitanje..." : "Učitaj sliku"}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={handleFileChange}
              />
            </Box> */}

            <TextField
              select
              label="Tip"
              value={transactionType}
              onChange={(e) => handleTypeChange(e.target.value)}
            >
              <MenuItem value="expense">Rashod</MenuItem>
              <MenuItem value="income">Prihod</MenuItem>
            </TextField>

            <TextField
              type="number"
              label="Iznos"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />

            <TextField
              select
              label="Valuta"
              value={currencyId}
              onChange={(e) => setCurrencyId(e.target.value)}
            >
              {(currencies || []).map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.code}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Kategorija"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              {activeCategories.map((cat) => (
                <MenuItem key={cat.id} value={cat.id}>
                  {cat.name}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              type="date"
              label="Datum"
              InputLabelProps={{ shrink: true }}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />

            <TextField
              label="Opis"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={submitting}>
            Otkaži
          </Button>
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={submitting}
          >
            Sačuvaj
          </Button>
        </DialogActions>
      </Dialog>

      <LiveQrScannerDialog
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={handleQrDetected}
      />
    </>
  );
}
