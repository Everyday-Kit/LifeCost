import test from "node:test";
import assert from "node:assert/strict";
import { empty, draft } from "../src/domain/model.ts";
import {
  forecast,
  payable,
  outstanding,
  previousBill,
  nextDue,
  correct,
  status,
  occurrence,
  validateSchedule,
} from "../src/domain/schedule.ts";
import {
  rates,
  prepaid,
  monthlyTotals,
  ownership,
} from "../src/domain/cost.ts";
import { round } from "../src/domain/money.ts";
import { decode, encode, compare } from "../src/backup/codec.ts";
import { reassign } from "../src/data/store.ts";
const today = "2027-01-01";
const build = (x = {}) => ({
  ...draft("demo", "2027-01-15", "2027-01-01T00:00:00.000Z"),
  name: "Demo",
  amountMinor: "1080000",
  ...x,
});
const dates = (x) => [0, 1, 2].map((i) => occurrence(x, i)?.due);
const adjust = (x, c, i = 0) => correct(x, i, c).expense;
const offset = (days) => ({ scope: "offset", days });
const single = (date) => ({ scope: "single", date });
const anchor = (a) => ({ scope: "future", anchor: a, rule: "anchor" });
test("independent correction scopes and reset", () => {
  const x = build({ serviceEnd: "2027-03-09", contractEnd: "2027-03-10" });
  const y = adjust(x, single("2027-01-14")),
    z = adjust(x, offset(-1));
  assert.deepEqual(dates(y), ["2027-01-14", "2027-02-15", "2027-03-15"]);
  assert.deepEqual(dates(z), ["2027-01-14", "2027-02-14", "2027-03-14"]);
  assert.deepEqual(dates(adjust(x, anchor("2027-01-14"))), dates(z));
  const a = adjust(z, single("2027-01-05"));
  assert.equal(nextDue(a, today).due, "2027-01-05");
  assert.equal(a.serviceEnd, x.serviceEnd);
  assert.equal(a.contractEnd, x.contractEnd);
  assert.deepEqual(dates(adjust(a, single(null))), dates(z));
  assert.deepEqual(dates(adjust(z, offset(0))), dates(x));
  assert.deepEqual(rates(x), rates(a));
  const b = adjust(z, anchor("2027-02-10"), 1);
  assert.deepEqual(dates(b), ["2027-01-14", "2027-02-10", "2027-03-10"]);
  assert.equal(occurrence(b, 1).id, occurrence(x, 1).id);
  assert.equal(status(b, "2027-01-14"), "due");
  assert.equal(
    status({ ...b, renewal: "manual" }, "2027-01-15", occurrence(b, 0)),
    "overdue",
  );
  assert.equal(status(b, "2027-03-04"), "ending");
  assert.equal(status(b, "2027-03-10"), "expired");
});
test("no drift, effective offsets across leap years and clamps", () => {
  const x = build({ anchor: "2027-02-01" });
  assert.deepEqual(dates(adjust(x, offset(-1))), [
    "2027-01-31",
    "2027-02-28",
    "2027-03-31",
  ]);
  assert.deepEqual(
    dates(adjust(build({ anchor: "2028-01-31" }), offset(-1), 1)),
    ["2028-01-31", "2028-02-28", "2028-03-30"],
  );
  assert.equal(
    occurrence(build({ anchor: "2024-02-29", unit: "year" }), 4).due,
    "2028-02-29",
  );
  assert.equal(
    occurrence(build({ anchor: "2027-04-30", rule: "last" }), 1).due,
    "2027-05-31",
  );
  assert.equal(
    occurrence(build({ anchor: "2027-04-30" }), 1).due,
    "2027-05-30",
  );
  assert.equal(
    occurrence(build({ unit: "week", count: 2 }), 1).due,
    "2027-01-29",
  );
  assert.equal(occurrence(build({ count: 6 }), 1).due, "2027-07-15");
});
test("quarterly rent and inclusive bounded forecast", () => {
  const x = build({
    anchor: today,
    count: 3,
    rule: "quarter",
    type: "contract",
    depositMinor: "720000",
    billingEnd: "2027-04-01",
  });
  assert.deepEqual(
    forecast(x, today, "2027-07-30").map((x) => x.due),
    [today, "2027-04-01"],
  );
  assert.equal(nextDue(x, "2027-04-02"), null);
  assert.equal(nextDue(adjust(x, offset(-1)), today).due, "2027-03-31");
  assert.deepEqual(dates(build({ anchor: "2027-02-15", count: 3 })), [
    "2027-02-15",
    "2027-05-15",
    "2027-08-15",
  ]);
  const r = rates(x);
  assert.deepEqual([r.monthly, r.yearly, r.daily].map(round), [
    360000n,
    4320000n,
    11836n,
  ]);
  assert.throws(() => forecast(x, today, "2050-12-31"));
  assert.throws(() => adjust(x, single("2027-04-02"), 1));
  assert.throws(() => adjust(x, anchor("2027-01-02")));
});
test("duplicate, ordering, locked history, unresolvable override", () => {
  const x = build();
  for (const date of ["2027-02-15", "2027-02-16", "2027-02-29"])
    assert.throws(() => adjust(x, single(date)));
  assert.throws(() => correct(x, 1, offset(2), [1]));
  const y = adjust(x, single("2027-02-01"), 1);
  assert.throws(() => adjust(y, anchor("2027-02-02")));
  assert.throws(() =>
    validateSchedule({ ...y, overrides: y.overrides.concat(y.overrides) }),
  );
  assert.equal(y.overrides.length, 1);
});
test("prepaid, unknown, normalization and rounding after summation", () => {
  const x = build({
    unit: "once",
    serviceStart: today,
    serviceEnd: "2027-01-10",
  });
  assert.equal(forecast(x, today, "2028-02-01").length, 1);
  assert.equal(rates(x), null);
  assert.equal(round(prepaid(x)), 108000n);
  assert.equal(rates(build({ amountMinor: null })), null);
  for (const unit of ["day", "week", "year"])
    assert.equal(
      round(rates(build({ unit, amountMinor: "700" })).yearly),
      { day: 255500n, week: 36500n, year: 700n }[unit],
    );
  const a = build({ count: 3, amountMinor: "1" });
  assert.equal(round(monthlyTotals([a, a, a], today).get("CNY")), 1n);
});
test("inclusive ownership, archival, gain and disposal", () => {
  const x = {
    acquired: "2026-01-01",
    purchaseMinor: "799900",
    firstUse: null,
    end: null,
    status: "owned",
    recoveryMinor: null,
  };
  assert.equal(ownership(x, x.acquired).days, 1);
  assert.deepEqual(ownership(x, "2026-12-31").daily, { n: 799900n, d: 365n });
  assert.equal(
    round(ownership({ ...x, archived: true }, "2026-12-31").daily),
    2192n,
  );
  const sold = {
    ...x,
    status: "sold",
    end: "2026-01-02",
    recoveryMinor: "800000",
  };
  assert.deepEqual(ownership(sold, today), {
    net: -100n,
    days: 2,
    daily: { n: -100n, d: 2n },
  });
  assert.equal(ownership({ ...x, purchaseMinor: "0" }, today).net, 0n);
  for (const d of ["2025-12-31", "2027-01-02", "bad"])
    assert.throws(() => ownership({ ...sold, end: d }, today));
  assert.throws(() => ownership(x, "2025-12-01"));
});
test("lossless strict backups, references and merge policy", () => {
  const x = adjust(
    adjust(
      adjust(
        build({ categoryId: "housing", amountMinor: "9".repeat(24) }),
        offset(1),
      ),
      anchor("2027-03-12"),
      2,
    ),
    single("2027-01-17"),
  );
  const data = { ...empty(), expenses: [x] },
    raw = encode(data, today);
  assert.deepEqual(decode(raw, today), data);
  assert.equal(reassign(data, "housing").expenses[0].categoryId, "other");
  assert.equal(compare(data, data).added, 0);
  assert.equal(compare(data, { ...data, expenses: [build()] }).merged, null);
  for (const r of [
    "{",
    raw.replace('"version":5', '"version":3'),
    raw.replace('"version":5', '"version":6'),
    "a".repeat(2100000),
  ])
    assert.throws(() => decode(r, today));
  for (const change of [
    { url: "javascript:alert()" },
    { currency: "ABC" },
    { amountMinor: 0 },
    { id: "bad:id" },
    { categoryId: "missing" },
    { extra: true },
    { anchor: "2027-02-30" },
    { amountMinor: "09" },
  ])
    assert.throws(() =>
      encode({ ...data, expenses: [{ ...x, ...change }] }, today),
    );
  assert.throws(() => encode({ ...data, expenses: [x, x] }, today));
});
test("far-future lookup matches continuous schedules and inclusive end", () => {
  const x = build({ unit: "day", anchor: "2000-01-01" });
  assert.equal(nextDue(x, "2099-12-31").due, "2099-12-31");
  const y = build({ anchor: "2027-01-31" });
  assert.equal(nextDue(y, "2027-03-01").due, "2027-03-31");
  assert.equal(nextDue({ ...y, billingEnd: "2027-02-28" }, "2027-03-01"), null);
});
test("outstanding follows the corrected ordinal without altering unverified bills", () => {
  const x = build({ renewal: "manual", outstandingIndex: 1 });
  for (const change of [
    single("2027-02-12"),
    offset(-3),
    anchor("2027-02-12"),
  ]) {
    const corrected = adjust(x, change, 1);
    const raw = encode({ ...empty(), expenses: [corrected] }, today);
    assert.equal(JSON.parse(raw).version, 5);
    assert.deepEqual(
      decode(raw.replace('"version":5', '"version":3'), today).expenses[0],
      corrected,
    );
    const restored = decode(raw, today).expenses[0];
    assert.deepEqual(restored, corrected);
    assert.equal(payable(restored, "2027-02-14").due, "2027-02-12");
    assert.equal(previousBill(restored, "2027-02-14").id, x.id + ":1");
    assert.equal(
      status(restored, "2027-02-14", outstanding(restored)),
      "overdue",
    );
    assert.equal(nextDue(restored, "2027-02-14").index, 2);
    assert.throws(() =>
      decode(raw.replace('"version":5', '"version":2'), today),
    );
  }
  for (const patch of [
    { outstandingIndex: -1 },
    { renewal: "automatic" },
    { billingEnd: "2027-01-31" },
  ])
    assert.throws(() =>
      encode({ ...empty(), expenses: [{ ...x, ...patch }] }, today),
    );
});
import { overview } from "../src/domain/overview.ts";
test("horizons include today, bound daily events and never turn expiries or overdue markers into payments", () => {
  const x = build({
    anchor: "2026-12-31",
    unit: "day",
    amountMinor: "1",
    serviceEnd: "2027-01-07",
    contractEnd: "2027-01-07",
    renewal: "manual",
    outstandingIndex: 0,
  });
  const data = {
    ...empty(),
    expenses: [
      x,
      { ...x, id: "archive", archived: true },
      build({ id: "unknown", status: "trial", amountMinor: null }),
    ],
  };
  const a = overview(data, today, 7);
  assert.deepEqual(
    [a.bills.length, a.expires.length, a.overdue.length, a.unknown],
    [7, 2, 1, 0],
  );
  assert.equal(a.scheduled.get("CNY").n, 7n);
  assert.equal(round(a.annual.get("CNY")), 365n);
  assert.equal(overview(data, today, 30).unknown, 1);
});
test("local clock rollback preserves the snapshot without admitting future imports", () => {
  const x = {
    ...draft("owned", today, "2027-01-01T00:00:00.000Z"),
    name: "Kit",
    purchaseMinor: "100",
    acquired: today,
    firstUse: today,
    status: "owned",
    end: null,
    recoveryMinor: null,
    targetMinor: null,
    expectedDays: null,
  };
  const fields =
    "id name categoryId icon currency notes archived created updated purchaseMinor acquired firstUse status end recoveryMinor expectedDays targetMinor".split(
      " ",
    );
  const item = Object.fromEntries(fields.map((k) => [k, x[k]]));
  const raw = encode({ ...empty(), items: [item] }, today),
    yesterday = "2026-12-31";
  assert.throws(() => decode(raw, yesterday));
  const saved = decode(raw, yesterday, true);
  assert.equal(encode(saved, yesterday, true), raw);
  assert.equal(overview(saved, yesterday, 7).daily.size, 0);
  assert.equal(overview(saved, today, 7).daily.get("CNY").n, 100n);
});

