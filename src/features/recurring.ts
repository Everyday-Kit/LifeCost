import { phasePanel } from "./phases";
import { effective, terms } from "../domain/schedule";
import { ledger } from "./ledger";
import { expenseTypes } from "../domain/expense-types";
import type { Port } from "../data/port";
import type { Exchange } from "../data/fx-cache";
import { type Expense } from "../domain/model";
import type { Preferences } from "../domain/fx";
import { diff } from "../domain/dates";
import { monthlyTotals } from "../domain/cost";
import {
  payable,
  status,
  outstanding,
  expiry,
  previousBill,
  nextDue,
  occurrence,
  type Occurrence,
} from "../domain/schedule";
import { formatDate, t, countdown } from "../i18n";
import { button, el, iconButton, state } from "../ui/elements";
import { card, infoRow, list, badge, moneyDisplay } from "../ui/display";
import { dialog } from "../ui/dialog";
import { category } from "./categories";
import { actions, filters, compareCost, saveRecord } from "./records";
import { adjust, corrections } from "./correction";
import {
  editor,
  ratePanel,
  period,
  dates,
  renewalLabels,
} from "./expense-editor";
import { summary, valued } from "./valuation";
export function expenseDetail(
  port: Port,
  service: Exchange,
  x: Expense,
  trigger: HTMLElement,
  preferences = () => port.data.fx,
) {
  const d = dialog({ id: "expense-detail", title: x.name, trigger });
  const today = port.today(),
    previous = previousBill(x, today),
    next = nextDue(x, today),
    track = outstanding(x);
  const current = effective(x, today);
  const amount = () =>
    effective(x, today).amountMinor === null
      ? t("unknown")
      : valued(
          current.currency,
          { n: BigInt(current.amountMinor!), d: 1n },
          preferences(),
          service,
          today,
        );
  const totals = list();
  function update() {
    totals.replaceChildren(
      infoRow(amount(), t(x.type) + " · " + period(current)),
      ratePanel(current, preferences(), service, today, x),
    );
  }
  update();
  window.addEventListener("lc-fx", update, { signal: d.signal });
  d.body.append(
    totals,
    infoRow(
      category(port.data.categories.find((c) => c.id === x.categoryId)!),
      t(renewalLabels(x.type)[x.renewal]),
      badge(status(x, today, track ?? undefined, next)),
    ),
  );
  function line(bill: Occurrence, label: string) {
    const change = button(formatDate(bill.due), () =>
      adjust(port, x, bill, change, d.done),
    );
    const row = infoRow(label, change);
    if (!track && x.renewal === "manual")
      row.append(
        button(t("outstanding"), () =>
          saveRecord(port, d, error, { ...x, outstandingIndex: bill.index }),
        ),
      );
    d.body.append(row);
  }
  if (previous) line(previous, t("previous") + " · " + t("unverified"));
  if (next) line(next, t("nextDue"));
  if (x.renewal === "manual") {
    d.body.append(el("small", "", t("outstandingHelp")));
    if (track)
      d.body.append(
        button(t("stopTracking") + " · " + formatDate(track.due), () => {
          const copy = { ...x };
          delete copy.outstandingIndex;
          saveRecord(port, d, error, copy);
        }),
      );
  }
  for (const k of dates)
    if (x[k]) d.body.append(infoRow(t(k), formatDate(x[k]!)));
  if (x.depositMinor !== null)
    d.body.append(
      infoRow(t("deposit"), moneyDisplay(BigInt(x.depositMinor), x.currency)),
    );
  if (x.url) {
    const a = el("a", "", t("manageLink"));
    a.href = x.url;
    a.target = "_blank";
    a.rel = "noreferrer noopener";
    d.body.append(a);
  }
  if (x.notes) d.body.append(el("p", "", x.notes));
  const history = corrections(x);
  if (history.childElementCount) {
    const set = new Set([
      ...x.overrides.map((o) => Number(o.id.split(":")[1])),
      ...x.revisions.map((r) => r.index),
    ]);
    if (x.billingDateOffsetDays) set.add(0);
    const details = el(
      "details",
      "",
      el("summary", "control-label", t("corrections")),
      history,
    );
    for (const i of set) {
      const o = occurrence(x, i)!;
      const edit = button(t("adjust") + " · " + formatDate(o.due), () =>
        adjust(port, x, o, edit, d.done),
      );
      details.append(edit);
    }
    d.body.append(details);
  }
  if (x.freeFrom || x.changes?.some((c) => c.offer))
    d.body.append(phasePanel(x, today, period));
  ledger(port, service, d, x);
  const error = actions(port, d, x, (b) =>
    editor(port, service, preferences, b, x, d.done),
  );
}
export function recurring(
  port: Port,
  service: Exchange,
  signal: AbortSignal,
  preferences: () => Preferences,
) {
  const today = port.today(),
    records = port.data.expenses,
    view = el("section", "stack");
  const add = button(
    t("add"),
    () => editor(port, service, preferences, add),
    "primary",
    "add",
  );
  add.dataset.testid = "add";
  if (!records.length) {
    view.append(
      card(
        "section",
        state("empty", [
          el("h2", "", t("empty")),
          el("p", "", t("startHere")),
          add,
        ]),
      ),
    );
    return view;
  }
  const display = list(),
    cards = list();
  const lookup = new Map(
    records.map((x) => {
      const bill = payable(x, today),
        state = status(x, today, outstanding(x) ?? undefined, bill);
      return [x, { bill, state }] as const;
    }),
  );
  function displayed(x: Expense) {
    const o = lookup.get(x)?.bill;
    return o ? { ...x, ...terms(x, o.index) } : effective(x, today);
  }
  const amounts = new Map<Expense, HTMLElement>();
  const totals = monthlyTotals(records, today);
  const unknown = records.filter(
    (x) =>
      !x.archived &&
      effective(x, today).amountMinor === null &&
      x.unit !== "once" &&
      (!x.serviceEnd || x.serviceEnd >= today) &&
      (!x.billingEnd || x.billingEnd >= today),
  ).length;
  function update() {
    const fx = preferences(),
      open = display.querySelector("details")?.open;
    display.replaceChildren(
      ...(totals.size ? [summary(totals, fx, service, today)] : []),
    );
    if (unknown)
      display.append(el("small", "warning", t("unknownSum") + " · " + unknown));
    if (open && display.querySelector("details"))
      display.querySelector("details")!.open = true;
    for (const [x, node] of amounts) {
      const p = displayed(x);
      node.replaceChildren(
        p.amountMinor === null
          ? t("unknown")
          : valued(
              p.currency,
              { n: BigInt(p.amountMinor), d: 1n },
              fx,
              service,
              today,
            ),
      );
    }
  }
  function show(rows: Expense[], pick: false | ((x: Expense) => HTMLElement)) {
    amounts.clear();
    cards.replaceChildren();
    if (!rows.length) cards.append(state("empty", t("noOptions")));
    for (const x of rows) {
      if (pick) {
        cards.append(
          card(
            "article",
            pick(x),
            infoRow(
              category(
                port.data.categories.find((c) => c.id === x.categoryId)!,
              ),
              t(x.archived ? "archived" : "unarchived"),
            ),
          ),
        );
        continue;
      }
      const { bill, state: kind } = lookup.get(x)!;
      const edit = iconButton("edit", t("edit") + " · " + x.name, () =>
        editor(port, service, preferences, edit, x),
      );
      edit.dataset.testid = "edit";
      const detail = button(t("details"), () =>
        expenseDetail(port, service, x, detail, preferences),
      );
      const amount = el("div", "field");
      amounts.set(x, amount);
      const row = card(
        "article",
        infoRow(el("h3", "grow", x.name), badge(kind), edit),
        infoRow(
          amount,
          el("small", "", t(x.type) + " · " + period(displayed(x))),
        ),
      );
      if (bill) {
        const due = button(
          t(kind === "overdue" ? "overdue" : "nextDue") +
            " · " +
            formatDate(bill.due),
          () => adjust(port, x, bill, due),
        );
        due.dataset.testid = "due";
        row.append(
          infoRow(due, el("small", "", countdown(diff(today, bill.due)))),
        );
      } else row.append(el("small", "", t("noDue")));
      for (const k of ["serviceEnd", "contractEnd"] as const)
        if (x[k]) row.append(infoRow(t(k), formatDate(x[k]!)));
      row.append(
        infoRow(
          el(
            "small",
            "",
            category(port.data.categories.find((c) => c.id === x.categoryId)!),
          ),
          detail,
        ),
      );
      cards.append(row);
    }
    update();
  }
  const tools = filters(
    port,
    records,
    "expenses",
    [
      "unarchived",
      "all",
      "active",
      "trial",
      "due",
      "upcoming",
      "overdue",
      "ending",
      "expired",
      "archived",
    ],
    ["nextDue", "expiry", "name", "price"],
    (x, v) =>
      v === "all" ||
      (v === "unarchived"
        ? !x.archived
        : v === "trial"
          ? !x.archived &&
            (x.freeFrom ? lookup.get(x)!.state === v : x.status === v)
          : lookup.get(x)!.state === v),
    (a, b, s) => {
      if (s === "price")
        return compareCost(displayed(a), displayed(b), (x) =>
          "amountMinor" in x && x.amountMinor !== null
            ? { n: BigInt(x.amountMinor), d: 1n }
            : null,
        );
      const key = (x: Expense) =>
        (s === "expiry" ? expiry(x) : lookup.get(x)!.bill?.due) ?? "~";
      return key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0;
    },
    show,
    ["all", ...expenseTypes],
  );
  view.append(
    display,
    infoRow(el("h3", "", t("scheduleList")), add),
    tools.container,
    cards,
    tools.more,
    el("small", "", t("estimate")),
  );
  window.addEventListener("lc-fx", update, { signal });
  return view;
}
