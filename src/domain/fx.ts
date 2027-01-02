import {
  active,
  type Currency,
  type Active,
  defaults,
  isCrypto,
  precision,
} from "./catalog.ts";
import { type Fraction } from "./money.ts";
import { diff } from "./dates.ts";

export type Manual = {
  source: Currency;
  base: Active;
  date: string;
  rate: string;
};
export type Preferences = {
  enabled: Active[];
  entry: Active;
  base: Active;
  mode: "original" | "converted" | "mixed";
  auto: boolean;
  manual: Manual[];
};
export function initialFX(): Preferences {
  return {
    enabled: [...defaults],
    entry: "CNY",
    base: "CNY",
    mode: "mixed",
    auto: false,
    manual: [],
  };
}
export type Quote = { rate: string; date: string; fetchedAt: number };
export type Quotes = Partial<Record<Active, Quote>>;

// No binary floating point, grouping separators, signs or implicit parity.
export function ratio(raw: string): Fraction {
  if (
    typeof raw !== "string" ||
    raw.length > 43 ||
    !/^(0|[1-9]\d{0,17})(\.\d{1,24})?$/.test(raw)
  )
    throw RangeError("rate");
  const [whole, tail = ""] = raw.split("."),
    n = BigInt(whole + tail);
  if (!n) throw RangeError("rate");
  return { n, d: 10n ** BigInt(tail.length) };
}
export function age(date: string, today: string, crypto: boolean) {
  const days = diff(date, today);
  return crypto
    ? days >= 7
      ? 2
      : days >= 1
        ? 1
        : 0
    : days > 30
      ? 2
      : days > 7
        ? 1
        : 0;
}
export function scaleRate(
  value: Fraction,
  rate: Fraction,
  from: number,
  to: number,
): Fraction {
  return {
    n: value.n * rate.n * 10n ** BigInt(to),
    d: value.d * rate.d * 10n ** BigInt(from),
  };
}
export function plus(a: Fraction, b: Fraction) {
  let x = a.d,
    y = b.d;
  while (y) {
    [x, y] = [y, x % y];
  }
  return { n: a.n * (b.d / x) + b.n * (a.d / x), d: a.d * (b.d / x) };
}
// Manual quotes are directed, never inverted or chained. Only the USD
// provider snapshot permits crossing, retaining evidence for both legs.
export function convert(
  value: Fraction,
  source: Currency,
  p: Preferences,
  quotes: Quotes,
  today: string,
) {
  const { base } = p;
  const evidence: { code: Currency; date: string; level: number }[] = [];
  const observe = (code: Currency, date: string) =>
    evidence.push({
      code,
      date,
      level: age(date, today, isCrypto(source) || isCrypto(base)),
    });
  if (source === base) return { value, evidence, kind: "identity" as const };
  const manual = p.manual.find(
    (m) => m.source === source && m.base === base && m.date <= today,
  );
  let rate: Fraction;
  if (manual) {
    rate = ratio(manual.rate);
    observe(source, manual.date);
  } else {
    const leg = (code: Currency) => {
      if (code === "USD") return { n: 1n, d: 1n };
      if (!Object.hasOwn(active, code)) return;
      const q = quotes[code as Active];
      if (!q || q.date > today) return;
      observe(code, q.date);
      return ratio(q.rate);
    };
    const a = leg(source),
      b = leg(base);
    if (!a || !b) return null;
    rate = { n: b.n * a.d, d: b.d * a.n };
  }
  return {
    value: scaleRate(value, rate, precision[source], precision[base]),
    evidence,
    kind: manual ? ("manual" as const) : ("provider" as const),
  };
}
