import { formatMoney, t, type Key } from "../i18n";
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
export { countdown } from "../i18n";
