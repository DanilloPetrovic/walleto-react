import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { decodeQrFromFile } from "../utils/receiptQrParser";

export default function QrScannerModal({ onDecoded, onClose }) {
  const containerId = "qr-reader-region";
  const scannerRef = useRef(null);
  const [error, setError] = useState("");
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const html5QrCode = new Html5Qrcode(containerId);
    scannerRef.current = html5QrCode;

    async function startCamera() {
      try {
        setScanning(true);
        await html5QrCode.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          async (decodedText) => {
            if (!isMounted) return;
            await stopCamera();
            onDecoded(decodedText);
          },
          () => {},
        );
      } catch {
        if (isMounted) {
          setError("Kamera nije dostupna. Možeš da izabereš sliku.");
          setScanning(false);
        }
      }
    }

    startCamera();

    return () => {
      isMounted = false;
      stopCamera();
    };
  }, [onDecoded]);

  async function stopCamera() {
    const instance = scannerRef.current;
    if (!instance) return;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      await instance.clear();
    } catch {}
  }

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");

    try {
      const text = await decodeQrFromFile(file);
      if (!text) {
        setError("QR kod nije prepoznat na slici.");
        return;
      }
      await stopCamera();
      onDecoded(text);
    } catch {
      setError("Greška pri čitanju slike.");
    }
  }

  return (
    <div>
      <div id={containerId} />
      {scanning && <p>Usmjeri kameru ka QR kodu.</p>}
      <input
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
      />
      {error && <p>{error}</p>}
      <button type="button" onClick={onClose}>
        Zatvori
      </button>
    </div>
  );
}
