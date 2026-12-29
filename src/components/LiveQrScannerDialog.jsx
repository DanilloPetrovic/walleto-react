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
} from "@mui/material";
import FlashOnIcon from "@mui/icons-material/FlashOn";
import FlashOffIcon from "@mui/icons-material/FlashOff";
import jsQR from "jsqr";

export default function LiveQrScannerDialog({ open, onClose, onDetected }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const lockedRef = useRef(false);

  const [error, setError] = useState("");
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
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
      return;
    }

    let cancelled = false;
    lockedRef.current = false;
    setError("");

    const scanFrame = () => {
      if (cancelled || lockedRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (
        video &&
        canvas &&
        video.readyState === video.HAVE_ENOUGH_DATA &&
        video.videoWidth > 0 &&
        video.videoHeight > 0
      ) {
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (ctx) {
          const targetWidth = Math.min(video.videoWidth, 960);
          const scale = targetWidth / video.videoWidth;
          const targetHeight = Math.round(video.videoHeight * scale);

          if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
            canvas.width = targetWidth;
            canvas.height = targetHeight;
          }

          ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
          const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
          const code = jsQR(imageData.data, targetWidth, targetHeight, {
            inversionAttempts: "attemptBoth",
          });

          if (code?.data) {
            lockedRef.current = true;
            stopCamera();
            onDetected(code.data);
            onClose();
            return;
          }
        }
      }

      rafRef.current = requestAnimationFrame(scanFrame);
    };

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Pregledač ne podržava pristup kameri.");
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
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

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        rafRef.current = requestAnimationFrame(scanFrame);
      } catch (err) {
        setError(
          err?.name === "NotAllowedError"
            ? "Dozvola za kameru je odbijena."
            : "Nije moguće pokrenuti kameru. Proveri HTTPS i dozvole.",
        );
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [open, onClose, onDetected, stopCamera]);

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
          Skeniraj QR račun
        </Typography>
        {torchSupported && (
          <IconButton size="small" onClick={toggleTorch}>
            {torchOn ? <FlashOffIcon /> : <FlashOnIcon />}
          </IconButton>
        )}
      </DialogTitle>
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
                border: "2px solid rgba(255,255,255,0.85)",
                borderRadius: 2,
                boxShadow: "0 0 0 9999px rgba(0,0,0,0.35)",
                pointerEvents: "none",
              }}
            />
          </Box>

          <canvas ref={canvasRef} style={{ display: "none" }} />

          <Typography variant="caption" color="text.secondary" align="center">
            Uperi kameru u QR kod — podaci se unose automatski.
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Zatvori</Button>
      </DialogActions>
    </Dialog>
  );
}
