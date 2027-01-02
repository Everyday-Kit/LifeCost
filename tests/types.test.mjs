import test from "node:test";
import assert from "node:assert/strict";
import { expenseTypes } from "../src/domain/expense-types.ts";
import { draft, empty } from "../src/domain/model.ts";
import { decode, encode } from "../src/backup/codec.ts";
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
