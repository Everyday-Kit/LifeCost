import { test } from "node:test";
import assert from "node:assert/strict";
import { valid, move, diff, inclusive, weekday } from "../src/domain/dates.ts";
import {
  parseAmount,
  round,
  decimal,
  limit,
  sum,
} from "../src/domain/money.ts";
test("calendar, boundaries and civil DST", () => {
  assert.equal(weekday("2027-01-01"), 5);
  for (const d of [
    "2027-02-29",
    "2000-00-31",
    "1900-02-29",
    "2027-01-2",
    "2027-04-31",
  ])
    assert.ok(!valid(d));
  assert.equal(move("2024-02-29", 4, "year"), "2028-02-29");
  assert.equal(move("2027-01-01", -1), "2026-12-31");
  assert.equal(move("2027-01-31", 1, "month"), "2027-02-28");
  assert.equal(move("2027-01-31", 2, "month"), "2027-03-31");
  assert.equal(move("2027-04-30", 1, "month", true), "2027-05-31");
  assert.equal(diff("2027-03-13", "2027-03-15"), 2);
  assert.equal(inclusive("2027-11-06", "2027-11-08"), 3);
});
test("exact amounts, ties, units and bounds", () => {
  assert.equal(parseAmount("-0.005", "KWD", -limit), -5n);
  assert.equal(round({ n: -5n, d: 2n }), -3n);
  assert.equal(round({ n: 5n, d: 2n }), 3n);
  assert.equal(parseAmount(decimal(limit, "CNY"), "CNY"), limit);
  assert.equal(parseAmount("0", "JPY"), 0n);
  for (const x of ["1.0", "1e4", "-2", "1,000", "", ".", "1".repeat(25)])
    assert.throws(() => parseAmount(x, "JPY"));
  assert.throws(() => parseAmount("1.001", "CNY"));
  assert.equal(
    sum([
      { currency: "CNY", minor: 1n },
      { currency: "USD", minor: 2n },
    ]).size,
    2,
  );
});