import { readBackup } from "../src/backup/codec.ts";
import { applies, defaults as categories } from "../src/domain/categories.ts";
import { extendLegacy } from "../src/backup/categories.ts";
import { categoryNames } from "../src/i18n/category-names.ts";
test("scoped defaults have distinct localized labels, stable identities and a protected fallback", () => {
  assert.equal(new Set(categories.map((x) => x.id)).size, 28);
  for (const [scope, count] of [
    ["items", 17],
    ["expenses", 15],
  ]) {
    const group = categories.filter((c) => applies(c, scope));
    assert.equal(group.length, count);
    for (const locale of [0, 1])
      assert.equal(
        new Set(group.map((c) => categoryNames[c.id][locale])).size,
        count,
      );
  }
  assert.throws(() => reassign(empty(), "other", "devices"));
  assert.ok(applies({ id: "custom", name: "User", icon: "items" }, "expenses"));
});
test("legacy upgrades preserve deleted slots, customized names, corrections, ID collisions and size limits", () => {
  const data = empty();
  data.categories = [
    data.categories[0],
    { id: "home", name: "My studio", icon: "calendar" },
    { id: "user1", name: "  Ｃloud  Services ", icon: "items" },
    { id: "user2", name: "家电", icon: "items" },
    { id: "insurance", name: "My choice", icon: "edit" },
  ];
  data.expenses.push(
    adjust(
      build({ id: "office", categoryId: "home", archived: true }),
      offset(1),
    ),
  );
  const old = JSON.stringify({
    app: "LifeCost",
    version: 2,
    scaleVersion: 1,
    data,
  });
  const { original, snapshot } = readBackup(old, today);
  assert.deepEqual(original, data);
  assert.deepEqual(snapshot.expenses, data.expenses);
  assert.deepEqual(
    snapshot.categories.slice(0, data.categories.length),
    data.categories,
  );
  const ids = snapshot.categories.map((c) => c.id);
  for (const missing of [
    "digital",
    "subscriptions",
    "housing",
    "office",
    "cloud",
    "appliances",
  ])
    assert.ok(!ids.includes(missing));
  assert.equal(ids.filter((x) => x === "insurance").length, 1);
  assert.ok(ids.includes("devices"));
  const deleted = reassign(snapshot, "devices");
  const raw = encode(deleted, today);
  assert.equal(JSON.parse(raw).version, 5);
  assert.deepEqual(decode(raw, today), deleted);
  assert.deepEqual(compare(deleted, original).merged, deleted);
  assert.deepEqual(decode(old, today), snapshot);
  assert.deepEqual(extendLegacy(data, 0), data);
  for (let i = data.categories.length; i < 200; i++)
    data.categories.push({ id: "x" + i, name: "x" + i, icon: "items" });
  assert.deepEqual(extendLegacy(data, 10000), data);
});
