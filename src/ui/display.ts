import { formatMoney, lang, t, type Key } from "../i18n";
import type { Currency } from "../domain/money";
import { el } from "./elements";
export function moneyDisplay(n: bigint, c: Currency, style = "amount") {
  return el("strong", style, formatMoney(n, c));
}
export function metric(title: Key, n: bigint, c: Currency) {
  return el(
    "section",
    "panel field",
    el("strong", "muted", t(title)),
    moneyDisplay(n, c, "metric"),
  );
}
export function badge(key: Key) {
  const tone =
    key === "overdue"
      ? "danger-text"
      : ["due", "ending"].includes(key)
        ? "warning"
        : key === "active"
          ? "success"
          : ["expired", "archived"].includes(key)
            ? "muted"
            : "";
  return el("span", "badge " + tone, t(key));
}
export function countdown(n: number) {
  if (!n) return t("due");
  const digits = n.toLocaleString(lang);
  return lang === "en"
    ? "In " + digits + (n === 1 ? " day" : " days")
    : digits + " 天后";
}
