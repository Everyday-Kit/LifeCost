import { defaults } from "../domain/catalog";
import { parseAmount, precision, type Currency } from "../domain/money";
import { t } from "../i18n";
import { confirmDialog } from "./dialog";
import { pureSelect } from "./select";
import { field, el, textInput } from "./elements";
export function moneyInput(
  currency: Currency,
  raw = "",
  min = 0n,
  enabled: readonly Currency[] = defaults,
  label = t("amount"),
  optional = false,
) {
  const amount = textInput(raw),
    codes = [...new Set([...enabled, currency])];
  const related: { control: HTMLInputElement; report: () => boolean }[] = [];
  // All amounts on a record share one precision. A code change must
  // never silently reinterpret a deposit or recovery in the new scale.
  function linked(label: string, raw = "") {
    const input = textInput(raw);
    input.inputMode = "decimal";
    input.className = "money";
    const f = field(label + " · " + t("optional"), input);
    function value(report = false) {
      if (!input.value) return null;
      try {
        return parseAmount(input.value, currency).toString();
      } catch {
        if (report) f.report(t("invalidMoney") + " " + precision[currency]);
        return undefined;
      }
    }
    input.onblur = () => value(true);
    const result = { ...f, control: input, value };
    related.push(result);
    return result;
  }
  amount.inputMode = "decimal";
  amount.className = "money";
  const { control: choice, set } = pureSelect(
    codes.map((value) => ({ value, label: value })),
    currency,
    (v) => {
      const apply = () => {
        currency = v as Currency;
        set(v);
        amount.value = "";
        for (const a of related) {
          a.control.value = "";
          a.report();
        }
        f.report();
        amount.dispatchEvent(new Event("input", { bubbles: true }));
      };
      if (amount.value || related.some((a) => a.control.value)) {
        // Keep the original ISO code in the form signature until acceptance.
        set(currency);
        confirmDialog(t("change"), t("reenter"), apply, t("confirm"), choice);
      } else apply();
    },
  );
  choice.setAttribute("aria-label", t("currency"));
  const f = field(label, amount, "", el("div", "money-row", choice, amount));
  function value(report = false) {
    if (optional && !amount.value) return null;
    try {
      return { currency, minor: parseAmount(amount.value, currency, min) };
    } catch {
      if (report) f.report(t("invalidMoney") + " " + precision[currency]);
      return null;
    }
  }
  amount.onblur = () => value(true);
  // Only after explicit draft replacement confirmation. Do not retain a
  // deposit/recovery under a new scale, even for a blank template price.
  function applyPreset(code: Currency, value: string) {
    if (!codes.includes(code)) throw RangeError("currency");
    currency = code;
    set(code);
    amount.value = value;
    f.report();
    for (const a of related) {
      a.control.value = "";
      a.report();
    }
    amount.dispatchEvent(new Event("input", { bubbles: true }));
  }
  return {
    applyPreset,
    linked,
    root: f.root,
    amount,
    value,
    choice,
    report: f.report,
  };
}
