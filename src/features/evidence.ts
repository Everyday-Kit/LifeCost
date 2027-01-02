import type { Port } from "../data/port";
import type { Exchange } from "../data/fx-cache";
import type { Evidence, Cash } from "../domain/model";
import type { Movement } from "../domain/entries";
import { ratio } from "../domain/fx";
import { round } from "../domain/money";
import { pin, historical, valuationTotal } from "../domain/historical";
import { formatDate, formatMoney, t } from "../i18n";
import { toggle, el, field, textInput } from "../ui/elements";
import { moneyInput } from "../ui/money";
import { dateInput } from "../ui/date";
import { infoRow, list } from "../ui/display";
import { raw } from "./records";
export function evidenceFields(
  port: Port,
  service: Exchange,
  old?: Evidence | null,
) {
  const fx = port.data.fx,
    s = old?.settlement,
    m = old?.manual,
    base = m?.base ?? fx.base;
  const amount = moneyInput(
    s?.currency ?? fx.base,
    s ? raw(s.minor, s.currency) : "",
    0n,
    fx.enabled,
    t("settled"),
    true,
  );
  const date = dateInput({
    today: port.today,
    value: s?.date ?? null,
    max: port.today(),
    optional: true,
    label: t("settledOn"),
  });
  const input = textInput(m?.rate ?? "");
  input.inputMode = "decimal";
  const rate = field(t("dayRate") + " → " + base, input, t("dayHelp"));
  const lock = toggle(
    t("lockRate") + " · " + (old?.reference?.base ?? fx.base),
    !!old?.reference,
  );
  const preview = el("small");
  const root = el(
    "details",
    "",
    el("summary", "control-label", t("evidence")),
    list(amount.root, date.root, rate.root, lock, preview),
  );
  function read(a: Cash, report = true): Evidence | null {
    const v = amount.value(report),
      e: Evidence = {};
    if (v || amount.amount.value || date.value()) {
      if (
        !v ||
        !date.check(report) ||
        !date.value() ||
        date.value()! > port.today() ||
        (v.minor === 0n) !== (a.minor === "0") ||
        (v.currency === a.currency && v.minor.toString() !== a.minor)
      ) {
        if (report) {
          root.open = true;
          amount.report(t("settleError"));
        }
        return null;
      }
      e.settlement = {
        currency: v.currency,
        minor: v.minor.toString(),
        date: date.value()!,
      };
    }
    if (input.value) {
      try {
        ratio(input.value);
        if (
          a.currency === base ||
          (m &&
            m.rate === input.value &&
            (m.source !== a.currency || a.date !== m.date))
        )
          throw Error();
        e.manual = {
          source: a.currency,
          base,
          date: a.date,
          rate: input.value,
        };
      } catch {
        if (report) {
          root.open = true;
          rate.report(t("dayHelp"));
        }
        return null;
      }
    }
    preview.textContent = "";
    if (lock.querySelector("input")!.checked) {
      const saved =
        old?.reference ?? pin(a, fx, service.history.quotes(a.date));
      if (!saved || saved.source !== a.currency || saved.day !== a.date) {
        preview.textContent = t("lockHelp");
        if (report) root.open = true;
        return null;
      }
      e.reference = saved;
      const estimate = historical(
        { ...a, reference: saved },
        { ...fx, base: saved.base },
        {},
        port.today(),
      );
      if (estimate)
        preview.textContent =
          saved.provider +
          " · " +
          estimate.evidence
            .map((q) => q.code + " " + formatDate(q.date))
            .join(" / ") +
          " · ≈ " +
          formatMoney(round(estimate.value), saved.base);
    }
    return e;
  }
  return { root, read };
}
export function evidenceLine(
  a: Cash & Evidence,
  port: Port,
  service: Exchange,
) {
  const p = port.data.fx,
    r = historical(a, p, service.history.quotes(a.date), port.today()),
    s = a.settlement;
  const node = el("details", "", el("summary", "control-label", t("evidence")));
  if (a.reference)
    node.append(
      infoRow(
        t("lockRate"),
        a.reference.provider,
        formatDate(a.reference.day),
        a.reference.source + " → " + a.reference.base,
      ),
    );
  if (s)
    node.append(
      infoRow(
        t("settled") + " · " + formatDate(s.date),
        formatMoney(BigInt(s.minor), s.currency),
      ),
    );
  if (a.manual)
    node.append(
      infoRow(
        a.manual.source + " → " + a.manual.base,
        a.manual.rate,
        formatDate(a.manual.date),
      ),
    );
  node.append(
    infoRow(
      t("historyFX"),
      r
        ? (r.kind === "manual" || r.kind === "provider" ? "≈ " : "") +
            formatMoney(round(r.value), p.base)
        : t("noRate"),
    ),
  );
  for (const q of r?.evidence ?? [])
    node.append(infoRow(q.code, formatDate(q.date)));
  if (p.mode !== "original" && a.currency !== p.base)
    node.append(currentLine([{ ...a, sign: 1 }], port, service));
  return node;
}
export function historicalLine(
  rows: Movement[],
  port: Port,
  service: Exchange,
  days?: number,
) {
  const p = port.data.fx,
    v = valuationTotal(rows, p, service.history.quotes, port.today());
  const result = list();
  if (!rows.length || p.mode === "original") return result;
  const label = t("historyFX") + " · " + p.base;
  if (v.total) {
    const display = (d: number) =>
      (v.estimate ? "≈ " : "") +
      formatMoney(round({ n: v.total!.n, d: v.total!.d * BigInt(d) }), p.base);
    result.append(infoRow(label, display(1)));
    if (days) result.append(infoRow(t("itemDaily"), display(days)));
    if (v.level)
      result.append(
        el("small", "warning", t(v.level === 2 ? "veryOldFX" : "oldFX")),
      );
  } else
    result.append(
      el(
        "small",
        "warning",
        label +
          " · " +
          t("missingFX") +
          " " +
          v.missing +
          " · " +
          v.excluded.join(", "),
      ),
    );
  return result;
}

export function currentLine(rows: Movement[], port: Port, service: Exchange) {
  const p = port.data.fx;
  if (
    !rows.length ||
    p.mode === "original" ||
    rows.every((a) => a.currency === p.base)
  )
    return list();
  const v = valuationTotal(
    rows,
    p,
    service.history.quotes,
    port.today(),
    service.cache.quotes,
  );
  return infoRow(
    t("currentFX"),
    v.total
      ? "≈ " + formatMoney(round(v.total), p.base)
      : t("missingFX") + " · " + v.excluded.join(", "),
    v.level ? t(v.level === 2 ? "veryOldFX" : "oldFX") : "",
  );
}
