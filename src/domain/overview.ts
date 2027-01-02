import { transitions } from "./phases.ts";
import { grouped } from "./entries.ts";
import { diff, last, move } from "./dates.ts";
import { plus, type Fraction, type Currency } from "./money.ts";
import { ahead, monthlyTotals, ownership } from "./cost.ts";
import { forecast, outstanding, terms } from "./schedule.ts";
import { warrantyEvents } from "./warranty.ts";
import type { Data, Expense, Item } from "./model.ts";
type Totals = Map<Currency, Fraction>;
export type Entry = {
  record: Expense | Item;
  detail?: string;
  index?: number;
  date: string;
  kind:
    | "warrantyEnd"
    | "warrantyReminder"
    | "trialEnd"
    | "promoEnd"
    | "phaseReminder"
    | "payments"
    | "serviceEnd"
    | "contractEnd"
    | "billingEnd"
    | "overdue";
};
function add(map: Totals, c: Currency, v: Fraction) {
  const prev = map.get(c);
  map.set(c, prev ? plus(prev, v) : v);
}
export function overview(data: Data, today: string, days: 7 | 30) {
  const end = move(today, Math.min(days - 1, diff(today, last)));
  const commitments = data.expenses.filter(
    (x) =>
      !x.archived &&
      x.unit !== "once" &&
      (!x.serviceEnd || x.serviceEnd >= today) &&
      (!x.billingEnd || x.billingEnd >= today),
  );
  const monthly = monthlyTotals(commitments, today),
    annual: Totals = new Map(),
    scheduled: Totals = new Map(),
    net: Totals = new Map(),
    daily: Totals = new Map();
  for (const [c, v] of monthly) annual.set(c, { n: v.n * 12n, d: v.d });
  const items = data.items.filter(
    (x) => !x.archived && x.status === "owned" && !ahead(x, today),
  );
  for (const item of items) {
    const cost = ownership(item, today);
    for (const [c, v] of grouped(item)) {
      add(net, c, v);
      add(daily, c, { n: v.n, d: BigInt(cost.days) });
    }
  }
  const bills: Entry[] = [],
    expires: Entry[] = [],
    overdue: Entry[] = [];
  let unknown = 0;
  for (const record of data.expenses) {
    if (record.archived) continue;
    const marker = outstanding(record);
    if (marker && marker.due < today)
      overdue.push({
        record,
        index: marker.index,
        date: marker.due,
        kind: "overdue",
      });
    // The horizon includes today. Expirations are separate events even when
    // they share a date with a charge and never contribute another amount.
    for (const kind of ["contractEnd", "serviceEnd", "billingEnd"] as const) {
      const date = record[kind];
      if (date && date >= today && date <= end)
        expires.push({ record, date, kind });
    }
    for (const e of transitions(record)) {
      if (e.date >= today && e.date <= end)
        expires.push({ record, date: e.date, kind: e.kind });
      if (
        e.lead &&
        diff(today, e.date) >= e.lead &&
        diff(end, e.date) <= e.lead
      )
        expires.push({
          record,
          date: move(e.date, -e.lead),
          kind: "phaseReminder",
        });
    }
    const events = forecast(record, today, end);
    for (const o of events) {
      bills.push({ record, date: o.due, kind: "payments", index: o.index });
      const p = terms(record, o.index);
      if (p.amountMinor === null) unknown++;
      else add(scheduled, p.currency, { n: BigInt(p.amountMinor), d: 1n });
    }
  }
  for (const { x, w, date, kind } of warrantyEvents(
    data.items,
    today,
    end,
    today,
  ))
    expires.push({ record: x, date, kind, detail: w.name });
  for (const events of [bills, expires, overdue])
    events.sort((a, b) => a.date.localeCompare(b.date));
  return {
    commitments,
    monthly,
    annual,
    scheduled,
    net,
    daily,
    items,
    bills,
    expires,
    overdue,
    unknown,
  };
}

// Select exactly one axis. Each row contributes once within that partition.
// Totals must still come from the original unrounded commitments.
export function partition(rows: Expense[], key: "type" | "categoryId") {
  const groups = new Map<string, Expense[]>();
  for (const row of rows) {
    const id = row[key];
    const group = groups.get(id);
    if (group) group.push(row);
    else groups.set(id, [row]);
  }
  return groups;
}
