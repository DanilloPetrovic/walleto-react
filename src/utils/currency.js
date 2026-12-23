export const FALLBACK_RATES_TO_EUR = {
  1: 1 / 117,
  2: 1,
  3: 0.92,
};

export const CURRENCY_META = {
  1: { code: "RSD", symbol: "RSD", toEUR: 1 / 117 },
  2: { code: "EUR", symbol: "€", toEUR: 1 },
  3: { code: "USD", symbol: "$", toEUR: 0.92 },
};

const normalizeRateToEur = (rawRate, fallback) => {
  const numeric = Number(rawRate);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return fallback;
  }
  if (numeric > 10) {
    return 1 / numeric;
  }
  return numeric;
};

export const buildRateMap = (currencies = []) => {
  const map = { ...FALLBACK_RATES_TO_EUR };
  currencies.forEach((c) => {
    if (!c || !c.id) return;
    const code = String(c.code || "").toUpperCase();
    const fallback =
      code === "EUR"
        ? 1
        : code === "RSD"
          ? FALLBACK_RATES_TO_EUR[1]
          : code === "USD"
            ? FALLBACK_RATES_TO_EUR[3]
            : (FALLBACK_RATES_TO_EUR[c.id] ?? 1);
    map[c.id] = normalizeRateToEur(c.toEUR, fallback);
  });
  return map;
};

export const convertAmount = (amount, currencyId, targetCurrency, rateMap) => {
  const numericAmount = Number(amount) || 0;
  const rates = rateMap || FALLBACK_RATES_TO_EUR;
  const sourceToEur =
    rates[currencyId] ?? FALLBACK_RATES_TO_EUR[currencyId] ?? 1;
  const amountInEur = numericAmount * sourceToEur;

  if (targetCurrency === "EUR") {
    return amountInEur;
  }

  const rsdToEur = rates[1] ?? FALLBACK_RATES_TO_EUR[1];
  return amountInEur / rsdToEur;
};

export const formatMoney = (value, currency = "EUR") => {
  const numeric = Number(value) || 0;
  if (currency === "RSD") {
    return `${numeric.toLocaleString("sr-RS", { maximumFractionDigits: 0 })} RSD`;
  }
  return `${numeric.toLocaleString("sr-RS", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} €`;
};

export const sumTransactionsConverted = (items = [], targetCurrency, rateMap) =>
  items.reduce(
    (acc, item) =>
      acc +
      convertAmount(item.amount, item.currencyId, targetCurrency, rateMap),
    0,
  );
