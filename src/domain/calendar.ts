import { transitions } from "./phases.ts";
import { civil, diff, first, last, move } from "./dates.ts";
import { forecast } from "./schedule.ts";
import { warrantyEvents } from "./warranty.ts";
import type { Expense, Item } from "./model.ts";
type Kind =
  | "warrantyEnd"
  | "warrantyReminder"
  | "trialEnd"
  | "promoEnd"
  | "phaseReminder"
  | "payments"
  | "paid"
  | "skipped"
  | "overdue"
  | "unconfirmed"
  | "contractEnd"
  | "billingEnd"
  | "serviceEnd"
  | "reminder";
export type EventRow = {
  x: Expense | Item;
  detail?: string;
  lead?: number;
  date: string;
  kind: Kind;
  index?: number;
  uid: string;
};
export function events(
  rows: Expense[],
  from: string,
  to: string,
  today: string,
  exporting = false,
  items: Item[] = [],
) {
  if (diff(from, to) < 0 || diff(from, to) > 366) throw RangeError("range");
  const result: EventRow[] = [];
  for (const x of rows) {
    function add(date: string, kind: Kind, index?: number, marker = "end") {
      if (date < from || date > to) return;
      if (exporting && result.length >= 2000) throw RangeError("limit");
      result.push({
        x,
        date,
        kind,
        index,
        lead:
          kind === "trialEnd" || kind === "promoEnd"
            ? x.reminderDays
            : undefined,
        uid: [x.id, kind, index ?? marker].join(".") + "@lifecost.local",
      });
    }
    if (!exporting)
      for (const p of x.payments ?? [])
        add(p.state === "paid" ? p.actual.date : p.due, p.state, p.index);
    if (x.archived) continue;
    for (const e of transitions(x)) {
      add(e.date, e.kind, undefined, e.id);
      if (
        !exporting &&
        e.date >= today &&
        e.lead &&
        diff(first, e.date) >= e.lead
      )
        add(move(e.date, -e.lead), "phaseReminder", undefined, e.id);
    }
    for (const k of ["contractEnd", "serviceEnd", "billingEnd"] as const)
      if (x[k]) add(x[k]!, k);
    for (const o of forecast(x, from, to))
      add(
        o.due,
        exporting || o.due >= today
          ? "payments"
          : x.outstandingIndex === o.index
            ? "overdue"
            : "unconfirmed",
        o.index,
      );
    if (!exporting && x.reminderDays && x.reminderDays <= diff(from, last)) {
      const start = move(from, x.reminderDays),
        end = move(to, Math.min(x.reminderDays, diff(to, last)));
      for (const o of forecast(x, start, end))
        if (o.due >= today && diff(first, o.due) >= x.reminderDays)
          add(move(o.due, -x.reminderDays), "reminder", o.index);
    }
  }
  for (const { x, w, date, kind } of warrantyEvents(
    items,
    from,
    to,
    today,
    exporting,
  )) {
    if (exporting && result.length >= 2000) throw RangeError("limit");
    result.push({
      x,
      date,
      kind,
      uid: [x.id, kind, w.id].join(".") + "@lifecost.local",
      detail: w.name,
      lead: w.reminderDays,
    });
  }
  return result.sort((a, b) =>
    a.date < b.date
      ? -1
      : a.date > b.date
        ? 1
        : a.uid < b.uid
          ? -1
          : a.uid > b.uid
            ? 1
            : 0,
  );
}
// RFC 5545 §3.1 limits physical lines in octets, including the continuation space.
function fold(line: string) {
  let count = 0,
    out = "";
  const encoder = new TextEncoder();
  for (const ch of line) {
    const size = encoder.encode(ch).length;
    if (count + size > 75) {
      out += "\r\n ";
      count = 1;
    }
    out += ch;
    count += size;
  }
  return out;
}
function escape(s: string) {
  return s
    .replaceAll("\\", "\\\\")
    .replace(/\r\n?|\n/g, "\\n")
    .replace(/[;,]/g, (c) => "\\" + c)
    .replace(/[\u0000-\u001f\u007f]/g, " ");
}
const compact = (d: string) => civil(d).replaceAll("-", "");
export function ics(
  rows: EventRow[],
  stamp: string,
  label: (k: Kind) => string,
  amount?: (e: EventRow) => string,
  lead?: number,
  useSaved = false,
) {
  if (
    !rows.length ||
    rows.length > 2000 ||
    !/^\d{4}-/.test(stamp) ||
    new Date(stamp).toISOString() !== stamp ||
    new Set(rows.map((r) => r.uid)).size !== rows.length ||
    (lead !== undefined && (!Number.isInteger(lead) || lead < 0 || lead > 365))
  )
    throw RangeError("export");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Everyday Kit//LifeCost//EN",
    "CALSCALE:GREGORIAN",
  ];
  for (const e of rows) {
    if (
      ![
        "trialEnd",
        "promoEnd",
        "warrantyEnd",
        "payments",
        "serviceEnd",
        "billingEnd",
        "contractEnd",
      ].includes(e.kind) ||
      !/^[\w.@-]+$/.test(e.uid)
    )
      throw RangeError("event");
    const name = escape(
      label(e.kind) + " · " + e.x.name + (e.detail ? " · " + e.detail : ""),
    );
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + e.uid,
      "DTSTAMP:" + stamp.slice(0, 19).replace(/[-:]/g, "") + "Z",
      "DTSTART;VALUE=DATE:" + compact(e.date),
      "DTEND;VALUE=DATE:" + compact(move(e.date, 1)),
      "SUMMARY:" + name,
    );
    if (amount && e.kind === "payments")
      lines.push("DESCRIPTION:" + escape(amount(e)));
    const alarm =
      lead ??
      (useSaved &&
      e.lead &&
      Number.isInteger(e.lead) &&
      e.lead > 0 &&
      e.lead <= 365
        ? e.lead
        : undefined);
    if (alarm !== undefined)
      lines.push(
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        "DESCRIPTION:" + name,
        "TRIGGER:" + (alarm ? "-P" + alarm + "D" : "PT0S"),
        "END:VALARM",
      );
    lines.push("END:VEVENT");
  }
  return [...lines, "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
