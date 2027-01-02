import { convert, type Preferences } from "../domain/fx";
import { round, plus, type Currency, type Fraction } from "../domain/money";
import { utcDay } from "../data/provider";
import type { Exchange } from "../data/fx-cache";
import { formatMoney, t, type Key } from "../i18n";
import { button, el } from "../ui/elements";
import { moneyDisplay, metric, panel, infoRow } from "../ui/display";
import { fetchInfo } from "../ui/fx-status";

export function valuation(p: Preferences, service: Exchange, today: string) {
  const day = utcDay(Date.now());
  return (c: Currency, v: Fraction) =>
    convert(v, c, p, service.cache.quotes, today, day);
}

export function summary(
  totals: Map<Currency, Fraction>,
  p: Preferences,
  service: Exchange,
  today: string,
  label: Key = "monthlyRate",
  interactive = true,
) {
  const root = el("div", "stack");
  const evaluate = valuation(p, service, today);
  const originals = el("div", "stack");
  for (const [c, v] of totals) originals.append(metric(label, round(v), c));
  if (
    !totals.size ||
    p.mode === "original" ||
    (totals.size === 1 && totals.has(p.base))
  )
    return originals;

  const excluded: Currency[] = [],
    sources = new Set<string>(),
    dates = new Set<string>(),
    stale = new Set<string>();
  let sum: Fraction | undefined,
    worst = 0;
  for (const [c, v] of totals) {
    const result = evaluate(c, v);
    if (!result) {
      excluded.push(c);
      continue;
    }
    sum = sum ? plus(sum, result.value) : result.value;
    if (result.kind === "identity") continue;
    sources.add(result.kind === "manual" ? t("manual") : "Frankfurter v2");
    for (const leg of result.evidence) {
      dates.add(leg.date);
      worst = Math.max(worst, leg.level);
      if (leg.level) stale.add(leg.code);
    }
  }
  const box = panel(
    "field",
    el(
      "strong",
      "muted",
      t(label) +
        " · " +
        t(!sum ? "noRate" : excluded.length ? "partialFX" : "referenceFX"),
    ),
  );
  box.dataset.testid = "valuation";
  if (sum)
    box.append(el("strong", "metric", "≈ " + formatMoney(round(sum), p.base)));
  if (excluded.length)
    box.append(
      el(
        "strong",
        "warning",
        t("missingFX") + " · " + excluded.join(", ") + " → " + p.base,
      ),
    );
  const range = [...dates].sort();
  if (range.length)
    box.append(
      el(
        "small",
        "",
        [...sources].join(" + ") +
          " · " +
          (range.length > 1 ? range[0] + " – " + range.at(-1) : range[0]),
      ),
    );
  if (worst)
    box.append(
      el(
        "strong",
        worst === 2 ? "danger-text" : "warning",
        t(worst === 2 ? "veryOldFX" : "oldFX") + " · " + [...stale].join(", "),
      ),
    );
  const refresh = button(t("requestFX"), () => void service.refresh());
  refresh.disabled = !navigator.onLine || service.status === "refreshing";
  if (interactive)
    box.append(infoRow(el("small", "", fetchInfo(service)), refresh));
  root.append(box);
  if (p.mode === "mixed" || !sum) root.append(originals);
  else
    root.append(
      el(
        "details",
        "",
        el("summary", "control-label", t("original")),
        originals,
      ),
    );
  return root;
}

// Keep exact originals visible even if the estimate rounds to zero.
export function valued(
  c: Currency,
  v: Fraction,
  p: Preferences,
  service: Exchange,
  today: string,
) {
  const original = moneyDisplay(round(v), c);
  if (p.mode === "original" || c === p.base) return original;
  const result = valuation(p, service, today)(c, v);
  if (!result)
    return el("div", "field", original, el("small", "warning", t("noRate")));
  const estimate = "≈ " + formatMoney(round(result.value), p.base);
  const root =
    p.mode === "mixed"
      ? el("div", "field", original, el("small", "", estimate))
      : el(
          "div",
          "field",
          el("strong", "amount", estimate),
          el("small", "", original.textContent!),
        );
  const age = Math.max(0, ...result.evidence.map((q) => q.level));
  root.append(
    el(
      "small",
      age === 2 ? "danger-text" : age ? "warning" : "muted",
      (result.kind === "manual" ? t("manual") : "Frankfurter v2") +
        " · " +
        result.evidence.map((q) => q.date).join(" / ") +
        (age ? " · " + t(age === 2 ? "veryOldFX" : "oldFX") : ""),
    ),
  );
  return root;
}
