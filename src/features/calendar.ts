import type { Port } from "../data/port";
import type { Exchange } from "../data/fx-cache";
import { events, ics } from "../domain/calendar";
import { terms, yearEnd } from "../domain/schedule";
import { move, last } from "../domain/dates";
import { formatMoney, formatDate, t } from "../i18n";
import { eventCalendar, dateInput } from "../ui/date";
import { dialog } from "../ui/dialog";
import { button, el, toggle, numberInput } from "../ui/elements";
import { list, infoRow, notice } from "../ui/display";
import { itemDetail } from "./items";
import { expenseDetail } from "./recurring";
import { paged } from "./paged";
function exportEvents(port: Port, trigger: HTMLElement) {
  const today = port.today(),
    d = dialog({ id: "ics", title: t("ics"), trigger });
  const from = dateInput({ today, label: t("fromDay"), value: today }),
    to = dateInput({ today, label: t("toDay"), value: yearEnd(today) });
  const saved = toggle(t("useLeads"));
  const amount = toggle(t("includeAmount")),
    lead = numberInput(t("reminderDays"), "integer", 0, 365),
    error = notice("alert");
  d.body.append(
    el("small", "", t("icsHelp")),
    from.root,
    to.root,
    amount,
    lead.root,
    saved,
    el("small", "", t("leadHelp")),
    error,
  );
  d.right.append(
    d.cancel,
    button(
      t("ics"),
      () => {
        try {
          const a = from.value()!,
            b = to.value()!;
          if (lead.control.value && !lead.check()) throw RangeError("alarm");
          const rows = events(
            port.data.expenses,
            a,
            b,
            today,
            true,
            port.data.items,
          );
          const text = ics(
            rows,
            new Date().toISOString(),
            t,
            amount.querySelector("input")!.checked
              ? (e) => {
                  const p = terms(
                    e.x as import("../domain/model").Expense,
                    e.index!,
                  );
                  return p.amountMinor === null
                    ? t("unknown")
                    : formatMoney(BigInt(p.amountMinor), p.currency);
                }
              : undefined,
            lead.control.value ? Number(lead.control.value) : undefined,
            saved.querySelector("input")!.checked,
          );
          const link = el("a");
          link.download = "LifeCost-" + a + "-" + b + ".ics";
          link.href = URL.createObjectURL(
            new Blob([text], { type: "text/calendar;charset=utf-8" }),
          );
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 30000);
          d.done();
        } catch {
          error.textContent = t("icsError");
        }
      },
      "primary",
    ),
  );
}
export function calendar(port: Port, service: Exchange, trigger: HTMLElement) {
  const action = button(t("ics"), () => exportEvents(port, action));
  const content = list();
  eventCalendar(port.today(), {
    trigger,
    action,
    content,
    mount(signal, refresh) {
      window.addEventListener(
        "lc-data",
        () => {
          port = port.latest?.() ?? port;
          refresh();
        },
        { signal },
      );
    },
    render(day) {
      const start = day.slice(0, 7) + "-01",
        end = start === "9999-12-01" ? last : move(move(start, 1, "month"), -1);
      const rows = events(
          port.data.expenses,
          start,
          end,
          port.today(),
          false,
          port.data.items,
        ),
        marks = new Map<string, string>();
      const counts = new Map<string, number>();
      for (const r of rows) counts.set(r.date, (counts.get(r.date) ?? 0) + 1);
      for (const [date, n] of counts)
        marks.set(date, t("eventCount") + " " + n);
      function show(all: boolean) {
        const selected = rows.filter((e) => all || e.date === day);
        return selected.length
          ? paged(selected, (e) => {
              const open = button(
                e.x.name + (e.detail ? " · " + e.detail : ""),
                () =>
                  "unit" in e.x
                    ? expenseDetail(port, service, e.x, open)
                    : itemDetail(port, service, e.x, open),
              );
              return infoRow(formatDate(e.date) + " · " + t(e.kind), open);
            })
          : el("small", "", t("nothing"));
      }
      content.replaceChildren(
        el("small", "", t("legend")),
        el("strong", "", formatDate(day)),
        show(false),
        el(
          "details",
          "",
          el("summary", "control-label", t("monthList") + " · " + rows.length),
          show(true),
        ),
      );
      return marks;
    },
  });
}
