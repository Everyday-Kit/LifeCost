// Count source declarations once per rule. Repetition is a review signal:
// fallback chains and independent layout contexts may legitimately agree.
import postcss from "postcss";
import { readdirSync, readFileSync } from "node:fs";
export function styles() {
  return readdirSync("src", { recursive: true })
    .filter((f) => f.endsWith(".css"))
    .sort()
    .map((file) =>
      postcss.parse(readFileSync("src/" + file, "utf8"), {
        from: "src/" + file,
      }),
    );
}
export const literal =
  /(?:#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch)\(|(?<![\w.])(?:\d*\.)?\d+(?:px|rem|em|ms|s)\b)/gi;
function audit() {
  const exact = new Set(),
    properties = new Set(),
    selectors = new Set(),
    tokens = new Set(),
    used = new Set();
  const counts = {
    rules: 0,
    repeatedSelectors: 0,
    declarations: 0,
    repeatedPairs: 0,
    selectorPropertyRepeats: 0,
    literals: 0,
    important: 0,
    references: 0,
  };
  for (const sheet of styles()) {
    const registry = sheet.source.input.file.endsWith("/tokens.css");
    sheet.walkRules((r) => {
      counts.rules++;
      const scope = r.parent.type === "atrule" ? r.parent.params : "";
      for (const s of r.selectors) {
        const key = scope + "|" + s;
        if (selectors.has(key)) counts.repeatedSelectors++;
        selectors.add(key);
        r.walkDecls((d) => {
          const k = key + "|" + d.prop;
          if (properties.has(k)) counts.selectorPropertyRepeats++;
          properties.add(k);
        });
      }
    });
    sheet.walkDecls((d) => {
      counts.declarations++;
      if (d.important) counts.important++;
      const key = d.prop + "|" + d.value.replace(/\s+/g, " ");
      if (exact.has(key)) counts.repeatedPairs++;
      exact.add(key);
      if (registry && d.prop.startsWith("--")) tokens.add(d.prop);
      if (!registry)
        counts.literals +=
          (d.value.match(literal) || []).length +
          Number(
            /^(font-weight|stroke-width|line-height)$/.test(d.prop) &&
              /^\d/.test(d.value),
          );
      for (const [, token] of d.value.matchAll(/var\((--[\w-]+)/g)) {
        counts.references++;
        used.add(token);
      }
    });
  }
  console.log({
    ...counts,
    tokens: tokens.size,
    unusedByCSS: [...tokens].filter((k) => !used.has(k)),
  });
}
if (import.meta.main) audit();
