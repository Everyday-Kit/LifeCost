import type { Warranty, Item } from "./model.ts";
import { diff, inclusive, first, move } from "./dates.ts";
import { round } from "./money.ts";
export function coverage(w: Warranty, today: string) {
  const left = diff(today, w.end);
  const state =
    w.start && today < w.start
      ? "notStarted"
      : left < 0
        ? "expired"
        : left === 0
          ? "expiresToday"
          : left <= w.reminderDays
            ? "ending"
            : "active";
  const percent = w.start
    ? round({
        n:
          100n *
          BigInt(
            today < w.start
              ? 0
              : inclusive(w.start, today > w.end ? w.end : today),
          ),
        d: BigInt(inclusive(w.start, w.end)),
      })
    : null;
  return { left, state, percent } as const;
}
// Anniversary is only a suggestion. The user confirms the inclusive end.
export const suggestedEnd = (start: string, years: number) =>
  move(move(start, years, "year"), -1);
export function* warrantyEvents(
  items: Item[],
  from: string,
  to: string,
  today: string,
  exporting = false,
) {
  for (const x of items) {
    if (x.archived || x.status !== "owned") continue;
    for (const w of x.warranties ?? []) {
      const { end, reminderDays } = w;
      if (end >= from && end <= to)
        yield { x, w, date: end, kind: "warrantyEnd" as const };
      if (
        !exporting &&
        end >= today &&
        reminderDays &&
        diff(first, end) >= reminderDays
      ) {
        const date = move(end, -reminderDays);
        if (date >= from && date <= to)
          yield { x, w, date, kind: "warrantyReminder" as const };
      }
    }
  }
}
