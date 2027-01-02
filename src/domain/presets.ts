import type { Expense, Item, Preset, Data } from "./model.ts";
import { applies } from "./categories.ts";
// Positive list only. Never spread a live parent into a template.
export function template(x: Expense | Item, id: string): Preset {
  const { name, categoryId, icon, currency } = x;
  const common = { id, label: name, name, categoryId, icon, currency };
  if ("unit" in x) {
    const { amountMinor, type, unit, count, renewal, reminderDays } = x;
    return {
      ...common,
      family: "expenses",
      amountMinor,
      type,
      unit,
      count,
      renewal,
      reminderDays,
    };
  }
  return {
    ...common,
    family: "items",
    amountMinor: x.purchaseMinor,
    mode: x.mode ?? "off",
  };
}
export function usable(data: Data, p: Preset) {
  return (
    data.fx.enabled.some((c) => c === p.currency) &&
    data.categories.some((c) => c.id === p.categoryId && applies(c, p.family))
  );
}
export function replacePreset(data: Data, p: Preset, remove = false) {
  const rows = data.presets ?? [];
  const next: Data = {
    ...data,
    presets: remove
      ? rows.filter((v) => v.id !== p.id)
      : rows.some((v) => v.id === p.id)
        ? rows.map((v) => (v.id === p.id ? p : v))
        : [...rows, p],
  };
  if (!next.presets?.length) delete next.presets;
  return next;
}
