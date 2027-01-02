import { read, write } from "../app/preferences";
import { decimal, type Currency } from "../domain/money";
import { parts } from "../domain/dates";
const copy = {
  restoreFX: [
    "Merge keeps local preferences and checks manual rates for conflicts. Replace uses saved preferences when available. Neither enables networking.",
    "合并保留本地偏好并检查手动汇率冲突。替换会采用备份中的偏好。导入不会开启联网。",
  ],
  copyright: ["© LifeCost", "版权：LifeCost"],
  developer: ["Developed by ", "开发者："],
  releaseLabel: ["Version ", "版本："],
  automatic: [
    "Check for updates and apply automatically",
    "检查并自动应用更新",
  ],
  currentVersion: ["Up to Date", "已是最新版本"],
  disconnected: ["Offline · Retry When Online", "当前离线，请联网后重试"],
  noOptions: ["No Matches", "无匹配选项"],
  showOptions: ["Show Options", "显示选项"],
  scheduleList: ["Scheduled Expenses", "支出计划"],
  add: ["Add Expense", "新增支出"],
  edit: ["Edit Expense", "编辑支出"],
  name: ["Name", "名称"],
  category: ["Category", "分类"],
  home: ["Home", "居家"],
  digital: ["Digital", "数字服务"],
  other: ["Other", "其他"],
  interval: ["Billing Cycle", "计费周期"],
  monthly: ["Monthly", "每月"],
  quarterly: ["Quarterly", "每季度"],
  nextDue: ["Next Due", "下次应付"],
  monthlyRate: ["Monthly Equivalent", "折合每月"],
  yearlyRate: ["Annualized", "折合每年"],
  dailyRate: ["Daily Equivalent", "折合每日"],
  estimate: [
    "Estimates use a 365-day year. Scheduled charges are not confirmed payments.",
    "按一年 365 天折算。计划应付不代表已经付款。",
  ],
  startHere: [
    "Add a monthly or quarterly expense to see its next due date and daily cost.",
    "添加按月或按季度支付的费用，查看下次应付日期和日均成本。",
  ],
  readOnly: [
    "Other schedules in this backup are preserved outside the sample.",
    "备份中的其他计费方案已保留，样板暂不展示。",
  ],
  saved: ["Saved", "已保存"],
  stale: [
    "Another tab changed this data. Copy your changes and reopen the editor.",
    "其他标签页已修改数据。请复制修改内容后重新打开编辑器。",
  ],
  exportData: ["Export", "导出"],
  importData: ["Import", "导入"],
  review: ["Review Backup", "检查备份"],
  invalidFile: [
    "Invalid or unsupported backup. Check the file and its size (2 MiB max).",
    "备份无效或版本不支持。请检查文件及大小（最大 2 MiB）。",
  ],
  replace: ["Replace All", "全部替换"],
  merge: ["Merge", "合并"],
  replaceWarning: [
    "Replace all local records, including items and categories? Export a backup first. This cannot be undone.",
    "要替换本地所有记录（包括物品和分类）吗？请先导出备份，此操作无法撤销。",
  ],
  added: ["New", "新增"],
  same: ["Identical", "相同"],
  conflicts: ["Conflicts", "冲突"],
  categories: ["Categories", "分类"],
  restored: ["Backup Imported", "已导入备份"],
  backup: ["Local Backup", "本地备份"],
  weekStarts: ["Week Starts On", "每周起始日"],
  sunday: ["Sunday", "星期日"],
  monday: ["Monday", "星期一"],
  checkShort: ["Check", "检查"],
  refreshShort: ["Update", "更新"],
  prepareShort: ["Setup", "准备中"],
  readyShort: ["Ready", "已就绪"],
  unavailableShort: ["No Cache", "未缓存"],
  checkingShort: ["Checking", "检查中"],
  downloadShort: ["Loading", "下载中"],
  applyShort: ["Updating", "更新中"],
  updateShort: ["New", "有更新"],
  failedShort: ["Failed", "失败"],
  version: ["Version", "版本"],
  confirmMerge: [
    "Merge the new records and skip identical ones?",
    "合并新增记录并跳过相同记录？",
  ],
  rates: ["Estimated Cost", "预估成本"],
  noDue: ["No Upcoming Charge", "暂无后续应付"],
  overview: ["Overview", "概览"],
  recurring: ["Recurring", "周期支出"],
  items: ["Items", "物品"],
  insights: ["Insights", "统计"],
  settings: ["Settings", "设置"],
  foundation: ["Foundation Preview", "基础版预览"],
  soon: [
    "This page is outside the foundation preview.",
    "本页功能将在基础设计验收后开发。",
  ],
  local: ["Stored in This Browser", "本浏览器存储"],
  dataSize: ["Data Size", "数据大小"],
  checking: ["Checking", "检查中"],
  downloading: ["Downloading", "下载中"],
  applying: ["Updating...", "更新中..."],
  checkFailedShort: ["Check Failed", "检查失败"],
  blocked: [
    "Storage unavailable. Close other tabs, check site storage permissions and retry.",
    "存储不可用。请关闭其他标签页，检查存储权限并重试。",
  ],
  preparing: ["Preparing offline files…", "正在准备离线文件…"],
  ready: ["Offline Ready", "可离线使用"],
  unavailable: ["Offline Files Unavailable", "离线文件不可用"],
  update: ["Update Available", "有可用更新"],
  latest: ["Offline Ready", "可离线使用"],
  checkFailed: [
    "Update check failed. Retry when online.",
    "检查更新失败，请联网后重试。",
  ],
  check: ["Check Updates", "检查更新"],
  refresh: ["Update and Reload", "更新并刷新"],
  privacy: [
    "Browser data can be cleared. Keep a separate backup.",
    "浏览器数据可能被清除，请另存备份。",
  ],
  preferenceError: ["Preferences could not be saved.", "无法保存偏好设置。"],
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
  switchLanguage: ["Switch to Chinese", "切换为英文"],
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
// Development fixtures use the same locale without bundling gallery copy.
export const localized = (en: string, zh: string) => (lang === "en" ? en : zh);
export const t = (key: Key) => localized(...(copy[key] as [string, string]));
export const languages = { en: "English", "zh-CN": "简体中文" };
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

export function countdown(n: number) {
  if (!n) return t("due");
  return new Intl.RelativeTimeFormat(lang, { numeric: "always" }).format(
    n,
    "day",
  );
}
