import { civil, diff, move, parts, type Civil } from "./dates.ts";
import type {
  Price,
  Change,
  Payment,
  Expense,
  Revision,
  Rule,
} from "./model.ts";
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
  const change = x.changes?.findLast((c) => !c.offer && c.index <= i),
    rev = x.revisions.findLast((r) => r.index <= i);
  if (change && (!rev || change.index > rev.index))
    return {
      anchor: change.anchor,
      index: change.index,
      origin: change.index,
      rule: change.rule,
      offset: 0,
    };
  return rev ?? base(x);
}
export function occurrence(x: Expense, i: number): Occurrence | null {
  if (
    i < 0 ||
    !Number.isInteger(i) ||
    i > 4000000 ||
    (x.unit === "once" && i > 0)
  )
    return null;
  const { unit, count } = terms(x, i),
    r = active(x, i),
    id = key(x, i);
  try {
    const nominal =
      unit === "once"
        ? r.anchor
        : move(r.anchor, (i - r.origin) * count, unit, r.rule === "last");
    const due =
      x.overrides.find((o) => o.id === id)?.date ?? move(nominal, r.offset);
    return { index: i, id, nominal, due };
  } catch {
    return null;
  } // Outside supported civil years.
}
export function phased(x: Expense) {
  return !!x.freeFrom || !!x.changes?.some((c) => c.offer);
}
export function trialEnd(x: Expense) {
  if (!x.freeFrom) return null;
  const first = occurrence(x, 0)!;
  return [move(first.due, -1), x.serviceEnd, x.billingEnd]
    .filter((d): d is string => !!d)
    .sort()[0];
}
function within(x: Expense, o: Occurrence | null): o is Occurrence {
  return (
    !!o &&
    (!x.billingEnd || o.due <= x.billingEnd) &&
    (!phased(x) || !x.serviceEnd || o.due <= x.serviceEnd)
  );
}
// Regular spans are strictly increasing by construction. Check both neighbors of
// each exception and boundary, including the first occurrence after the billing end.
export function validateSchedule(x: Expense) {
  if (!Number.isInteger(x.count) || x.count < 1 || x.count > 10000)
    conflict("interval");
  if (x.freeFrom !== undefined) {
    const o = occurrence(x, 0);
    if (
      !o ||
      civil(x.freeFrom) >= o.due ||
      x.unit === "once" ||
      x.freeFrom > trialEnd(x)! ||
      (x.serviceStart && x.serviceStart !== x.freeFrom)
    )
      conflict("trial");
  }
  for (const c of x.changes ?? [])
    if (c.offer) {
      const o = occurrence(x, c.index),
        p = terms(x, c.index - 1);
      if (
        !o ||
        c.anchor !== o.nominal ||
        c.unit !== p.unit ||
        c.count !== p.count ||
        c.rule !== active(x, c.index).rule
      )
        conflict("phase");
    }
  const indexes = new Set([0]),
    seen = new Set<string>();
  let prior = -1;
  if (x.revisions.some((r, i) => i > 0 && r.index <= x.revisions[i - 1].index))
    conflict("revision order");
  if (x.changes?.[0]?.index === 0)
    validateSchedule({
      ...x,
      changes: undefined,
      revisions: [],
      overrides: [],
      billingEnd: null,
    });
  const boundaries = [
    ...x.revisions,
    ...(x.changes ?? [])
      .filter((c) => !c.offer && c.index > 0)
      .map((c) => ({
        index: c.index,
        origin: c.index,
        anchor: c.anchor,
        rule: c.rule,
        offset: 0,
      })),
  ].sort((a, b) => a.index - b.index);
  for (const r of [active(x, 0), ...boundaries]) {
    const { unit, count } = terms(x, r.index);
    if (
      r.origin <
      (x.changes?.findLast((c) => !c.offer && c.index <= r.index)?.index ?? 0)
    )
      conflict("origin");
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
      (unit !== "month" || count !== 3 || parts(r.anchor)[1] % 3 !== 1)
    )
      conflict("quarter");
    if (
      r.rule === "last" &&
      (!["month", "year"].includes(unit) ||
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
    if (
      !within(x, here) &&
      !(
        x.freeFrom &&
        i === 0 &&
        here &&
        !x.payments &&
        !x.overrides.length &&
        !x.revisions.length
      )
    )
      throw RangeError("termination");
    if (
      (i > 0 && (!before || before.due >= here.due)) ||
      (after && after.due <= here.due)
    )
      conflict("order");
  }
}
export function firstBill(x: Expense, today: Civil) {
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
  const resolved = new Set(x.payments?.map((p) => p.index));
  let o = firstBill(x, from);
  while (within(x, o) && o.due <= to) {
    if (!resolved.has(o.index)) list.push(o);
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
    x.changes?.some((c) => c.index >= index && change.scope !== "single") ||
    [...locked, ...(x.payments ?? []).map((p) => p.index)].some((i) =>
      change.scope === "single" ? i === index : i >= index,
    )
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
  if (x.freeFrom) {
    if (x.billingEnd && x.billingEnd < today) return "expired";
    if (today >= x.freeFrom && today <= trialEnd(x)!) return "trial";
  } else if (x.status === "trial") return "trial";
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
  const done = new Set(x.payments?.map((p) => p.index));
  while (lo && done.has(lo - 1)) lo--;
  return occurrence(x, lo - 1);
}
export function expiry(x: Expense) {
  return [x.serviceEnd, x.contractEnd, x.billingEnd]
    .filter((d): d is string => d !== null)
    .sort()[0];
}
export function terms(x: Expense, index: number): Price {
  const { currency, amountMinor, unit, count } =
    x.changes?.findLast((v) => v.index <= index) ?? x;
  return { currency, amountMinor, unit, count };
}
export function effective(x: Expense, day: Civil) {
  if (x.freeFrom && day < occurrence(x, 0)!.due)
    return { ...x, amountMinor: "0" };
  const c = x.changes?.findLast(
    (v) => (v.offer ? occurrence(x, v.index)!.due : v.anchor) <= day,
  );
  return c ? { ...x, ...terms(x, c.index) } : x;
}
export function nextDue(x: Expense, today: Civil) {
  if (x.archived && phased(x)) return null;
  let o = firstBill(x, today);
  if (!x.payments) return o;
  const done = new Set(x.payments.map((p) => p.index));
  while (within(x, o) && done.has(o.index)) o = occurrence(x, o.index + 1);
  return within(x, o) ? o : null;
}
export function yearEnd(day: Civil) {
  try {
    return move(move(day, 12, "month"), -1);
  } catch {
    return "9999-12-31";
  }
}
// A change starts a new nominal sequence. Never silently inherit an offset or supersede a later exception.
export function revise(x: Expense, c: Change, today: Civil) {
  const o = occurrence(x, c.index);
  if (
    !within(x, o) ||
    o.due < today ||
    (!c.offer && c.anchor < today) ||
    c.unit === "once" ||
    x.unit === "once" ||
    !Number.isInteger(c.count) ||
    c.count < 1 ||
    c.count > 10000 ||
    (!c.offer && c.amountMinor === null) ||
    x.payments?.some((p) => p.index >= c.index) ||
    x.changes?.some((r) => r.index >= c.index) ||
    x.revisions.some((r) => r.index >= c.index) ||
    x.overrides.some((r) => Number(r.id.split(":")[1]) >= c.index)
  )
    throw RangeError("history");
  const result = { ...x, changes: [...(x.changes ?? []), c] };
  validateSchedule(result);
  const marker = outstanding(result);
  if (x.outstandingIndex !== undefined && !within(result, marker))
    throw RangeError("marker");
  return result;
}
export function resolveBill(
  x: Expense,
  index: number,
  decision: (
    | { state: "paid"; actual: Extract<Payment, { state: "paid" }>["actual"] }
    | { state: "skipped" }
  ) & { notes: string },
  today: string,
  stamp: string,
  edit = false,
) {
  const o = occurrence(x, index),
    prior = x.payments?.find((p) => p.index === index);
  if (
    !within(x, o) ||
    edit !== !!prior ||
    (decision.state === "paid" && civil(decision.actual.date) > today)
  )
    throw RangeError("payment");
  const p: Payment = {
    ...decision,
    id: o.id,
    index,
    due: o.due,
    planned: prior?.planned ?? terms(x, index),
    tracked: prior?.tracked ?? x.outstandingIndex === index,
    created: prior?.created ?? stamp,
    updated: stamp,
  };
  const next = {
    ...x,
    payments: [...(x.payments ?? []).filter((v) => v.index !== index), p],
  };
  if (index === x.outstandingIndex) delete next.outstandingIndex;
  return next;
}
export function undo(x: Expense, index: number) {
  const p = x.payments?.find((v) => v.index === index);
  if (!p) return x;
  const result = {
    ...x,
    payments: x.payments!.filter((v) => v !== p),
  } as Expense;
  if (!result.payments?.length) delete result.payments;
  if (p.tracked && x.renewal === "manual" && x.outstandingIndex === undefined)
    result.outstandingIndex = index;
  return result;
}
