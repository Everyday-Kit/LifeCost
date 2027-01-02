import { grouped } from "./entries.ts";
import { effective } from "./schedule.ts";
import { plus } from "./money.ts";
import type { Expense, Item } from "./model.ts";
import { civil, inclusive } from "./dates.ts";
import type { Fraction, Currency } from "./money.ts";
export function rates(x: Expense) {
  if (x.amountMinor === null || x.unit === "once") return null;
  const p = BigInt(x.amountMinor),
    k = BigInt(x.count);
  const n = p * { day: 365n, week: 365n, month: 12n, year: 1n }[x.unit],
    d = k * (x.unit === "week" ? 7n : 1n);
  return {
    yearly: { n, d },
    monthly: { n, d: d * 12n },
    daily: { n, d: d * 365n },
  };
}
export function prepaid(x: Expense) {
  if (
    x.unit !== "once" ||
    x.amountMinor === null ||
    !x.serviceStart ||
    !x.serviceEnd
  )
    return null;
  return {
    n: BigInt(x.amountMinor),
    d: BigInt(inclusive(x.serviceStart, x.serviceEnd)),
  };
}
export function monthlyTotals(records: Expense[], today: string) {
  const result = new Map<Currency, Fraction>();
  for (const row of records) {
    const x = effective(row, today);
    const m = rates(x)?.monthly;
    if (
      !m ||
      x.archived ||
      (x.billingEnd && x.billingEnd < today) ||
      (x.serviceEnd && x.serviceEnd < today)
    )
      continue;
    const prev = result.get(x.currency) ?? { n: 0n, d: 1n };
    // Reduce before multiplying. Rounding per row changes totals for thirds.
    result.set(x.currency, plus(prev, m));
  }
  return result;
}
export function ownership(x: Item, today: string) {
  if (
    civil(x.acquired) > civil(today) ||
    (x.status === "owned") !== (x.end === null) ||
    (x.end && civil(x.end) > today) ||
    (x.firstUse &&
      (civil(x.firstUse) < x.acquired || x.firstUse > (x.end ?? today)))
  )
    throw RangeError("ownership");
  const days = inclusive(x.acquired, x.end ?? today),
    net = grouped(x).get(x.currency)!.n;
  return { days, net, daily: { n: net, d: BigInt(days) } };
}

// A westward timezone change can make a previously valid item look
// future-dated. Never invent days or erase the source to repair that gap.
export function ahead(x: Item, today: string) {
  return (
    !!x.usage?.some(([, d]) => d > today) ||
    !!x.entries?.some((e) => e.date > today) ||
    [x.acquired, x.firstUse, x.end].some((d) => d !== null && d > today)
  );
}
