import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
test("pure domain has no platform or presentation imports", () => {
  for (const f of readdirSync("src/domain", { recursive: true }).filter((x) =>
    x.endsWith(".ts"),
  ))
    assert.doesNotMatch(
      readFileSync("src/domain/" + f, "utf8"),
      /\b(document|window|localStorage|indexedDB|fetch|Date\.now)\b|from ['"]\.\.\//,
    );
});
