import { actualCard } from "./cash";
let family: "items" | "recurring" = "recurring";
import { grouped } from "../domain/entries";
import { terms, effective } from "../domain/schedule";
import { expenseTypes } from "../domain/expense-types";
import type { Port } from "../data/port";
import type { Exchange } from "../data/fx-cache";
import { overview, partition, type Entry } from "../domain/overview";
import { ahead, monthlyTotals, ownership } from "../domain/cost";
import { diff } from "../domain/dates";
import type { Expense, Item } from "../domain/model";
import { formatDate, countdown, t, type Key } from "../i18n";
import { summary, valued } from "./valuation";
import { expenseDetail } from "./recurring";
import { itemDetail } from "./items";
import { category } from "./categories";
import { card, infoRow, list } from "../ui/display";
import { el, button, labels, radios } from "../ui/elements";

import { paged } from "./paged";
export function dashboard(
  port: Port,
  service: Exchange,
  signal: AbortSignal,
  insights: boolean,
) {
  const { data } = port,
    fx = data.fx,
    today = port.today(),
    root = list(),
    body = list();
  const selection = {};
  let days: 7 | 30 = 7;
  let byType = !insights;
  const horizon = radios(
    t("windowDays"),
    labels("seven", "thirty"),
    "seven",
    (v) => {
      days = v === "seven" ? 7 : 30;
      draw();
    },
  );
  // Refresh only rendered amounts. Rebuilding the dashboard would close
  // disclosures, collapse pagination and detach dialog return targets.
  const amounts: (() => void)[] = [];
  function live(render: () => HTMLElement) {
    const block = list();
    function update() {
      const open = block.querySelector("details")?.open;
      block.replaceChildren(render());
      const details = block.querySelector("details");
      if (open && details) details.open = true;
    }
    amounts.push(update);
    update();
    return block;
  }
  const total = (values: ReturnType<typeof monthlyTotals>, key: Key) =>
    live(() => summary(values, fx, service, today, key));
  const unknown = (n: number) =>
    el("small", "warning", n ? t("unknownSum") + " · " + n : "");
  function open(x: Expense | Item) {
    const detail = button(t("details"), () =>
      "unit" in x
        ? expenseDetail(port, service, x, detail)
        : itemDetail(port, service, x, detail),
    );
    return detail;
  }
  function events(key: Key, rows: Entry[]) {
    return card(
      "section",
      el("h2", "", t(key) + " · " + rows.length),
      rows.length
        ? paged(rows, ({ record: x, date, kind, index, detail }) => {
            const line = list(
              infoRow(
                el("strong", "", x.name + (detail ? " · " + detail : "")),
                open(x),
              ),
              infoRow(
                t(kind) + " · " + formatDate(date),
                date === today ? t("today") : countdown(diff(today, date)),
              ),
            );
            if (!("unit" in x)) return line;
            const { currency, amountMinor: amount } = terms(x, index ?? 0);
            if (kind === "payments" || kind === "overdue")
              line.append(
                amount === null
                  ? t("unknown")
                  : live(() =>
                      valued(
                        currency,
                        { n: BigInt(amount), d: 1n },
                        fx,
                        service,
                        today,
                      ),
                    ),
              );
            return line;
          })
        : el("small", "", t("nothing")),
    );
  }
  function breakdown(title: string, rows: Expense[]) {
    const box = el(
      "details",
      "",
      el("summary", "control-label", title + " · " + rows.length),
      paged(rows, (x) => infoRow(el("strong", "", x.name), open(x))),
    );
    return list(
      box,
      total(monthlyTotals(rows, today), "monthlyRate"),
      unknown(
        rows.filter((x) => effective(x, today).amountMinor === null).length,
      ),
    );
  }
  function draw() {
    amounts.length = 0;
    const a = overview(data, today, days);
    // Do not create detached annual totals or FX subscriptions for Insights.
    const recurring = insights
      ? card("section", el("h2", "", t(byType ? "typeBreakdown" : "breakdown")))
      : card(
          "section",
          el("h2", "", t("annualized")),
          el(
            "div",
            "stack metric-grid",
            total(a.monthly, "monthlyRate"),
            total(a.annual, "yearlyRate"),
          ),
          unknown(
            a.commitments.filter(
              (x) => effective(x, today).amountMinor === null,
            ).length,
          ),
          el("small", "", t("estimate")),
          el("small", "", t("runHint")),
        );
    if (!a.commitments.length) recurring.append(el("small", "", t("nothing")));
    const items = card(
      "section",
      el("h2", "", t("owned") + " · " + a.items.length),
      el(
        "div",
        "stack metric-grid",
        total(a.net, "netActive"),
        total(a.daily, "sumDaily"),
      ),
      el("small", "", t("ownershipHelp")),
    );
    if (data.items.some((x) => !x.archived && ahead(x, today)))
      items.append(el("small", "warning", t("outOfRange")));
    const groups = partition(a.commitments, byType ? "type" : "categoryId");
    const entries = byType
      ? expenseTypes.map((id) => ({ id, label: t(id) }))
      : data.categories.map((c) => ({ id: c.id, label: category(c) }));
    for (const { id, label } of entries) {
      const rows = groups.get(id);
      if (rows) recurring.append(breakdown(label, rows));
    }
    if (insights) {
      const analysis = list();
      const itemTab = family === "items";
      grouping.hidden = itemTab;
      body.replaceChildren(itemTab ? items : recurring, analysis);
      analysis.append(el("small", "", t("loading")));
      void import("./analysis")
        .then((m) => {
          if (!signal.aborted && analysis.isConnected)
            analysis.replaceChildren(
              itemTab
                ? m.itemAnalysis(port, service)
                : m.recurringAnalysis(port, service, byType, selection),
            );
        })
        .catch(() => analysis.replaceChildren(t("error")));
    } else {
      const ending = a.commitments.filter((x) =>
        [x.serviceEnd, x.contractEnd, x.billingEnd].some(
          (day) => day && day >= today && diff(today, day) <= x.reminderDays,
        ),
      );
      if (ending.length) recurring.append(breakdown(t("termTotal"), ending));
      const payments = events("payments", a.bills);
      payments.append(total(a.scheduled, "forecast"), unknown(a.unknown));
      body.replaceChildren(
        recurring,
        actualCard(port, service),
        ...(a.overdue.length ? [events("overdue", a.overdue)] : []),
        payments,
        events("expires", a.expires),
        items,
      );
    }
    if (a.items.length)
      items.append(
        el("h3", "", t("itemRates")),
        paged(a.items, (x) => {
          const detail = button(t("details"), () =>
            itemDetail(port, service, x, detail),
          );
          return infoRow(
            el("strong", "", x.name),
            live(() =>
              summary(
                grouped(x, ownership(x, today).days),
                fx,
                service,
                today,
                "itemDaily",
              ),
            ),
            detail,
          );
        }),
      );
  }
  const grouping = radios(
    t("groupBy"),
    labels("category", "type"),
    "category",
    (value) => {
      byType = value === "type";
      draw();
    },
  );
  if (insights)
    root.append(
      radios(t("insights"), labels("recurring", "items"), family, (v) => {
        family = v === "items" ? "items" : "recurring";
        draw();
      }),
      grouping,
    );
  else root.append(horizon);
  if (!insights) {
    const openCalendar = button(
      t("calendar"),
      () =>
        void import("./calendar")
          .then((m) => {
            if (!signal.aborted) m.calendar(port, service, openCalendar);
          })
          .catch(() => (openCalendar.textContent = t("error"))),
      "secondary",
      "calendar",
    );
    root.append(openCalendar);
  }
  root.append(body);
  draw();
  window.addEventListener(
    "lc-fx",
    () => amounts.forEach((update) => update()),
    { signal },
  );
  return root;
}
