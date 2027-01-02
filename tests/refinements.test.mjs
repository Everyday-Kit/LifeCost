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
