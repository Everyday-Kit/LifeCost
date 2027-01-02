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
  outstandingIndex?: number;
  type: "subscription" | "rent" | "other";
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
    categories: [
      { id: "other", name: "other", icon: "items" },
      { id: "home", name: "home", icon: "overview" },
      { id: "digital", name: "digital", icon: "recurring" },
    ],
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
    type: "subscription",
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
