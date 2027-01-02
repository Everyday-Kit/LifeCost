import {
  currentLine,
  evidenceFields,
  evidenceLine,
  historicalLine,
} from "./evidence";
import type { Port } from "../data/port";
import type { Exchange } from "../data/fx-cache";
import type { Expense, Price, Payment } from "../domain/model";
import {
  forecast,
  occurrence,
  terms,
  yearEnd,
  revise,
  resolveBill,
  undo,
  type Occurrence,
} from "../domain/schedule";
import { diff, move, first } from "../domain/dates";
import { sum } from "../domain/money";
import { t, formatDate, formatMoney } from "../i18n";
import { button, el, field, numberInput, textArea } from "../ui/elements";
import { confirmDialog } from "../ui/dialog";
import { infoRow, list, panel } from "../ui/display";
import { dateInput } from "../ui/date";
import { moneyInput } from "../ui/money";
import { choice, editorForm, raw, saveRecord, type Modal } from "./records";
import { period, ratePanel } from "./expense-editor";
import { rules } from "./correction";
import { paged } from "./paged";
const price = (p: Price) =>
  p.amountMinor === null
    ? t("unknown")
    : formatMoney(BigInt(p.amountMinor), p.currency);
function projection(x: Expense, today: string) {
  const rows = forecast(x, today, yearEnd(today)).map((o) => terms(x, o.index)),
    totals = sum(
      rows.flatMap((p) =>
        p.amountMinor === null
          ? []
          : [{ currency: p.currency, minor: BigInt(p.amountMinor) }],
      ),
    );
  const unknown = rows.filter((p) => p.amountMinor === null).length;
  return panel(
    "field",
    el("strong", "", t("projection")),
    formatDate(today) + " – " + formatDate(yearEnd(today)),
    ...Array.from(totals, ([c, n]) => formatMoney(n, c)),
    unknown
      ? t("unknownSum") + " · " + unknown
      : rows.length
        ? ""
        : t("nothing"),
  );
}
export function ledger(port: Port, service: Exchange, d: Modal, x: Expense) {
  const today = port.today(),
    payments = x.payments ?? [],
    paid = payments.flatMap((p) => (p.state === "paid" ? [p.actual] : [])),
    fx = port.data.fx;
  function payment(trigger: HTMLElement, o: Occurrence, old?: Payment) {
    const plan = old?.planned ?? terms(x, o.index),
      a = old?.state === "paid" ? old.actual : null;
    const state = choice(
      "status",
      ["paid", "skipped"] as const,
      old?.state ?? "paid",
    );
    const date = dateInput({
      label: t("paidOn"),
      today,
      value: a?.date ?? today,
      max: today,
    });
    const amount = moneyInput(
      a?.currency ?? plan.currency,
      a ? raw(a.minor, a.currency) : "",
      0n,
      fx.enabled,
      t("cash"),
    );
    const notes = textArea(old?.notes ?? "");
    notes.maxLength = 4000;
    const evidence = evidenceFields(port, service, a);
    const fields = list(date.root, amount.root, evidence.root);
    const { form, finish } = editorForm(
      port,
      "payment",
      old ? "correctCash" : "recordCash",
      trigger,
      () => {
        const decision = { notes: notes.value };
        if (state.value() === "skipped")
          return resolveBill(
            x,
            o.index,
            { state: "skipped", ...decision },
            port.today(),
            new Date().toISOString(),
            !!old,
          );
        const v = amount.value(true);
        if (!date.check(true) || !v || date.value()! > port.today())
          return null;
        const actual = {
          date: date.value()!,
          minor: v.minor.toString(),
          currency: v.currency,
        };
        const proof = evidence.read(actual);
        if (!proof) return null;
        return resolveBill(
          x,
          o.index,
          { state: "paid", actual: { ...actual, ...proof }, ...decision },
          port.today(),
          new Date().toISOString(),
          !!old,
        );
      },
      d.done,
    );
    form.append(
      infoRow(formatDate(o.due), price(plan)),
      state.root,
      fields,
      field(t("notes"), notes).root,
    );
    form.oninput = () => {
      const v = amount.value();
      if (v && date.value())
        evidence.read(
          {
            date: date.value()!,
            currency: v.currency,
            minor: v.minor.toString(),
          },
          false,
        );
      fields.hidden = state.value() === "skipped";
    };
    fields.hidden = state.value() === "skipped";
    finish();
  }
  function change(trigger: HTMLElement, o: Occurrence) {
    const p = terms(x, o.index),
      amount = moneyInput(
        p.currency,
        raw(p.amountMinor, p.currency),
        0n,
        fx.enabled,
      );
    const count = numberInput(t("count"), "integer", 1, 10000);
    count.control.value = String(p.count);
    const anchor = dateInput({
      label: t("startsOn"),
      today,
      value: o.due,
      min: today,
    });
    const unit = choice(
      "unit",
      ["day", "week", "month", "year"] as const,
      p.unit === "once" ? "month" : p.unit,
    );
    const rule = choice("rule", rules, "anchor"),
      preview = list();
    const { form, finish } = editorForm(
      port,
      "terms",
      "revise",
      trigger,
      read,
      d.done,
    );
    function read(report: boolean) {
      preview.replaceChildren();
      const v = amount.value(report);
      if (!v || !anchor.check(report) || !count.check()) return null;
      try {
        const c = {
          index: o.index,
          currency: v.currency,
          amountMinor: v.minor.toString(),
          anchor: anchor.value()!,
          unit: unit.value(),
          count: Number(count.control.value),
          rule: rule.value(),
        };
        const next = revise(x, c, port.today());
        for (let i = 0; i < 4; i++) {
          const n = occurrence(next, o.index + i);
          if (n && (!x.billingEnd || n.due <= x.billingEnd))
            preview.append(infoRow(formatDate(n.due), price(c)));
        }
        preview.append(
          ratePanel(
            { ...next, ...terms(next, o.index) },
            fx,
            service,
            today,
            next,
          ),
          projection(next, today),
        );
        return next;
      } catch {
        preview.append(el("small", "warning", t("historyLock")));
        return null;
      }
    }
    form.append(
      infoRow(formatDate(o.due), price(p)),
      el("small", "", t("resetFuture")),
      anchor.root,
      amount.root,
      count.root,
      unit.root,
      rule.root,
      preview,
    );
    form.oninput = () => read(false);
    read(false);
    finish();
  }
  const box = list(),
    start = dateInput({
      label: t("fromDay"),
      today,
      value: move(today, -Math.min(31, diff(first, today))),
    }),
    end = dateInput({ label: t("toDay"), today, value: yearEnd(today) });
  const range = list(start.root, end.root, box),
    error = el("div", "warning");
  const history = list();
  const when = (p: Payment) => (p.state === "paid" ? p.actual.date : p.due);
  function draw() {
    const a = start.value()!,
      b = end.value()!;
    history.replaceChildren();
    if (a > b || diff(a, b) > 3660) {
      box.replaceChildren(t("rangeHelp"));
      return;
    }
    const bills = forecast(x, a, b);
    box.replaceChildren(
      bills.length
        ? paged(bills, (o) => {
            const action = button(t("recordCash"), () => payment(action, o));
            const line = panel(
              "field",
              infoRow(formatDate(o.due), price(terms(x, o.index))),
              infoRow(
                t(
                  o.due < today
                    ? x.outstandingIndex === o.index
                      ? "overdue"
                      : "unconfirmed"
                    : o.due === today
                      ? "due"
                      : "upcoming",
                ),
                action,
              ),
            );
            if (o.due >= today && x.unit !== "once") {
              const edit = button(t("revise"), () => change(edit, o));
              line.append(edit);
            }
            return line;
          })
        : t("nothing"),
    );
    const rows = payments
      .filter((p) => when(p) >= a && when(p) <= b)
      .sort((p, q) => when(q).localeCompare(when(p)));
    history.append(
      rows.length
        ? paged(rows, (p) => {
            const edit = button(t("correctCash"), () =>
              payment(edit, occurrence(x, p.index)!, p),
            );
            const remove = button(t("undo"), () =>
              confirmDialog(
                t("undo"),
                t("undoHelp"),
                () => saveRecord(port, d, error, undo(x, p.index)),
                t("undo"),
                remove,
              ),
            );
            return panel(
              "field",
              infoRow(t(p.state), formatDate(when(p))),
              infoRow(
                t("planDate") + " · " + formatDate(p.due),
                price(p.planned),
              ),
              p.state === "paid"
                ? formatMoney(BigInt(p.actual.minor), p.actual.currency)
                : "",
              p.state === "paid" ? evidenceLine(p.actual, port, service) : "",
              p.notes,
              infoRow(edit, remove),
            );
          })
        : t("nothing"),
    );
  }
  range.oninput = draw;
  draw();
  d.body.append(
    panel(
      "stack",
      el("strong", "", t("paidTotal")),
      ...(paid.length
        ? Array.from(
            sum(paid.map((a) => ({ ...a, minor: BigInt(a.minor) }))),
            ([c, n]) => formatMoney(n, c),
          )
        : [t("noCash")]),
      historicalLine(
        paid.map((a) => ({ ...a, sign: 1 })),
        port,
        service,
      ),
      currentLine(
        paid.map((a) => ({ ...a, sign: 1 })),
        port,
        service,
      ),
      projection(x, today),
    ),
    el(
      "details",
      "",
      el("summary", "control-label", t("versions")),
      infoRow(formatDate(x.anchor), price(x) + " · " + period(x)),
      ...(x.changes ?? []).map((c) =>
        infoRow(
          formatDate(c.anchor),
          price(c) + " · " + period({ ...x, ...c }),
        ),
      ),
    ),
    el("h3", "", t("ledger")),
    el("small", "", t("rangeHelp")),
    range,
    el("h3", "", t("history")),
    history,
    error,
  );
}
