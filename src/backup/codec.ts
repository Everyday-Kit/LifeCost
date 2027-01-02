import { isExpenseType, legacyType } from "../domain/expense-types.ts";
import { extendLegacy } from "./categories.ts";
import type { Data, Category, Expense, Item } from "../domain/model.ts";
import { valid, last } from "../domain/dates.ts";
import { initialFX, ratio, type Preferences } from "../domain/fx.ts";
import { active, scaleVersion, isActive } from "../domain/catalog.ts";
import { precision, ceiling } from "../domain/money.ts";
import { validateSchedule, outstanding } from "../domain/schedule.ts";
import { ownership } from "../domain/cost.ts";
export const maxBytes = 2 * 1024 * 1024;
function ensure(ok: unknown): asserts ok {
  if (!ok) throw Error("Invalid backup");
}
function shape(x: unknown, required: string) {
  ensure(x && typeof x === "object" && !Array.isArray(x));
  const keys = required.split(" ");
  ensure(
    Object.keys(x).length === keys.length &&
      keys.every((k) => Object.hasOwn(x, k)),
  );
}
const text = (v: unknown, max = 120) =>
  typeof v === "string" && !!v.trim() && v.length <= max;
const id = (v: unknown) =>
  typeof v === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(v);
function minor(v: unknown, record: Expense | Item) {
  return (
    typeof v === "string" &&
    /^(0|[1-9]\d{0,41})$/.test(v) &&
    BigInt(v) <= ceiling(record.currency)
  );
}
const integer = (v: number) => Number.isSafeInteger(v) && v >= 0;
const stamp = (v: string) =>
  typeof v === "string" && /^\d{4}-/.test(v) && new Date(v).toISOString() === v;
