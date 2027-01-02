import test from "node:test";
import assert from "node:assert/strict";
import { active, assets, fiat, precision } from "../src/domain/catalog.ts";
import { decimal, parseAmount, round, ceiling } from "../src/domain/money.ts";
import {
  age,
  convert,
  initialFX,
  ratio,
  scaleRate,
  plus,
} from "../src/domain/fx.ts";
const today = "2027-01-02";
test("catalog boundaries, tiny payments and scale invariants", () => {
  assert.equal(Object.keys(fiat).length, 155);
  assert.equal(Object.keys(active).length, 167);
  assert.deepEqual(assets, {
    USDT: 6,
    USDC: 6,
    BTC: 8,
    ETH: 18,
    LTC: 8,
    SOL: 9,
    XRP: 6,
    BCH: 8,
  });
  for (const c of [
    "TRX",
    "XXX",
    "XTS",
    "XAU",
    "XDR",
    "CLF",
    "UYW",
    "CMD",
    "DOGE",
    "ABCD",
  ])
    assert.throws(() => parseAmount("1", c));
  for (const c of Object.keys(precision)) {
    for (const n of [0n, 1n, 10n, ceiling(c)])
      assert.equal(parseAmount(decimal(n, c), c), n);
    assert.throws(() => parseAmount("0." + "0".repeat(precision[c]) + "1", c));
  }
  assert.equal(decimal(1n, "ETH"), "0.000000000000000001");
  assert.equal(decimal(1n, "BTC"), "0.00000001");
  assert.equal(decimal(19995000n, "USDT"), "19.995");
  for (const k of [0, 2, 3, 4, 6, 8, 9, 18])
    assert.equal(
      round(scaleRate({ n: 10n ** BigInt(k), d: 1n }, ratio("1.25"), k, 2)),
      125n,
    );
});
test("directed precedence, depeg, cross, identity, missing base and stale legs", () => {
  const amount = { n: 100n, d: 1n },
    p = initialFX(),
    q = {
      USDT: { date: "2027-01-01", rate: "1.02" },
      CNY: { date: "2026-12-26", rate: "7" },
    };
  const cv = (source, base, value = amount) =>
    convert(value, source, { ...p, base }, q, today);
  assert.equal(cv("ETH", "USD"), null);
  assert.equal(cv("USD", "ETH"), null);
  assert.equal(cv("ETH", "ETH").value, amount);
  assert.equal(round(cv("USD", "USDT").value), 1020000n);
  assert.equal(round(cv("USDT", "USD", { n: 1020000n, d: 1n }).value), 100n);
  const crossed = cv("CNY", "USDT", { n: 700n, d: 1n });
  assert.equal(round(crossed.value), 1020000n);
  assert.deepEqual(
    crossed.evidence.map((x) => x.level),
    [2, 1],
  );
  p.manual.push({ source: "CNY", base: "USDT", date: today, rate: "0.15" });
  assert.equal(round(cv("CNY", "USDT").value), 150000n);
  assert.equal(cv("USDT", "CNY").kind, "provider");
  assert.equal(round(plus({ n: 1n, d: 3n }, { n: 1n, d: 3n })), 1n);
  for (const x of [
    "0",
    "-1",
    "NaN",
    "Infinity",
    "1e9",
    "0." + "0".repeat(24) + "1",
  ])
    assert.throws(() => ratio(x));
  assert.deepEqual(
    ["2026-12-26", "2026-12-25", "2026-12-03", "2026-12-02"].map((d) =>
      age(d, today, false),
    ),
    [0, 1, 1, 2],
  );
});
import { draft, empty } from "../src/domain/model.ts";
import { decode, encode, compare } from "../src/backup/codec.ts";
test("legacy minor values remain exact, new envelopes reject ambiguity", () => {
  const data = empty(),
    { fx, ...legacy } = data;
  const x = {
    ...draft("x", today, today + "T00:00:00.000Z"),
    name: "Fixture",
    amountMinor: "9".repeat(24),
  };
  data.expenses.push(x);
  const old = () =>
    JSON.stringify({ app: "LifeCost", version: 1, data: legacy });
  assert.deepEqual(decode(old(), today), data);
  x.currency = "ETH";
  x.amountMinor = "9".repeat(42);
  assert.throws(() => decode(old(), today));
  const m = {
    source: "ETH",
    base: "CNY",
    date: today,
    rate: "0.000000000000000001",
  };
  fx.manual.push(m);
  const raw = encode(data, today);
  assert.deepEqual(decode(raw, today), data);
  assert.throws(() =>
    decode(raw.replace('"scaleVersion":1', '"scaleVersion":2'), today),
  );
  for (const patch of [
    { enabled: [] },
    { base: "BTC" },
    { enabled: ["CNY", "CNY"] },
    { enabled: ["CNY", "TRX"] },
    { manual: [m, m] },
    { manual: [{ ...m, date: "2027-02-01" }] },
    { manual: [{ ...m, rate: "0" }] },
  ])
    assert.throws(() => encode({ ...data, fx: { ...fx, ...patch } }, today));
  assert.equal(
    compare(data, { ...data, fx: { ...fx, manual: [{ ...m, rate: "2" }] } })
      .merged,
    null,
  );
  x.currency = "BGN";
  x.amountMinor = "12";
  assert.deepEqual(decode(encode(data, today), today), data);
});
import { parseQuotes, requestRates, endpoint } from "../src/data/provider.ts";
import { delay } from "../src/data/fx-cache.ts";
const now = Date.UTC(2027, 0, 2),
  response =
    '[{"quote":"BTC","base":"USD","date":"2027-01-01","rate":0.00001234567890123456789}]';
