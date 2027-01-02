import { civil, diff, move, parts, type Civil } from "./dates.ts";
import type { Expense, Revision, Rule } from "./model.ts";
export type Occurrence = {
  index: number;
  id: string;
  nominal: Civil;
  due: Civil;
};
const key = (x: Expense, i: number) => x.id + ":" + i;
const conflict = (reason: string): never => {
  throw RangeError(reason);
};
function base(x: Expense): Revision {
  return {
    index: 0,
    origin: 0,
    anchor: x.anchor,
    rule: x.rule,
    offset: x.billingDateOffsetDays,
  };
}
export function active(x: Expense, i: number) {
  return x.revisions.findLast((r) => r.index <= i) ?? base(x);
}
export function occurrence(x: Expense, i: number): Occurrence | null {
  if (
    i < 0 ||
    !Number.isInteger(i) ||
    i > 4000000 ||
    (x.unit === "once" && i > 0)
  )
    return null;
  const r = active(x, i),
    id = key(x, i);
  try {
    const nominal =
      x.unit === "once"
        ? r.anchor
        : move(r.anchor, (i - r.origin) * x.count, x.unit, r.rule === "last");
    const due =
      x.overrides.find((o) => o.id === id)?.date ?? move(nominal, r.offset);
    return { index: i, id, nominal, due };
  } catch {
    return null;
  } // Outside supported civil years.
}
function within(x: Expense, o: Occurrence | null): o is Occurrence {
  return !!o && (!x.billingEnd || o.due <= x.billingEnd);
}
// Regular spans are strictly increasing by construction. Check both neighbors of
// each exception and boundary, including the first occurrence after the billing end.
export function validateSchedule(x: Expense) {
  if (!Number.isInteger(x.count) || x.count < 1 || x.count > 10000)
    conflict("interval");
  const indexes = new Set([0]),
    seen = new Set<string>();
  let prior = -1;
  for (const r of [base(x), ...x.revisions]) {
    civil(r.anchor);
    if (
      !Number.isInteger(r.origin) ||
      r.origin < 0 ||
      r.origin > r.index ||
      !Number.isInteger(r.index) ||
      r.index <= prior ||
      !Number.isSafeInteger(r.offset) ||
      Math.abs(r.offset) > 3650000
    )
      conflict("revision");
    if (
      r.rule === "quarter" &&
      (x.unit !== "month" || x.count !== 3 || parts(r.anchor)[1] % 3 !== 1)
    )
      conflict("quarter");
    if (
      r.rule === "last" &&
      (!["month", "year"].includes(x.unit) ||
        move(r.anchor, 0, "month", true) !== r.anchor)
    )
      conflict("last");
    indexes.add(r.index);
    prior = r.index;
  }
  for (const o of x.overrides) {
    const i = Number(o.id.split(":")[1]);
    if (key(x, i) !== o.id || seen.has(o.id)) conflict("override");
    civil(o.date);
    seen.add(o.id);
    indexes.add(i);
  }
  for (const i of indexes) {
    const here = occurrence(x, i),
      before = occurrence(x, i - 1),
      after = occurrence(x, i + 1);
    if (!within(x, here)) throw RangeError("termination");
    if (
      (i > 0 && (!before || before.due >= here.due)) ||
      (after && after.due <= here.due)
    )
      conflict("order");
  }
}
export function nextDue(x: Expense, today: Civil) {
  civil(today);
  // Most schedules begin near today. Bracket locally before binary search,
  // avoiding repeated out-of-range calendar operations for short histories.
  let lo = 0,
    hi = 0;
  while (hi < 4000001) {
    const o = occurrence(x, hi);
    if (!o || o.due >= today) break;
    lo = hi + 1;
    hi = Math.min(4000001, lo * 2);
  }
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2),
      o = occurrence(x, mid);
    if (o && o.due < today) lo = mid + 1;
    else hi = mid;
  }
  const o = occurrence(x, lo);
  return within(x, o) ? o : null;
}
export function forecast(x: Expense, from: Civil, to: Civil) {
  if (diff(from, to) < 0 || diff(from, to) > 3660) conflict("horizon");
  const list: Occurrence[] = [];
  if (x.archived) return list;
  let o = nextDue(x, from);
  while (within(x, o) && o.due <= to) {
    list.push(o);
    o = occurrence(x, o.index + 1);
  }
  return list;
}
type Correction =
  | { scope: "single"; date: Civil | null }
  | { scope: "offset"; days: number }
  | {
      scope: "future";
      anchor: Civil;
      rule: Rule;
      confirmRule?: boolean;
      keepOffset?: boolean;
    };
