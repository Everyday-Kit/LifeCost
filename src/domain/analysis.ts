import { move, diff } from "./dates.ts";
import { terms, forecast } from "./schedule.ts";
import { sum, type Currency } from "./money.ts";
import type { Expense } from "./model.ts";
import type { Movement } from "./entries.ts";
export function paidRows(rows: Expense[], from: string, to: string) {
  return rows.flatMap((x) =>
    (x.payments ?? []).flatMap((p) =>
      p.state === "paid" && p.actual.date >= from && p.actual.date <= to
        ? [{ ...p.actual, x, sign: 1 as const }]
        : [],
    ),
  );
}
export function originals(rows: Movement[]) {
  return sum(
    rows.map((r) => ({
      currency: r.currency,
      minor: BigInt(r.minor) * BigInt(r.sign),
    })),
  );
}
// Aggregate during generation so even many daily plans keep only monthly buckets.
export function series(
  rows: Expense[],
  from: string,
  to: string,
  plan: boolean,
) {
  if (diff(from, to) < 0 || diff(from, to) > 3660) throw RangeError("range");
  const months: string[] = [],
    data = new Map<Currency, Map<string, bigint>>(),
    missing = new Map<Currency, Set<string>>();
  let day = from.slice(0, 7) + "-01",
    unknown = 0;
  while (day <= to) {
    months.push(day.slice(0, 7));
    if (day.slice(0, 7) === to.slice(0, 7)) break;
    day = move(day, 1, "month");
  }
  function add(c: Currency, n: string | null, date: string) {
    const month = date.slice(0, 7);
    if (n === null) {
      unknown++;
      const gaps = missing.get(c) ?? new Set<string>();
      gaps.add(month);
      missing.set(c, gaps);
      return;
    }
    const bucket = data.get(c) ?? new Map<string, bigint>();
    bucket.set(month, (bucket.get(month) ?? 0n) + BigInt(n));
    data.set(c, bucket);
  }
  if (plan) {
    for (const x of rows)
      for (const o of forecast(x, from, to)) {
        const p = terms(x, o.index);
        add(p.currency, p.amountMinor, o.due);
      }
  } else
    for (const a of paidRows(rows, from, to)) add(a.currency, a.minor, a.date);
  return {
    months,
    unknown,
    groups: Array.from(data, ([currency, b]) => ({
      currency,
      total: Array.from(b.values()).reduce((n, v) => n + v, 0n),
      points: months.map((label) => ({
        label,
        value:
          b.has(label) && !missing.get(currency)?.has(label)
            ? { n: b.get(label)!, d: 1n }
            : null,
      })),
    })),
  };
}
