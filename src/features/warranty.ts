import { coverage, suggestedEnd } from "../domain/warranty";
import type { Item, Warranty } from "../domain/model";
import type { Port } from "../data/port";
import { safeUrl } from "../backup/codec";
import { formatDate, countdown, t } from "../i18n";
import { dateInput } from "../ui/date";
import {
  el,
  button,
  textInput,
  textArea,
  field,
  numberInput,
} from "../ui/elements";
import { infoRow, panel, notice } from "../ui/display";
import { confirmDialog } from "../ui/dialog";
import { editorForm, saveRecord, optional, type Modal } from "./records";
export function warranties(port: Port, x: Item, d: Modal) {
  const rows = x.warranties ?? [],
    error = notice("alert");
  function edit(trigger: HTMLElement, old?: Warranty) {
    const name = textInput(old?.name),
      provider = textInput(old?.provider),
      url = textInput(old?.url),
      notes = textArea(old?.notes);
    name.maxLength = provider.maxLength = 120;
    url.maxLength = 2048;
    notes.maxLength = 4000;
    const title = field(t("name"), name),
      link = field(optional("manageLink"), url);
    const start = dateInput({
      today: port.today,
      value: old?.start ?? null,
      optional: true,
      label: optional("warrantyStart"),
    });
    const end = dateInput({
      today: port.today,
      value: old?.end ?? null,
      label: t("warrantyEnd"),
      disabled: (v) => v < (start.value() ?? ""),
    });
    const lead = numberInput(t("reminderDays"), "integer", 0, 365);
    lead.control.value = String(old?.reminderDays ?? 7);
    const { form, finish, error } = editorForm(
      port,
      "warranty",
      old ? "editWarranty" : "addWarranty",
      trigger,
      () => {
        if (
          !title.report(name.value.trim() ? "" : t("invalid")) ||
          !start.check(true) ||
          !end.check(true) ||
          !lead.check() ||
          !link.report(
            url.value.trim() && !safeUrl(url.value.trim())
              ? t("invalidLink")
              : "",
          )
        )
          return null;
        const stamp = new Date().toISOString();
        const row: Warranty = {
          id: old?.id ?? crypto.randomUUID(),
          name: name.value.trim(),
          provider: provider.value.trim(),
          start: start.value(),
          end: end.value()!,
          reminderDays: Number(lead.control.value),
          notes: notes.value,
          url: url.value.trim(),
          created: old?.created ?? stamp,
          updated: stamp,
        };
        return {
          ...x,
          warranties: old
            ? rows.map((w) => (w.id === old.id ? row : w))
            : [...rows, row],
        };
      },
      d.done,
    );
    form.append(
      title.root,
      field(optional("warrantyProvider"), provider).root,
      start.root,
      el("small", "", t("anniversaryHelp")),
      el(
        "div",
        "row",
        ...[1, 2, 3, 5].map((y) =>
          button("+" + y + " " + t(y === 1 ? "year" : "years"), () => {
            try {
              end.set(suggestedEnd(start.value() ?? x.acquired, y));
              error.textContent = "";
            } catch {
              error.textContent = t("badRange");
            }
          }),
        ),
      ),
      end.root,
      lead.root,
      link.root,
      field(optional("notes"), notes).root,
    );
    finish();
  }
  const add = button(t("addWarranty"), () => edit(add));
  add.disabled = rows.length >= 20;
  if (rows.length) d.body.append(el("h3", "", t("warranties")));
  for (const w of [...rows].sort((a, b) => a.end.localeCompare(b.end))) {
    const { left, state, percent } = coverage(w, port.today());
    const change = button(t("editWarranty"), () => edit(change, w));
    const remove = button(
      t("remove"),
      () =>
        confirmDialog(
          t("remove"),
          w.name + " · " + formatDate(w.end),
          () => {
            const next = {
              ...x,
              warranties: rows.filter((a) => a.id !== w.id),
            } as Item;
            if (!next.warranties!.length) delete next.warranties;
            saveRecord(port, d, error, next);
          },
          t("remove"),
          remove,
        ),
      "danger",
    );
    const box = panel(
      "field",
      infoRow(el("strong", "", w.name), t(state)),
      infoRow(
        (w.start ? formatDate(w.start) : "—") + " – " + formatDate(w.end),
        countdown(left),
      ),
    );
    if (percent !== null) box.append(infoRow(t("elapsed"), percent + "%"));
    const more = el(
      "details",
      "",
      el("summary", "control-label", t("details")),
      infoRow(t("reminderDays"), String(w.reminderDays)),
      el("p", "", w.provider),
      el("p", "", w.notes),
    );
    if (w.url) {
      const a = el("a", "", t("manageLink"));
      a.href = w.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      more.append(a);
    }
    more.append(infoRow(change, remove));
    box.append(more);
    d.body.append(box);
  }
  d.body.append(add, error);
}
