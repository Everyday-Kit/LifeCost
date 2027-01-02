import type { Builtin } from "./categories.ts";
// Type describes a commitment, never its price behavior or payment state.
export const expenseTypes = [
  "subscription",
  "contract",
  "bill",
  "other",
] as const;
export type ExpenseType = (typeof expenseTypes)[number];

export function isExpenseType(value: unknown): value is ExpenseType {
  return expenseTypes.some((type) => value === type);
}

// Legacy inputs have their own closed vocabulary. Never use category as a
// migration hint, even if the old type looks surprising for that purpose.
export function legacyType(value: unknown): ExpenseType {
  if (value === "rent") return "contract";
  if (value === "subscription" || value === "other") return value;
  throw Error("Invalid legacy expense type");
}

// Suggestions apply only at entry time. A custom ID or broader legacy slot
// carries no type information, regardless of its translated label.
const suggested = new Map<Builtin, ExpenseType>([
  ["housing", "contract"],
  ["insurance", "contract"],
  ["education", "contract"],
  ["utilities", "bill"],
  ["telecom", "bill"],
  ["subscriptions", "subscription"],
  ["software", "subscription"],
  ["cloud", "subscription"],
  ["fitness", "subscription"],
]);
export function recommendType(
  categoryId: string,
  categories: readonly import("./model.ts").Category[] = [],
): ExpenseType {
  const custom = categories.find((c) => c.id === categoryId)?.defaultType;
  if (custom) return custom;
  return suggested.get(categoryId as Builtin) ?? "other";
}
