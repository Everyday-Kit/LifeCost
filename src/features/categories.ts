import type { Port } from "../data/port";
import { reassign } from "../data/store";
import type { Category, Data } from "../domain/model";
import { t } from "../i18n";
import { button, field, textInput, el, type Icon } from "../ui/elements";
import { infoRow, notice } from "../ui/display";
import { dialog, confirmDialog } from "../ui/dialog";
import { pureSelect } from "../ui/select";
export function category(c: Category) {
  return c.name === c.id &&
    (c.id === "home" || c.id === "digital" || c.id === "other")
    ? t(c.id)
    : c.name;
}
const icons = [
  "items",
  "overview",
  "recurring",
  "calendar",
  "insights",
] as const;
export function categoryOptions(data: Data) {
  return data.categories.map((c) => ({
    value: c.id,
    label: category(c),
    icon: icons.find((i) => i === c.icon),
  }));
}
export function categoryManager(current: () => Port) {
  const open = button(t("categories"), () => {
    const d = dialog({
      id: "categories",
      title: t("categories"),
      trigger: open,
    });
    function draw() {
      const port = current(),
        { data } = port;
      const add = button(t("addCategory"), () => edit(add));
      add.disabled = data.categories.length >= 200;
      d.body.replaceChildren(add);
      for (const c of data.categories) {
        const b = button(t("editCategory"), () => edit(b, c));
        d.body.append(infoRow(el("strong", "grow", category(c)), b));
      }
      function edit(trigger: HTMLElement, c?: Category) {
        const name = textInput(c?.name ?? "");
        name.maxLength = 120;
        const f = field(t("name"), name),
          error = notice("alert");
        const choices: { value: string; label: string; icon?: Icon }[] =
          icons.map((icon) => ({ value: icon, label: t(icon), icon }));
        if (c && !icons.some((i) => i === c.icon))
          choices.push({ value: c.icon, label: c.icon });
        const initial = c?.icon ?? "items";
        const glyph = pureSelect(choices, initial).control;
        const child = dialog({
          id: "category",
          title: t(c ? "editCategory" : "addCategory"),
          trigger,
          dirty: () =>
            name.value !== (c?.name ?? "") || glyph.value !== initial,
        });
        async function commit(next: Data) {
          child.pending(true);
          try {
            await port.commit(next);
            child.done();
          } catch (e) {
            child.pending(false);
            error.textContent = t(
              e instanceof Error && e.message === "conflict"
                ? "stale"
                : "error",
            );
            error.focus();
          }
        }
        const save = button(
          t("save"),
          () => {
            if (!name.value.trim()) {
              f.report(t("invalid"));
              name.focus();
              return;
            }
            const value = {
              id: c?.id ?? crypto.randomUUID(),
              name: name.value.trim(),
              icon: glyph.value,
            };
            void commit({
              ...data,
              categories: c
                ? data.categories.map((v) => (v.id === c.id ? value : v))
                : [...data.categories, value],
            });
          },
          "primary",
        );
        child.body.append(f.root, field(t("symbol"), glyph).root);
        if (c && c.id !== "other") {
          const target = pureSelect(
            categoryOptions(data).filter((v) => v.value !== c.id),
            "other",
          ).control;
          const count = [...data.items, ...data.expenses].filter(
            (v) => v.categoryId === c.id,
          ).length;
          const remove = button(
            t("remove"),
            () =>
              confirmDialog(
                t("remove"),
                category(c) +
                  " → " +
                  category(
                    data.categories.find((v) => v.id === target.value)!,
                  ) +
                  " · " +
                  count +
                  "\n" +
                  t("reassignWarning"),
                () => void commit(reassign(data, c.id, target.value)),
                t("remove"),
                remove,
              ),
            "danger",
          );
          child.body.append(field(t("reassign"), target).root, remove);
        }
        child.body.append(error);
        child.right.append(child.cancel, save);
      }
    }
    draw();
    window.addEventListener("lc-data", draw, { signal: d.signal });
    d.right.append(button(t("close"), d.done));
  });
  return open;
}
