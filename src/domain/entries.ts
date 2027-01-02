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
