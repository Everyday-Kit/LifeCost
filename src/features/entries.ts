import { evidenceFields, evidenceLine } from "./evidence";
import type { Exchange } from "../data/fx-cache";
import type { Port } from "../data/port";
import { kinds, type Item, type CostEntry } from "../domain/model";
import { changeEntry } from "../domain/entries";
import { formatDate, formatMoney, t } from "../i18n";
import { el, button, textArea, textInput, field } from "../ui/elements";
import { infoRow, panel, notice } from "../ui/display";
import { confirmDialog } from "../ui/dialog";
import { dateInput } from "../ui/date";
import { moneyInput } from "../ui/money";
import { paged } from "./paged";
import { editorForm, choice, raw, saveRecord, type Modal } from "./records";
export function entries(port: Port, x: Item, d: Modal, service: Exchange) {
  const rows = x.entries ?? [],
    today = port.today(),
    problem = notice("alert");
  function open(trigger: HTMLElement, old?: CostEntry) {
    const id = old?.id ?? crypto.randomUUID();
    const kind = choice("entryKind", kinds, old?.kind ?? "maintenance", {
      recovery: "otherRecovery",
    });
    kind.control.disabled = id === "disposal";
    const when = dateInput({
      today,
      value: old?.date ?? x.end ?? today,
      label: t("entryDay"),
      min: x.acquired,
      max: today,
      disabled: (v) =>
        kind.value() === "resale"
          ? v !== x.end
          : ["maintenance", "accessory", "otherCost"].includes(kind.value()) &&
            !!x.end &&
            v > x.end,
    });
    const amount = moneyInput(
      old?.currency ?? x.currency,
      old ? raw(old.minor, old.currency) : "",
      0n,
      port.data.fx.enabled,
    );
    const evidence = evidenceFields(port, service, old);
    const name = textInput(old?.name ?? ""),
      notes = textArea(old?.notes ?? "");
    name.maxLength = 120;
    notes.maxLength = 4000;
    const { form, finish, error } = editorForm(
      port,
      "item-entry",
      old ? "correctCash" : "addEntry",
      trigger,
      () => {
        const v = amount.value(true),
          stamp = new Date().toISOString();
        if (!v || !when.check(true) || when.value()! > port.today())
          return null;
        const actual = {
          currency: v.currency,
          minor: v.minor.toString(),
          date: when.value()!,
        };
        const proof = evidence.read(actual);
        if (!proof) return null;
        try {
          return changeEntry(x, id, {
            ...actual,
            ...proof,
            kind: kind.value(),
            created: old?.created ?? stamp,
            updated: stamp,
            id,
            notes: notes.value,
            name: name.value,
          });
        } catch {
          error.textContent = t("entryHelp");
          return null;
        }
      },
      d.done,
    );
    form.append(
      kind.root,
      el("small", "", t("entryHelp")),
      when.root,
      amount.root,
      evidence.root,
      field(t("name"), name).root,
      field(t("notes"), notes).root,
    );
    form.oninput = () => {
      const v = amount.value();
      if (v && when.value())
        evidence.read(
          {
            date: when.value()!,
            currency: v.currency,
            minor: v.minor.toString(),
          },
          false,
        );
    };
    finish();
  }
  const add = button(t("addEntry"), () => open(add));
  d.body.append(infoRow(el("h3", "", t("costHistory")), add), problem);
  if (!rows.length) {
    d.body.append(el("small", "", t("nothing")));
    return;
  }
  d.body.append(
    paged(
      [...rows].sort((a, b) => b.date.localeCompare(a.date)),
      (e) => {
        const edit = button(t("correctCash"), () => open(edit, e));
        const remove = button(t("deleteEntry"), () =>
          confirmDialog(
            t("deleteEntry"),
            t("deleteWarning"),
            () => saveRecord(port, d, problem, changeEntry(x, e.id)),
            t("deleteEntry"),
            remove,
          ),
        );
        return panel(
          "field",
          infoRow(
            t(e.kind === "recovery" ? "otherRecovery" : e.kind),
            formatDate(e.date),
          ),
          infoRow(e.name, formatMoney(BigInt(e.minor), e.currency)),
          e.notes,
          evidenceLine(e, port, service),
          infoRow(edit, remove),
        );
      },
    ),
  );
}
