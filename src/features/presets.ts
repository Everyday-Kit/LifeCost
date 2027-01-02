import type { Port } from "../data/port";
import type { Preset, Item, Expense } from "../domain/model";
import { template, usable, replacePreset } from "../domain/presets";
import { expenseTypes } from "../domain/expense-types";
import { t, formatMoney } from "../i18n";
import { button, el, field, numberInput, textInput } from "../ui/elements";
import { dialog, confirmDialog } from "../ui/dialog";
import { infoRow, notice, list } from "../ui/display";
import { pureSelect } from "../ui/select";
import { moneyInput } from "../ui/money";
import { categoryOptions, category } from "./categories";
import { raw, choice } from "./records";
import { paged } from "./paged";
import { modeField } from "./usage";
import type { Currency } from "../domain/money";
function description(port: Port, p: Preset) {
  const c = port.data.categories.find((c) => c.id === p.categoryId);
  return [
    p.name,
    c ? category(c) : "—",
    p.amountMinor === null
      ? p.currency + " · " + t("unknown")
      : formatMoney(BigInt(p.amountMinor), p.currency),
    p.family === "expenses"
      ? t(p.type) +
        " · " +
        p.count +
        " " +
        t(p.unit === "month" ? "months" : p.unit === "year" ? "years" : p.unit)
      : t(p.mode) +
        (p.warrantyYears
          ? " · " + t("warrantyHint") + " " + p.warrantyYears
          : ""),
  ].join(" · ");
}
export function choosePreset<F extends Preset["family"]>(
  port: Port,
  family: F,
  apply: (p: Extract<Preset, { family: F }>) => void,
) {
  const rows = port.data.presets?.filter((p) => p.family === family) ?? [];
  const open = button(t("choosePreset"), () => {
    const d = dialog({
      id: "choose-preset",
      title: t("choosePreset"),
      trigger: open,
    });
    d.body.append(
      el("small", "", t("presetHelp")),
      paged(rows, (p) => {
        const pick = button(p.label, () => {
          confirmDialog(
            t("choosePreset"),
            description(port, p) + "\n" + t("applyHelp"),
            () => {
              d.done();
              apply(p as Extract<Preset, { family: F }>);
            },
            t("confirm"),
            pick,
          );
        });
        pick.disabled = !usable(port.data, p);
        const row = list(pick, el("small", "", description(port, p)));
        if (pick.disabled)
          row.append(el("small", "warning", t("invalidPreset")));
        return row;
      }),
    );
    d.right.append(d.cancel);
  });
  open.hidden = !rows.length;
  return open;
}
function manage(
  port: Port,
  trigger: HTMLElement,
  p: Preset,
  close?: () => void,
) {
  let dirty = false;
  const d = dialog({
    id: "preset",
    title: t("presets"),
    trigger,
    dirty: () => dirty,
  });
  d.body.oninput = () => {
    dirty = true;
  };
  const name = textInput(p.name),
    label = textInput(p.label),
    error = notice("alert");
  name.maxLength = label.maxLength = 120;
  const category = pureSelect(
    categoryOptions(port.data, p.family),
    p.categoryId,
  ).control;
  const price = moneyInput(
    p.currency,
    raw(p.amountMinor, p.currency),
    0n,
    port.data.fx.enabled,
    t("amount"),
    true,
  );
  d.body.append(
    el("small", "", t("presetHelp")),
    field(t("presetLabel"), label).root,
    field(t("name"), name).root,
    field(t("category"), category).root,
    price.root,
  );
  const base = () => ({
    name: name.value.trim(),
    label: label.value.trim(),
    categoryId: category.value,
    currency: price.choice.value as Currency,
    amountMinor: price.value()?.minor.toString() ?? null,
  });
  let read: () => Preset | null;
  if (p.family === "expenses") {
    const type = choice("type", expenseTypes, p.type),
      unit = choice(
        "unit",
        ["day", "week", "month", "year", "once"] as const,
        p.unit,
        { month: "months", year: "years" },
      ),
      count = numberInput(t("count"), "integer", 1, 10000),
      renewal = choice(
        "renewal",
        ["automatic", "manual", "none"] as const,
        p.renewal,
        { automatic: "autoRenew", manual: "manualRenew" },
      ),
      lead = numberInput(
        t("reminderDays"),
        "integer",
        0,
        Number.MAX_SAFE_INTEGER,
      );
    lead.control.value = String(p.reminderDays);
    count.control.value = String(p.count);
    function sync() {
      count.root.hidden = renewal.root.hidden = unit.value() === "once";
    }
    unit.control.oninput = sync;
    sync();
    d.body.append(type.root, count.root, unit.root, renewal.root, lead.root);
    read = () => {
      const once = unit.value() === "once";
      return (!once && !count.check()) || !lead.check()
        ? null
        : {
            ...p,
            ...base(),
            type: type.value(),
            count: once ? 1 : Number(count.control.value),
            unit: unit.value(),
            renewal: once ? "none" : renewal.value(),
            reminderDays: Number(lead.control.value),
          };
    };
  } else {
    const mode = modeField(p);
    const years = pureSelect(
      [0, 1, 2, 3, 5].map((n) => ({
        value: String(n),
        label: n ? String(n) : "—",
      })),
      String(p.warrantyYears ?? 0),
    ).control;
    d.body.append(
      mode.root,
      field(t("warrantyHint"), years, t("hintOnly")).root,
    );
    read = () => {
      const next = { ...p, ...base(), mode: mode.value() };
      if (years.value === "0") delete next.warrantyYears;
      else next.warrantyYears = Number(years.value);
      return next;
    };
  }
  if (!usable(port.data, p)) error.textContent = t("invalidPreset");
  d.body.append(error);
  async function commit(next: Preset, remove = false) {
    if (d.node.getAttribute("aria-busy") === "true") return;
    d.pending(true);
    try {
      await port.commit(replacePreset(port.data, next, remove));
      d.done();
      close?.();
    } catch (e) {
      d.pending(false);
      error.textContent = t(
        e instanceof Error && e.message === "conflict" ? "stale" : "error",
      );
      error.focus();
    }
  }
  if (port.data.presets?.some((v) => v.id === p.id)) {
    const del = button(
      t("remove"),
      () =>
        confirmDialog(
          t("remove"),
          p.label,
          () => void commit(p, true),
          t("remove"),
          del,
        ),
      "danger",
    );
    d.body.append(del);
  }
  d.right.append(
    d.cancel,
    button(
      t("save"),
      () => {
        const next = read();
        if (
          !next ||
          !next.label ||
          !next.name ||
          (price.amount.value && !price.value(true))
        )
          error.textContent = t("invalid");
        else if (!usable(port.data, next))
          error.textContent = t("invalidPreset");
        else {
          void commit(next);
          return;
        }
        error.focus();
      },
      "primary",
    ),
  );
}
export function fromRecord(port: Port, x: Item | Expense, close: () => void) {
  const save = button(t("savePreset"), () =>
    manage(port, save, template(x, crypto.randomUUID()), close),
  );
  save.disabled = (port.data.presets?.length ?? 0) >= 200;
  return save;
}
export function presetManager(current: () => Port) {
  const open = button(t("presets"), () => {
    const d = dialog({ id: "presets", title: t("presets"), trigger: open });
    function draw() {
      const port = current(),
        rows = port.data.presets ?? [];
      d.body.replaceChildren(
        el("small", "", t("presetHelp")),
        paged(rows, (p) => {
          const edit = button(t("editPreset"), () => manage(port, edit, p));
          const duplicate = button(t("duplicate"), () =>
            manage(port, duplicate, { ...p, id: crypto.randomUUID() }),
          );
          duplicate.disabled = rows.length >= 200;
          return list(
            infoRow(
              el("strong", "", p.label),
              t(p.family === "items" ? "items" : "recurring"),
            ),
            el("small", "", description(port, p)),
            infoRow(edit, duplicate),
          );
        }),
      );
    }
    draw();
    window.addEventListener("lc-data", draw, { signal: d.signal });
    d.right.append(button(t("close"), d.done));
  });
  return open;
}
