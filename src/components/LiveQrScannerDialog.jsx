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
  IconButton,
  LinearProgress,
  Chip,
  keyframes,
} from "@mui/material";
import FlashOnIcon from "@mui/icons-material/FlashOn";
import FlashOffIcon from "@mui/icons-material/FlashOff";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { decodeQrFromCanvas } from "../utils/receiptQrParser";

const scanSweep = keyframes`
  0% { top: 6%; opacity: 0.35; }
  50% { top: 90%; opacity: 1; }
  100% { top: 6%; opacity: 0.35; }
`;

export default function LiveQrScannerDialog({ open, onClose, onDetected }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const closeTimerRef = useRef(null);
  const lockedRef = useRef(false);
  const busyRef = useRef(false);

  const [error, setError] = useState("");
  const [status, setStatus] = useState("idle");
  const [scanCount, setScanCount] = useState(0);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  const stopCamera = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    busyRef.current = false;
    setTorchSupported(false);
    setTorchOn(false);
  }, []);

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (!track || !torchSupported) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: next }] });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      setStatus("idle");
      setScanCount(0);
      return;
    }

    let cancelled = false;
    lockedRef.current = false;
    busyRef.current = false;
    setError("");
    setStatus("starting");
    setScanCount(0);

    const scheduleNextScan = () => {
      if (cancelled || lockedRef.current) return;
      timerRef.current = setTimeout(scanFrame, 140);
    };

    const scanFrame = async () => {
      if (cancelled || lockedRef.current || busyRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (
        video &&
        canvas &&
        video.readyState === video.HAVE_ENOUGH_DATA &&
        video.videoWidth > 0 &&
        video.videoHeight > 0
      ) {
        busyRef.current = true;
        setStatus("scanning");
        try {
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            const targetWidth = Math.min(video.videoWidth, 1280);
            const scale = targetWidth / video.videoWidth;
            const targetHeight = Math.round(video.videoHeight * scale);

            if (
              canvas.width !== targetWidth ||
              canvas.height !== targetHeight
            ) {
              canvas.width = targetWidth;
              canvas.height = targetHeight;
            }

            ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
            setScanCount((prev) => prev + 1);
            const decoded = await decodeQrFromCanvas(canvas);

            if (decoded && !lockedRef.current && !cancelled) {
              lockedRef.current = true;
              setStatus("found");
              stopCamera();
              closeTimerRef.current = setTimeout(() => {
                onDetected(decoded);
                onClose();
              }, 350);
              return;
            }
          }
        } finally {
          busyRef.current = false;
        }
      }

      scheduleNextScan();
    };

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus("error");
        setError("Pregledac ne podrzava pristup kameri.");
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            focusMode: "continuous",
          },
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;

        const track = stream.getVideoTracks?.()[0];
        const capabilities = track?.getCapabilities?.();
        if (capabilities && "torch" in capabilities) {
          setTorchSupported(true);
        }
        if (capabilities?.focusMode?.includes("continuous")) {
          try {
            await track.applyConstraints({
              advanced: [{ focusMode: "continuous" }],
            });
          } catch {}
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setStatus("scanning");
        scheduleNextScan();
      } catch (err) {
        setStatus("error");
        setError(
          err?.name === "NotAllowedError"
            ? "Dozvola za kameru je odbijena."
            : "Nije moguce pokrenuti kameru. Proveri HTTPS i dozvole.",
        );
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [open, onClose, onDetected, stopCamera]);

  const statusText =
    status === "starting"
      ? "Pokretanje kamere..."
      : status === "found"
        ? "QR kod pronadjen, popunjavam..."
        : status === "error"
          ? "Greska kamere"
          : "Trazenje QR koda...";

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          pr: 1.5,
        }}
      >
        <Typography variant="subtitle1" fontWeight={700}>
          Skeniraj QR racun
        </Typography>
        <Stack direction="row" spacing={0.5} alignItems="center">
          <Chip
            size="small"
            color={status === "found" ? "success" : "default"}
            icon={status === "found" ? <CheckCircleIcon /> : undefined}
            label={statusText}
          />
          {torchSupported && (
            <IconButton size="small" onClick={toggleTorch}>
              {torchOn ? <FlashOffIcon /> : <FlashOnIcon />}
            </IconButton>
          )}
        </Stack>
      </DialogTitle>
      {status === "starting" || status === "scanning" ? (
        <LinearProgress
          variant={status === "starting" ? "indeterminate" : "query"}
        />
      ) : null}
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
            <Box
              sx={{
                position: "absolute",
                inset: "18%",
                border: "2px solid",
                borderColor:
                  status === "found" ? "#22c55e" : "rgba(255,255,255,0.85)",
                borderRadius: 2,
                boxShadow: "0 0 0 9999px rgba(0,0,0,0.35)",
                pointerEvents: "none",
                overflow: "hidden",
              }}
            >
              {status === "scanning" && (
                <Box
                  sx={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    height: 3,
                    bgcolor: "#38bdf8",
                    boxShadow: "0 0 12px #38bdf8",
                    animation: `${scanSweep} 2.2s ease-in-out infinite`,
                  }}
                />
              )}
            </Box>
          </Box>

          <canvas ref={canvasRef} style={{ display: "none" }} />

          <Typography variant="caption" color="text.secondary" align="center">
            {status === "found"
              ? "Podaci su ocitani."
              : `Uperi kameru u QR kod (${scanCount} kadrova provereno)`}
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Zatvori</Button>
      </DialogActions>
    </Dialog>
  );
}
