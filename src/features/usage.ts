import type { Port } from "../data/port";
import type { Exchange } from "../data/fx-cache";
import type { Item, Observation } from "../domain/model";
import { dailyLimit, observe, measured } from "../domain/usage";
import { ahead } from "../domain/cost";
import { formatDate, t } from "../i18n";
import { button, el, numberInput } from "../ui/elements";
import { dateInput } from "../ui/date";
import { panel, infoRow, list, notice } from "../ui/display";
import { confirmDialog } from "../ui/dialog";
import { editorForm, saveRecord, choice, type Modal } from "./records";
import { summary, valuation } from "./valuation";
import { paged } from "./paged";
export const modeField = (x: Pick<Item, "mode">) =>
  choice("tracking", ["off", "uses", "useDays"] as const, x.mode ?? "off");
export function useMetrics(x: Item, port: Port, service: Exchange) {
  const today = port.today(),
    { costs, total, rate } = measured(x, today),
    fx = (port.latest?.() ?? port).data.fx;
  const label = x.mode === "uses" ? "perUse" : "perDayUsed";
  const box = list(
    infoRow(t("recorded"), total === null ? t("noUsage") : String(total)),
  );
  if (rate !== null)
    box.append(
      infoRow(
        t("utilization"),
        String(rate / 100n) + "." + String(rate % 100n).padStart(2, "0") + "%",
      ),
    );
  if (!total) box.append(infoRow(t(label), "—"));
  else {
    const missing = [...costs].filter(
      ([c, v]) => !valuation(fx, service, today)(c, v),
    );
    if (missing.length && fx.mode !== "original")
      box.append(
        el(
          "small",
          "warning",
          t("missingFX") +
            " · " +
            missing.map(([c]) => c).join(", ") +
            " → " +
            fx.base,
        ),
      );
    box.append(
      summary(
        costs,
        missing.length ? { ...fx, mode: "original" } : fx,
        service,
        today,
        label,
      ),
    );
  }
  return box;
}
export function usage(port: Port, service: Exchange, x: Item, d: Modal) {
  const mode = x.mode ?? "off",
    today = port.today(),
    error = notice("alert");
  const box = panel("field", infoRow(t("tracking"), t(mode)));
  d.body.append(box);
  if (mode === "off") return;
  if (ahead(x, today)) {
    box.append(el("small", "warning", t("outOfRange")));
    return;
  }
  const days = mode === "useDays";
  const rows = (x.usage ?? [])
    .filter(([k]) => k === mode)
    .sort((a, b) => b[1].localeCompare(a[1]));
  const metrics = list();
  function refresh() {
    metrics.replaceChildren(useMetrics(x, port, service));
  }
  refresh();
  window.addEventListener("lc-fx", refresh, { signal: d.signal });
  box.append(metrics, el("small", "", t("usageHelp")));
  function open(trigger: HTMLElement, prior?: Observation) {
    const when = dateInput({
      today: port.today,
      min: x.acquired,
      max: x.end ?? today,
      value: prior?.[1] ?? x.end ?? today,
      label: t("entryDay"),
    });
    const count = numberInput(t("usesOnDate"), "integer", 0, dailyLimit);
    const used = choice("dayStatus", ["used", "unused"] as const, "used");
    function populate() {
      const row = rows.find((v) => v[1] === when.value());
      count.control.value = String(row?.[2] ?? 1);
      used.set(row?.[2] === 0 ? "unused" : "used");
    }
    populate();
    const { form, finish, error } = editorForm(
      port,
      "observation",
      "setUsage",
      trigger,
      () => {
        if (!when.check(true) || (!days && !count.check())) return null;
        try {
          return observe(
            x,
            when.value()!,
            days
              ? Number(used.value() === "used")
              : Number(count.control.value),
            port.today(),
          );
        } catch {
          error.textContent = t("invalid");
          return null;
        }
      },
      d.done,
    );
    when.control.oninput = populate;
    form.append(
      when.root,
      days ? used.root : count.root,
      el("small", "", t("replaceUsage")),
    );
    finish();
  }
  if (!x.archived) {
    const set = button(t("setUsage"), () => open(set));
    const quick = button(t(days ? "markToday" : "plusOne"), () => {
      try {
        saveRecord(
          port,
          d,
          error,
          observe(x, today, "increment", port.today()),
        );
      } catch {
        error.textContent = t("invalid");
      }
    });
    quick.disabled =
      !!x.end || (days && rows.some((r) => r[1] === today && r[2] === 1));
    box.append(infoRow(quick, set), error);
  }
  if (rows.length)
    box.append(
      el(
        "details",
        "",
        el("summary", "control-label", t("usage") + " · " + rows.length),
        paged(rows, (r) => {
          const line = infoRow(
            formatDate(r[1]),
            days ? t(r[2] ? "used" : "unused") : String(r[2]),
          );
          if (!x.archived) {
            const edit = button(t("setUsage"), () => open(edit, r));
            const undo = button(t("undo"), () =>
              confirmDialog(
                t("undo"),
                formatDate(r[1]) + " · " + r[2],
                () =>
                  saveRecord(
                    port,
                    d,
                    error,
                    observe(x, r[1], null, port.today()),
                  ),
                t("undo"),
                undo,
              ),
            );
            line.append(edit, undo);
          }
          return line;
        }),
      ),
    );
}