test("bounded exact provider payload, invalid and older rows cannot erase good evidence", () => {
  const { quotes } = parseQuotes(response, now);
  assert.equal(quotes.BTC.rate, "0.00001234567890123456789");
  const partial = parseQuotes(response.replace("BTC", "ETH"), now, quotes);
  assert.deepEqual(partial.quotes.BTC, quotes.BTC);
  assert.equal(
    parseQuotes(response.replace(/0\.\d+/, "1.235e-7"), now).quotes.BTC.rate,
    "0.0000001235",
  );
  for (const invalid of [
    "[]",
    "null",
    " ".repeat(100000),
    response.slice(0, -1),
    response.replace("USD", "EUR"),
    response.replace("BTC", "DOGE"),
    response.replace("BTC", "USD"),
    response.replace("2027-01-01", "2027-02-01"),
    response.replace("2027", "2026"),
    response.replace(/0\.\d+/, "0"),
    response.replace(/0\.\d+/, "-5"),
    response.replace(/0\.\d+/, "1e999"),
    response.slice(0, -1) + "," + response.slice(1),
  ])
    assert.throws(() => parseQuotes(invalid, now, quotes));
  assert.equal(
    delay({ fetchedAt: now, lastAttemptAt: now, failures: 0 }, now, false),
    86400000,
  );
  assert.equal(
    delay({ fetchedAt: now, lastAttemptAt: now, failures: 0 }, now, true),
    60000,
  );
  assert.equal(
    delay({ fetchedAt: 0, lastAttemptAt: now, failures: 8 }, now, false),
    21600000,
  );
});
test("fixed anonymous GET and network failures", async (t) => {
  let status = 200,
    body = response;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, endpoint);
    assert.equal(options.credentials, "omit");
    assert.equal(options.referrerPolicy, "no-referrer");
    assert.equal(options.redirect, "error");
    assert.equal(options.body, undefined);
    return new Response(body, { status });
  });
  const get = () => requestRates(new AbortController().signal);
  assert.equal(await get(), response);
  for (status of [429, 503]) await assert.rejects(get);
  status = 200;
  body = "a".repeat(100000);
  await assert.rejects(get);
});