export function correct(
  original: Expense,
  index: number,
  change: Correction,
  locked: readonly number[] = [],
) {
  const x = structuredClone(original),
    current = occurrence(x, index);
  if (
    !within(x, current) ||
    locked.some((i) => (change.scope === "single" ? i === index : i >= index))
  )
    throw RangeError("history");
  const r = active(x, index);
  if (change.scope === "single") {
    x.overrides = x.overrides.filter((o) => o.id !== current.id);
    if (change.date !== null)
      x.overrides.push({ id: current.id, date: civil(change.date) });
  } else {
    if (x.revisions.some((a) => a.index > index)) conflict("later revision");
    const next = { ...r, index };
    if (change.scope === "future") {
      if (r.rule !== change.rule && !change.confirmRule)
        conflict("confirm alignment");
      next.origin = index;
      next.anchor = change.anchor;
      next.rule = change.rule;
      if (!change.keepOffset) next.offset = 0;
    } else {
      next.offset = change.days;
    }
    if (index === 0) {
      x.anchor = next.anchor;
      x.rule = next.rule;
      x.billingDateOffsetDays = next.offset;
    } else x.revisions = [...x.revisions.filter((a) => a.index < index), next];
  }
  validateSchedule(x);
  const marker = outstanding(x);
  if (x.outstandingIndex !== undefined && !within(x, marker))
    conflict("termination");
  const preview = Array.from({ length: 4 }, (_, j) =>
    occurrence(x, index + j),
  ).filter((o) => within(x, o));
  return {
    expense: x,
    preview,
    offset: active(x, index).offset,
    overrides: x.overrides.filter((o) => Number(o.id.split(":")[1]) >= index),
  };
}
export function status(
  x: Expense,
  today: Civil,
  outstanding?: Occurrence,
  scheduled = nextDue(x, today),
) {
  if (x.archived) return "archived";

  const due = x.renewal === "manual" && outstanding ? outstanding : scheduled;
  if (due && due.due < today) return "overdue";
  if (x.serviceEnd && x.serviceEnd < today) return "expired";
  if (due?.due === today) return "due";
  if (
    [x.serviceEnd, x.contractEnd, x.billingEnd].some(
      (d) => d && d >= today && diff(today, d) <= x.reminderDays,
    )
  )
    return "ending";
  if (x.status === "trial") return "trial";
  return due && diff(today, due.due) <= x.reminderDays ? "upcoming" : "active";
}

// Only explicit user intent creates an outstanding reminder. Advancing the
// calendar never confirms payment or invents a missed payment.
export function outstanding(x: Expense) {
  return x.renewal === "manual" && x.outstandingIndex !== undefined
    ? occurrence(x, x.outstandingIndex)
    : null;
}
export function payable(x: Expense, today: Civil) {
  const tracked = outstanding(x),
    next = nextDue(x, today);
  return tracked && (!next || tracked.index < next.index) ? tracked : next;
}
export function previousBill(x: Expense, today: Civil) {
  // Binary search also covers an ended contract whose next due is null.
  let lo = 0,
    hi = 4000001;
  while (lo < hi) {
    const i = Math.floor((lo + hi) / 2),
      o = occurrence(x, i);
    if (within(x, o) && o.due < today) lo = i + 1;
    else hi = i;
  }
  return occurrence(x, lo - 1);
}
export function expiry(x: Expense) {
  return [x.serviceEnd, x.contractEnd, x.billingEnd]
    .filter((d): d is string => d !== null)
    .sort()[0];
}