const base = "id name categoryId icon currency notes archived created updated";
export function safeUrl(s: string) {
  if (typeof s !== "string" || s.length > 2048 || !/^https?:\/\//i.test(s))
    return false;
  try {
    const u = new URL(s);
    return !u.username && !u.password;
  } catch {
    return false;
  }
}
function expense(x: Expense) {
  shape(
    x,
    base +
      " type amountMinor unit count anchor rule billingDateOffsetDays revisions overrides renewal status serviceStart serviceEnd contractStart contractEnd billingEnd depositMinor url reminderDays" +
      (Object.hasOwn(x, "outstandingIndex") ? " outstandingIndex" : ""),
  );
  ensure(
    isExpenseType(x.type) &&
      ["day", "week", "month", "year", "once"].includes(x.unit),
  );
  ensure(
    ["automatic", "manual", "none"].includes(x.renewal) &&
      ["active", "trial"].includes(x.status),
  );
  ensure(
    minor(x.amountMinor, x) || (x.amountMinor === null && x.status === "trial"),
  );
  ensure(x.depositMinor === null || minor(x.depositMinor, x));
  ensure(integer(x.reminderDays) && (x.url === "" || safeUrl(x.url)));
  for (const d of [
    x.serviceStart,
    x.serviceEnd,
    x.contractStart,
    x.contractEnd,
    x.billingEnd,
  ])
    ensure(d === null || valid(d));
  ensure(
    !(
      (x.serviceStart && x.serviceEnd && x.serviceStart > x.serviceEnd) ||
      (x.contractStart && x.contractEnd && x.contractStart > x.contractEnd)
    ),
  );
  if (x.unit === "once")
    ensure(
      x.count === 1 && x.serviceStart && x.serviceEnd && x.renewal === "none",
    );
  ensure(
    Array.isArray(x.revisions) &&
      Array.isArray(x.overrides) &&
      x.revisions.length <= 100 &&
      x.overrides.length <= 500,
  );
  for (const r of x.revisions) shape(r, "index origin anchor rule offset");
  for (const r of [x, ...x.revisions])
    ensure(["anchor", "last", "quarter"].includes(r.rule));
  for (const o of x.overrides) shape(o, "id date");
  validateSchedule(x);
  if (Object.hasOwn(x, "outstandingIndex")) {
    const bill = outstanding(x);
    ensure(
      integer(x.outstandingIndex!) &&
        bill &&
        (!x.billingEnd || bill.due <= x.billingEnd),
    );
  }
}
function item(x: Item, today: string) {
  shape(
    x,
    base +
      " purchaseMinor acquired firstUse status end recoveryMinor expectedDays targetMinor",
  );
  ensure(
    ["owned", "sold", "retired"].includes(x.status) &&
      minor(x.purchaseMinor, x),
  );
  ensure(x.recoveryMinor === null || minor(x.recoveryMinor, x));
  ensure(
    x.expectedDays === null || (integer(x.expectedDays) && x.expectedDays > 0),
  );
  ensure(
    x.targetMinor === null ||
      (minor(x.targetMinor, x) && x.targetMinor !== "0"),
  );
  ensure(
    (x.end === null || valid(x.end)) &&
      (x.firstUse === null || valid(x.firstUse)),
  );
  ownership(x, today);
}
function validateFX(p: Preferences, today: string, stored = false) {
  shape(p, "enabled entry base mode auto manual");
  ensure(
    Array.isArray(p.enabled) &&
      p.enabled.length <= Object.keys(active).length &&
      p.enabled.every(isActive) &&
      new Set(p.enabled).size === p.enabled.length &&
      p.enabled.includes(p.entry) &&
      p.enabled.includes(p.base),
  );
  ensure(
    ["original", "mixed", "converted"].includes(p.mode) &&
      typeof p.auto === "boolean",
  );
  ensure(Array.isArray(p.manual) && p.manual.length <= 500);
  const pairs = new Set<string>();
  for (const m of p.manual) {
    shape(m, "source base date rate");
    ensure(
      typeof m.source === "string" &&
        Object.hasOwn(precision, m.source) &&
        isActive(m.base) &&
        m.source !== m.base &&
        valid(m.date) &&
        (stored || m.date <= today),
    );
    ratio(m.rate);
    const pair = m.source + "/" + m.base;
    ensure(!pairs.has(pair));
    pairs.add(pair);
  }
}
export function validate(data: Data, today: string, stored = false) {
  shape(data, "categories expenses items fx");
  validateFX(data.fx, today, stored);
  ensure([data.categories, data.expenses, data.items].every(Array.isArray));
  ensure(
    data.categories.length <= 200 &&
      data.expenses.length + data.items.length <= 2500,
  );
  const seen = new Set<string>();
  function unique(x: Category) {
    ensure(id(x.id) && !seen.has(x.id) && text(x.name) && id(x.icon));
    seen.add(x.id);
  }
  for (const c of data.categories) {
    shape(c, "id name icon");
    unique(c);
  }
  const categories = new Set(seen);
  ensure(categories.has("other"));
  for (const x of [...data.expenses, ...data.items]) {
    unique(x);
    ensure(
      categories.has(x.categoryId) &&
        typeof x.currency === "string" &&
        Object.hasOwn(precision, x.currency),
    );
    ensure(
      typeof x.archived === "boolean" &&
        typeof x.notes === "string" &&
        x.notes.length <= 4000,
    );
    ensure(stamp(x.created) && stamp(x.updated) && x.created <= x.updated);
  }
  for (const x of data.expenses) expense(x);
  for (const x of data.items) item(x, stored ? last : today);
  return data;
}
// An observation can temporarily be ahead of local today after travel.
// Retain previously validated rates, but do not use them before their date.
export function portable(data: Data) {
  return JSON.stringify({
    app: "LifeCost",
    version: 5,
    scaleVersion,
    data,
  });
}
export function encode(data: Data, today: string, stored = false) {
  const raw = portable(validate(data, today, stored));
  ensure(new TextEncoder().encode(raw).length <= maxBytes);
  return raw;
}
export function decode(raw: string, today: string, stored = false): Data {
  return readBackup(raw, today, stored).snapshot;
}
// A legacy merge may add only what was explicitly in the file. The upgrade
// applies to opening the whole snapshot or explicitly replacing local data.
export function readBackup(raw: string, today: string, stored = false) {
  function legacy(original: Data) {
    const space =
      maxBytes - new TextEncoder().encode(portable(original)).length;
    return { original, snapshot: extendLegacy(original, space) };
  }
  ensure(new TextEncoder().encode(raw).length <= maxBytes);
  const obj = JSON.parse(raw);
  ensure(obj?.app === "LifeCost");
  ensure([1, 2, 3, 4, 5].includes(obj.version));
  // Normalize only the private parse result before validation and merge.
  // Storage retains the original bytes until a revision-checked commit.
  if (obj.version < 5) {
    ensure(
      Array.isArray(obj.data?.expenses) && obj.data.expenses.length <= 2500,
    );
    for (const row of obj.data.expenses) row.type = legacyType(row.type);
  }
  if (obj.version === 1) {
    shape(obj, "app version data");
    shape(obj.data, "categories expenses items");
    // v1 never defined scales outside these eight fiat codes. Do not guess.
    const data = validate({ fx: initialFX(), ...obj.data }, today, stored);
    ensure(!data.expenses.some((x) => Object.hasOwn(x, "outstandingIndex")));
    for (const x of [...data.expenses, ...data.items])
      ensure(
        ["CNY", "USD", "EUR", "GBP", "HKD", "JPY", "KWD", "PLN"].includes(
          x.currency,
        ),
      );
    return legacy(data);
  }
  shape(obj, "app version scaleVersion data");
  ensure(obj.scaleVersion === scaleVersion);
  if (obj.version >= 4) {
    const original = validate(obj.data, today, stored);
    return { original, snapshot: original };
  }
  ensure(
    Array.isArray(obj.data.expenses) &&
      obj.version ===
        (obj.data.expenses.some((x: Expense) =>
          Object.hasOwn(x, "outstandingIndex"),
        )
          ? 3
          : 2),
  );
  return legacy(validate(obj.data, today, stored));
}
function canonical(x: unknown): string {
  if (Array.isArray(x)) return "[" + x.map(canonical).join(",") + "]";
  if (x && typeof x === "object")
    return JSON.stringify(
      Object.entries(x)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => [k, canonical(v)]),
    );
  return JSON.stringify(x);
}
// Merge only disjoint or identical records. Replacement requires a separate explicit review.
export function compare(local: Data, incoming: Data) {
  const merged = structuredClone(local);
  const differences: { id: string; local: object; incoming: object }[] = [];
  let added = 0,
    same = 0,
    conflicts = 0;
  // Merge keeps local display choices. Manual evidence has its own
  // directed identity, so divergent values require explicit replacement.
  for (const next of incoming.fx.manual) {
    const original = local.fx.manual.find(
      (m) => m.source === next.source && m.base === next.base,
    );
    if (!original) {
      merged.fx.manual.push(next);
      added++;
    } else if (canonical(next) !== canonical(original)) {
      conflicts++;
      differences.push({
        id: next.source + " → " + next.base,
        local: original,
        incoming: next,
      });
    } else same++;
  }
  const keys = ["categories", "expenses", "items"] as const;
  const existing = new Map(
    keys.flatMap((k) => local[k].map((v) => [v.id, { k, v }] as const)),
  );
  for (const k of keys)
    for (const value of incoming[k]) {
      const prev = existing.get(value.id);
      if (!prev) {
        (merged[k] as Category[]).push(value);
        added++;
      } else if (prev.k === k && canonical(prev.v) === canonical(value)) same++;
      else {
        conflicts++;
        differences.push({ id: value.id, local: prev.v, incoming: value });
      }
    }
  return {
    added,
    same,
    conflicts,
    differences,
    merged: conflicts ? null : merged,
  };
}
