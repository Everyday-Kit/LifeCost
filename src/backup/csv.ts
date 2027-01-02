import { measured } from "../domain/usage.ts";
import { grouped } from "../domain/entries.ts";
import type { Data } from "../domain/model.ts";
import { decimal, type Currency } from "../domain/money.ts";
import { payable } from "../domain/schedule.ts";
import { ahead, ownership } from "../domain/cost.ts";
import { round } from "../domain/money.ts";

// CSV quoting alone does not neutralize formulas. Treat leading whitespace,
// control characters and full-width formula markers as untrusted too.
export function cell(value: string) {
  const safe = /^[\s\p{Cc}\p{Cf}=+@\-＝＋－＠]/u.test(value)
    ? "'" + value
    : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}
export function csv(data: Data, today: string, names: Record<string, string>) {
  const columns = Object.keys(names);
  const rows = [columns.map((k) => cell(names[k])).join(",")];
  const categories = new Map(data.categories.map((c) => [c.id, c.name]));
  for (const x of [...data.expenses, ...data.items]) {
    const currency: Currency = x.currency;
    const amount = (s: string | null) =>
      s === null ? "" : decimal(BigInt(s), currency);
    const row: Record<string, string> = {
      id: x.id,
      name: x.name,
      currency,
      category: categories.get(x.categoryId)!,
      notes: x.notes,
      status: x.status,
      archived: String(x.archived),
    };
    if ("unit" in x)
      Object.assign(row, {
        freeFrom: x.freeFrom,
        type: x.type,
        amount: amount(x.amountMinor),
        deposit: amount(x.depositMinor),
        unit: x.unit,
        count: String(x.count),
        date: x.anchor,
        nextDue: payable(x, today)?.due ?? "",
        serviceStart: x.serviceStart,
        serviceEnd: x.serviceEnd,
        contractStart: x.contractStart,
        contractEnd: x.contractEnd,
        billingEnd: x.billingEnd,
        renewal: x.renewal,
        manageLink: x.url,
      });
    else {
      const value = ahead(x, today) ? null : ownership(x, today);
      Object.assign(row, {
        tracking: x.mode ?? "off",
        recorded: value ? (measured(x, today).total?.toString() ?? "") : "",
        warranties: String(x.warranties?.length ?? 0),
        nearestWarranty:
          x.warranties
            ?.map((w) => w.end)
            .filter((d) => d >= today)
            .sort()[0] ?? "",
        type: "item",
        purchase: amount(x.purchaseMinor),
        acquired: x.acquired,
        firstUse: x.firstUse,
        end: x.end,
        recovery: amount(x.recoveryMinor),
        net: value && grouped(x).size === 1 ? decimal(value.net, currency) : "",
        holding: value ? String(value.days) : "",
        itemDaily:
          value && grouped(x).size === 1
            ? decimal(round(value.daily), currency)
            : "",
      });
    }
    rows.push(columns.map((k) => cell(row[k] ?? "")).join(","));
  }
  return "\uFEFF" + rows.join("\r\n") + "\r\n";
}
import type { Cash, Evidence } from "../domain/model.ts";
import { historical } from "../domain/historical.ts";
import type { Quotes } from "../domain/fx.ts";
// Machine-readable stable column names; amounts are unsigned and kind supplies direction.
export function historyCsv(
  data: Data,
  today: string,
  quotes: (day: string) => Quotes,
) {
  const rows = [
    [
      "parent_id",
      "id",
      "name",
      "category_id",
      "type",
      "state",
      "due",
      "planned_amount",
      "planned_code",
      "date",
      "amount",
      "code",
      "settlement_date",
      "settlement_amount",
      "settlement_code",
      "manual_rate",
      "manual_base",
      "report_code",
      "coverage",
      "reference_amount",
      "notes",
    ],
  ];
  for (const x of [...data.expenses, ...data.items]) {
    function add(
      id: string,
      kind: string,
      notes: string,
      a?: Cash & Evidence,
      due = "",
      planned = "",
      code = "",
    ) {
      const s = a?.settlement,
        r = a ? historical(a, data.fx, quotes(a.date), today) : null;
      rows.push([
        x.id,
        id,
        x.name,
        x.categoryId,
        "unit" in x ? x.type : "item",
        kind,
        due,
        planned,
        code,
        a?.date ?? "",
        a ? decimal(BigInt(a.minor), a.currency) : "",
        a?.currency ?? "",
        s?.date ?? "",
        s ? decimal(BigInt(s.minor), s.currency) : "",
        s?.currency ?? "",
        a?.manual?.rate ?? "",
        a?.manual?.base ?? "",
        data.fx.base,
        a ? (r?.kind ?? "missing") : "n/a",
        r ? decimal(round(r.value), data.fx.base) : "",
        notes,
      ]);
    }
    if ("unit" in x) {
      for (const p of x.payments ?? [])
        add(
          p.id,
          p.state,
          p.notes,
          p.state === "paid" ? p.actual : undefined,
          p.due,
          p.planned.amountMinor === null
            ? ""
            : decimal(BigInt(p.planned.amountMinor), p.planned.currency),
          p.planned.currency,
        );
    } else {
      add(x.id + ":purchase", "purchase", x.notes, {
        ...x.evidence,
        date: x.acquired,
        currency: x.currency,
        minor: x.purchaseMinor,
      });
      for (const e of x.entries ?? []) add(e.id, e.kind, e.notes, e);
    }
  }
  return (
    "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n"
  );
}
