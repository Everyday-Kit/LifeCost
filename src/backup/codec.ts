import { dailyLimit } from "../domain/usage.ts";
import { applies } from "../domain/categories.ts";
import { migrateItem, inside } from "../domain/entries.ts";
import {
  kinds,
  type Price,
  type Payment,
  type CostEntry,
  type Evidence,
  type Cash,
} from "../domain/model.ts";
import { terms, occurrence } from "../domain/schedule.ts";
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
function minor(v: unknown, record: Pick<Item, "currency">) {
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
      (Object.hasOwn(x, "outstandingIndex") ? " outstandingIndex" : "") +
      extra(x, "payments", "changes", "freeFrom"),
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
    minor(x.amountMinor, x) ||
      (x.amountMinor === null && (x.status === "trial" || !!x.freeFrom)),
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
  if ("freeFrom" in x) ensure(valid(x.freeFrom));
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
      " purchaseMinor acquired firstUse status end recoveryMinor expectedDays targetMinor" +
      extra(x, "entries", "evidence", "mode", "warranties", "usage"),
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
// Parent-scoped identities make an expense and its decisions one merge unit.
const extra = (x: object, ...keys: string[]) =>
  keys
    .filter((k) => Object.hasOwn(x, k))
    .map((k) => " " + k)
    .join("");
export const usageLimit = 80000;
const modes = ["off", "uses", "useDays"];
const refined = (data: Data) =>
  !!(
    extra(data, "presets") ||
    data.categories.some((c) => extra(c, "defaultType")) ||
    data.expenses.some(
      (x) => extra(x, "freeFrom") || x.changes?.some((c) => extra(c, "offer")),
    ) ||
    data.items.some((x) => extra(x, "mode", "usage", "warranties"))
  );
const extension = (data: Data) =>
  data.expenses.some((x) => extra(x, "changes", "payments")) ||
  data.items.some((x) => extra(x, "entries", "evidence"));
export const historyBytes = 6 * 1024 * 1024;
const code = (c: unknown) =>
  typeof c === "string" && Object.hasOwn(precision, c);
function history(data: Data, today: string) {
  let count = 0,
    observations = 0;
  function rows(a: unknown) {
    if (a === undefined) return;
    ensure(Array.isArray(a) && a.length > 0);
    count += a.length;
    if (count > 10000) throw RangeError("capacity");
  }
  function audit(
    x: Payment | CostEntry | import("../domain/model.ts").Warranty,
  ) {
    ensure(
      stamp(x.created) &&
        stamp(x.updated) &&
        x.updated >= x.created &&
        typeof x.notes === "string" &&
        x.notes.length <= 4000,
    );
  }
  function money(c: Cash) {
    ensure(
      valid(c.date) && c.date <= today && code(c.currency) && minor(c.minor, c),
    );
  }
  function evidence(c: Cash, e: Evidence) {
    if (Object.hasOwn(e, "reference")) {
      const r = e.reference!;
      shape(r, "source base quotes provider day");
      ensure(
        r.provider === "Frankfurter v2" &&
          r.day === c.date &&
          r.source === c.currency &&
          isActive(r.source) &&
          isActive(r.base) &&
          r.source !== r.base,
      );
      const keys = [r.source, r.base].filter((c) => c !== "USD");
      shape(r.quotes, keys.join(" "));
      let time: number | undefined;
      for (const code of keys) {
        const leg = r.quotes[code]!;
        shape(leg, "date rate fetchedAt");
        ensure(
          valid(leg.date) &&
            leg.date <= r.day &&
            Number.isSafeInteger(leg.fetchedAt) &&
            leg.fetchedAt > 0 &&
            r.day <= new Date(leg.fetchedAt).toISOString().slice(0, 10) &&
            (time === undefined || time === leg.fetchedAt),
        );
        ratio(leg.rate);
        time = leg.fetchedAt;
      }
    }
    if (Object.hasOwn(e, "settlement")) {
      const s = e.settlement!;
      shape(s, "date currency minor");
      money(s);
      ensure(
        (s.minor === "0") === (c.minor === "0") &&
          (s.currency !== c.currency || s.minor === c.minor),
      );
    }
    if (Object.hasOwn(e, "manual")) {
      const m = e.manual!;
      shape(m, "date source base rate");
      ensure(
        m.date === c.date &&
          m.source === c.currency &&
          isActive(m.base) &&
          m.base !== m.source,
      );
      ratio(m.rate);
    }
  }
  function price(p: Price) {
    ensure(
      code(p.currency) &&
        (p.amountMinor === null || minor(p.amountMinor, p)) &&
        ["day", "week", "month", "year", "once"].includes(p.unit) &&
        integer(p.count) &&
        p.count > 0 &&
        p.count <= 10000 &&
        (p.unit !== "once" || p.count === 1),
    );
  }
  for (const x of data.expenses) {
    rows(x.changes);
    rows(x.payments);
    let prior = -1;
    for (const v of x.changes ?? []) {
      shape(
        v,
        "index anchor rule currency amountMinor unit count" + extra(v, "offer"),
      );
      if ("offer" in v) ensure(v.offer === true && v.index > 0);
      price(v);
      ensure(
        integer(v.index) &&
          v.index > prior &&
          v.unit !== "once" &&
          x.unit !== "once" &&
          (v.offer || v.amountMinor !== null) &&
          valid(v.anchor) &&
          ["anchor", "last", "quarter"].includes(v.rule),
      );
      prior = v.index;
    }
    ensure((x.changes?.length ?? 0) <= 100);
    const ids = new Set<string>();
    for (const p of x.payments ?? []) {
      shape(
        p,
        "id created updated notes index due planned tracked state" +
          (p.state === "paid" ? " actual" : ""),
      );
      audit(p);
      ensure(
        integer(p.index) &&
          p.id === x.id + ":" + p.index &&
          !ids.has(p.id) &&
          p.index !== x.outstandingIndex &&
          typeof p.tracked === "boolean" &&
          valid(p.due) &&
          ["paid", "skipped"].includes(p.state),
      );
      ids.add(p.id);
      const o = occurrence(x, p.index);
      ensure(o && o.due === p.due && (!x.billingEnd || o.due <= x.billingEnd));
      shape(p.planned, "currency amountMinor unit count");
      price(p.planned);
      const expected = terms(x, p.index);
      ensure(
        expected.currency === p.planned.currency &&
          expected.amountMinor === p.planned.amountMinor &&
          expected.unit === p.planned.unit &&
          expected.count === p.planned.count,
      );
      if (p.state === "paid") {
        shape(
          p.actual,
          "date currency minor" +
            extra(p.actual, "settlement", "manual", "reference"),
        );
        money(p.actual);
        evidence(p.actual, p.actual);
      }
    }
  }
  for (const x of data.items) {
    rows(x.entries);
    if ("mode" in x) ensure(modes.includes(x.mode!));
    if ("usage" in x) {
      ensure(Array.isArray(x.usage) && x.usage.length);
      observations += x.usage.length;
      if (observations > usageLimit) throw RangeError("capacity");
      const seen = new Set<string>();
      for (const row of x.usage) {
        ensure(Array.isArray(row) && row.length === 3);
        const [mode, date, n] = row,
          key = mode + date;
        ensure(
          (mode === "uses" || mode === "useDays") &&
            valid(date) &&
            date >= x.acquired &&
            date <= today &&
            (!x.end || date <= x.end) &&
            integer(n) &&
            n <= (mode === "uses" ? dailyLimit : 1) &&
            !seen.has(key),
        );
        seen.add(key);
      }
    }
    if ("warranties" in x) {
      ensure(
        Array.isArray(x.warranties) &&
          x.warranties.length &&
          x.warranties.length <= 20,
      );
      const seen = new Set<string>();
      for (const w of x.warranties) {
        shape(
          w,
          "id name provider start end reminderDays url notes created updated",
        );
        audit(w);
        ensure(
          id(w.id) &&
            !seen.has(w.id) &&
            text(w.name) &&
            typeof w.provider === "string" &&
            w.provider.length <= 120 &&
            valid(w.end) &&
            (w.start === null || (valid(w.start) && w.start <= w.end)) &&
            integer(w.reminderDays) &&
            w.reminderDays <= 365 &&
            (!w.url ? w.url === "" : safeUrl(w.url)),
        );
        seen.add(w.id);
      }
    }
    if (x.evidence !== undefined) {
      shape(
        x.evidence,
        extra(x.evidence, "settlement", "manual", "reference").trim(),
      );
      evidence(
        { currency: x.currency, minor: x.purchaseMinor, date: x.acquired },
        x.evidence,
      );
    }
    const ids = new Set<string>();
    let resale = false;
    for (const e of x.entries ?? []) {
      shape(
        e,
        "id name notes created updated date currency minor kind" +
          extra(e, "settlement", "manual", "reference"),
      );
      ensure(
        id(e.id) &&
          !ids.has(e.id) &&
          kinds.includes(e.kind) &&
          typeof e.name === "string" &&
          e.name.length <= 120,
      );
      ids.add(e.id);
      audit(e);
      money(e);
      evidence(e, e);
      ensure(inside(x, e));
      if (e.kind === "resale") {
        ensure(
          !resale &&
            (x.recoveryMinor === null ||
              (e.id === "disposal" &&
                e.currency === x.currency &&
                e.minor === x.recoveryMinor)),
        );
        resale = true;
      } else ensure(e.id !== "disposal");
    }
    if (x.recoveryMinor !== null) ensure(resale);
  }
}
// An unchanged future-dated fact can survive a westward clock change.
export function futureFacts(data: Data, day: string) {
  const facts = new Set<string>();
  for (const x of data.expenses)
    for (const p of x.payments ?? [])
      if (
        p.state === "paid" &&
        (p.actual.date > day || (p.actual.settlement?.date ?? "") > day)
      )
        facts.add(canonical([x.id, p]));
  for (const x of data.items) {
    for (const row of x.usage ?? [])
      if (row[1] > day) facts.add(canonical([x.id, row]));
    if ((x.evidence?.settlement?.date ?? "") > day)
      facts.add(canonical([x.id, x.evidence]));
    for (const e of x.entries ?? [])
      if (e.date > day || (e.settlement?.date ?? "") > day)
        facts.add(canonical([x.id, e]));
  }
  return facts;
}

export function volume(data: Data) {
  const sum = (field: "usage" | "entries" | "warranties") =>
    data.items.reduce((n, x) => n + (x[field]?.length ?? 0), 0);
  const phases = data.expenses.reduce(
    (n, x) => n + (x.changes?.length ?? 0),
    0,
  );
  return {
    usage: sum("usage"),
    warranties: sum("warranties"),
    presets: data.presets?.length ?? 0,
    phases,
    financial:
      phases +
      sum("entries") +
      data.expenses.reduce((n, x) => n + (x.payments?.length ?? 0), 0),
  };
}
export function validate(data: Data, today: string, stored = false) {
  shape(data, "categories expenses items fx" + extra(data, "presets"));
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
    shape(c, "id name icon" + extra(c, "defaultType"));
    if ("defaultType" in c)
      ensure(isExpenseType(c.defaultType) && applies(c, "expenses"));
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
  if ("presets" in data) {
    ensure(
      Array.isArray(data.presets) &&
        data.presets.length &&
        data.presets.length <= 200,
    );
    for (const p of data.presets) {
      unique(p);
      shape(
        p,
        "id name label categoryId icon currency amountMinor family " +
          (p.family === "items"
            ? "mode" + extra(p, "warrantyYears")
            : "type unit count renewal reminderDays"),
      );
      ensure(
        text(p.label) &&
          categories.has(p.categoryId) &&
          code(p.currency) &&
          (p.amountMinor === null || minor(p.amountMinor, p)),
      );
      if (p.family === "items")
        ensure(
          modes.includes(p.mode) &&
            (!("warrantyYears" in p) ||
              [1, 2, 3, 5].includes(p.warrantyYears!)),
        );
      else
        ensure(
          p.family === "expenses" &&
            isExpenseType(p.type) &&
            ["day", "week", "month", "year", "once"].includes(p.unit) &&
            integer(p.count) &&
            p.count > 0 &&
            p.count <= 10000 &&
            ["automatic", "manual", "none"].includes(p.renewal) &&
            integer(p.reminderDays) &&
            (p.unit !== "once" || (p.count === 1 && p.renewal === "none")),
        );
    }
  }
  history(data, stored ? last : today);
  for (const x of data.expenses) expense(x);
  for (const x of data.items) item(x, stored ? last : today);
  return data;
}
// An observation can temporarily be ahead of local today after travel.
// Retain previously validated rates, but do not use them before their date.
export function portable(data: Data) {
  return JSON.stringify({
    app: "LifeCost",
    version: refined(data) ? 7 : extension(data) ? 6 : 5,
    scaleVersion,
    data,
  });
}
export function encode(data: Data, today: string, stored = false) {
  data = { ...data, items: data.items.map(migrateItem) };
  return bounded(validate(data, today, stored));
}
export function coreBytes(data: Data) {
  return new TextEncoder().encode(
    portable({
      ...data,
      expenses: data.expenses.map(({ payments, changes, ...x }) => x),
      items: data.items.map(({ entries, evidence, usage, ...x }) => x),
    }),
  ).length;
}
function bounded(data: Data) {
  const raw = portable(data);
  if (refined(data) || extension(data)) {
    if (
      coreBytes(data) > maxBytes ||
      new TextEncoder().encode(raw).length > historyBytes
    )
      throw RangeError("capacity");
    return raw;
  }
  if (new TextEncoder().encode(raw).length > maxBytes)
    throw RangeError("capacity");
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
  const size = new TextEncoder().encode(raw).length;
  ensure(size <= historyBytes);
  const obj = JSON.parse(raw);
  ensure(obj?.app === "LifeCost");
  ensure([1, 2, 3, 4, 5, 6, 7].includes(obj.version));
  ensure(Array.isArray(obj.data?.expenses) && Array.isArray(obj.data?.items));
  ensure(refined(obj.data) === (obj.version === 7));
  if (obj.version !== 7) ensure(extension(obj.data) === (obj.version === 6));
  if (obj.version < 6) {
    ensure(size <= maxBytes);
    obj.data.items = obj.data.items.map(migrateItem);
  }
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
    if (obj.version >= 6) bounded(original);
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
  const keys = ["categories", "expenses", "items", "presets"] as const;
  const existing = new Map(
    keys.flatMap((k) => (local[k] ?? []).map((v) => [v.id, { k, v }] as const)),
  );
  for (const k of keys)
    for (const value of incoming[k] ?? []) {
      const prev = existing.get(value.id);
      if (!prev) {
        if (k === "presets") merged.presets ??= [];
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
