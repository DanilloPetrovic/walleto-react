import jsQR from "jsqr";

function createCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  return canvas;
}

function tryJsQrOnImageData(imageData) {
  const attempts = ["dontInvert", "attemptBoth"];
  for (const inversionAttempts of attempts) {
    const code = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts,
    });
    if (code?.data) return code.data;
  }
  return null;
}

function buildContrastImageData(ctx, width, height, threshold = null) {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  if (threshold === null) {
    let min = 255;
    let max = 0;
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      if (lum < min) min = lum;
      if (lum > max) max = lum;
    }
    const span = Math.max(1, max - min);
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const norm = Math.min(255, Math.max(0, ((lum - min) / span) * 255));
      data[i] = norm;
      data[i + 1] = norm;
      data[i + 2] = norm;
    }
    return imgData;
  }

  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const val = lum >= threshold ? 255 : 0;
    data[i] = val;
    data[i + 1] = val;
    data[i + 2] = val;
  }
  return imgData;
}

async function tryNativeBarcodeDetector(source) {
  if (typeof window === "undefined" || !("BarcodeDetector" in window)) {
    return null;
  }
  try {
    const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
    const barcodes = await detector.detect(source);
    const match = barcodes?.find((b) => b?.rawValue);
    return match ? match.rawValue : null;
  } catch {
    return null;
  }
}

export async function decodeQrFromCanvas(canvas) {
  const nativeResult = await tryNativeBarcodeDetector(canvas);
  if (nativeResult) return nativeResult;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;

  const w = canvas.width;
  const h = canvas.height;

  const fullData = ctx.getImageData(0, 0, w, h);
  const direct = tryJsQrOnImageData(fullData);
  if (direct) return direct;

  const stretched = buildContrastImageData(ctx, w, h, null);
  const stretchedCode = tryJsQrOnImageData(stretched);
  if (stretchedCode) return stretchedCode;

  for (const threshold of [115, 145, 175]) {
    const bin = buildContrastImageData(ctx, w, h, threshold);
    const binCode = tryJsQrOnImageData(bin);
    if (binCode) return binCode;
  }

  const cropSize = Math.round(Math.min(w, h) * 0.72);
  const sx = Math.max(0, Math.round((w - cropSize) / 2));
  const sy = Math.max(0, Math.round((h - cropSize) / 2));
  const cropCanvas = createCanvas(cropSize, cropSize);
  const cropCtx = cropCanvas.getContext("2d", { willReadFrequently: true });
  if (!cropCtx) return null;
  cropCtx.drawImage(
    canvas,
    sx,
    sy,
    cropSize,
    cropSize,
    0,
    0,
    cropSize,
    cropSize,
  );

  const nativeCrop = await tryNativeBarcodeDetector(cropCanvas);
  if (nativeCrop) return nativeCrop;

  return tryJsQrOnImageData(cropCtx.getImageData(0, 0, cropSize, cropSize));
}

const decodeImageFileToQr = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const scales = [1, 0.75, 0.5];
        for (const scaleFactor of scales) {
          const maxSide = 1800;
          const baseScale = Math.min(
            1,
            maxSide / Math.max(img.width, img.height),
          );
          const w = Math.max(
            1,
            Math.round(img.width * baseScale * scaleFactor),
          );
          const h = Math.max(
            1,
            Math.round(img.height * baseScale * scaleFactor),
          );
          const canvas = createCanvas(w, h);
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          ctx.drawImage(img, 0, 0, w, h);

          const decoded = await decodeQrFromCanvas(canvas);
          if (decoded) {
            resolve(decoded);
            return;
          }
        }

        const rotatedCanvas = createCanvas(img.height, img.width);
        const rCtx = rotatedCanvas.getContext("2d", {
          willReadFrequently: true,
        });
        rCtx.translate(rotatedCanvas.width / 2, rotatedCanvas.height / 2);
        rCtx.rotate(Math.PI / 2);
        rCtx.drawImage(img, -img.width / 2, -img.height / 2);
        const rotatedDecoded = await decodeQrFromCanvas(rotatedCanvas);
        if (rotatedDecoded) {
          resolve(rotatedDecoded);
          return;
        }

        reject(new Error("QR kod nije prepoznat na slici."));
      };
      img.onerror = () => reject(new Error("Neispravna slika racuna."));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("Greska pri citanju fajla."));
    reader.readAsDataURL(file);
  });

