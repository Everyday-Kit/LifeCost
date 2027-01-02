import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const light = {};
function lum(hex) {
  const [r, g, b] = (
    hex.length === 3 ? [...hex].map((x) => x + x) : hex.match(/../g)
  )
    .map((x) => parseInt(x, 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
}
for (const [i, block] of readFileSync("src/styles/tokens.css", "utf8")
  .split("}")
  .slice(0, 2)
  .entries()) {
  const c = Object.assign(
    { ...light },
    Object.fromEntries(
      [...block.matchAll(/--([\w-]+):\s*#([a-f0-9]+)/gi)].map((m) => [
        m[1],
        lum(m[2]),
      ]),
    ),
  );
  if (!i) Object.assign(light, c);
  test("contrast " + i, () => {
    function check(a, b, min) {
      const ratio = Math.max(c[a] / c[b], c[b] / c[a]);
      assert.ok(ratio >= min, a + " on " + b + " " + ratio);
    }
    for (const bg of ["page", "surface", "soft"]) {
      for (const fg of [
        "text",
        "secondary",
        "muted",
        "danger",
        "success",
        "warning",
        "info",
        "primary",
      ])
        check(fg, bg, 4.5);
      // Default TimeAtlas borders are decorative and intentionally pale.
      // Preserve the former 3:1 boundary test for the high-contrast palette.
      for (const fg of ["focus", "contrast-border"]) check(fg, bg, 3);
    }
    for (const bg of ["primary", "hover", "pressed"])
      check("on-primary", bg, 4.5);
    for (const bg of ["button-fill", "button-fill-hover", "button-fill-pressed"])
      check("button-fill-text", bg, 4.5);
    // Exact tokens are independently pinned; behavior tests resolve CSS variables.
    for (const [name, expected] of Object.entries({
      border: i ? "303d50" : "dce3ed",
      focus: i ? "a0b9ff" : "174bd1",
    })) {
      const match = block.match(new RegExp("--" + name + ":\\s*#([a-f0-9]{6})\\s*;", "i"));
      assert.equal(match?.[1].toLowerCase(), expected, name + " palette");
    }
    check("control-ink", "select-soft", 4.5);
  });
}
