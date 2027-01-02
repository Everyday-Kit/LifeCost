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
) {
  const amount = textInput(raw),
    codes = [...new Set([...enabled, currency])];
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
        f.report();
        amount.dispatchEvent(new Event("input", { bubbles: true }));
      };
      if (amount.value) {
        // Keep the original ISO code in the form signature until acceptance.
        set(currency);
        confirmDialog(t("change"), t("reenter"), apply, t("confirm"), choice);
      } else apply();
    },
  );
  choice.setAttribute("aria-label", t("currency"));
  const f = field(
    t("amount"),
    amount,
    "",
    el("div", "money-row", choice, amount),
  );
  function value(report = false) {
    try {
      return { currency, minor: parseAmount(amount.value, currency, min) };
    } catch {
      if (report) f.report(t("invalidMoney") + " " + precision[currency]);
      return null;
    }
  }
  amount.onblur = () => value(true);
  return { root: f.root, amount, value, choice };
}
