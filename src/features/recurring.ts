import { summary, valuation } from "./valuation";
import type { Exchange } from "../data/fx-cache";
import { formatMoney } from "../i18n";
import type { Preferences } from "../domain/fx";
import { draft, type Expense, type Category } from "../domain/model";
import { diff } from "../domain/dates";
import { decimal, round } from "../domain/money";
import { monthlyTotals, rates } from "../domain/cost";
import { nextDue, status } from "../domain/schedule";
import { formatDate, t } from "../i18n";
import { dialog } from "../ui/dialog";
import { pureSelect } from "../ui/select";
import { dateInput } from "../ui/date";
import { moneyInput } from "../ui/money";
import {
  card,
  panel as createPanel,
  list as createList,
  infoRow,
  notice,
  badge,
  countdown,
  moneyDisplay,
} from "../ui/display";
import {
  button,
  el,
  field,
  iconButton,
  radios,
  textInput,
  submitButton,
  state,
} from "../ui/elements";
import type { Port } from "../data/port";
function category(c: Category) {
  return c.name === c.id &&
    (c.id === "home" || c.id === "digital" || c.id === "other")
    ? t(c.id)
    : c.name;
}
// A partial editor must never flatten a schedule from a more capable client.
function supported(x: Expense) {
  return (
    x.unit === "month" &&
    [1, 3].includes(x.count) &&
    x.rule === "anchor" &&
    !x.revisions.length &&
    !x.overrides.length &&
    !x.billingDateOffsetDays &&
    x.amountMinor !== null &&
    x.status === "active" &&
    x.renewal === "automatic" &&
    !x.billingEnd &&
    !x.serviceEnd &&
    !x.contractEnd &&
    !x.depositMinor
  );
}
export function recurring(
  port: Port,
  service: Exchange,
  signal: AbortSignal,
  preferences: () => Preferences,
) {
  const today = port.today(),
    list = port.data.expenses.filter((x) => !x.archived);
  const records = list.filter(supported),
    view = el("section", "stack");
  const add = button(
    t("add"),
    () => editor(port, service, preferences, add),
    "primary",
    "add",
  );
  add.dataset.testid = "add";
  const totals = monthlyTotals(records, today),
    display = createList(),
    rows = new Map<Expense, HTMLElement>();
  function update() {
    if (!records.length) return;
    const fx = preferences();
    const expanded = display.querySelector("details")?.open;
    display.replaceChildren(summary(totals, fx, service, today));
    const details = display.querySelector("details");
    if (details && expanded) details.open = true;
    const evaluate = valuation(fx, service, today);
    for (const [x, row] of rows) {
      const original = moneyDisplay(BigInt(x.amountMinor!), x.currency);
      row.replaceChildren(original);
      if (fx.mode === "original" || x.currency === fx.base) continue;
      const result = evaluate(x.currency, { n: BigInt(x.amountMinor!), d: 1n });
      if (!result) {
        row.append(el("small", "warning", t("noRate")));
        continue;
      }
      const estimate = "≈ " + formatMoney(round(result.value), fx.base);
      if (fx.mode === "mixed") row.append(el("small", "", estimate));
      else
        row.replaceChildren(
          el("strong", "amount", estimate),
          el("small", "", original.textContent!),
        );
    }
  }
  window.addEventListener("lc-fx", update, { signal });
  if (records.length) {
    view.append(display, infoRow(el("h3", "", t("scheduleList")), add));
  } else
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
  if (records.length !== list.length)
    view.append(el("small", "", t("readOnly")));
  for (const x of records) {
    const due = nextDue(x, today),
      edit = iconButton("edit", t("edit") + " · " + x.name, () =>
        editor(port, service, preferences, edit, x),
      );
    edit.dataset.testid = "edit";
    const amounts = el("div", "field");
    rows.set(x, amounts);
    const row = card(
      "article",
      infoRow(
        el("h3", "grow", x.name),
        badge(status(x, today, undefined, due)),
        edit,
      ),
      infoRow(
        amounts,
        el("small", "", t(x.count === 1 ? "monthly" : "quarterly")),
      ),
      infoRow(
        el(
          "span",
          "",
          due ? t("nextDue") + " · " + formatDate(due.due) : t("noDue"),
        ),
        el(
          "small",
          "",
          due && due.due !== today ? countdown(diff(today, due.due)) : "",
        ),
      ),
    );
    view.append(row);
  }
  if (records.length) view.append(el("small", "", t("estimate")));
  update();
  return view;
}
function editor(
  port: Port,
  service: Exchange,
  preferences: () => Preferences,
  trigger: HTMLElement,
  existing?: Expense,
) {
  const x =
    existing ??
    draft(crypto.randomUUID(), port.today(), new Date().toISOString());
  if (!existing) x.currency = port.data.fx.entry;
  const name = textInput(x.name),
    nameField = field(t("name"), name);
  name.maxLength = 120;
  name.required = true;
  name.dataset.testid = "name";
  const { control: categories } = pureSelect(
    port.data.categories.map((c) => ({ value: c.id, label: category(c) })),
    x.categoryId,
  );
  const money = moneyInput(
    x.currency,
    x.amountMinor === null ? "" : decimal(BigInt(x.amountMinor), x.currency),
    0n,
    port.data.fx.enabled,
  );
  money.amount.required = true;
  const day = dateInput({ today: port.today, value: x.anchor });
  let count = x.count,
    saving = false;
  const cycle = radios(
    t("interval"),
    { "1": t("monthly"), "3": t("quarterly") },
    String(count),
    (v) => {
      count = Number(v);
      preview();
    },
  );
  const signature = () =>
    JSON.stringify([
      name.value,
      categories.value,
      money.choice.value,
      money.amount.value,
      day.control.value,
      count,
    ]);
  const initial = signature();
  const d = dialog({
    id: "expense",
    title: t(existing ? "edit" : "add"),
    trigger,
    dirty: () => signature() !== initial,
  });
  const panel = createPanel(),
    error = notice("alert"),
    form = el("form", "stack");
  panel.setAttribute("aria-live", "polite");
  panel.dataset.testid = "preview";
  function record(report = false): Expense | null {
    const price = money.value(report),
      valid = day.check(report);
    if (!valid || !price) return null;
    return {
      ...x,
      name: name.value.trim(),
      categoryId: categories.value,
      currency: price.currency,
      amountMinor: price.minor.toString(),
      anchor: day.control.value,
      count,
    };
  }
  function preview() {
    const value = record();
    panel.replaceChildren();
    const anchor = day.control.value;
    panel.hidden = !day.check();
    if (!panel.hidden) {
      const next = nextDue({ ...x, count, anchor }, port.today());
      panel.append(
        infoRow(
          el("strong", "", t("nextDue")),
          el("strong", "", next ? formatDate(next.due) : t("noDue")),
        ),
      );
    }
    if (!value) return;
    const r = rates(value)!;
    for (const [label, v] of [
      ["monthlyRate", r.monthly],
      ["yearlyRate", r.yearly],
      ["dailyRate", r.daily],
    ] as const)
      panel.append(
        infoRow(
          el("span", "", t(label)),
          moneyDisplay(round(v), value.currency, "numeric"),
        ),
      );
    const fx = preferences();
    if (fx.mode !== "original" && fx.base !== value.currency) {
      const estimate = valuation(
        fx,
        service,
        port.today(),
      )(value.currency, r.monthly);
      panel.append(
        el(
          "small",
          "",
          estimate
            ? t("monthlyRate") +
                " ≈ " +
                formatMoney(round(estimate.value), fx.base) +
                " · " +
                (estimate.kind === "manual" ? t("manual") : "Frankfurter v2") +
                " · " +
                estimate.evidence.map((q) => q.date).join(" / ")
            : t("noRate"),
        ),
      );
      const level = Math.max(
        0,
        ...(estimate?.evidence.map((e) => e.level) ?? []),
      );
      if (level)
        panel.append(
          el(
            "strong",
            level === 2 ? "danger-text" : "warning",
            t(level === 2 ? "veryOldFX" : "oldFX"),
          ),
        );
    }
    panel.append(el("small", "", t("estimate")));
  }
  async function save() {
    if (saving) return;
    nameField.report(name.value.trim() ? "" : t("invalid"));
    const value = record(true);
    if (!value || !value.name) {
      form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
      return;
    }
    saving = true;
    d.pending(true);
    value.updated = new Date().toISOString();
    const data = port.data;
    try {
      await port.commit({
        ...data,
        expenses: existing
          ? data.expenses.map((e) => (e.id === x.id ? value : e))
          : [...data.expenses, value],
      });
      d.done();
    } catch (e) {
      saving = false;
      d.pending(false);
      error.textContent = t(
        e instanceof Error && e.message === "conflict" ? "stale" : "error",
      );
      error.focus();
    }
  }
  form.noValidate = true;
  form.id = "expense-form";
  form.append(
    nameField.root,
    field(t("category"), categories).root,
    money.root,
    cycle,
    day.root,
    panel,
    error,
  );
  for (const control of [day.control, money.amount])
    control.addEventListener("input", preview);
  for (const event of ["lc-fx", "lc-data"])
    window.addEventListener(event, preview, { signal: d.signal });
  document.addEventListener("visibilitychange", preview, { signal: d.signal });
  form.onsubmit = (e) => {
    e.preventDefault();
    void save();
  };
  const submit = submitButton(form, t("save"));
  d.body.append(form);
  d.right.append(d.cancel, submit);
  preview();
}
