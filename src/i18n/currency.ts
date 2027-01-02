import type { Currency } from "../domain/catalog";
import { lang } from "./index";

// Use the browser's offline CLDR names. Supply our own market names and
// overrides for newer designations absent from older browser data.
const names: Partial<Record<Currency, [string, string]>> = {
  CNH: ["Offshore Chinese Yuan", "离岸人民币"],
  GGP: ["Guernsey Pound", "根西镑"],
  IMP: ["Manx Pound", "马恩岛镑"],
  JEP: ["Jersey Pound", "泽西镑"],
  USDT: ["Tether", "泰达币"],
  USDC: ["USD Coin", "美元币"],
  BTC: ["Bitcoin", "比特币"],
  ETH: ["Ether", "以太币"],
  LTC: ["Litecoin", "莱特币"],
  SOL: ["Solana", "索拉纳币"],
  XRP: ["XRP", "瑞波币"],
  BCH: ["Bitcoin Cash", "比特币现金"],
  VED: ["Bolívar Soberano", "委内瑞拉主权玻利瓦尔"],
  VES: ["Venezuelan Bolívar", "委内瑞拉玻利瓦尔"],
  ZWG: ["Zimbabwe Gold", "津巴布韦金元"],
  XCG: ["Caribbean Guilder", "加勒比盾"],
  SLE: ["Sierra Leonean Leone", "塞拉利昂新利昂"],
};
const locales = new Map<string, Intl.DisplayNames>();
export function currencyName(c: Currency, locale = lang) {
  const special = names[c];
  if (special) return special[locale === "en" ? 0 : 1];
  if (!locales.has(locale))
    locales.set(locale, new Intl.DisplayNames(locale, { type: "currency" }));
  return locales.get(locale)!.of(c) ?? c;
}
export const caption = (c: Currency) => c + " · " + currencyName(c);
