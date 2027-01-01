import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Alert,
  Stack,
  Chip,
  LinearProgress,
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";

const SCANNER_ELEMENT_ID = "walleto-html5-qr-reader";

export default function LiveQrScannerDialog({ open, onClose, onDetected }) {
  const scannerRef = useRef(null);
  const lockedRef = useRef(false);

  const [error, setError] = useState("");
  const [status, setStatus] = useState("idle");

  const cleanupScanner = useCallback(async () => {
    const instance = scannerRef.current;
    scannerRef.current = null;
    if (!instance) return;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
    } catch {}
    try {
      await instance.clear();
    } catch {}
  }, []);

  useEffect(() => {
    if (!open) {
      cleanupScanner();
      setStatus("idle");
      return;
    }

    let cancelled = false;
    lockedRef.current = false;
    setError("");
    setStatus("starting");

    const timer = setTimeout(async () => {
      if (cancelled) return;
      const mountEl = document.getElementById(SCANNER_ELEMENT_ID);
      if (!mountEl) {
        setStatus("error");
        setError("Kontejner skenera nije pronađen.");
        return;
      }

      try {
        const html5QrCode = new Html5Qrcode(SCANNER_ELEMENT_ID, {
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
          verbose: false,
        });
        scannerRef.current = html5QrCode;

        await html5QrCode.start(
          { facingMode: "environment" },
          {
            fps: 12,
            qrbox: (viewfinderWidth, viewfinderHeight) => {
              const edge = Math.floor(
                Math.min(viewfinderWidth, viewfinderHeight) * 0.72,
              );
              return {
                width: Math.max(180, edge),
                height: Math.max(180, edge),
              };
            },
          },
          (decodedText) => {
            if (cancelled || lockedRef.current) return;
            lockedRef.current = true;
            setStatus("found");
            cleanupScanner().finally(() => {
              if (!cancelled) {
                onDetected(decodedText);
                onClose();
              }
            });
          },
          () => {},
        );

        if (!cancelled) {
          setStatus("scanning");
        }
      } catch (err) {
        if (!cancelled) {
          setStatus("error");
          setError(
            err?.message ||
              "Nije moguće pokrenuti kameru. Proveri HTTPS i dozvole.",
          );
        }
      }
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      cleanupScanner();
    };
  }, [open, onClose, onDetected, cleanupScanner]);

  const handleClose = async () => {
    await cleanupScanner();
    onClose();
  };

  const statusLabel =
    status === "starting"
      ? "Pokretanje kamere..."
      : status === "found"
        ? "QR kod pronađen"
        : status === "error"
          ? "Greška"
          : "Traženje QR koda...";

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs">
      <DialogTitle
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
        }}
      >
        <Typography variant="subtitle1" fontWeight={700}>
          Skeniraj QR račun
        </Typography>
        <Chip
          size="small"
          color={status === "found" ? "success" : "default"}
          icon={status === "found" ? <CheckCircleIcon /> : undefined}
          label={statusLabel}
        />
      </DialogTitle>
      {(status === "starting" || status === "scanning") && (
        <LinearProgress
          variant={status === "starting" ? "indeterminate" : "query"}
        />
      )}
      <DialogContent>
        <Stack spacing={1.5}>
          {error && <Alert severity="error">{error}</Alert>}
          <Box
            id={SCANNER_ELEMENT_ID}
            sx={{
              width: "100%",
              minHeight: 280,
              borderRadius: 2,
              overflow: "hidden",
              bgcolor: "#000",
            }}
          />
          <Typography variant="caption" color="text.secondary" align="center">
            Drži račun mirno na 15–25 cm od kamere i izbegavaj direktan odsjaj.
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>Zatvori</Button>
      </DialogActions>
    </Dialog>
  );
}
