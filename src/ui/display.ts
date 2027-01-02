import { formatMoney, t, type Key } from "../i18n";
import type { Currency } from "../domain/money";
import { el } from "./elements";
type Content = HTMLElement | string;
// Preserve article semantics for records and section semantics for groups.
export function card(tag: "article" | "section", ...items: Content[]) {
  return el(tag, "card stack", ...items);
}
export function panel(
  layout: "field" | "stack" = "field",
  ...items: Content[]
) {
  return el("section", "panel " + layout, ...items);
}
export function list(...rows: HTMLElement[]) {
  return el("div", "stack", ...rows);
}
export function infoRow(...items: Content[]) {
  // Adjacent text nodes otherwise share one anonymous flex item.
  return el(
    "div",
    "split",
    ...items.map((item) =>
      typeof item === "string" ? el("span", "", item) : item,
    ),
  );
}
export function notice(role: "alert" | "status", text = "") {
  const node = el("div", role === "status" ? "hint" : "", text);
  node.setAttribute("role", role);
  if (role === "alert") node.tabIndex = -1;
  return node;
}
export function moneyDisplay(
  n: bigint,
  c: Currency,
  style: "metric" | "amount" | "numeric" = "amount",
) {
  return el("strong", style, formatMoney(n, c));
}
export function metric(title: Key, n: bigint, c: Currency) {
  return panel(
    "field",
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
