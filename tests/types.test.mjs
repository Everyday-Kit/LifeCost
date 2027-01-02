import test from "node:test";
import assert from "node:assert/strict";
import { expenseTypes } from "../src/domain/expense-types.ts";
import { draft, empty } from "../src/domain/model.ts";
import { decode, encode, maxBytes } from "../src/backup/codec.ts";
import { rates } from "../src/domain/cost.ts";
import { occurrence } from "../src/domain/schedule.ts";
const day = "2027-01-31";
const row = {
  ...draft("original", day, day + "T00:00:00.000Z"),
  name: "Lease",
  type: "contract",
  amountMinor: "1080000",
  depositMinor: "720000",
  count: 3,
};
const snapshot = (value) => ({ ...empty(), expenses: [value] });
test("type affects neither scheduled dates nor exact rates", () => {
  assert.deepEqual(expenseTypes, ["subscription", "contract", "bill", "other"]);
  for (const type of expenseTypes) {
    const x = { ...row, type };
    const data = snapshot(x);
    assert.deepEqual(decode(encode(data, day), day), data);
    assert.deepEqual(occurrence(x, 1), occurrence(row, 1));
    assert.deepEqual(rates(x), rates(row));
  }
  for (const type of ["rent", null, "fixed", "BILL", "constructor", 0])
    assert.throws(() => encode(snapshot({ ...row, type }), day));
});
import { recommendType } from "../src/domain/expense-types.ts";
import { defaults, applies } from "../src/domain/categories.ts";
test("every recurring purpose has a stable suggestion independent of display strings", () => {
  const expected = {
    housing: "contract",
    insurance: "contract",
    education: "contract",
    utilities: "bill",
    telecom: "bill",
    subscriptions: "subscription",
    software: "subscription",
    cloud: "subscription",
    fitness: "subscription",
    transport: "other",
    health: "other",
    food: "other",
    pets: "other",
    finance: "other",
    other: "other",
  };
  assert.deepEqual(
    Object.fromEntries(
      defaults
        .filter((c) => applies(c, "expenses"))
        .map((c) => [c.id, recommendType(c.id)]),
    ),
    expected,
  );
  for (const id of [
    "uuid",
    "Home",
    "住房",
    "Insurance",
    "home",
    "digital",
    "toString",
    "__proto__",
  ])
    assert.equal(recommendType(id), "other");
});

import { compare, readBackup } from "../src/backup/codec.ts";
import { csv } from "../src/backup/csv.ts";
test("v1–4 rent migration is lossless, idempotent and independent of category", () => {
  for (const version of [1, 2, 3, 4]) {
    const old = {
      ...row,
      type: "rent",
      categoryId: "cloud",
      contractStart: day,
      contractEnd: "2028-01-31",
      serviceEnd: "2027-12-31",
      billingDateOffsetDays: -1,
      overrides: [{ id: "original:0", date: "2027-01-29" }],
      renewal: "manual",
      ...(version === 3 ? { outstandingIndex: 1 } : {}),
    };
    const data = snapshot(old);
    data.expenses.push(
      { ...row, id: "x", type: "other", categoryId: "housing" },
      { ...row, id: "y", type: "subscription", categoryId: "insurance" },
    );
    if (version === 1) delete data.fx;
    if (version === 4)
      data.categories = data.categories.filter((c) => c.id !== "pets");
    const input = () =>
      JSON.stringify({
        app: "LifeCost",
        version,
        ...(version === 1 ? {} : { scaleVersion: 1 }),
        data,
      });
    const { original, snapshot: next } = readBackup(input(), day);
    assert.deepEqual(next.expenses, [
      { ...old, type: "contract" },
      ...data.expenses.slice(1),
    ]);
    if (version === 4) assert.deepEqual(next.categories, data.categories);
    assert.deepEqual(compare(next, original).merged, next);
    assert.equal(compare(next, original).added, 0);
    const newer = encode(next, day);
    assert.equal(JSON.parse(newer).version, 5);
    assert.equal(encode(decode(newer, day), day), newer);
    assert.match(csv(next, day, { type: "Type" }), /"contract"/);
    old.amountMinor = "111";
    assert.equal(compare(next, decode(input(), day)).conflicts, 1);
    for (const type of ["bill", "contract", "unknown", null]) {
      old.type = type;
      assert.throws(() => decode(input(), day));
    }
  }
});

import { overview, partition } from "../src/domain/overview.ts";
import { monthlyTotals } from "../src/domain/cost.ts";
test("type and purpose are independent partitions of exact recurring cost", () => {
  const data = empty();
  data.expenses = expenseTypes.map((type, i) => ({
    ...row,
    type,
    id: "r" + i,
    categoryId: i % 2 ? "insurance" : "housing",
    amountMinor: "1",
  }));
  data.expenses.push({ ...row, id: "archive", archived: true });
  const a = overview(data, day, 7);
  assert.equal(a.commitments.length, 4);
  for (const key of ["type", "categoryId"]) {
    const groups = partition(a.commitments, key);
    assert.equal(groups.size, key === "type" ? 4 : 2);
    const rows = [...groups.values()].flat();
    assert.equal(rows.length, 4);
    assert.equal(new Set(rows).size, 4);
    assert.deepEqual(monthlyTotals(rows, day), a.monthly);
  }
  const v = a.monthly.get("CNY");
  assert.equal(v.n * 3n, 4n * v.d);
});

test("a full legacy file remains readable without relaxing the write limit", () => {
  const data = empty();
  data.expenses = Array.from({ length: 500 }, (_, i) => ({
    ...row,
    id: "lease" + i,
    type: "rent",
    notes: "",
  }));
  const legacy = () =>
    JSON.stringify({ app: "LifeCost", version: 4, scaleVersion: 1, data });
  // Exactly fill v4 with valid ASCII notes. No field may be truncated to
  // make room for the longer type code in a new snapshot.
  let space = maxBytes - Buffer.byteLength(legacy());
  for (const x of data.expenses) {
    x.notes = "a".repeat(Math.min(4000, space));
    space -= x.notes.length;
  }
  const raw = legacy();
  assert.equal(Buffer.byteLength(raw), maxBytes);
  const migrated = decode(raw, day, true);
  assert.throws(() => encode(migrated, day, true));
  assert.deepEqual(decode(raw, day, true), migrated);
  assert.deepEqual(
    migrated.expenses,
    data.expenses.map((x) => ({ ...x, type: "contract" })),
  );
});
