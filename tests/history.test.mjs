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
test("bounded daily plus 40 monthly plans and 20 items with annual servicing", () => {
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
    const start = performance.now(),
      raw = encode(data, today),
      middle = performance.now(),
      restored = decode(raw, today),
      end = performance.now();
    console.log(years, Buffer.byteLength(raw), middle - start, end - middle);
    assert.deepEqual(restored, data);
  }
});
test("history rejects unknowns, repeated ordinals, wrong parent, future and conflicting snapshots", () => {
  const save = (...payments) =>
    encode({ ...empty(), expenses: [{ ...expense, payments }] }, today);
  const p = payment(0),
    d = decode(save(p), today);
  assert.equal(compare(d, d).added, 0);
  assert.equal(
    compare(d, decode(save({ ...p, notes: "other" }), today)).conflicts,
    1,
  );
  assert.throws(() => save(p, p));
  for (const v of [
    { id: "x:0" },
    { unknown: 1 },
    { actual: { ...p.actual, date: "2028-01-01" } },
    { actual: { ...p.actual, minor: "01" } },
  ])
    assert.throws(() => save({ ...p, ...v }));
});
