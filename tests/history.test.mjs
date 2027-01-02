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
import {
  revise,
  resolveBill,
  undo,
  correct,
  forecast,
  yearEnd,
  nextDue,
  terms,
} from "../src/domain/schedule.ts";
test("early zero payment, undo and skip are keyed by ordinal, revisions reset offset", () => {
  const x = {
    ...expense,
    anchor: "2027-01-31",
    unit: "month",
    outstandingIndex: 0,
    renewal: "manual",
  };
  const decision = {
    state: "paid",
    actual: { date: today, minor: "0", currency: "ETH" },
    notes: "",
  };
  const y = resolveBill(x, 0, decision, today, stamp);
  assert.equal(y.outstandingIndex, undefined);
  assert.deepEqual(undo(y, 0), x);
  assert.throws(() => resolveBill(y, 0, decision, today, stamp));
  assert.throws(() => correct(y, 0, { scope: "offset", days: 1 }));
  assert.equal(nextDue(y, today).due, "2027-02-28");
  const z = resolveBill(y, 1, { state: "skipped", notes: "" }, today, stamp);
  const c = {
    ...planned,
    index: 2,
    anchor: "2027-03-31",
    rule: "anchor",
    unit: "month",
    count: 3,
    amountMinor: "900",
  };
  const r = revise(z, c, today);
  assert.deepEqual(
    forecast(r, today, yearEnd(today)).map((x) => x.due),
    ["2027-03-31", "2027-06-30", "2027-09-30", "2027-12-31"],
  );
  assert.equal(terms(r, 1).amountMinor, "12345");
  assert.equal(terms(r, 2).amountMinor, "900");
  assert.deepEqual(
    decode(encode({ ...empty(), expenses: [r] }, today), today).expenses[0],
    r,
  );
  assert.throws(() => revise(z, { ...c, index: 1 }, today));
  assert.equal(yearEnd("2024-02-29"), "2025-02-27");
});
import { changeEntry, grouped } from "../src/domain/entries.ts";
import { ownership } from "../src/domain/cost.ts";
test("disposal is idempotent and post-sale refunds do not extend ownership", () => {
  for (const recoveryMinor of [null, "0", "500"]) {
    const legacy = {
      ...item,
      recoveryMinor,
      end: "2017-01-02",
      status: "sold",
    };
    const d = decode(
      JSON.stringify({
        app: "LifeCost",
        version: 5,
        scaleVersion: 1,
        data: { ...empty(), items: [legacy] },
      }),
      today,
    );
    assert.deepEqual(decode(encode(d, today), today), d);
    assert.equal(
      d.items[0].entries?.length ?? 0,
      recoveryMinor === null ? 0 : 1,
    );
    const refund = {
      ...audit,
      name: "",
      id: "a",
      date: today,
      kind: "refund",
      currency: "ETH",
      minor: "1",
    };
    const x = changeEntry(d.items[0], "a", refund);
    assert.equal(ownership(x, today).days, 2);
    assert.equal(grouped(x).get("CNY").n, 50n - BigInt(recoveryMinor ?? 0));
    assert.equal(grouped(x).get("ETH").n, -1n);
    assert.throws(() =>
      changeEntry(x, "a", { ...refund, kind: "maintenance" }),
    );
    assert.deepEqual(changeEntry(x, "a"), d.items[0]);
  }
});
import { historical, valuationTotal } from "../src/domain/historical.ts";
import { parseQuotes } from "../src/data/provider.ts";
test("dated directed history never consults latest rates or implies parity", () => {
  const p = empty().fx,
    m = { source: "USDT", base: "CNY", date: today, rate: "6.9" };
  p.manual = [m];
  const a = { currency: "USDT", minor: "1000000", date: today };
  assert.equal(historical(a, p, {}, today), null);
  const v = historical({ ...a, manual: m }, p, {}, today).value;
  assert.equal(v.n, 690n * v.d);
  assert.equal(
    historical({ ...a, manual: { ...m, date: "2026-12-31" } }, p, {}, today),
    null,
  );
  const b = {
    ...a,
    settlement: { currency: "CNY", date: today, minor: "677" },
  };
  assert.equal(historical(b, p, {}, today).value.n, 677n);
  assert.equal(historical(b, { ...p, base: "EUR" }, {}, today), null);
  assert.equal(
    valuationTotal(
      [
        { ...a, sign: 1 },
        { ...b, sign: 1 },
      ],
      p,
      () => ({}),
      today,
    ).total,
    null,
  );
  const batch =
    '[{"quote":"CNY","base":"USD","date":"2026-12-31","rate":6.012345678901234567}]';
  assert.throws(() => parseQuotes(batch, Date.parse(stamp), {}, "2026-12-30"));
  assert.equal(
    parseQuotes(batch, Date.parse(stamp), {}, today).quotes.CNY.rate,
    "6.012345678901234567",
  );
});
import { project } from "../src/domain/projection.ts";
test("target uses exact net even when display rounds it down", () => {
  assert.equal(
    project({ n: 799900n, d: 1n }, 1, 1, 0n, 0n, 500n).required,
    1600n,
  );
  assert.equal(
    project({ n: 1001n, d: 100n }, 100, 10, 0n, 0n, 1n).remaining,
    1n,
  );
  assert.equal(project({ n: -1n, d: 1n }, 1, 1, 0n, 0n, 1n).required, 1n);
  assert.equal(
    project({ n: 10n ** 42n, d: 3n }, 1, 1, 0n, 0n, 1n).required,
    (10n ** 42n + 2n) / 3n,
  );
  assert.throws(() => project({ n: 0n, d: 1n }, 1, 2, 0n, 0n, 1n));
  assert.throws(() => project({ n: 0n, d: 1n }, 1, 1, 0n, 0n, 0n));
});
import { events, ics } from "../src/domain/calendar.ts";
test("calendar UIDs survive shifts, UTF8 unfolding, injection and all-day leap dates", () => {
  const x = {
    ...expense,
    name: "汉字".repeat(40) + ",;\\\r\nBEGIN:VEVENT",
    unit: "month",
    anchor: "2024-02-29",
  };
  const get = (x) => events([x], "2024-02-01", "2024-03-31", today, true);
  const out = ics(
    get(x),
    stamp,
    (k) => k,
    () => "CNY 20",
    1,
  );
  assert.ok(out.split("\r\n").every((l) => Buffer.byteLength(l) <= 75));
  const raw = out.replaceAll("\r\n ", "");
  assert.ok(raw.includes("DTEND;VALUE=DATE:20240301"));
  assert.equal(raw.split("\r\nBEGIN:VEVENT").length, 3);
  assert.ok(raw.includes("汉字".repeat(40) + "\\,\\;"));
  assert.ok(raw.includes("TRIGGER:-P1D"));
  assert.equal(
    get(x)[0].uid,
    get(correct(x, 0, { scope: "single", date: "2024-02-28" }).expense)[0].uid,
  );
  assert.equal(
    get(resolveBill(x, 0, { state: "skipped", notes: "" }, today, stamp))
      .length,
    1,
  );
  assert.throws(() => events([x], "2024-01-01", "2026-01-01", today));
});
import { historyCsv } from "../src/backup/csv.ts";
import { series } from "../src/domain/analysis.ts";
test("actual zero vs gap, export exact crypto and neutralize formulas", () => {
  const x = resolveBill(
    { ...expense, anchor: today },
    0,
    {
      state: "paid",
      actual: { minor: "1", currency: "ETH", date: "2026-12-31" },
      notes: "=1+2",
    },
    today,
    stamp,
  );
  const data = { ...empty(), expenses: [x] };
  const csv = historyCsv(data, today, () => ({}));
  assert.ok(csv.includes('"0.000000000000000001","ETH"'));
  assert.ok(csv.includes("'=1+2") && csv.includes('"missing"'));
  const actual = series([x], "2026-12-01", today, false);
  assert.equal(actual.groups[0].points[1].value, null);
  assert.equal(series([x], today, today, true).groups.length, 0);
  assert.equal(
    historyCsv(decode(encode(data, today), today), today, () => ({})),
    csv,
  );
});
import { pin } from "../src/domain/historical.ts";
test("explicit reference survives eviction, rejects a later or unrelated leg", () => {
  const data = empty(),
    a = { date: today, currency: "USD", minor: "100" };
  const q = {
    date: "2027-01-01",
    rate: "7.123456789123456789",
    fetchedAt: Date.parse(stamp),
  };
  const reference = pin(a, data.fx, { CNY: q, JPY: q });
  assert.deepEqual(Object.keys(reference.quotes), ["CNY"]);
  const value = { ...a, reference };
  const x = resolveBill(
    expense,
    0,
    { state: "paid", actual: value, notes: "" },
    today,
    stamp,
  );
  data.expenses = [x];
  const saved = decode(encode(data, today), today).expenses[0].payments[0]
    .actual;
  const result = historical(saved, data.fx, {}, today);
  assert.equal(result.evidence[0].date, "2027-01-01");
  assert.deepEqual(
    result,
    historical(saved, data.fx, { CNY: { ...q, rate: "8" } }, today),
  );
  reference.quotes.JPY = q;
  assert.throws(() => encode(data, today));
  delete reference.quotes.JPY;
  q.date = "2027-01-03";
  assert.throws(() => encode(data, today));
});
