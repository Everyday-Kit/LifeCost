import { applies, type Scope } from "./categories.ts";
import type { Data, Expense, Item } from "./model.ts";
export type Action = "archive" | "unarchive" | "category" | "remove";
export function linked(x: Expense | Item) {
  return "unit" in x
    ? {
        history: x.payments?.length ?? 0,
        phases: (x.changes?.length ?? 0) + Number(!!x.freeFrom),
        corrections:
          x.overrides.length +
          x.revisions.length +
          Number(!!x.billingDateOffsetDays) +
          Number(x.outstandingIndex !== undefined),
      }
    : {
        costHistory: (x.entries?.length ?? 0) + Number(!!x.evidence),
        warranties: x.warranties?.length ?? 0,
        usage: x.usage?.length ?? 0,
      };
}
// Check the entire frozen selection before constructing a replacement.
// One commit of this snapshot is the only permitted write path.
export function bulk(
  data: Data,
  scope: Scope,
  ids: string[],
  action: Action,
  stamp: string,
  categoryId?: string,
) {
  const wanted = new Set(ids),
    rows = data[scope].filter((x) => wanted.has(x.id));
  if (
    !ids.length ||
    wanted.size !== ids.length ||
    rows.length !== ids.length ||
    !["archive", "unarchive", "category", "remove"].includes(action) ||
    (action === "archive" && rows.some((x) => x.archived)) ||
    (action === "unarchive" && rows.some((x) => !x.archived)) ||
    (action === "category" &&
      !data.categories.some((c) => c.id === categoryId && applies(c, scope)))
  )
    throw RangeError("selection");
  function apply<T extends Item | Expense>(all: T[]) {
    return all
      .filter((x) => action !== "remove" || !wanted.has(x.id))
      .map((x) =>
        wanted.has(x.id)
          ? {
              ...x,
              updated: stamp,
              ...(action === "category"
                ? { categoryId: categoryId! }
                : { archived: action === "archive" }),
            }
          : x,
      );
  }
  return scope === "items"
    ? { ...data, items: apply(data.items) }
    : { ...data, expenses: apply(data.expenses) };
}
