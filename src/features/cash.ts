import type { Port } from "../data/port";
import type { Exchange } from "../data/fx-cache";
import { paidRows, originals } from "../domain/analysis";
import type { Currency } from "../domain/money";
import { t, formatMoney } from "../i18n";
import { el } from "../ui/elements";
import { card, list } from "../ui/display";
import { historicalLine } from "./evidence";
export const amounts = (m: Map<Currency, bigint>) =>
  list(...Array.from(m, ([c, n]) => el("span", "numeric", formatMoney(n, c))));
export function actualCard(port: Port, service: Exchange) {
  const today = port.today(),
    start = today.slice(0, 7) + "-01",
    rows = paidRows(port.data.expenses, start, today);
  return card(
    "section",
    el("h2", "", t("monthCash")),
    rows.length ? amounts(originals(rows)) : t("noCash"),
    historicalLine(rows, port, service),
  );
}
