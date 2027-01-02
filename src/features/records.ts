import { selection } from "./bulk";
import { fromRecord } from "./presets";
import type { Scope } from "../domain/categories";
import type { Port } from "../data/port";
import type { Data, Expense, Item } from "../domain/model";
import { t, type Key } from "../i18n";
import { categoryOptions } from "./categories";
import {
  el,
  button,
  field,
  searchInput,
  textInput,
  textArea,
  submitButton,
} from "../ui/elements";
import { dialog, confirmDialog } from "../ui/dialog";
import { notice, list, infoRow } from "../ui/display";
import { pureSelect } from "../ui/select";
import { decimal, type Currency, type Fraction } from "../domain/money";
type RecordValue = Expense | Item;
export type Modal = ReturnType<typeof dialog>;
export const optional = (label: Key) => t(label) + " · " + t("optional");
export const raw = (v: string | null, c: Currency) =>
  v === null ? "" : decimal(BigInt(v), c);
export function choice<T extends string>(
  label: Key,
  values: readonly T[],
  initial: T,
  names: Partial<Record<T, Key>> = {},
) {
  const options = (text: Partial<Record<T, Key>>) =>
    values.map((value) => ({ value, label: t(text[value] ?? (value as Key)) }));
  const { control, set, replace } = pureSelect(options(names), initial);
  const binding = field(t(label), control);
  control.dataset.testid = label;
  return {
    ...binding,
    control,
    set,
    value: () => control.value as T,
    relabel(title: Key, text: Partial<Record<T, Key>>) {
      binding.caption.textContent = t(title);
      replace(options(text), control.value);
    },
  };
}
export function recordFields(data: Data, x: RecordValue) {
  const name = textInput(x.name),
    notes = textArea(x.notes);
  name.maxLength = 120;
  name.required = true;
  name.dataset.testid = "name";
  notes.maxLength = 4000;
  const categoryBinding = pureSelect(
    categoryOptions(
      data,
      "unit" in x ? "expenses" : "items",
      new Set([x.categoryId]),
    ),
    x.categoryId,
  );
  const category = categoryBinding.control;
  const title = field(t("name"), name);
  return {
    apply(p: import("../domain/model").Preset) {
      name.value = p.name;
      categoryBinding.set(p.categoryId);
      title.report();
      x.icon = p.icon;
    },
    title: title.root,
    category: field(t("category"), category).root,
    categoryControl: category,
    notes: field(optional("notes"), notes).root,
    read(report: boolean) {
      if (report) title.report(name.value.trim() ? "" : t("invalid"));
      return {
        name: name.value.trim(),
        notes: notes.value,
        categoryId: category.value,
      };
    },
  };
}
export function saveRecord(
  port: Port,
  d: Modal,
  error: HTMLElement,
  x: RecordValue,
  remove = false,
) {
  if (d.node.getAttribute("aria-busy") === "true") return;
  const data = port.data;
  function update<T extends RecordValue>(rows: T[], record: T) {
    const exists = rows.some((r) => r.id === record.id);
    if (remove) return rows.filter((r) => r.id !== record.id);
    const next = { ...record, updated: new Date().toISOString() };
    return exists
      ? rows.map((r) => (r.id === record.id ? next : r))
      : [...rows, next];
  }
  d.pending(true);
  void port
    .commit(
      "unit" in x
        ? { ...data, expenses: update(data.expenses, x) }
        : { ...data, items: update(data.items, x) },
    )
    .then(d.done, (e) => {
      d.pending(false);
      error.textContent = t(
        e instanceof Error && e.message === "conflict"
          ? "stale"
          : e instanceof Error && e.message === "capacity"
            ? "capacity"
            : "error",
      );
      error.focus();
    });
}
export function actions(
  port: Port,
  d: Modal,
  x: RecordValue,
  edit: (trigger: HTMLElement) => void,
) {
  const error = notice("alert");
  const remove = button(
    t("remove"),
    () =>
      confirmDialog(
        t("remove"),
        t(
          (
            "unit" in x
              ? x.payments ||
                x.changes ||
                x.overrides.length ||
                x.revisions.length ||
                x.freeFrom
              : x.entries || x.evidence || x.warranties || x.usage
          )
            ? "cascade"
            : "deleteWarning",
        ),
        () => saveRecord(port, d, error, x, true),
        t("remove"),
        remove,
      ),
    "danger",
  );
  const change = button(
    t("unit" in x ? "edit" : "editItem"),
    () => edit(change),
    "primary",
  );
  d.body.append(
    fromRecord(port, x, d.done),
    error,
    infoRow(
      button(t(x.archived ? "unarchive" : "archive"), () =>
        saveRecord(port, d, error, { ...x, archived: !x.archived }),
      ),
      remove,
    ),
  );
  d.right.append(button(t("close"), d.done), change);
  return error;
}
export function editorForm(
  port: Port,
  id: string,
  title: Key,
  trigger: HTMLElement,
  read: (report: boolean) => RecordValue | null,
  onSave?: () => void,
) {
  const form = el("form", "stack"),
    error = notice("alert");
  form.noValidate = true;
  form.id = id + "-form";
  const signature = () =>
    JSON.stringify(
      Array.from(
        form.querySelectorAll<HTMLInputElement>(
          "input,textarea,button[role=combobox]",
        ),
        (v) => [v.value, v.checked],
      ),
    );
  let initial = "";
  const d = dialog({
    id,
    title: t(title),
    trigger,
    dirty: () => !!initial && initial !== signature(),
    onClose: (r) => {
      if (r === "save") onSave?.();
    },
  });
  d.body.append(form, error);
  d.right.append(d.cancel, submitButton(form, t("save")));
  form.onsubmit = (e) => {
    e.preventDefault();
    error.textContent = "";
    const value = read(true);
    if (value?.name) {
      saveRecord(port, d, error, value);
      return;
    }
    const invalid = form.querySelector<HTMLElement>("[aria-invalid=true]");
    if (invalid) {
      const section = invalid.closest("details");
      if (section) section.open = true;
      invalid.focus();
    } else {
      if (!error.textContent) error.textContent = t("invalid");
      error.focus();
    }
  };
  return {
    d,
    form,
    error,
    finish: () => {
      initial = signature();
    },
  };
}
export function compareCost(
  a: RecordValue,
  b: RecordValue,
  get: (x: RecordValue) => Fraction | null,
) {
  // Do not rank unrelated currencies. Compare rational amounts before rounding.
  if (a.currency !== b.currency) return a.currency.localeCompare(b.currency);
  const x = get(a),
    y = get(b);
  if (!x || !y) return Number(!x) - Number(!y);
  const delta = y.n * x.d - x.n * y.d;
  return delta > 0n ? 1 : delta < 0n ? -1 : 0;
}
export function filters<T extends RecordValue>(
  port: Port,
  rows: T[],
  scope: Scope,
  states: Key[],
  sorts: Key[],
  match: (x: T, v: string) => boolean,
  compare: (a: T, b: T, sort: string) => number,
  show: (rows: T[], pick: false | ((x: T) => HTMLElement)) => void,
  types: Key[] = [],
) {
  const data = port.data;
  const search = searchInput(),
    input = search.input as HTMLInputElement;
  const any = { value: "*", label: t("all") };
  const purposes = categoryOptions(
    data,
    scope,
    new Set(rows.map((x) => x.categoryId)),
  );
  const names = new Map(purposes.map((o) => [o.value, o.label]));
  const category = pureSelect([any, ...purposes], "*").control;
  const currency = pureSelect(
    [
      any,
      ...[...new Set(rows.map((x) => x.currency))]
        .sort()
        .map((value) => ({ value, label: value })),
    ],
    "*",
  ).control;
  const status = choice("status", states, states[0]),
    sort = choice("sort", sorts, sorts[0]);
  const type = types.length ? choice("type", types, "all") : null;
  const root = el(
    "details",
    "",
    el("summary", "control-label", t("filters")),
    list(
      search.root,
      ...(type ? [type.root] : []),
      status.root,
      field(t("category"), category).root,
      field(t("currency"), currency).root,
      sort.root,
    ),
  );
  // Sorting and totals cover the full dataset. Mount only requested
  // cards so a large restore cannot block the first usable screen.
  let limit = 40;
  const more = button(t("more"), () => {
    limit += 40;
    update();
  });
  const bulk = selection(port, scope, update);
  const container = el("div", "field", root, bulk.root);
  function update() {
    const q = input.value.trim().toLowerCase();
    const selected = rows
      .filter(
        (x) =>
          (!q ||
            [
              x.name,
              x.notes,
              names.get(x.categoryId) ?? "",
              "type" in x ? t(x.type) : "",
            ].some((s) => s.toLowerCase().includes(q))) &&
          (category.value === "*" || category.value === x.categoryId) &&
          (currency.value === "*" || currency.value === x.currency) &&
          (!type ||
            type.value() === "all" ||
            ("type" in x && type.value() === x.type)) &&
          match(x, status.value()),
      )
      .sort((a, b) =>
        sort.value() === "name"
          ? a.name.localeCompare(b.name)
          : compare(a, b, sort.value()),
      );
    const loaded = selected.slice(0, limit);
    show(loaded, bulk.show(loaded));
    more.hidden = selected.length <= limit;
  }
  root.oninput = (e) => {
    if (!(e as InputEvent).isComposing) {
      bulk.clear();
      limit = 40;
      update();
    }
  };
  input.addEventListener("compositionend", () => {
    bulk.clear();
    limit = 40;
    update();
  });
  update();
  return { container, more };
}
