export const precision = {
  CNY: 2,
  USD: 2,
  EUR: 2,
  GBP: 2,
  HKD: 2,
  JPY: 0,
  KWD: 3,
  PLN: 2,
} as const;
export type Currency = keyof typeof precision;
export type Money = { currency: Currency; minor: bigint };
export type Fraction = { n: bigint; d: bigint };
export type DatedRate = {
  source: Currency;
  base: Currency;
  date: string;
  rate: Fraction;
};
export const limit = 10n ** 24n - 1n;
export function parseAmount(
  raw: string,
  code: Currency,
  min = 0n,
  max = limit,
  metadata: Readonly<Record<string, number>> = precision,
) {
  const places = metadata[code];
  if (
    !Number.isInteger(places) ||
    places < 0 ||
    places > 9 ||
    raw.length > 32 ||
    !/^-?\d+(\.\d+)?$/.test(raw)
  )
    throw RangeError("decimal");
  const [whole, tail = ""] = raw.split(".");
  if (tail.length > places) throw RangeError("precision");
  const value = BigInt(whole + tail.padEnd(places, "0"));
  if (value < min || value > max || value < -limit || value > limit)
    throw RangeError("amount");
  return value;
}
export function decimal(n: bigint, c: Currency) {
  const k = precision[c],
    s = (n < 0n ? -n : n).toString().padStart(k + 1, "0");
  return (n < 0n ? "-" : "") + (k ? s.slice(0, -k) + "." + s.slice(-k) : s);
}
export function round({ n, d }: Fraction): bigint {
  if (d <= 0n) throw RangeError("denominator");
  return n < 0n ? -round({ n: -n, d }) : (2n * n + d) / (2n * d);
}
export function sum(rates: Money[]) {
  const result = new Map<Currency, bigint>();
  for (const { currency, minor } of rates)
    result.set(currency, (result.get(currency) ?? 0n) + minor);
  return result;
}
