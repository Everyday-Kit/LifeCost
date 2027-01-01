import { parseAmount, precision, type Currency } from "../domain/money";
import { t } from "../i18n";
import { confirmDialog } from "./dialog";
import { field, el, select, textInput } from "./elements";
export function moneyInput(currency: Currency, raw = "", min = 0n) {
  const amount = textInput(raw),
    codes = Object.keys(precision);
  amount.inputMode = "decimal";
  amount.className = "money";
  const choice = select(
    Object.fromEntries(codes.map((c) => [c, c])),
    currency,
    (v) => {
      const apply = () => {
        currency = v as Currency;
        choice.value = v;
        amount.value = "";
        f.report();
        amount.dispatchEvent(new Event("input", { bubbles: true }));
      };
      if (amount.value) {
        choice.value = currency;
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
