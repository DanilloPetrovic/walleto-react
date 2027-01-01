import { Html5Qrcode } from "html5-qrcode";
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

async function decodeQrFileWithHtml5Qrcode(file) {
  const probeId = "walleto-qr-file-probe";
  let host = document.getElementById(probeId);
  const created = !host;
  if (!host) {
    host = document.createElement("div");
    host.id = probeId;
    host.style.display = "none";
    document.body.appendChild(host);
  }

  const scanner = new Html5Qrcode(probeId, false);
  try {
    return await scanner.scanFile(file, true);
  } finally {
    try {
      await scanner.clear();
    } catch {}
    if (created && host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }
}

function decodeImageFileWithJsQr(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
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

          const fullData = ctx.getImageData(0, 0, w, h);
          const direct = tryJsQrOnImageData(fullData);
          if (direct) {
            resolve(direct);
            return;
          }

          const stretched = buildContrastImageData(ctx, w, h, null);
          const stretchedCode = tryJsQrOnImageData(stretched);
          if (stretchedCode) {
            resolve(stretchedCode);
            return;
          }

          for (const threshold of [115, 145, 175]) {
            const bin = buildContrastImageData(ctx, w, h, threshold);
            const binCode = tryJsQrOnImageData(bin);
            if (binCode) {
              resolve(binCode);
              return;
            }
          }
        }
        reject(new Error("QR kod nije prepoznat na slici."));
      };
      img.onerror = () => reject(new Error("Neispravna slika računa."));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("Greška pri čitanju fajla."));
    reader.readAsDataURL(file);
  });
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
  let rawText;
  try {
    rawText = await decodeQrFileWithHtml5Qrcode(file);
  } catch {
    rawText = await decodeImageFileWithJsQr(file);
  }
  return parseReceiptQrText(rawText, currencies);
};

export const scanReceiptQrFromImageData = (imageData, currencies = []) => {
  const code = tryJsQrOnImageData(imageData);
  if (!code) return null;
  return parseReceiptQrText(code, currencies);
};
