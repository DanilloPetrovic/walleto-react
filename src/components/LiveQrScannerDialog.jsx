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
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import { BrowserQRCodeReader } from "@zxing/browser";
import { DecodeHintType, BarcodeFormat } from "@zxing/library";

function createQrReader() {
  const hints = new Map();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.QR_CODE]);
  hints.set(DecodeHintType.TRY_HARDER, true);
  return new BrowserQRCodeReader(hints);
}

export default function LiveQrScannerDialog({ open, onClose, onDetected }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const readerRef = useRef(null);
  const intervalRef = useRef(null);
  const busyRef = useRef(false);
  const lockedRef = useRef(false);
  const onDetectedRef = useRef(onDetected);
  const onCloseRef = useRef(onClose);

  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    onDetectedRef.current = onDetected;
    onCloseRef.current = onClose;
  }, [onDetected, onClose]);

  const stopStream = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    busyRef.current = false;
  }, []);

  const finishWithText = useCallback(
    (text) => {
      if (lockedRef.current || !text) return;
      lockedRef.current = true;
      setStatus("found");
      stopStream();
      onDetectedRef.current?.(text);
      onCloseRef.current?.();
    },
    [stopStream],
  );

  const decodeCurrentFrame = useCallback(async (fullFrame) => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2 || !video.videoWidth) {
      return null;
    }

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const reader = readerRef.current || createQrReader();
    readerRef.current = reader;

    const regions = fullFrame
      ? [
          [0, 0, vw, vh],
          [vw * 0.1, vh * 0.1, vw * 0.8, vh * 0.8],
          [vw * 0.2, vh * 0.2, vw * 0.6, vh * 0.6],
        ]
      : [
          [vw * 0.15, vh * 0.15, vw * 0.7, vh * 0.7],
          [0, 0, vw, vh],
        ];

    for (const [sx, sy, sw, sh] of regions) {
      const targetW = Math.min(1600, Math.round(sw));
      const targetH = Math.max(1, Math.round((sh / sw) * targetW));
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) continue;
      ctx.drawImage(video, sx, sy, sw, sh, 0, 0, targetW, targetH);

      if (typeof window !== "undefined" && "BarcodeDetector" in window) {
        try {
          const det = new window.BarcodeDetector({ formats: ["qr_code"] });
          const found = await det.detect(canvas);
          const raw = found?.find((item) => item?.rawValue)?.rawValue;
          if (raw) return raw;
        } catch {}
      }

      try {
        const res = await reader.decodeFromCanvas(canvas);
        const raw = res?.getText?.();
        if (raw) return raw;
      } catch {}
    }

    return null;
  }, []);

  const handleCaptureNow = async () => {
    if (busyRef.current || lockedRef.current) return;
    busyRef.current = true;
    setError("");
    try {
      const text = await decodeCurrentFrame(true);
      if (text) {
        finishWithText(text);
      } else {
        setError(
          "Kod nije pročitan sa snimka. Probaj da pomeriš kameru ili promeniš sočivo.",
        );
      }
    } finally {
      busyRef.current = false;
    }
  };

  useEffect(() => {
    if (!open) {
      stopStream();
      setStatus("idle");
      return;
    }

    let cancelled = false;
    lockedRef.current = false;
    readerRef.current = createQrReader();
    setError("");
    setStatus("starting");

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus("error");
        setError("Pregledač ne podržava pristup kameri.");
        return;
      }

      try {
        const videoConstraints = selectedDeviceId
          ? { deviceId: { exact: selectedDeviceId } }
          : {
              facingMode: { ideal: "environment" },
              width: { ideal: 1920 },
              height: { ideal: 1080 },
            };

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: videoConstraints,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;

        const allDevices = await navigator.mediaDevices.enumerateDevices();
        const videoInputs = allDevices.filter((d) => d.kind === "videoinput");
        if (!cancelled) {
          setDevices(videoInputs);
          const activeTrack = stream.getVideoTracks()[0];
          const activeId = activeTrack?.getSettings?.()?.deviceId;
          if (activeId && !selectedDeviceId) {
            setSelectedDeviceId(activeId);
          }
        }

        const videoEl = videoRef.current;
        if (videoEl) {
          videoEl.srcObject = stream;
          await videoEl.play();
        }

        if (!cancelled) {
          setStatus("scanning");
        }

        intervalRef.current = setInterval(async () => {
          if (cancelled || lockedRef.current || busyRef.current) return;
          busyRef.current = true;
          try {
            const text = await decodeCurrentFrame(false);
            if (text && !cancelled) {
              finishWithText(text);
            }
          } finally {
            busyRef.current = false;
          }
        }, 350);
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

    const timer = setTimeout(startCamera, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      stopStream();
    };
  }, [open, selectedDeviceId, stopStream, decodeCurrentFrame, finishWithText]);

  const handleClose = () => {
    stopStream();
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

          {devices.length > 1 && (
            <FormControl size="small" fullWidth>
              <InputLabel id="qr-camera-select-label">
                Kamera / sočivo
              </InputLabel>
              <Select
                labelId="qr-camera-select-label"
                label="Kamera / sočivo"
                value={selectedDeviceId}
                onChange={(e) => {
                  stopStream();
                  setSelectedDeviceId(e.target.value);
                }}
              >
                {devices.map((d, idx) => (
                  <MenuItem key={d.deviceId || idx} value={d.deviceId}>
                    {d.label || `Kamera ${idx + 1}`}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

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

          <canvas ref={canvasRef} style={{ display: "none" }} />

          <Button
            variant="outlined"
            startIcon={<PhotoCameraIcon />}
            onClick={handleCaptureNow}
            disabled={status !== "scanning"}
          >
            Slikaj i pročitaj kadar
          </Button>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>Zatvori</Button>
      </DialogActions>
    </Dialog>
  );
}
