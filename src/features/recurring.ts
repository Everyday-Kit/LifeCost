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
import { badge, countdown, metric, moneyDisplay } from "../ui/display";
import {
  button,
  el,
  field,
  iconButton,
  radios,
  textInput,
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
export function recurring(port: Port) {
  const today = port.today(),
    list = port.data.expenses.filter((x) => !x.archived);
  const records = list.filter(supported),
    view = el("section", "stack");
  const add = button(t("add"), () => editor(port, add), "primary", "add");
  add.dataset.testid = "add";
  const summary = el("div", "stack");
  for (const [currency, value] of monthlyTotals(records, today))
    summary.append(metric("monthlyRate", round(value), currency));
  if (records.length) {
    view.append(
      summary,
      el("div", "split", el("h3", "", t("scheduleList")), add),
    );
  } else
    view.append(
      el(
        "section",
        "card state",
        el("h2", "", t("empty")),
        el("p", "", t("startHere")),
        add,
      ),
    );
  if (records.length !== list.length)
    view.append(el("small", "", t("readOnly")));
  for (const x of records) {
    const due = nextDue(x, today),
      edit = iconButton("edit", t("edit") + " · " + x.name, () =>
        editor(port, edit, x),
      );
    edit.dataset.testid = "edit";
    const row = el(
      "article",
      "card stack",
      el(
        "div",
        "split",
        el("h3", "grow", x.name),
        badge(status(x, today, undefined, due)),
        edit,
      ),
      el(
        "div",
        "split",
        moneyDisplay(BigInt(x.amountMinor!), x.currency),
        el("small", "", t(x.count === 1 ? "monthly" : "quarterly")),
      ),
      el(
        "div",
        "split",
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
  return view;
}
function editor(port: Port, trigger: HTMLElement, existing?: Expense) {
  const x =
    existing ??
    draft(crypto.randomUUID(), port.today(), new Date().toISOString());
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
  const panel = el("div", "panel field"),
    error = el("div"),
    form = el("form", "stack");
  error.setAttribute("role", "alert");
  error.tabIndex = -1;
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
        el(
          "div",
          "split",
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
        el(
          "div",
          "split",
          el("span", "", t(label)),
          moneyDisplay(round(v), value.currency, "numeric"),
        ),
      );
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
  document.addEventListener("visibilitychange", preview, { signal: d.signal });
  form.onsubmit = (e) => {
    e.preventDefault();
    void save();
  };
  const submit = button(t("save"), () => {}, "primary");
  submit.type = "submit";
  submit.setAttribute("form", form.id);
  d.body.append(form);
  d.right.append(d.cancel, submit);
  preview();
}
