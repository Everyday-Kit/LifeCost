import { convert, type Preferences, type Quotes } from "./fx.ts";
import type { Cash, Evidence } from "./model.ts";
import type { Movement } from "./entries.ts";
import { plus, type Fraction } from "./money.ts";
// A settlement in another currency stays visible but cannot stand in for the requested base.
export function historical(
  a: Cash & Evidence,
  p: Preferences,
  quotes: Quotes,
  today: string,
) {
  const s = a.settlement;
  if (a.date > today) return null;
  if (s?.currency === p.base && s.date <= today)
    return {
      kind: "settled" as const,
      value: { n: BigInt(s.minor), d: 1n },
      evidence: [],
    };
  const m = a.manual;
  return convert(
    { n: BigInt(a.minor), d: 1n },
    a.currency,
    { ...p, manual: m && m.date === a.date ? [m] : [] },
    quotes,
    a.date,
    a.date,
  );
}
export function valuationTotal(
  rows: Movement[],
  p: Preferences,
  quotes: (date: string) => Quotes,
  today: string,
  current?: Quotes,
) {
  let total: Fraction = { n: 0n, d: 1n },
    missing = 0,
    estimate = !!current,
    level = 0;
  const excluded = new Set<string>();
  for (const a of rows) {
    const r = current
      ? convert({ n: BigInt(a.minor), d: 1n }, a.currency, p, current, today)
      : historical(a, p, quotes(a.date), today);
    if (!r) {
      missing++;
      excluded.add(a.currency);
      continue;
    }
    estimate ||= r.kind === "manual" || r.kind === "provider";
    level = Math.max(level, ...r.evidence.map((l) => l.level));
    total = plus(total, { n: BigInt(a.sign) * r.value.n, d: r.value.d });
  }
  return {
    total: missing || !rows.length ? null : total,
    missing,
    excluded: [...excluded],
    estimate,
    level,
  };
}
