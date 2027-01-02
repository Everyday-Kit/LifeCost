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
