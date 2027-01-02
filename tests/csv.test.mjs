import { test } from "node:test";
import assert from "node:assert/strict";
import { csv, cell } from "../src/backup/csv.ts";
import { empty, draft } from "../src/domain/model.ts";
test("CSV quotes embedded delimiters, guards formula prefixes and preserves 18 decimal places", () => {
  for (const s of [
    "=1",
    "@ref",
    "-1",
    "+cmd",
    "\r=1",
    "\t=1",
    " =1",
    "\nabc",
    "\ufeff-1",
    "＝1",
  ])
    assert.ok(cell(s).startsWith("\"'"));
  assert.equal(cell('a,b"c\nd'), '"a,b""c\nd"');
  const day = "2027-01-01",
    x = {
      ...draft("x", day, "2027-01-01T00:00:00.000Z"),
      name: "=1",
      currency: "ETH",
      amountMinor: "1",
    };
  assert.equal(
    csv({ ...empty(), expenses: [x] }, day, {
      name: "Name",
      currency: "Code",
      amount: "Amount",
    }),
    '\ufeff"Name","Code","Amount"\r\n"\'=1","ETH","0.000000000000000001"\r\n',
  );
});