const normalizeDateStr = (raw) => {
  if (!raw) return null;
  const isoMatch = raw.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  const euMatch = raw.match(/(\d{2})\.(\d{2})\.(\d{4})/);
  if (euMatch) return `${euMatch[3]}-${euMatch[2]}-${euMatch[1]}`;
  const slashMatch = raw.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (slashMatch) return `${slashMatch[3]}-${slashMatch[2]}-${slashMatch[1]}`;
  return null;
};

const parseAmountValue = (raw) => {
  if (!raw) return null;
  const cleaned = String(raw)
    .replace(/\s+/g, "")
    .replace(",", ".")
    .replace(/[^0-9.]/g, "");
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : null;
};

const findCurrencyId = (currencies, code) => {
  const target = String(code || "RSD").toUpperCase();
  const match = (currencies || []).find(
    (c) => String(c.code || "").toUpperCase() === target,
  );
  if (match) return match.id;
  const rsd = (currencies || []).find(
    (c) => String(c.code || "").toUpperCase() === "RSD",
  );
  return rsd ? rsd.id : (currencies?.[0]?.id ?? 1);
};

export const parseReceiptQrText = (rawText, currencies = []) => {
  const text = String(rawText || "").trim();
  const result = {
    raw: text,
    amount: null,
    currencyCode: "RSD",
    date: null,
    description: "",
  };

  try {
    const url = new URL(text);
    const params = url.searchParams;
    const paramAmount =
      params.get("amount") ||
      params.get("total") ||
      params.get("amt") ||
      params.get("iznos") ||
      params.get("sum");
    if (paramAmount) {
      result.amount = parseAmountValue(paramAmount);
    }
    const paramDate =
      params.get("date") ||
      params.get("datum") ||
      params.get("sdcDateTime") ||
      params.get("dt");
    if (paramDate) {
      result.date = normalizeDateStr(paramDate);
    }
    const shopParam =
      params.get("merchant") ||
      params.get("store") ||
      params.get("name") ||
      params.get("n");
    if (shopParam) {
      result.description = decodeURIComponent(shopParam).trim();
    }
    if (
      !result.description &&
      (url.hostname.includes("purs.gov.rs") || url.hostname.includes("suf"))
    ) {
      result.currencyCode = "RSD";
      result.description = `Fiskalni racun (${url.hostname})`;
    }
  } catch {
    const parts = text.split("|");
    for (const part of parts) {
      if (part.startsWith("RO:") || part.startsWith("I:")) {
        const val = parseAmountValue(part.split(":")[1]);
        if (val) result.amount = val;
      }
      if (part.startsWith("N:")) {
        result.description = part.slice(2).trim();
      }
      if (part.startsWith("DV:") || part.startsWith("D:")) {
        const normalized = normalizeDateStr(part.slice(part.indexOf(":") + 1));
        if (normalized) result.date = normalized;
      }
    }
  }

  if (!result.amount) {
    const amountMatch = text.match(
      /(?:amount|total|iznos|eur|rsd|usd|din)[:=\s]*([0-9]+(?:[.,][0-9]{1,2})?)/i,
    );
    if (amountMatch) {
      result.amount = parseAmountValue(amountMatch[1]);
    }
  }

  if (!result.date) {
    result.date = normalizeDateStr(text);
  }

  if (/EUR|€/i.test(text)) {
    result.currencyCode = "EUR";
  } else if (/USD|\$/i.test(text)) {
    result.currencyCode = "USD";
  } else if (/RSD|DIN|РСД/i.test(text)) {
    result.currencyCode = "RSD";
  }

  if (!result.description) {
    result.description = text.slice(0, 120);
  }

  return {
    ...result,
    currencyId: findCurrencyId(currencies, result.currencyCode),
  };
};

export const scanReceiptQrFromFile = async (file, currencies = []) => {
  const rawText = await decodeImageFileToQr(file);
  return parseReceiptQrText(rawText, currencies);
};

export const scanReceiptQrFromImageData = (imageData, currencies = []) => {
  const code = tryJsQrOnImageData(imageData);
  if (!code) return null;
  return parseReceiptQrText(code, currencies);
};
