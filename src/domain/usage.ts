import type { Item, Observation } from "./model.ts";
import { civil, inclusive } from "./dates.ts";
import { grouped } from "./entries.ts";
import { round } from "./money.ts";
export const dailyLimit = 999999;
export function observe(
  x: Item,
  date: string,
  value: number | "increment" | null,
  today: string,
) {
  const { mode } = x;
  if (
    !mode ||
    mode === "off" ||
    x.archived ||
    civil(date) < x.acquired ||
    date > civil(today) ||
    (x.end && date > x.end)
  )
    throw RangeError("date");
  const rows = x.usage ?? [],
    prior = rows.find(([k, d]) => k === mode && d === date);
  const count =
    value === "increment"
      ? mode === "uses"
        ? (prior?.[2] ?? 0) + 1
        : 1
      : value;
  if (
    count !== null &&
    (!Number.isSafeInteger(count) ||
      count < 0 ||
      count > (mode === "uses" ? dailyLimit : 1))
  )
    throw RangeError("count");
  if (prior?.[2] === count) return x;
  const usage: Observation[] = rows.filter((v) => v !== prior);
  if (count !== null) usage.push([mode, date, count]);
  const result: Item = { ...x, usage };
  if (!usage.length) delete result.usage;
  return result;
}
export function measured(x: Item, today: string) {
  const records = x.usage?.filter(([m]) => m === x.mode) ?? [];
  const total = records.length
    ? records.reduce((sum, row) => sum + BigInt(row[2]), 0n)
    : null;
  const costs = grouped(x);
  if (total) for (const v of costs.values()) v.d *= total;
  else costs.clear();
  const rate =
    x.mode === "useDays" && total !== null
      ? round({
          n: total * 10000n,
          d: BigInt(inclusive(x.acquired, x.end ?? today)),
        })
      : null;
  return { total, costs, rate };
}
