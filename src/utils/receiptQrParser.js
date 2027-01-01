import jsQR from "jsqr";

export async function decodeQrFromFile(file) {
  const bitmap = await createImageBitmap(file);
  const maxSide = 1200;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context nije dostupan");
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  const result = jsQR(imageData.data, width, height, {
    inversionAttempts: "attemptBoth",
  });

  if (!result) {
    return null;
  }

  return result.data;
}

export function parseReceiptQrText(rawText) {
  if (!rawText || typeof rawText !== "string") {
    return null;
  }

  const trimmed = rawText.trim();
  if (!trimmed) {
    return null;
  }

  const amountMatch = trimmed.match(
    /(?:total|amount|iznos|ukupno)[:=\s]*([0-9]+(?:[.,][0-9]{1,2})?)/i,
  );
  const dateMatch = trimmed.match(
    /(\d{4}-\d{2}-\d{2}|\d{2}[./]\d{2}[./]\d{4})/,
  );

  return {
    raw: trimmed,
    amount: amountMatch ? Number(amountMatch[1].replace(",", ".")) : null,
    date: dateMatch ? dateMatch[1] : null,
  };
}

export default parseReceiptQrText;
