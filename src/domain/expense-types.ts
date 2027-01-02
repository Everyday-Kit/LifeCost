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
