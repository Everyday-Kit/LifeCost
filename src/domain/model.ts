import type { ExpenseType } from "./expense-types.ts";
import { defaults } from "./categories.ts";
import { initialFX, type Preferences } from "./fx.ts";
import type { Civil } from "./dates.ts";
import type { Currency } from "./money.ts";
type RecordBase = {
  id: string;
  name: string;
  categoryId: string;
  icon: string;
  currency: Currency;
  notes: string;
  archived: boolean;
  created: string;
  updated: string;
};
export type Rule = "anchor" | "last" | "quarter";
export type Revision = {
  index: number;
  origin: number;
  anchor: Civil;
  rule: Rule;
  offset: number;
};
export type Expense = RecordBase & {
  payments?: Payment[];
  changes?: Change[];
  outstandingIndex?: number;
  type: ExpenseType;
  amountMinor: string | null;
  unit: "day" | "week" | "month" | "year" | "once";
  count: number;
  anchor: Civil;
  rule: Rule;
  billingDateOffsetDays: number;
  revisions: Revision[];
  overrides: { id: string; date: Civil }[];
  renewal: "automatic" | "manual" | "none";
  status: "active" | "trial";
  serviceStart: Civil | null;
  serviceEnd: Civil | null;
  contractStart: Civil | null;
  contractEnd: Civil | null;
  billingEnd: Civil | null;
  depositMinor: string | null;
  url: string;
  reminderDays: number;
};
export type Item = RecordBase & {
  entries?: CostEntry[];
  evidence?: Evidence;
  purchaseMinor: string;
  acquired: Civil;
  firstUse: Civil | null;
  status: "owned" | "sold" | "retired";
  end: Civil | null;
  recoveryMinor: string | null;
  expectedDays: number | null;
  targetMinor: string | null;
};
export type Category = { id: string; name: string; icon: string };
export type Data = {
  fx: Preferences;
  categories: Category[];
  expenses: Expense[];
  items: Item[];
};
export function empty(): Data {
  return {
    fx: initialFX(),
    categories: defaults.map((c) => ({ ...c })),
    expenses: [],
    items: [],
  };
}
export function draft(id: string, day: Civil, stamp: string): Expense {
  return {
    id,
    name: "",
    categoryId: "other",
    icon: "recurring",
    currency: "CNY",
    notes: "",
    archived: false,
    created: stamp,
    updated: stamp,
    type: "other",
    amountMinor: null,
    unit: "month",
    count: 1,
    anchor: day,
    rule: "anchor",
    billingDateOffsetDays: 0,
    revisions: [],
    overrides: [],
    renewal: "automatic",
    status: "active",
    serviceStart: null,
    serviceEnd: null,
    contractStart: null,
    contractEnd: null,
    billingEnd: null,
    depositMinor: null,
    url: "",
    reminderDays: 7,
  };
}
export type Price = {
  currency: Currency;
  amountMinor: string | null;
  unit: Expense["unit"];
  count: number;
};
export type Change = Price & { index: number; anchor: Civil; rule: Rule };
export type Cash = { currency: Currency; minor: string; date: Civil };
export type Reference = {
  source: Currency;
  base: import("./catalog.ts").Active;
  day: string;
  provider: "Frankfurter v2";
  quotes: import("./fx.ts").Quotes;
};
export type Evidence = {
  reference?: Reference;
  settlement?: Cash;
  manual?: import("./fx.ts").Manual;
};
type Audit = { id: string; created: string; updated: string; notes: string };
export type Payment = Audit & {
  index: number;
  due: Civil;
  planned: Price;
  tracked: boolean;
} & ({ state: "paid"; actual: Cash & Evidence } | { state: "skipped" });
export const kinds = [
  "maintenance",
  "accessory",
  "otherCost",
  "refund",
  "resale",
  "recovery",
] as const;
export type CostEntry = Audit &
  Cash &
  Evidence & { kind: (typeof kinds)[number]; name: string };
