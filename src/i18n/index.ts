import { categoryNames } from "./category-names";
import { read, write } from "../app/preferences";
import { decimal, type Currency } from "../domain/money";
import { parts } from "../domain/dates";
const copy = {
  moveCategory: ["Change Category", "调整分类"],
  warrantyHint: ["Suggested Warranty (Years)", "建议保修时长（年）"],
  hintOnly: [
    "Review this suggestion when adding a warranty in Details. No coverage has been created.",
    "在详情中添加保修时请核对建议时长，当前未创建保修。",
  ],
  phaseDateError: [
    "Set the first bill to match the trial days or correct the duration.",
    "请按免费天数设置首期扣款日，或修正天数。",
  ],
  useLeads: [
    "Use Saved Phase and Warranty Reminders",
    "采用已保存的阶段和保修提醒",
  ],
  leadHelp: [
    "An explicit lead overrides saved reminders. With no lead, only enabled saved reminders from 1 to 365 days are included.",
    "填写提前天数可覆盖已保存的提醒。留空时仅包含已勾选使用的 1 至 365 天阶段和保修提醒。",
  ],

  deltaHelp: [
    "Regular minus current monthly equivalent in the same currency. Upcoming transitions cover the next 12 months. These are estimates, not recorded cash.",
    "按同一原币比较常规与当前折合月成本之差。列出未来 12 个月的阶段变化，仅属估算，不计入实付。",
  ],
  monthlyChange: ["Estimated Monthly Change", "预计每月变化"],
  upcomingWarranties: [
    "Warranty Expiries in the Next 12 Months",
    "未来 12 个月保修到期",
  ],
  nearestWarranty: ["Nearest Warranty Expiry", "最近保修到期"],

  selectRecords: ["Select Records", "批量选择"],
  exitSelection: ["Exit Selection", "退出选择"],
  reviewSelected: ["Review Selection", "核对所选记录"],
  selectVisible: ["Select Loaded Records", "选择已加载记录"],
  selectedCount: ["Selected / Loaded", "已选 / 已加载"],
  selectionHelp: [
    "Only checked records are affected. Show More keeps your selection. Changing filters or sort clears it.",
    "仅操作已勾选记录。加载更多会保留选择，修改筛选或排序将清空选择。",
  ],

  choosePreset: ["Choose Preset", "选择预设"],
  savePreset: ["Save as Preset", "存为预设"],
  editPreset: ["Edit Preset", "编辑预设"],
  duplicate: ["Duplicate", "创建副本"],
  presetLabel: ["Preset Name", "预设名称"],
  presetHelp: [
    "Save a preset from record details. Only reusable fields are copied. Review dates and prices before saving a new record.",
    "可从记录详情存为预设，仅复制可复用字段。保存新记录前请核对日期和价格。",
  ],
  applyHelp: [
    "Replace matching fields and clear linked amounts in this draft? Dates and history are never copied.",
    "替换当前草稿中的对应字段并清空关联金额？日期和历史不会复制。",
  ],
  invalidPreset: [
    "Choose an enabled currency and an applicable category in Preferences → Presets before applying.",
    "请在业务设置的预设中选择已启用的货币和适用分类后再使用。",
  ],
  defaultType: ["Suggested Expense Type", "默认推荐支出类型"],

  tracking: ["Usage Tracking", "使用跟踪"],
  off: ["Do Not Track", "不跟踪"],
  uses: ["Count", "按次数"],
  useDays: ["Days Used", "按使用天数"],
  perUse: ["Cost per Recorded Use", "每次使用成本"],
  perDayUsed: ["Cost per Recorded Use-Day", "每使用日成本"],
  utilization: ["Recorded Days / Holding Days", "已记录使用率"],
  recorded: ["Recorded Total", "已记录合计"],
  noUsage: ["No Observations", "暂无记录"],
  usageHelp: [
    "Only logged dates count. Missing dates are unknown. Switching modes retains both histories.",
    "仅统计已记录的使用情况，未记录的日期情况未知。切换模式保留两份历史。",
  ],
  usesOnDate: ["Total Uses on This Date", "该日使用总次数"],
  dayStatus: ["Usage on This Date", "该日使用情况"],
  used: ["Used", "已使用"],
  unused: ["Not Used", "未使用"],
  markToday: ["Mark Used Today", "标记今天已使用"],
  plusOne: ["Today +1", "今天 +1"],
  setUsage: ["Record or Correct Usage", "记录或修正使用"],
  replaceUsage: [
    "Save replaces this date’s total. Undo removes the observation. Zero means you confirmed no use.",
    "保存会替换该日合计。撤销会删除该日记录。零表示已确认没有使用。",
  ],
  usageDates: [
    "Correct usage dates before changing the holding period.",
    "请先修正超出持有期的使用记录。",
  ],

  warrantyStart: ["Coverage Starts", "保修开始日"],
  warrantyEnd: ["Warranty Expires", "保修到期"],
  warrantyReminder: ["Warranty Reminder", "保修到期提醒"],
  addWarranty: ["Add Warranty", "添加保修"],
  editWarranty: ["Edit Warranty", "编辑保修"],
  warrantyProvider: ["Provider", "保修服务商"],
  elapsed: ["Coverage Elapsed", "已过保修期"],
  expiresToday: ["Expires Today", "今日到期"],
  anniversaryHelp: [
    "Suggested end is one day before the anniversary of the start or purchase. Check your terms. Record any fees separately.",
    "建议到期日为保修开始日或购入日的周年日前一天。请核对条款，费用须单独记账。",
  ],

  phaseReminder: ["Pricing Reminder", "价格阶段提醒"],

  addTrial: ["Add Free Trial", "添加免费试用"],
  freeFrom: ["Free Access Starts", "免费试用开始日"],
  freeTrial: ["Free Trial", "免费试用"],
  trialEnd: ["Free Trial Ends", "免费试用结束"],
  promoEnd: ["Offer Ends", "优惠结束"],
  trialDays: ["Free Days", "免费天数"],
  setCharge: ["Set First Bill from Free Days", "按免费天数设置首期扣款日"],
  phaseHelp: [
    "The main price applies from the first bill. Free access ends the day before it. Each new price starts on the next charge after the specified duration. Leave a future amount blank only if unknown.",
    "主金额从首期扣款日起生效，免费试用截至前一天。下阶段在指定时长后的扣款日生效。未来金额未知时才留空。",
  ],
  newPrice: ["Add Price Change", "添加价格变更"],
  nextPrice: ["Next Price", "下一阶段金额"],
  durationBy: ["Previous Phase Length", "上一阶段时长"],
  cycles: ["Billing Cycles", "计费周期数"],
  byDate: ["Next Charge Date", "下阶段扣款日"],
  phaseLength: ["Duration", "时长"],
  phaseConflict: [
    "Check phase order, history and dates. Each boundary must match an existing bill. Resolve later corrections or decisions first.",
    "请检查阶段顺序、历史与日期。分界日必须是已有扣款日，请先处理后续日期修正或付款决定。",
  ],
  regularPrice: ["Regular Monthly Rate", "常规折合月成本"],
  nowPrice: ["Current Monthly Rate", "当前折合月成本"],
  intro: ["Introductory Price", "首期优惠"],
  promo: ["Promotional Price", "促销价格"],
  regular: ["Regular Price", "常规价格"],
  phaseNow: ["Current Phase", "当前阶段"],
  firstCharge: ["First Planned Charge", "首次计划扣款"],
  transition: ["Next Transition", "下次价格变化"],
  phasePreview: ["Planned Charges", "计划扣款"],
  notStarted: ["Not Started", "未开始"],

  nearCap: [
    "Storage is nearing a limit. Back up now. Payments and changes share 10,000 financial rows with item entries. Usage has 80,000 separate rows. All share 6 MiB.",
    "接近容量上限，请及时备份。付款、变价和物品收支共限 10,000 条，使用记录另限 80,000 条。合计限 6 MiB。",
  ],
  presets: ["Presets", "预设"],
  warranties: ["Warranties", "保修计划"],
  usage: ["Usage History", "使用记录"],
  phases: ["Pricing Phases", "价格阶段"],

  capacity: [
    "Capacity reached. Keep the previous backup. Limit 2 MiB of core records, 10,000 financial rows, 80,000 usage rows and 6 MiB overall. Nothing was truncated.",
    "已达容量上限，请保留原备份。主数据限 2 MiB，财务历史限 10,000 条，使用记录另限 80,000 条，合计限 6 MiB。未截断数据。",
  ],
  otherRecovery: ["Other Recovery", "其他回收"],
  lockRate: ["Keep Historical Quote with Record", "随记录保留历史报价"],
  lockHelp: [
    "Fetch this day in Preferences first. Clear a saved quote before changing the source or date.",
    "请先在业务设置中获取该日汇率。修改原币或日期前请先取消保留旧报价。",
  ],
  monthCash: ["Recorded Payments This Month", "本月实际付款"],
  monthMean: ["Average per Calendar Month", "每自然月平均"],
  cashTrend: ["Actual Payments by Month", "按月实际付款"],
  coverage: [
    "Recorded payments only. Average uses all calendar months touched, including partial months. Gaps mean no recorded amount. Months in range",
    "只统计已记录付款。平均值按区间覆盖的全部自然月计算，含不完整月份。断点表示没有已记录金额。覆盖月数",
  ],
  ranking: [
    "Daily costs ranked within each currency. Mixed amounts remain unranked. Recovery rows show positive receipts.",
    "日均成本按原币分别排名，混合币种不排名。回收明细按正数展示。",
  ],
  mixedItem: ["Mixed Currencies", "多币种"],
  historyCSV: ["History CSV", "明细 CSV"],
  ics: ["Export ICS", "导出 ICS"],
  includeAmount: ["Include Original Amounts", "包含原币金额"],
  icsHelp: [
    "Names are private. Importing again can create duplicates. Files do not sync. Leave lead days blank for no alarm. Alerts depend on the calendar client. The closed app cannot guarantee alerts.",
    "文件含私人名称，不会同步更新，重复导入可能产生重复事件。提前天数留空则不提醒，闹钟取决于日历客户端，应用关闭后不能保证提醒。",
  ],
  icsError: [
    "Select 1–367 days and 1–2,000 scheduled events with valid end dates. Optional lead is 0–365 days.",
    "请选择 1–367 天且含 1–2,000 个有有效结束日期的计划事件。可选提前天数为 0–365。",
  ],
  reminder: ["Reminder", "提醒"],
  eventCount: ["Events", "事件数"],
  legend: [
    "Underlined days have events. Select a name for details.",
    "带下划线的日期有事件。点击名称查看详情。",
  ],
  monthList: ["Month List", "本月列表"],
  values: ["Data Table", "数据表"],
  simulate: ["Cost Simulator", "成本模拟"],
  currentFX: ["Current Rate Estimate", "当前汇率估算"],
  incomplete: [
    "Incomplete coverage. No combined projection or target for",
    "汇率不完整，无法计算合计和目标",
  ],
  extra: ["Future Additional Cost", "未来额外费用"],
  saleGoal: ["Estimated Future Recovery", "预计未来回收"],
  target: ["Target Daily Cost", "目标日均成本"],
  horizon: ["Projected End Date", "预计持有至"],
  compare: ["Keep for Comparison", "保留本方案对比"],
  baseline: ["Actual Baseline", "实际基准"],
  requiredDays: ["Total Days Required", "所需总天数"],
  remaining: ["Days Remaining", "剩余天数"],
  achieved: ["Already Reached", "已达到目标"],
  curve: ["Daily Cost by Total Days", "总持有天数与日均成本"],
  hypothesis: [
    "Hypothetical only, including disposed items. Presets use acquisition anniversaries. Diamond marks actual cost. The line spreads projected net over total days. Dashed line marks the target. Changing basis clears comparisons.",
    "仅供模拟，已处置物品也不会重新持有。预设为购入周年日。菱形为实际值，实线为预计净成本按总天数分摊，虚线为目标。切换估值口径将清空对比。",
  ],
  entryDay: ["Entry Date", "明细日期"],
  deleteEntry: ["Delete Entry", "删除明细"],
  evict: ["Replaces oldest cached day", "将移除最早缓存的日期"],
  historyPrivacy: [
    "Frankfurter receives the selected date, IP and site origin. Dates can reveal timing. One USD batch per minute, last 30 requested days only. Backups include your manual rates and settlements, plus individually saved quotes, excluding daily batches.",
    "Frankfurter 可见所选日期、IP 和网站来源，日期可能透露活动时间。每分钟限一次美元批量请求，仅保留最近 30 个请求日。备份包含手动汇率和结算凭证，可单独保留报价，不含整批数据。",
  ],
  historyFX: ["Settlement or Historical Reference", "实际结算或历史参考"],
  fetchDay: ["Fetch Selected Day", "获取所选日期汇率"],
  settled: ["Actual Settlement", "实际结算金额"],
  settledOn: ["Settlement Date", "结算日期"],
  dayRate: ["Transaction Date Rate", "交易日汇率"],
  dayHelp: [
    "Positive rate per original unit for this date only. Clear it when changing date or currency.",
    "仅本交易日有效，填写每单位原币对应的正汇率。修改日期或币种时请清空。",
  ],
  settleError: [
    "Enter amount and date together. Zero must match zero. Same currency requires equal amounts.",
    "请同时填写结算金额及日期。零金额必须对应零，同币种金额须一致。",
  ],
  evidence: ["Settlement and Historical Rate", "结算与历史汇率"],
  entryKind: ["Entry Type", "明细类型"],
  maintenance: ["Maintenance", "维修"],
  accessory: ["Accessory", "配件"],
  otherCost: ["Other Cost", "其他费用"],
  refund: ["Refund", "退款"],
  resale: ["Resale", "出售收入"],
  entryHelp: [
    "Set disposal first for resale. Record one sale on that day. Edit or remove it here before changing disposal. Later refunds and recoveries are allowed.",
    "出售前先填写处置日，出售收入只记一次。修改处置前请先在明细中处理出售收入。处置后仍可补录退款与其他回收。",
  ],
  costHistory: ["Costs and Recoveries", "费用与回收"],
  addEntry: ["Add Entry", "添加明细"],
  historyLock: [
    "Resolve conflicting corrections or history first. Use a future change for new terms.",
    "请先处理冲突的修正或历史记录。调价或变更周期请使用未来变更。",
  ],
  projection: ["Next 12 Months · Scheduled", "未来 12 个月计划付款"],
  paidOn: ["Actual Payment Date", "实际付款日期"],
  cash: ["Amount Paid", "实付金额"],
  recordCash: ["Record Payment or Skip", "确认付款或跳过"],
  correctCash: ["Correct Record", "修正记录"],
  paid: ["Paid", "已付款"],
  skipped: ["Skipped", "已跳过"],
  startsOn: ["First Due Date", "首次应付日期"],
  revise: ["Change Future Terms", "变更本期及以后"],
  resetFuture: [
    "Resets the offset from this occurrence. Earlier bills stay unchanged.",
    "从本期起重置偏移，之前账单保持不变。",
  ],
  fromDay: ["From", "开始日期"],
  toDay: ["Through", "结束日期"],
  rangeHelp: [
    "Choose up to 3,661 days. Only scheduled occurrences can be recorded. History uses actual dates or the skipped due date.",
    "最多选择 3,661 天，仅能补录计划内账单。历史按实际付款日或跳过的应付日筛选。",
  ],
  unconfirmed: ["Unconfirmed", "待确认"],
  undo: ["Undo Record", "撤销记录"],
  undoHelp: [
    "Remove the decision and return this bill to the schedule?",
    "撤销付款或跳过记录，将本期恢复为未确认？",
  ],
  planDate: ["Scheduled", "计划应付"],
  paidTotal: ["All Recorded Payments", "累计实际付款"],
  noCash: ["No payments recorded.", "暂无实际付款。"],
  versions: ["Price and Cycle History", "价格与周期历史"],
  ledger: ["Scheduled Bills", "计划账单"],
  history: ["Payment History", "付款历史"],
  cascade: [
    "Delete this record and all associated history permanently? Archive to keep the history.",
    "永久删除此记录及全部相关历史？如需保留历史，请选择归档。",
  ],
  typeBreakdown: ["Monthly Cost by Type", "各类型折合月成本"],
  groupBy: ["Group By", "分组方式"],

  paymentMode: ["Payment Method", "付款方式"],
  autoDebit: ["Automatic Debit", "自动扣款"],
  manualPayment: ["Manual Payment", "手动付款"],
  finalBill: ["Final Bill", "到期停止"],
  billHelp: [
    "Use an estimated amount for variable bills. This schedule does not confirm payment.",
    "金额会变化时可填写预估值。计划账单不代表已付款。",
  ],

  footerRates: ["Rates", "汇率"],

  fxEmptyFailure: ["Refresh failed. Retry later.", "刷新失败，请稍后重试。"],

  targetLanguage: ["中", "EN"],

  unarchived: ["Not Archived", "未归档"],
  observation: ["Observation Date", "报价日期"],
  outOfRange: [
    "Some items are dated after today. Their costs are temporarily unavailable. Check your device date.",
    "部分物品的日期晚于今天，暂不计算其成本。请检查设备日期。",
  ],

  install: ["Installation and Storage", "安装与存储"],
  installInfo: [
    "First open online and wait for Offline Ready. Reopen from your chosen browser or installed app and check your records before going offline. Installation options and storage sharing vary by browser.",
    "请先联网打开，等到显示“可离线使用”。断网前，请从要使用的浏览器或已安装应用重新打开并核对记录。安装选项与存储共享因浏览器而异。",
  ],
  apple: [
    "On iPhone or iPad, open Safari, tap Share and choose Add to Home Screen if available.",
    "iPhone 或 iPad 请在 Safari 点“分享”，如有“添加到主屏幕”选项即可使用。",
  ],
  android: [
    "On Android, look for Install App or Add to Home Screen in the browser menu.",
    "Android 可在浏览器菜单中查找“安装应用”或“添加到主屏幕”。",
  ],
  desktop: [
    "On desktop, look for an install action in the address bar or browser menu. A bookmark also works.",
    "桌面端可在地址栏或浏览器菜单查找安装选项，也可添加书签。",
  ],
  persist: ["Request Persistent Storage", "申请持久存储"],
  kept: [
    "Persistent storage granted. Keep separate backups even with persistence.",
    "已获持久存储权限。仍需另存备份。",
  ],
  temporary: [
    "Storage is best effort. Your browser may remove records when space is low.",
    "当前为尽力保留模式。空间不足时，浏览器可能移除记录。",
  ],
  noPersist: [
    "Storage persistence is unavailable here. Keep independent backups.",
    "此环境无法申请持久存储。请另存备份。",
  ],

  id: ["ID", "标识"],

  csv: ["Export CSV", "导出 CSV"],
  sample: ["Add Examples", "添加示例"],
  sampleConfirm: [
    "Add fictional rent, subscription and item examples? Your existing records stay in place.",
    "添加虚构的租金、订阅和物品示例？现有记录将保留。",
  ],
  exampleRent: ["Example · Studio", "示例 · 工作室"],
  exampleSub: ["Example · Music", "示例 · 音乐订阅"],
  exampleItem: ["Example · Camera", "示例 · 相机"],
  exists: ["All examples are already present.", "示例已全部存在。"],
  clearAll: ["Clear All Data", "清空业务数据"],
  clearWarning: [
    "Export JSON first. Permanently delete all records and manual rates, reset categories and currency preferences and turn off automatic refresh? Device appearance and public caches stay in place.",
    "请先导出 JSON。永久删除所有记录和手动汇率、重置分类和货币偏好并关闭自动刷新？设备外观和公共缓存将保留。",
  ],
  exported: ["Last JSON Export Requested", "上次发起 JSON 导出"],
  backupHelp: [
    "Save a private copy off this device. Only JSON restores data. Both files contain plain text. Import CSV columns as text to preserve precision. Download requests cannot verify a saved copy.",
    "请在其他设备安全保管备份。仅 JSON 可恢复。两种文件均为明文。请将 CSV 列按文本读取以保留精度。发起下载不代表文件已保存。",
  ],
  collision: [
    "The same ID or currency pair has different values. Merge is blocked. Review local and incoming values before replacing all data.",
    "同一标识或货币对的内容不同，无法合并。全部替换前请核对本地值和导入值。",
  ],
  tooLarge: [
    "Merged data exceeds limits. Nothing has changed.",
    "合并数据超出上限，未做修改。",
  ],
  localValue: ["Local", "本地"],
  incoming: ["Incoming", "导入"],

  annualized: ["Annualized Recurring Cost", "周期支出年化成本"],
  payments: ["Scheduled Payments", "计划应付"],
  expires: ["Upcoming Expirations", "即将到期"],
  forecast: ["Scheduled Total", "计划应付合计"],
  windowDays: ["From Today", "从今天起"],
  seven: ["7 Days", "7 天"],
  thirty: ["30 Days", "30 天"],
  netActive: ["Net Cost of Owned Items", "持有物品净成本"],
  sumDaily: ["Combined Daily Ownership Cost", "持有日均成本合计"],
  breakdown: ["Monthly Cost by Category", "各分类折合月成本"],
  itemRates: ["Daily Cost by Item", "各物品日均成本"],
  nothing: ["No matching records.", "暂无符合条件的记录。"],
  unknownSum: ["Unknown amounts excluded", "未计入金额未知的记录"],
  more: ["Show More", "显示更多"],
  runHint: [
    "Includes ending commitments through their final billable or service day. Excludes refundable deposits and one-time charges.",
    "含即将结束的周期支出，计至计费或服务截止日。可退押金与一次性费用不计入。",
  ],
  termTotal: ["Ending Soon (Included)", "其中即将结束"],

  addItem: ["Add Item", "新增物品"],
  noItems: [
    "Track purchase and recovery to see your cost per day of ownership.",
    "记录购买与回收金额，查看持有期间的日均成本。",
  ],
  purchase: ["Purchase Price", "购买价格"],
  acquired: ["Acquired", "购入日期"],
  firstUse: ["First Used", "首次使用"],
  end: ["Disposal Date", "处置日期"],
  recovery: ["Actual Proceeds", "实际回收金额"],
  holding: ["Ownership Days", "持有天数"],
  itemDaily: ["Cost per Day Owned", "持有日均成本"],
  net: ["Net Cost", "净成本"],
  disposed: ["Sold or Retired", "已出售或停用"],
  ownershipHelp: [
    "Includes purchase and disposal days. This measures calendar ownership, independent of use.",
    "含购入和处置当天，按自然日计算，与实际使用次数无关。",
  ],
  disposalHelp: [
    "Choose a disposal date and enter actual proceeds only. Clear both before returning to Owned.",
    "请选择处置日期，仅填写实际回收款。改回持有中前，请先清空这两项。",
  ],
  dateAhead: [
    "This record is ahead of the local date. Check the device date. Original data retained.",
    "记录晚于当地日期，请检查设备日期。原始数据已保留。",
  ],

  editItem: ["Edit Item", "编辑物品"],

  subscription: ["Subscription", "订阅"],
  contract: ["Contract", "合同支出"],
  bill: ["Recurring Bill", "周期账单"],
  type: ["Type", "类型"],
  notes: ["Notes", "备注"],
  details: ["Details", "详情"],
  manageLink: ["Management Link", "管理链接"],
  invalidLink: [
    "Use an absolute HTTP or HTTPS address without credentials.",
    "请填写不含登录凭据的完整 HTTP 或 HTTPS 地址。",
  ],
  weekly: ["Weekly", "每周"],
  semiannual: ["Semiannually", "每半年"],
  annual: ["Annually", "每年"],
  custom: ["Custom", "自定义"],
  once: ["One-Time Prepaid", "一次性预付"],
  day: ["Days", "天"],
  week: ["Weeks", "周"],
  months: ["Months", "个月"],
  years: ["Years", "年"],
  count: ["Every", "每隔"],
  unit: ["Unit", "单位"],
  rule: ["Calendar Rule", "日历规则"],
  anchor: ["Anniversary", "按起始日"],
  last: ["Last Day of Month", "每月末日"],
  quarter: ["Calendar Quarter", "自然季度"],
  renewal: ["Renewal", "续订方式"],
  autoRenew: ["Automatic", "自动续订"],
  manualRenew: ["Manual", "手动续订"],
  none: ["No Renewal", "不再续订"],
  termHelp: [
    "For prepaid service, select both service dates. For a final cycle, set the last billable date separately. Access dates do not move payments.",
    "预付需选服务起止日期。不再续订时请单独指定计费截止日。服务期限不会移动付款日期。",
  ],
  serviceStart: ["Service Starts", "服务开始"],
  serviceEnd: ["Service Expires", "服务到期"],
  contractStart: ["Contract Starts", "合同开始"],
  contractEnd: ["Contract Ends", "合同到期"],
  billingEnd: ["Last Billable Date", "计费截止"],
  reminderDays: ["Reminder Lead (Days)", "提前提醒天数"],
  advanced: ["Dates and Options", "日期与更多选项"],
  badRange: [
    "Check start and end dates, prepaid term and final billing date.",
    "请检查起止日期、预付期限和计费截止日。",
  ],
  badSchedule: [
    "Check the interval and billing end. Dates must stay in order without duplicates. Calendar quarters start in Jan, Apr, Jul or Oct. Month-end requires the last day.",
    "请检查周期及计费截止日。应付日期须严格递增且不能重复。自然季度从 1、4、7、10 月开始，月末规则须选择月末日。",
  ],
  unknown: ["Amount Unknown", "金额未知"],
  trialHelp: [
    "Trial status keeps scheduled bills. For free access before the first bill use Pricing Phases. Leave unknown trial prices blank.",
    "试用状态保留计划账单。首期扣款前的免费试用请使用「价格阶段」。试用价格未知时留空。",
  ],
  prepaidDaily: ["Prepaid per Service Day", "预付日均成本"],
  all: ["All", "全部"],
  filters: ["Search and Filters", "搜索与筛选"],
  sort: ["Sort By", "排序"],
  expiry: ["Earliest Expiry", "最早到期"],
  price: ["Price by Currency", "按原币分组比较金额"],
  status: ["Status", "状态"],
  archive: ["Archive", "归档"],
  unarchive: ["Unarchive", "取消归档"],
  deleteWarning: [
    "Delete this record permanently? This cannot be undone.",
    "永久删除此记录？操作不可撤销。",
  ],
  adjust: ["Adjust Payment Date", "调整应付日期"],
  nominal: ["Nominal Date", "原计划日期"],
  effective: ["Effective Due Date", "实际应付日期"],
  scope: ["Apply to", "调整范围"],
  single: ["This Occurrence Only", "仅调整本次"],
  future: ["This and Future Occurrences", "调整本次及以后"],
  offset: ["Fixed Offset Every Cycle", "每个周期使用相同偏移"],
  keep: ["Keep Existing Offset", "保留原偏移"],
  offsetHelp: [
    "Re-anchoring resets the offset unless retained. Dates below include overrides. No payment is recorded.",
    "重设起始日默认清零偏移。下列日期已包含单次修正，不代表已付款。",
  ],
  resetSingle: ["Reset This Override", "重置本次修正"],
  resetOffset: ["Reset Ongoing Offset", "重置后续偏移"],
  confirmRule: [
    "Change the calendar rule for this and future dates?",
    "是否更改本次及以后的日历规则？",
  ],
  corrections: ["Date Corrections", "日期修正"],
  conflictDates: [
    "Resolve this override or later revisions first. Dates must stay distinct, in order and within the billing term.",
    "请先处理本次单独修正或后续修订。日期须在计费期限内严格递增，不得重复。",
  ],
  replaceSchedule: ["Replace Schedule", "替换计划"],
  resetRules: [
    "Changing the original schedule affects the corrections shown below. Confirm removal of those corrections before saving, or cancel to keep them.",
    "原计划变更会影响以下修正。请明确确认移除这些修正后再保存，或取消以保留。",
  ],
  offsetDays: ["Offset in Days", "偏移天数"],
  outstanding: ["Track as Outstanding", "标为待付"],
  stopTracking: ["Stop Tracking Outstanding Bill", "取消待付标记"],
  unverified: ["Unverified", "未核实"],
  previous: ["Previous Bill", "上期应付"],
  outstandingHelp: [
    "Only a bill you mark as outstanding can be overdue. Clear its marker before changing the original schedule or renewal mode.",
    "仅手动标为待付的账单会显示逾期。变更原计划或续订方式前请先取消标记。",
  ],

  addCategory: ["Add Category", "新增分类"],
  editCategory: ["Edit Category", "编辑分类"],
  symbol: ["Icon", "图标"],
  calendar: ["Calendar", "日历"],
  remove: ["Delete", "删除"],
  reassign: ["Move Records to on Deletion", "删除时将记录移至"],
  reassignWarning: [
    "Move all linked records, including archived ones, and delete this category?",
    "将全部关联记录（含已归档）移入所选分类并删除此分类？",
  ],
  dateFormat: ["Date Format", "日期格式"],
  localizedDate: ["Local", "本地格式"],
  isoDate: ["YYYY-MM-DD", "年-月-日"],

  optional: ["Optional", "可选"],
  deposit: ["Refundable Deposit", "可退押金"],

  general: ["General", "常规"],
  preferences: ["Preferences", "业务"],
  manage: ["Manage Currencies", "管理货币"],
  entry: ["Default Entry Currency", "默认录入货币"],
  display: ["Display Currency", "显示基准货币"],
  mode: ["Cost Display", "成本显示"],
  original: ["Original", "原币"],
  converted: ["Converted", "折算"],
  mixed: ["Mixed", "混合"],
  fiat: ["Currencies", "法币及地区货币"],
  crypto: ["Payment Cryptoassets", "支付类加密货币"],
  protect: [
    "Choose another entry or display currency before disabling it. Existing amounts stay unchanged.",
    "停用默认录入或显示基准货币前，请先更换选择。已有金额保持不变。",
  ],
  fx: ["Exchange Rates", "汇率"],
  autoFX: ["Auto Update", "自动更新"],
  requestFX: ["Refresh Rates", "刷新汇率"],
  lastFX: ["Last Fetch", "上次获取"],
  observed: ["Observation Dates", "报价日期"],
  manual: ["Manual Rates", "手动汇率"],
  addRate: ["Add Rate", "添加汇率"],
  editRate: ["Edit Rate", "编辑汇率"],
  resetRate: ["Reset Rate", "重置汇率"],
  resetMessage: [
    "Remove this override and use available reference rates?",
    "移除此手动汇率并使用可用参考汇率？",
  ],
  fromCurrency: ["From Currency", "原币"],
  toCurrency: ["To Currency", "目标货币"],
  rate: ["Rate per Unit", "每单位汇率"],
  manualHelp: [
    "Manual rates override the exact direction until reset. No automatic inverse.",
    "手动汇率仅覆盖指定方向，持续生效至重置，不自动取倒数。",
  ],
  badRate: [
    "Enter a positive decimal with up to 18 integer and 24 fractional digits.",
    "请输入正数，整数最多 18 位，小数最多 24 位。",
  ],
  duplicateRate: [
    "Choose different currencies. Edit an existing pair instead of adding it twice.",
    "两种货币必须不同。已有货币对请直接编辑。",
  ],
  networkInfo: [
    "Frankfurter v2 · Daily USD reference rates. Refresh sends no records. Your IP is visible to the service. Estimates may differ from settlement.",
    "Frankfurter v2 · 每日美元参考汇率。刷新不发送记录，服务方可见你的 IP。估算可能与结算不同。",
  ],
  fxFailed: [
    "Refresh failed. Previous rates retained.",
    "刷新失败，已保留原汇率。",
  ],
  fxSaved: ["Rates Updated", "汇率已更新"],
  refreshing: ["Fetching rates…", "正在获取汇率…"],
  throttled: [
    "Please wait a minute between refreshes.",
    "两次刷新请至少间隔一分钟。",
  ],
  cacheError: [
    "Rate storage unavailable. Original records are unaffected.",
    "汇率存储不可用，原始记录不受影响。",
  ],
  noFetch: ["No rates fetched", "尚未获取汇率"],
  online: ["Online", "在线"],
  offlineFX: ["Offline", "离线"],
  partialFX: ["Partial Estimate", "部分折算"],
  missingFX: ["Excluded from conversion", "未折算"],
  oldFX: ["Outdated rates", "汇率已过期"],
  veryOldFX: [
    "Very old rates · Approximation only",
    "汇率严重过期，仅供粗略估算",
  ],
  referenceFX: ["Reference Estimate", "参考估算"],
  noRate: ["Rate Unavailable", "无可用汇率"],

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
  ...categoryNames,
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
    "Add a subscription, rent or another scheduled expense to see upcoming bills.",
    "添加订阅、租金或其他周期支出，查看应付计划。",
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
    "All amounts on this record will be cleared. Enter the new amount separately.",
    "此记录的所有金额将清空，请重新输入新币种的金额。",
  ],
  pick: ["Choose Date", "选择日期"],
  date: ["Billing Anchor", "计费起始日"],
  invalidDate: ["Choose an available date.", "请选择有效日期。"],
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
export let dateStyle =
  read("date-format") === "isoDate" ? "isoDate" : "localizedDate";
export function setDateStyle(value: string) {
  if (!write("date-format", value)) return false;
  dateStyle = value;
  return true;
}
export function formatDate(d: string) {
  if (dateStyle === "isoDate") return d;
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
