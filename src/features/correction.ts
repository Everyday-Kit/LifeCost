import type { Port } from "../data/port";
import type { Expense, Rule } from "../domain/model";
import {
  active,
  correct,
  type Occurrence,
  occurrence,
} from "../domain/schedule";
import { diff, move, first, last } from "../domain/dates";
import { choice, saveRecord } from "./records";
import { t, formatDate } from "../i18n";
import { dialog, confirmDialog } from "../ui/dialog";
import { button, el, toggle } from "../ui/elements";
import { panel, infoRow, notice } from "../ui/display";
import { dateInput } from "../ui/date";

export const rules = ["anchor", "last", "quarter"] as const;
const signed = (v: number) => (v > 0 ? "+" + v : String(v));
export function billRow(o: Occurrence) {
  return infoRow(
    el("span", "", formatDate(o.nominal)),
    el(
      "strong",
      "",
      formatDate(o.due) + " (" + signed(diff(o.nominal, o.due)) + ")",
    ),
  );
}
export function corrections(x: Expense) {
  const box = el("div", "field");
  if (x.billingDateOffsetDays)
    box.append(
      el("small", "", t("offsetDays") + " " + signed(x.billingDateOffsetDays)),
    );
  for (const r of x.revisions)
    box.append(
      el(
        "small",
        "",
        "#" +
          (r.index + 1) +
          " · " +
          formatDate(r.anchor) +
          " · " +
          t(r.rule) +
          " · " +
          t("offsetDays") +
          " " +
          signed(r.offset),
      ),
    );
  for (const o of x.overrides)
    box.append(billRow(occurrence(x, Number(o.id.split(":")[1]))!));
  return box;
}
export function adjust(
  port: Port,
  x: Expense,
  bill: Occurrence,
  trigger: HTMLElement,
  onSave?: () => void,
) {
  const { index, nominal, due } = bill,
    r = active(x, index),
    override = x.overrides.some((o) => o.id === bill.id);
  const scope = choice(
    "scope",
    ["single", "future", "offset"] as const,
    "single",
  );
  const day = dateInput({
    today: port.today,
    label: t("effective"),
    value: due,
  });
  const rule = choice<Rule>("rule", rules, r.rule);
  const keep = toggle(t("keep") + " (" + signed(r.offset) + ")"),
    check = keep.querySelector("input")!;
  const before = button("−1", () => day.set(move(day.value()!, -1))),
    after = button("+1", () => day.set(move(day.value()!, 1)));
  const preview = panel(),
    error = notice("alert"),
    container = el("div", "stack");
  preview.setAttribute("aria-live", "polite");
  let reset: "single" | "offset" | undefined;
  const d = dialog({
    id: "adjust",
    title: t("adjust"),
    trigger,
    dirty: () =>
      !!reset ||
      day.value() !== due ||
      scope.value() !== "single" ||
      check.checked ||
      rule.value() !== r.rule,
    onClose: (reason) => {
      if (reason === "save") onSave?.();
    },
  });
  function calculate() {
    const v = day.value()!,
      s = scope.value();
    if (s === "single")
      return correct(x, index, {
        scope: s,
        date: reset === "single" ? null : v,
      });
    if (override && !reset) throw Error("override");
    if (s === "offset")
      return correct(x, index, {
        scope: s,
        days: reset === "offset" ? 0 : diff(nominal, v),
      });
    // Retaining a signed offset requires inverting it once to derive the
    // nominal anchor. The user selects an effective date, never a second offset.
    return correct(x, index, {
      scope: s,
      anchor: check.checked ? move(v, -r.offset) : v,
      keepOffset: check.checked,
      rule: rule.value(),
      confirmRule: true,
    });
  }
  const save = button(
    t("save"),
    () => {
      const submit = () => {
        try {
          saveRecord(port, d, error, calculate().expense);
        } catch {
          error.textContent = t("conflictDates");
        }
      };
      if (scope.value() === "future" && rule.value() !== r.rule)
        confirmDialog(
          t("adjust"),
          t("confirmRule"),
          submit,
          t("confirm"),
          save,
        );
      else submit();
    },
    "primary",
  );
  function update() {
    before.disabled = day.value() === first;
    after.disabled = day.value() === last;
    rule.root.hidden = scope.value() !== "future";
    keep.hidden = rule.root.hidden || !r.offset;
    preview.replaceChildren();
    error.textContent = "";
    try {
      const result = calculate(),
        next = active(result.expense, index);
      preview.append(
        el(
          "strong",
          "",
          t(next.rule) +
            " · " +
            formatDate(next.anchor) +
            " · " +
            t("offsetDays") +
            " " +
            signed(result.offset),
        ),
        el("small", "", t("nominal") + " → " + t("effective")),
        ...result.preview.map(billRow),
      );
      if (result.overrides.length)
        preview.append(
          el(
            "small",
            "",
            t("single") +
              " · " +
              result.overrides.map((o) => formatDate(o.date)).join(", "),
          ),
        );
      save.disabled = false;
    } catch (e) {
      save.disabled = true;
      error.textContent = t(
        e instanceof Error && ["quarter", "last"].includes(e.message)
          ? "badSchedule"
          : "conflictDates",
      );
    }
  }
  function restore(key: "single" | "offset") {
    scope.set(key);
    reset = key;
    try {
      const selected = calculate().preview[0].due;
      day.set(selected);
      reset = key;
      update();
    } catch {
      update();
    }
  }
  container.oninput = () => {
    reset = undefined;
    update();
  };
  container.append(
    billRow(bill),
    scope.root,
    day.root,
    infoRow(before, after),
    rule.root,
    keep,
    el("small", "", t("offsetHelp")),
    preview,
    error,
  );
  if (override)
    container.append(button(t("resetSingle"), () => restore("single")));
  if (r.offset)
    container.append(button(t("resetOffset"), () => restore("offset")));
  d.body.append(container);
  d.right.append(d.cancel, save);
  update();
}
