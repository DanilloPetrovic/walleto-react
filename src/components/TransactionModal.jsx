import React, { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Stack,
  TextField,
  MenuItem,
  Alert,
  Box,
  Typography,
  alpha,
  useTheme,
} from "@mui/material";
import QrCodeScannerIcon from "@mui/icons-material/QrCodeScanner";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import StopIcon from "@mui/icons-material/Stop";
import {
  scanReceiptQrFromFile,
  scanReceiptQrFromImageData,
} from "../utils/receiptQrParser";

export default function TransactionModal({
  open,
  onClose,
  onSubmit,
  categories,
  currencies,
}) {
  const theme = useTheme();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [status, setStatus] = useState({ severity: "info", message: "" });
  const [form, setForm] = useState({
    transactionType: "expense",
    amount: "",
    currencyId: "",
    categoryId: "",
    date: new Date().toISOString().slice(0, 10),
    description: "",
  });

  useEffect(() => {
    if (open && currencies?.length && !form.currencyId) {
      const rsd = currencies.find(
        (c) => String(c.code || "").toUpperCase() === "RSD",
      );
      setForm((prev) => ({
        ...prev,
        currencyId: rsd ? rsd.id : currencies[0].id,
      }));
    }
  }, [open, currencies, form.currencyId]);

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    if (!open) stopCamera();
    return () => stopCamera();
  }, [open]);

  const applyParsedReceipt = (parsed) => {
    const expenseCats = categories?.expense || [];
    const matchedCategory = expenseCats.find((cat) =>
      String(parsed.description || "")
        .toLowerCase()
        .includes(String(cat.name || "").toLowerCase()),
    );

    setForm((prev) => ({
      ...prev,
      transactionType: "expense",
      amount: parsed.amount != null ? String(parsed.amount) : prev.amount,
      currencyId: parsed.currencyId || prev.currencyId,
      date: parsed.date || prev.date,
      description: parsed.description || prev.description,
      categoryId: matchedCategory ? matchedCategory.id : prev.categoryId,
    }));

    if (parsed.amount != null) {
      setStatus({
        severity: "success",
        message: "QR kod pročitan i polja su popunjena.",
      });
    } else {
      setStatus({
        severity: "warning",
        message:
          "QR pročitan, ali iznos nije u samom kodu — unesi iznos i kategoriju.",
      });
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await scanReceiptQrFromFile(file, currencies);
      applyParsedReceipt(parsed);
    } catch (err) {
      setStatus({
        severity: "error",
        message: err?.message || "Greška pri skeniranju slike.",
      });
    } finally {
      e.target.value = "";
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setStatus({ severity: "info", message: "Usmeri kameru ka QR kodu." });

      const tick = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const parsed = scanReceiptQrFromImageData(imageData, currencies);
          if (parsed) {
            stopCamera();
            applyParsedReceipt(parsed);
            return;
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
        rafRef.current = requestAnimationFrame(tick);
      });
    } catch {
      setStatus({
        severity: "error",
        message: "Kamera nije dostupna — koristi otpremanje slike računa.",
      });
    }
  };

  const handleSave = async () => {
    await onSubmit({
      ...form,
      amount: Number(form.amount),
    });
    setStatus({ severity: "info", message: "" });
    onClose();
  };

  const activeCategories =
    form.transactionType === "income"
      ? categories?.income || []
      : categories?.expense || [];

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Nova transakcija</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Box
            sx={{
              p: 1.25,
              borderRadius: 2.5,
              border: "1px solid",
              borderColor: "divider",
              bgcolor: alpha(theme.palette.primary.main, 0.03),
            }}
          >
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                gap: 1.25,
              }}
            >
              <Button
                variant={cameraOpen ? "contained" : "outlined"}
                color={cameraOpen ? "error" : "primary"}
                onClick={cameraOpen ? stopCamera : startCamera}
                sx={{
                  py: 1.25,
                  px: 1.75,
                  borderRadius: 2,
                  textTransform: "none",
                  justifyContent: "flex-start",
                  gap: 1.25,
                  borderColor: cameraOpen
                    ? "error.main"
                    : alpha(theme.palette.primary.main, 0.35),
                  bgcolor: cameraOpen
                    ? "error.main"
                    : alpha(theme.palette.primary.main, 0.06),
                  "&:hover": {
                    bgcolor: cameraOpen
                      ? "error.dark"
                      : alpha(theme.palette.primary.main, 0.12),
                  },
                }}
              >
                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: 1.5,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    bgcolor: cameraOpen
                      ? alpha("#fff", 0.2)
                      : alpha(theme.palette.primary.main, 0.14),
                    color: cameraOpen ? "#fff" : "primary.main",
                  }}
                >
                  {cameraOpen ? (
                    <StopIcon fontSize="small" />
                  ) : (
                    <QrCodeScannerIcon fontSize="small" />
                  )}
                </Box>
                <Box sx={{ textAlign: "left", minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={700} noWrap>
                    {cameraOpen ? "Ugasi kameru" : "Skeniraj QR"}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      display: "block",
                      opacity: 0.85,
                      lineHeight: 1.1,
                    }}
                    noWrap
                  >
                    {cameraOpen ? "Zaustavi snimanje" : "Uživo kamerom"}
                  </Typography>
                </Box>
              </Button>

              <Button
                component="label"
                variant="outlined"
                sx={{
                  py: 1.25,
                  px: 1.75,
                  borderRadius: 2,
                  textTransform: "none",
                  justifyContent: "flex-start",
                  gap: 1.25,
                  borderColor: "divider",
                  bgcolor: "background.paper",
                  color: "text.primary",
                  "&:hover": {
                    borderColor: "primary.main",
                    bgcolor: alpha(theme.palette.primary.main, 0.04),
                  },
                }}
              >
                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: 1.5,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    bgcolor: alpha(theme.palette.secondary.main, 0.14),
                    color: "secondary.main",
                  }}
                >
                  <UploadFileIcon fontSize="small" />
                </Box>
                <Box sx={{ textAlign: "left", minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={700} noWrap>
                    Izaberi iz galerije
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: "block", lineHeight: 1.1 }}
                    noWrap
                  >
                    Slika fiskalnog računa
                  </Typography>
                </Box>
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handleFileUpload}
                />
              </Button>
            </Box>
          </Box>

          {cameraOpen && (
            <Box sx={{ borderRadius: 2, overflow: "hidden", bgcolor: "#000" }}>
              <video
                ref={videoRef}
                playsInline
                muted
                style={{ width: "100%", display: "block" }}
              />
              <canvas ref={canvasRef} style={{ display: "none" }} />
            </Box>
          )}

          {status.message && (
            <Alert severity={status.severity}>{status.message}</Alert>
          )}

          <TextField
            select
            label="Tip"
            value={form.transactionType}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                transactionType: e.target.value,
                categoryId: "",
              }))
            }
          >
            <MenuItem value="expense">Rashod</MenuItem>
            <MenuItem value="income">Prihod</MenuItem>
          </TextField>

          <TextField
            type="number"
            label="Iznos"
            value={form.amount}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, amount: e.target.value }))
            }
          />

          <TextField
            select
            label="Valuta"
            value={form.currencyId}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, currencyId: e.target.value }))
            }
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
            value={form.categoryId}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, categoryId: e.target.value }))
            }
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
            value={form.date}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, date: e.target.value }))
            }
          />

          <TextField
            label="Opis"
            value={form.description}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, description: e.target.value }))
            }
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Otkaži</Button>
        <Button variant="contained" onClick={handleSave}>
          Sačuvaj
        </Button>
      </DialogActions>
    </Dialog>
  );
}
