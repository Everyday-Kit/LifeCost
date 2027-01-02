import test from "node:test";
import assert from "node:assert/strict";
import { empty, draft } from "../src/domain/model.ts";
import { decode, encode, compare } from "../src/backup/codec.ts";
import { move } from "../src/domain/dates.ts";
const today = "2027-01-02",
  stamp = today + "T00:00:00.000Z",
  audit = { created: stamp, updated: stamp, notes: "" };
const expense = {
  ...draft("r", "2017-01-01", stamp),
  name: "Lease",
  amountMinor: "12345",
  unit: "day",
};
const planned = {
  amountMinor: "12345",
  currency: "CNY",
  unit: "day",
  count: 1,
};
function payment(index, x = expense) {
  const due = move(x.anchor, index, x.unit);
  return {
    ...audit,
    id: x.id + ":" + index,
    index,
    due,
    planned: { ...planned, unit: x.unit },
    state: "paid",
    tracked: false,
    actual: { date: due, minor: "12345", currency: "CNY" },
  };
}
const item = {
  ...audit,
  id: "thing",
  name: "Tool",
  icon: "items",
  archived: false,
  categoryId: "other",
  currency: "CNY",
  purchaseMinor: "50",
  acquired: "2017-01-01",
  firstUse: null,
  end: null,
  status: "owned",
  recoveryMinor: null,
  targetMinor: null,
  expectedDays: null,
};
test("P2 combined daily usage plus 40 monthly plans and 20 items with annual servicing", () => {
  for (const years of [1, 5, 10]) {
    const data = empty();
    for (let i = 0; i <= 40; i++) {
      const x = { ...expense, id: "r" + i, unit: i ? "month" : "day" };
      x.payments = Array.from(
        { length: i ? 12 * years : 365 * years },
        (_, j) => payment(j, x),
      );
      data.expenses.push(x);
    }
    for (let i = 0; i < 20; i++)
      data.items.push({
        ...item,
        id: "i" + i,
        entries: Array.from({ length: years }, (_, j) => ({
          ...audit,
          id: "e" + j,
          name: "",
          date: move(item.acquired, j, "year"),
          kind: "maintenance",
          currency: "JPY",
          minor: "50",
        })),
      });
    for (const x of data.items) {
      x.mode = "useDays";
      x.usage = Array.from({ length: 365 * years }, (_, i) => [
        "useDays",
        move(x.acquired, i),
        1,
      ]);
      x.warranties = ["a", "b"].map((id) => ({
        ...audit,
        id,
        name: "Support",
        provider: "",
        start: null,
        end: today,
        reminderDays: 7,
        url: "",
      }));
    }
    data.presets = data.items.map((x) => ({
      id: "p" + x.id,
      family: "items",
      label: "Preset",
      icon: x.icon,
      name: x.name,
      mode: x.mode,
      currency: x.currency,
      categoryId: x.categoryId,
      amountMinor: null,
    }));
    const start = performance.now(),
      raw = encode(data, today),
      middle = performance.now(),
      restored = decode(raw, today),
      end = performance.now();
    console.log(years, Buffer.byteLength(raw), middle - start, end - middle);
    assert.deepEqual(restored, data);
    assert.equal(JSON.parse(raw).version, 7);
    assert.throws(() =>
      decode(raw.replace('"version":7', '"version":6'), today),
    );
  }
});
import { boundary, withOffers, transitions } from "../src/domain/phases.ts";
import {
  effective,
  terms,
  forecast,
  occurrence,
  correct,
  resolveBill,
} from "../src/domain/schedule.ts";
import { events, ics } from "../src/domain/calendar.ts";
const plan = {
  ...expense,
  anchor: "2027-01-09",
  unit: "month",
  freeFrom: today,
  amountMinor: "999",
};
const offer = (index, amountMinor) => ({
  index,
  price: { currency: "CNY", amountMinor },
});
test("trial is not ordinal zero, unknown does not create cash, boundaries retain offsets", () => {
  const x = withOffers(plan, [offer(1, "1999"), offer(4, null)], today);
  assert.equal(boundary(x, 0, { unit: "day", length: 31 }), 1);
  assert.throws(() => boundary(x, 0, { unit: "day", length: 30 }));
  assert.equal(effective(x, today).amountMinor, "0");
  assert.equal(terms(x, 4).amountMinor, null);
  assert.equal(effective(x, "2027-02-09").amountMinor, "1999");
  assert.equal(forecast(x, today, "2027-01-08").length, 0);
  assert.equal(occurrence(x, 0).id, "r:0");
  assert.equal(transitions(x)[0].date, "2027-01-08");
  assert.equal(x.payments, undefined);
  const stop = { ...x, billingEnd: "2027-01-05", renewal: "none" };
  assert.equal(forecast(stop, today, "2027-05-09").length, 0);
  assert.equal(transitions(stop).length, 1);
  for (const value of [x, stop])
    assert.deepEqual(
      decode(encode({ ...empty(), expenses: [value] }, today), today)
        .expenses[0],
      value,
    );
  const y = withOffers(
    { ...plan, anchor: "2027-01-31", billingDateOffsetDays: -1 },
    [offer(1, "0"), offer(3, "500"), offer(6, "2000")],
    today,
  );
  assert.equal(occurrence(y, 2).due, "2027-03-30");
  assert.equal(terms(y, 1).amountMinor, "0");
  const corrected = correct(y, 1, {
    scope: "single",
    date: "2027-02-26",
  }).expense;
  assert.equal(transitions(corrected)[1].date, "2027-02-25");
  const paid = resolveBill(
    y,
    1,
    {
      state: "paid",
      notes: "",
      actual: { currency: "CNY", minor: "0", date: today },
    },
    today,
    stamp,
  );
  assert.throws(() => withOffers(paid, [], today));
  assert.throws(() => withOffers(y, [], "2027-04-01"));
  assert.throws(() => correct(y, 0, { scope: "single", date: today }));
  assert.match(
    ics(events([y], today, "2027-12-31", today, true), stamp, (k) => k),
    /UID:r.promoEnd.1@/,
  );
});
import { coverage, suggestedEnd } from "../src/domain/warranty.ts";
import { overview } from "../src/domain/overview.ts";
const w = {
  ...audit,
  id: "a",
  name: "A",
  provider: "",
  start: null,
  end: "2027-01-09",
  reminderDays: 7,
  url: "https://example.org/",
};
test("overlap, inclusive coverage and independent event identities with no fees", () => {
  const x = { ...item, warranties: [w, { ...w, id: "b", start: w.end }] },
    data = { ...empty(), items: [x] };
  assert.equal(coverage(w, today).percent, null);
  assert.equal(coverage(x.warranties[1], w.end).percent, 100n);
  assert.equal(coverage(x.warranties[1], today).state, "notStarted");
  assert.equal(coverage(w, "2027-01-10").state, "expired");
  assert.equal(suggestedEnd("2024-02-29", 1), "2025-02-27");
  const list = (x) => events([], today, "2027-01-31", today, true, [x]);
  assert.equal(list(x).length, 2);
  assert.match(
    ics(list(x), stamp, (k) => k),
    /UID:thing.warrantyEnd.a@/,
  );
  assert.equal(overview(data, today, 30).expires.length, 4);
  assert.equal(overview(data, today, 30).net.get("CNY").n, 50n);
  for (const y of [
    { ...x, archived: true },
    { ...x, status: "sold", end: today },
  ])
    assert.equal(list(y).length, 0);
  assert.deepEqual(decode(encode(data, today), today), data);
  for (const patch of [
    { url: "javascript:foo" },
    { start: "2027-01-10" },
    { url: "https://a:b@example.org/" },
    { end: "2027-02-29" },
  ])
    assert.throws(() =>
      encode(
        { ...data, items: [{ ...x, warranties: [{ ...w, ...patch }] }] },
        today,
      ),
    );
});
import { observe, measured } from "../src/domain/usage.ts";
import { futureFacts } from "../src/backup/codec.ts";
test("independent usage identities, exact signed ratios, observed zero and clock travel", () => {
  const x = {
    ...item,
    acquired: "2027-01-01",
    mode: "uses",
    currency: "ETH",
    purchaseMinor: "1",
  };
  assert.equal(measured(x, today).total, null);
  const y = observe(
    observe(x, today, "increment", today),
    today,
    "increment",
    today,
  );
  assert.deepEqual(measured(y, today).costs.get("ETH"), { n: 1n, d: 2n });
  assert.equal(measured(y, today).rate, null);
  const days = observe({ ...y, mode: "useDays" }, today, "increment", today);
  assert.equal(observe(days, today, "increment", today), days);
  assert.equal(measured(days, today).rate, 5000n);
  const zero = observe(days, today, 0, today);
  assert.equal(measured(zero, today).costs.size, 0);
  assert.equal(measured(zero, today).rate, 0n);
  assert.deepEqual(
    observe({ ...zero, mode: "uses" }, today, 2, today).usage[0],
    ["uses", today, 2],
  );
  const disposed = {
    ...days,
    status: "sold",
    end: today,
    entries: [
      {
        ...audit,
        id: "r",
        currency: "ETH",
        date: "2027-01-03",
        kind: "refund",
        name: "",
        minor: "10",
      },
    ],
  };
  assert.equal(measured(disposed, "2027-01-03").rate, 5000n);
  assert.equal(measured(disposed, "2027-01-03").costs.get("ETH").n, -9n);
  const data = { ...empty(), items: [days] };
  assert.deepEqual(decode(encode(data, today), today), data);
  assert.equal(futureFacts(data, x.acquired).size, 2);
  assert.throws(() => decode(encode(data, today), x.acquired));
  for (const n of [-1, 1000000, 0.5])
    assert.throws(() => observe(x, today, n, today));
  assert.throws(() => observe(disposed, "2027-01-03", 1, "2027-01-03"));
  assert.throws(() => observe({ ...x, archived: true }, today, 1, today));
  assert.throws(() => observe(x, "2026-01-01", 1, today));
  assert.throws(() =>
    encode(
      { ...data, items: [{ ...days, usage: [...days.usage, ...days.usage] }] },
      today,
    ),
  );
});
import { template, replacePreset, usable } from "../src/domain/presets.ts";
import { recommendType } from "../src/domain/expense-types.ts";
import { reassign } from "../src/data/store.ts";
test("preset isolation, retained deletions, default recommendations and conflicts", () => {
  const source = {
    ...plan,
    categoryId: "housing",
    type: "bill",
    notes: "secret",
    changes: [],
    payments: [],
  };
  const p = template(source, "p");
  for (const k of [
    "anchor",
    "notes",
    "changes",
    "payments",
    "freeFrom",
    "serviceStart",
    "updated",
  ])
    assert.ok(!(k in p));
  const q = template(
    { ...item, usage: [["uses", today, 1]], warranties: [w] },
    "q",
  );
  assert.ok(!("warranties" in q) && !("usage" in q));
  const data = replacePreset(
    replacePreset(
      {
        ...empty(),
        expenses: [source].map(() => ({ ...plan, categoryId: "housing" })),
      },
      p,
    ),
    q,
  );
  data.categories.find((c) => c.id === "housing").defaultType = "subscription";
  assert.equal(recommendType("housing", data.categories), "subscription");
  assert.equal(recommendType("housing"), "contract");
  assert.deepEqual(decode(encode(data, today), today), data);
  assert.ok(usable(data, p));
  assert.ok(!usable(data, { ...p, currency: "ETH" }));
  const result = reassign(data, "housing");
  assert.equal(result.presets[0].categoryId, "other");
  assert.equal(result.expenses[0].type, plan.type);
  assert.equal(
    compare(data, replacePreset(data, { ...p, name: "Changed" })).conflicts,
    1,
  );
  assert.equal(compare(empty(), data).merged, null);
  for (const value of [
    { ...p, id: "q" },
    { ...p, notes: "extraneous" },
    { ...p, amountMinor: "01" },
  ])
    assert.throws(() => encode({ ...data, presets: [value, q] }, today));
  assert.deepEqual(replacePreset(data, p, true).expenses, data.expenses);
});
import { bulk } from "../src/domain/bulk.ts";
test("reject a whole stale or mixed batch, preserve history and independent type", () => {
  const data = {
    ...empty(),
    expenses: [plan, { ...plan, id: "s", archived: true }],
    items: [{ ...item, warranties: [w] }],
  };
  for (const ids of [["r", "s"], ["r", "missing"], ["r", "r"], []])
    assert.throws(() => bulk(data, "expenses", ids, "archive", stamp));
  const changed = bulk(
    data,
    "expenses",
    ["r", "s"],
    "category",
    stamp,
    "housing",
  );
  assert.equal(changed.expenses[0].type, plan.type);
  assert.throws(() =>
    bulk(data, "items", ["thing"], "category", stamp, "housing"),
  );
  const archived = bulk(data, "items", ["thing"], "archive", stamp);
  assert.deepEqual(
    bulk(archived, "items", ["thing"], "unarchive", stamp),
    data,
  );
  assert.deepEqual(bulk(data, "items", ["thing"], "remove", stamp).items, []);
  assert.equal(data.items[0].warranties.length, 1);
});
import { comparison } from "../src/domain/phases.ts";
import { round } from "../src/domain/money.ts";
test("monthly delta excludes cash, unknown and incompatible denominations", () => {
  const x = withOffers(plan, [offer(1, "1999")], today);
  assert.equal(round(comparison(x, today).delta), 1999n);
  assert.equal(round(comparison(x, x.anchor).delta), 1000n);
  assert.equal(
    comparison(withOffers(plan, [offer(1, null)], today), today).delta,
    null,
  );
  assert.equal(
    comparison(
      withOffers(
        plan,
        [{ index: 1, price: { amountMinor: "1", currency: "ETH" } }],
        today,
      ),
      today,
    ).delta,
    null,
  );
});
test("calendar quarters, leap-day restoration, alarm opt-in, future-only changes", () => {
  const q = withOffers(
    { ...plan, unit: "month", rule: "quarter", count: 3, anchor: "2027-01-31" },
    [offer(1, "10")],
    today,
  );
  assert.equal(occurrence(q, 2).due, "2027-07-31");
  const leap = withOffers(
    { ...plan, unit: "year", anchor: "2028-02-29" },
    [offer(1, "25")],
    today,
  );
  assert.equal(occurrence(leap, 4).due, "2032-02-29");
  const list = events([q], today, "2027-12-31", today, true, [
    { ...item, warranties: [w] },
  ]);
  assert.ok(!ics(list, stamp, (k) => k).includes("VALARM"));
  assert.equal(
    ics(list, stamp, (k) => k, undefined, undefined, true).match(
      /BEGIN:VALARM/g,
    ).length,
    3,
  );
  assert.throws(() =>
    withOffers({ ...plan, anchor: "9999-12-25" }, [offer(1, null)], today),
  );
  const paid = resolveBill(
    q,
    0,
    {
      state: "paid",
      notes: "",
      actual: { date: "2027-02-12", currency: "CNY", minor: "1000" },
    },
    "2027-02-12",
    stamp,
  );
  assert.deepEqual(
    withOffers(paid, [offer(1, "22")], "2027-02-12").payments,
    paid.payments,
  );
});
test("v7 validation refuses duplicate warranties, ambiguous templates and oversized usage without truncation", () => {
  const valid = { ...template(item, "p"), warrantyYears: 2 };
  const data = replacePreset(empty(), valid);
  assert.deepEqual(decode(encode(data, today), today), data);
  assert.throws(() =>
    encode(replacePreset(data, { ...valid, warrantyYears: 0 }), today),
  );
  assert.throws(() =>
    encode({ ...data, items: [{ ...item, warranties: [w, w] }] }, today),
  );
  const usage = Array(80001).fill(["uses", today, 1]);
  assert.throws(
    () => encode({ ...data, items: [{ ...item, usage }] }, today),
    /capacity/,
  );
  assert.equal(usage.length, 80001);
});
