import { precision, isCrypto, type Currency } from "./catalog.ts";
export { precision, type Currency };
export type Money = { currency: Currency; minor: bigint };
export type Fraction = { n: bigint; d: bigint };
export const limit = 10n ** 24n - 1n;
// Keep all 24-digit legacy minor values. Give payment assets the same
// 24 whole digits as zero-scale fiat, plus their own fractional digits.
export function ceiling(c: Currency) {
  return isCrypto(c) ? 10n ** BigInt(24 + precision[c]) - 1n : limit;
}
export function parseAmount(
  raw: string,
  code: Currency,
  min = 0n,
  max = ceiling(code),
  metadata: Readonly<Record<string, number>> = precision,
) {
  const places = metadata[code];
  if (
    !Number.isInteger(places) ||
    places < 0 ||
    places > 18 ||
    raw.length > 44 ||
    !/^-?\d+(\.\d+)?$/.test(raw)
  )
    throw RangeError("decimal");
  const [whole, tail = ""] = raw.split(".");
  if (tail.length > places) throw RangeError("precision");
  const value = BigInt(whole + tail.padEnd(places, "0"));
  if (
    value < min ||
    value > max ||
    value < -ceiling(code) ||
    value > ceiling(code)
  )
    throw RangeError("amount");
  return value;
}
export function decimal(n: bigint, c: Currency) {
  const k = precision[c],
    s = (n < 0n ? -n : n).toString().padStart(k + 1, "0");
  const text = k ? s.slice(0, -k) + "." + s.slice(-k) : s;
  return (
    (n < 0n ? "-" : "") + (isCrypto(c) ? text.replace(/\.?0+$/, "") : text)
  );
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
export function plus(a: Fraction, b: Fraction) {
  let x = a.d,
    y = b.d;
  while (y) {
    [x, y] = [y, x % y];
  }
  return { n: a.n * (b.d / x) + b.n * (a.d / x), d: a.d * (b.d / x) };
}
