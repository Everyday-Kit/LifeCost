import { bulk, linked, type Action } from "../domain/bulk";
import type { Scope } from "../domain/categories";
import type { Expense, Item } from "../domain/model";
import type { Port } from "../data/port";
import { t, type Key } from "../i18n";
import { button, el, toggle, field } from "../ui/elements";
import { list, infoRow, notice, panel } from "../ui/display";
import { confirmDialog, dialog } from "../ui/dialog";
import { pureSelect } from "../ui/select";
import { categoryOptions } from "./categories";
import { paged } from "./paged";
export function selection(port: Port, scope: Scope, update: () => void) {
  const ids = new Set<string>(),
    count = notice("status"),
    bar = panel("field");
  let active = false,
    visible: (Expense | Item)[] = [];
  const start = button(t("selectRecords"), () => {
    active = !active;
    ids.clear();
    update();
    start.focus();
  });
  const review = button(t("reviewSelected"), preview, "primary");
  const all = button(t("selectVisible"), () => {
    for (const x of visible) ids.add(x.id);
    update();
  });
  const clear = button(t("clear"), () => {
    ids.clear();
    update();
  });
  bar.append(
    infoRow(count, review),
    infoRow(all, clear),
    el("small", "", t("selectionHelp")),
  );
  function sync() {
    count.textContent =
      t("selectedCount") + " · " + ids.size + " / " + visible.length;
    clear.disabled = review.disabled = !ids.size;
    all.disabled = ids.size === visible.length;
  }
  function preview() {
    const selected = visible.filter((x) => ids.has(x.id)),
      keys = selected.map((x) => x.id);
    if (keys.length !== ids.size || !keys.length) return;
    const d = dialog({
      id: "bulk",
      title: t("reviewSelected") + " · " + keys.length,
      trigger: review,
    });
    const error = notice("alert");
    async function commit(action: Action) {
      if (d.node.getAttribute("aria-busy") === "true") return;
      d.pending(true);
      try {
        const data = bulk(
          port.data,
          scope,
          keys,
          action,
          new Date().toISOString(),
          target.value,
        );
        await port.commit(data, true);
        d.done();
      } catch (e) {
        d.pending(false);
        error.textContent = t(
          e instanceof RangeError
            ? "capacity"
            : e instanceof Error && e.message === "conflict"
              ? "stale"
              : "error",
        );
        error.focus();
      }
    }
    const target = pureSelect(
      categoryOptions(port.data, scope),
      "other",
    ).control;
    const del = button(
      t("remove"),
      () =>
        confirmDialog(
          t("remove") + " · " + keys.length,
          t("cascade"),
          () => void commit("remove"),
          t("remove"),
          del,
        ),
      "danger",
    );
    d.body.append(
      paged(selected, (x) =>
        list(
          infoRow(
            el("strong", "", x.name),
            x.archived ? t("archived") : t("unarchived"),
          ),
          el(
            "small",
            "",
            Object.entries(linked(x))
              .map(([k, n]) => t(k as Key) + " " + n)
              .join(" · "),
          ),
        ),
      ),
    );
    if (selected.every((x) => x.archived === selected[0].archived)) {
      const action = selected[0].archived ? "unarchive" : "archive";
      d.body.append(button(t(action), () => void commit(action)));
    }
    d.body.append(
      field(t("category"), target).root,
      button(t("moveCategory"), () => void commit("category")),
      error,
      el("small", "warning", t("cascade")),
      del,
    );
    d.right.append(d.cancel);
  }
  return {
    root: el("div", "field", start, bar),
    clear: () => ids.clear(),
    show(rows: (Expense | Item)[]) {
      visible = rows;
      const loaded = new Set(rows.map((x) => x.id));
      for (const id of ids) if (!loaded.has(id)) ids.delete(id);
      start.textContent = t(active ? "exitSelection" : "selectRecords");
      bar.hidden = !active;
      sync();
      if (!active) return false;
      return (x: Expense | Item) => {
        const label = toggle(x.name, ids.has(x.id));
        label.onchange = () => {
          if (label.querySelector("input")!.checked) ids.add(x.id);
          else ids.delete(x.id);
          sync();
        };
        return label;
      };
    },
  };
}
