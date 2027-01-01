import { read, write } from "../app/preferences";
import { decimal, type Currency } from "../domain/money";
import { parts } from "../domain/dates";
const copy = {
  close: ["Close", "关闭"],
  cancel: ["Cancel", "取消"],
  save: ["Save", "保存"],
  clear: ["Clear", "清除"],
  today: ["Today", "今天"],
  confirm: ["Confirm", "确定"],
  discard: ["Discard", "放弃修改"],
  dirty: ["Discard Changes?", "放弃修改？"],
  lost: ["Unsaved changes will be lost.", "未保存的修改将丢失。"],
  loading: ["Loading…", "加载中…"],
  retry: ["Retry", "重试"],
  error: [
    "Unable to save. Check storage and try again.",
    "保存失败，请检查存储空间后重试。",
  ],
  empty: ["No Expenses Yet", "还没有周期支出"],
  invalid: ["Check this value.", "请检查输入。"],
  amount: ["Amount", "金额"],
  currency: ["Currency", "币种"],
  invalidMoney: [
    "Enter a nonnegative amount using a dot and at most this many decimal places",
    "金额须为非负数，用小数点分隔，最大小数位数为",
  ],
  change: ["Change Currency?", "更改币种？"],
  reenter: [
    "The current amount will be cleared. Enter the new amount separately.",
    "当前金额将清空，请重新输入新币种的金额。",
  ],
  pick: ["Choose Date", "选择日期"],
  date: ["Billing Anchor", "计费起始日"],
  invalidDate: [
    "Enter an available date (YYYY-MM-DD).",
    "请输入有效且可选的日期（YYYY-MM-DD）。",
  ],
  month: ["Month", "月份"],
  year: ["Year", "年份"],
  prev: ["Previous Month", "上个月"],
  next: ["Next Month", "下个月"],
  language: ["Language", "语言"],
  theme: ["Theme", "主题"],
  system: ["System", "跟随系统"],
  light: ["Light", "浅色"],
  dark: ["Dark", "深色"],
  search: ["Search", "搜索"],
  active: ["Active", "生效中"],
  trial: ["Trial", "试用中"],
  due: ["Due Today", "今日应付"],
  upcoming: ["Upcoming", "即将应付"],
  overdue: ["Overdue", "已逾期"],
  ending: ["Ending", "即将结束"],
  expired: ["Expired", "已到期"],
  archived: ["Archived", "已归档"],
  owned: ["Owned", "持有中"],
  sold: ["Sold", "已售出"],
  retired: ["Retired", "已停用"],
} satisfies Record<string, [string, string]>;
export type Key = keyof typeof copy;
export let lang =
  read("language") === "zh-CN" ||
  (!read("language") && navigator.language.startsWith("zh"))
    ? "zh-CN"
    : "en";
export const t = (key: Key) => copy[key][lang === "en" ? 0 : 1];
export function setLanguage(value: string) {
  lang = value === "zh-CN" ? "zh-CN" : "en";
  document.documentElement.lang = lang;
  return write("language", lang);
}
document.documentElement.lang = lang;
export function formatDate(d: string) {
  const [y, m, a] = parts(d);
  return new Intl.DateTimeFormat(lang, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(Date.UTC(y, m - 1, a, 12));
}
export function formatMoney(n: bigint, c: Currency) {
  const [whole, tail] = decimal(n < 0n ? -n : n, c).split(".");
  return (
    c +
    " " +
    (n < 0n ? "−" : "") +
    BigInt(whole).toLocaleString(lang) +
    (tail ? "." + tail : "")
  );
}
