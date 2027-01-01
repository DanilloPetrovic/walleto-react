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
import { BrowserQRCodeReader } from "@zxing/browser";
import { DecodeHintType, BarcodeFormat } from "@zxing/library";

export default function LiveQrScannerDialog({ open, onClose, onDetected }) {
  const videoRef = useRef(null);
  const controlsRef = useRef(null);
  const lockedRef = useRef(false);
  const onDetectedRef = useRef(onDetected);
  const onCloseRef = useRef(onClose);

  const [error, setError] = useState("");
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    onDetectedRef.current = onDetected;
    onCloseRef.current = onClose;
  }, [onDetected, onClose]);

  const stopScanner = useCallback(() => {
    try {
      controlsRef.current?.stop();
    } catch {}
    controlsRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    if (!open) {
      stopScanner();
      setStatus("idle");
      return;
    }

    let cancelled = false;
    lockedRef.current = false;
    setError("");
    setStatus("starting");

    const hints = new Map();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.QR_CODE]);
    hints.set(DecodeHintType.TRY_HARDER, true);

    const reader = new BrowserQRCodeReader(hints, {
      delayBetweenScanAttempts: 120,
      delayBetweenScanSuccess: 500,
    });

    const start = async () => {
      try {
        const videoEl = videoRef.current;
        if (!videoEl) return;

        const controls = await reader.decodeFromConstraints(
          {
            audio: false,
            video: {
              facingMode: { ideal: "environment" },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
          },
          videoEl,
          (result, err) => {
            if (cancelled || lockedRef.current) return;
            if (result) {
              lockedRef.current = true;
              setStatus("found");
              const text = result.getText();
              stopScanner();
              onDetectedRef.current?.(text);
              onCloseRef.current?.();
              return;
            }
            if (err && err.name !== "NotFoundException") {
              setError(err.message || "Greška pri čitanju kadra.");
            }
          },
        );

        if (cancelled) {
          controls.stop();
          return;
        }

        controlsRef.current = controls;
        setStatus("scanning");
      } catch (err) {
        if (!cancelled) {
          setStatus("error");
          setError(
            err?.name === "NotAllowedError"
              ? "Dozvola za kameru je odbijena."
              : err?.message || "Nije moguće pokrenuti kameru.",
          );
        }
      }
    };

    const timer = setTimeout(start, 100);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      stopScanner();
    };
  }, [open, stopScanner]);

  const handleClose = () => {
    stopScanner();
    onCloseRef.current?.();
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
            sx={{
              position: "relative",
              width: "100%",
              aspectRatio: "3 / 4",
              borderRadius: 2,
              overflow: "hidden",
              bgcolor: "#000",
            }}
          >
            <video
              ref={videoRef}
              playsInline
              muted
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
              }}
            />
          </Box>
          <Typography variant="caption" color="text.secondary" align="center">
            Poravnaj samo QR kvadrat u kadar bez odsjaja.
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>Zatvori</Button>
      </DialogActions>
    </Dialog>
  );
}
