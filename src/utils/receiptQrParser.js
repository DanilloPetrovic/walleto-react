import { BrowserQRCodeReader } from "@zxing/browser";
import { DecodeHintType, BarcodeFormat } from "@zxing/library";

function createReader() {
  const hints = new Map();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.QR_CODE]);
  hints.set(DecodeHintType.TRY_HARDER, true);
  return new BrowserQRCodeReader(hints);
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Neispravna slika računa."));
    };
    img.src = url;
  });
}

function decodeFromCrop(reader, img, sx, sy, sw, sh) {
  const canvas = document.createElement("canvas");
  const maxSide = 1600;
  const scale = Math.min(1, maxSide / Math.max(sw, sh));
  canvas.width = Math.max(1, Math.round(sw * scale));
  canvas.height = Math.max(1, Math.round(sh * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return reader.decodeFromCanvas(canvas);
}

async function decodeReceiptImage(file) {
  const reader = createReader();
  const img = await loadImage(file);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;

  const crops = [
    [0, 0, w, h],
    [0, Math.floor(h * 0.55), w, Math.ceil(h * 0.45)],
    [0, 0, w, Math.ceil(h * 0.45)],
    [
      Math.floor(w * 0.15),
      Math.floor(h * 0.15),
      Math.floor(w * 0.7),
      Math.floor(h * 0.7),
    ],
  ];

  for (const [sx, sy, sw, sh] of crops) {
    try {
      const res = await decodeFromCrop(reader, img, sx, sy, sw, sh);
      if (res?.getText()) return res.getText();
    } catch {}
  }

  throw new Error("QR kod nije prepoznat na slici.");
}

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
      result.description = `Fiskalni račun (${url.hostname})`;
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
  const rawText = await decodeReceiptImage(file);
  return parseReceiptQrText(rawText, currencies);
};
