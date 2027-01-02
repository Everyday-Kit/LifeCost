import type { Expense, Change, Price } from "./model.ts";
import {
  occurrence,
  firstBill,
  active,
  revise,
  terms,
  trialEnd,
  validateSchedule,
} from "./schedule.ts";
import { move } from "./dates.ts";
export type Span =
  | { unit: "cycles" | "day"; length: number }
  | { unit: "byDate"; date: string };

// A price-only revision references an existing ordinal. Retain its nominal
// origin and offset so a short month cannot permanently move later bills.
export function boundary(x: Expense, start: number, span: Span) {
  const first = occurrence(x, start);
  if (!first) throw RangeError("start");
  if (
    span.unit !== "byDate" &&
    (!Number.isInteger(span.length) || span.length < 1 || span.length > 10000)
  )
    throw RangeError("duration");
  if (span.unit === "cycles") return start + span.length;
  const date =
    span.unit === "byDate" ? span.date : move(first.due, span.length);
  const next = firstBill({ ...x, billingEnd: null, serviceEnd: null }, date);
  if (
    !next ||
    next.due !== date ||
    next.index <= start ||
    next.index - start > 10000
  )
    throw RangeError("boundary");
  return next.index;
}
export function withOffers(
  x: Expense,
  offers: { index: number; price: Pick<Price, "currency" | "amountMinor"> }[],
  today: string,
) {
  const old = x.changes ?? [],
    last = old.findLastIndex((c) => !c.offer);
  let result = { ...x };
  delete result.changes;
  if (last >= 0) result.changes = old.slice(0, last + 1);
  if (offers.length + last + 1 > 100) throw RangeError("limit");
  let edited = false;
  for (let j = 0; j <= offers.length; j++) {
    const prior = old[last + 1 + j],
      v = offers[j];
    if (
      !edited &&
      prior &&
      v &&
      v.index === prior.index &&
      v.price.currency === prior.currency &&
      v.price.amountMinor === prior.amountMinor
    ) {
      result = { ...result, changes: [...(result.changes ?? []), prior] };
      continue;
    }
    edited = true;
    // A removal is subject to the same locks as a replacement.
    if (prior) revise(result, prior, today);
    if (!v) break;
    const o = occurrence(result, v.index);
    if (!o || v.index < 1) throw RangeError("phase");
    const c: Change = {
      ...terms(result, v.index),
      ...v.price,
      index: v.index,
      anchor: o.nominal,
      rule: active(result, v.index).rule,
      offer: true,
    };
    result = revise(result, c, today);
  }
  validateSchedule(result);
  return result;
}
export function transitions(x: Expense) {
  const rows: {
    id: string;
    date: string;
    kind: "trialEnd" | "promoEnd";
    lead: number;
  }[] = [];
  if (x.archived) return rows;
  const end = trialEnd(x);
  if (end)
    rows.push({
      id: "free",
      date: end,
      kind: "trialEnd",
      lead: x.reminderDays,
    });
  for (const c of x.changes ?? []) {
    if (!c.offer) continue;
    const due = occurrence(x, c.index)!.due;
    if (
      (x.billingEnd && due > x.billingEnd) ||
      (x.serviceEnd && due > x.serviceEnd)
    )
      continue;
    rows.push({
      id: String(c.index),
      date: move(due, -1),
      kind: "promoEnd",
      lead: x.reminderDays,
    });
  }
  return rows;
}
import { effective } from "./schedule.ts";
import { rates } from "./cost.ts";
import { plus } from "./money.ts";
// Monthly equivalents use identical units. A cross-code difference has no
// exact original-currency interpretation, so leave it unavailable.
export function comparison(x: Expense, today: string) {
  const current = effective(x, today);
  const last = x.changes?.findLast((c) => {
    const date = occurrence(x, c.index)!.due;
    return (
      (!x.billingEnd || date <= x.billingEnd) &&
      (!x.serviceEnd || date <= x.serviceEnd)
    );
  });
  const regular = last ? { ...x, ...terms(x, last.index) } : x;
  const a = rates(current)?.monthly,
    b = rates(regular)?.monthly;
  return {
    current,
    regular,
    a,
    b,
    delta:
      a && b && current.currency === regular.currency
        ? plus(b, { n: -a.n, d: a.d })
        : null,
  };
}
