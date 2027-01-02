import { defaults } from "../domain/categories.ts";
import type { Data } from "../domain/model.ts";
import { categoryNames } from "../i18n/category-names.ts";
const normalize = (s: string) =>
  s.normalize("NFKC").trim().replace(/\s+/gu, " ").toLowerCase();
export function extendLegacy(data: Data, availableBytes: number): Data {
  const categories = data.categories.slice();
  const ids = new Set(
    [...categories, ...data.expenses, ...data.items].map((x) => x.id),
  );
  const names = new Set(categories.map((c) => normalize(c.name)));
  const encoder = new TextEncoder();
  for (const c of defaults) {
    // Home and Digital had broader meanings and could have been deleted.
    // Never infer that a missing legacy slot should be reseeded or renamed.
    if (c.id === "other" || c.id === "housing" || c.id === "subscriptions")
      continue;
    if (categories.length >= 200) break;
    if (
      ids.has(c.id) ||
      [c.id, ...categoryNames[c.id]].some((n) => names.has(normalize(n)))
    )
      continue;
    const bytes = encoder.encode(JSON.stringify(c)).length + 1;
    if (bytes > availableBytes) break;
    categories.push({ ...c });
    availableBytes -= bytes;
  }
  return { ...data, categories };
}
