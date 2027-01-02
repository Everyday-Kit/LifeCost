import type { Item, CostEntry } from "./model.ts";
export const credit = (kind: CostEntry["kind"]) =>
  kind === "refund" || kind === "resale" || kind === "recovery";
// The legacy editor retains a same-code mirror. Only this normalized list feeds calculations.
export function migrateItem(x: Item): Item {
  if (x.recoveryMinor === null || x.entries?.some((e) => e.kind === "resale"))
    return x;
  return {
    ...x,
    entries: [
      ...(x.entries ?? []),
      {
        id: "disposal",
        name: "",
        notes: "",
        kind: "resale",
        date: x.end ?? x.acquired,
        minor: x.recoveryMinor,
        currency: x.currency,
        created: x.updated,
        updated: x.updated,
      },
    ],
  };
}
export function inside(x: Item, e: CostEntry) {
  return (
    e.date >= x.acquired &&
    (e.kind === "resale"
      ? e.date === x.end ||
        (!x.end &&
          e.id === "disposal" &&
          x.recoveryMinor !== null &&
          e.date === x.acquired)
      : credit(e.kind) || !x.end || e.date <= x.end)
  );
}
import { sum, type Currency, type Fraction } from "./money.ts";
import type { Cash, Evidence } from "./model.ts";
export type Movement = Cash & Evidence & { sign: 1 | -1 };
export function movements(x: Item): Movement[] {
  return [
    {
      ...x.evidence,
      date: x.acquired,
      currency: x.currency,
      minor: x.purchaseMinor,
      sign: 1,
    },
    ...(migrateItem(x).entries ?? []).map((e) => ({
      ...e,
      sign: credit(e.kind) ? (-1 as const) : (1 as const),
    })),
  ];
}
export function grouped(x: Item, days = 1) {
  const values = sum(
    movements(x).map((e) => ({
      currency: e.currency,
      minor: BigInt(e.minor) * BigInt(e.sign),
    })),
  );
  return new Map<Currency, Fraction>(
    Array.from(values, ([c, n]) => [c, { n, d: BigInt(days) }]),
  );
}
export function changeEntry(x: Item, id: string, next?: CostEntry) {
  const entries = (x.entries ?? []).filter((e) => e.id !== id);
  if (next) {
    if (
      next.id !== id ||
      !inside(x, next) ||
      (next.kind === "resale" && entries.some((e) => e.kind === "resale"))
    )
      throw RangeError("entry");
    entries.push(next);
  }
  const result = { ...x, entries } as Item;
  if (!entries.length) delete result.entries;
  if (id === "disposal")
    result.recoveryMinor =
      next?.kind === "resale" && next.currency === x.currency
        ? next.minor
        : null;
  return result;
}
