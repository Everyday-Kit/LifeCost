import type { Category } from "./model.ts";
export type Scope = "items" | "expenses";
export type Builtin = keyof typeof scopes;
const scopes = {
  other: "both",
  housing: "expenses",
  utilities: "expenses",
  telecom: "expenses",
  subscriptions: "expenses",
  software: "expenses",
  cloud: "expenses",
  transport: "both",
  insurance: "expenses",
  health: "both",
  education: "expenses",
  food: "expenses",
  fitness: "expenses",
  pets: "both",
  finance: "expenses",
  devices: "items",
  accessories: "items",
  appliances: "items",
  furniture: "items",
  household: "items",
  office: "items",
  apparel: "items",
  outdoors: "items",
  photo: "items",
  gaming: "items",
  travel: "items",
  children: "items",
  collectibles: "items",
} as const satisfies Record<string, Scope | "both">;
export const defaults = (Object.keys(scopes) as Builtin[]).map((id) => ({
  id,
  name: id === "other" ? id : "lc_" + id,
  icon: id === "other" ? ("items" as const) : id,
}));

// The name marker is reserved only on matching built-ins. User-created
// names and renamed defaults keep their literal spelling in both locales.
export function builtin(c: Category) {
  if (
    c.name === c.id &&
    (c.id === "home" || c.id === "digital" || c.id === "other")
  )
    return c.id;
  if (Object.hasOwn(scopes, c.id) && c.name === "lc_" + c.id)
    return c.id as Builtin;
}
export function applies(c: Category, scope: Scope) {
  const key = builtin(c);
  if (!key || key === "home" || key === "digital") return true;
  return scopes[key] === "both" || scopes[key] === scope;
}
