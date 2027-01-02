import { eventCalendar } from "./src/ui/date";
import { chart } from "./src/ui/chart";
import "./src/styles/base.css";
import "./src/gallery.css";
import {
  button,
  el,
  field,
  fileInput,
  iconButton,
  languageToggle,
  labels,
  numberInput,
  radios,
  searchInput,
  state,
  textArea,
  textInput,
  toggle,
} from "./src/ui/elements";
import { pureSelect, comboBox, type Option } from "./src/ui/select";
import { confirmDialog, dialog } from "./src/ui/dialog";
import { moneyInput } from "./src/ui/money";
import { dateInput } from "./src/ui/date";
import { versionRow } from "./src/ui/version";
import {
  panel,
  card,
  list,
  infoRow,
  notice,
  badge,
  metric,
  moneyDisplay,
} from "./src/ui/display";
import {
  languages,
  localized as local,
  lang,
  setLanguage,
  t,
} from "./src/i18n";
import { theme, setTheme } from "./src/app/preferences";
import tokens from "./src/styles/tokens.css?raw";
const main = document.querySelector("main")!;
main.className = "gallery stack";
let session = new AbortController();
function show() {
  session.abort();
  session = new AbortController();
  document.title = local("Component Gallery", "控件展示室");
  const section = (title: string, ...controls: HTMLElement[]) =>
    card("section", el("h3", "", title), ...controls);
  const launch = button(
    local("Nested Dialogs", "多级弹窗"),
    () => example(1, launch),
    "primary toolbar",
    "add",
  );
  launch.dataset.testid = "nested";
  const events = button(t("calendar"), () =>
    eventCalendar("2027-01-02", {
      trigger: events,
      content: el("small", "", t("legend")),
      action: button(t("today"), () => {}),
      render: () => new Map([["2027-01-02", t("paid")]]),
    }),
  );
  function example(level: number, trigger: HTMLElement) {
    const title = local("Edit Example", "编辑示例");
    const d = dialog({
      id: "example" + level,
      title: level === 1 ? title : title.repeat(8),
      trigger,
      dirty: () => name.value !== "Demo",
    });
    const name = textInput("Demo"),
      nested = button(local("Open Child", "打开子弹窗"), () =>
        example(level + 1, nested),
      );
    nested.dataset.testid = "child";
    const date = dateInput({
      value: "2027-01-01",
      today: "2027-01-01",
      min: "2026-12-10",
      max: "2028-02-29",
      optional: true,
      disabled: (v) => v === "2027-01-02",
    });
    const fail = notice("alert");
    d.body.append(
      field(title, name).root,
      date.root,
      ...(() => {
        const money = moneyInput("KWD", "19.901");
        return [money.root, money.linked(t("deposit"), "1.123").root];
      })(),
    );
    if (level < 3) d.body.append(nested);
    d.body.append(exampleCombo(true));
    d.body.append(
      ...Array.from({ length: 7 }, () => field(t("search"), textArea()).root),
      fail,
    );
    d.right.append(
      d.cancel,
      button(
        t("save").repeat(level === 1 ? 1 : 7),
        () => {
          d.pending(true);
          fail.replaceChildren(state("loading"));
          setTimeout(() => {
            if (!d.signal.aborted) {
              d.pending(false);
              fail.textContent = t("error");
              fail.scrollIntoView();
            }
          }, 450);
        },
        "primary",
      ),
    );
  }
  const bad = field(t("amount"), textInput("12.123"));
  bad.report(t("invalid"));
  const disabled = button(t("loading"), () => {}, "primary");
  disabled.disabled = true;
  disabled.setAttribute("aria-busy", "true");
  const ro = textInput("USD 999,999,999.99");
  ro.readOnly = true;
  const currencySelect = pureSelect(
    [
      { value: "JPY", label: local("JPY · Japanese Yen", "JPY · 日元") },
      {
        value: "KWD",
        label: local("KWD · Kuwaiti Dinar", "KWD · 科威特第纳尔"),
      },
    ],
    "JPY",
  ).control;
  const examples: Option[] = [
    { value: "home", label: t("home"), icon: "items", group: t("categories") },
    {
      value: "blocked",
      label: t("digital"),
      disabled: true,
      group: t("categories"),
    },
    { value: "other", label: t("other"), group: t("categories") },
    {
      value: "long",
      label: local(
        "A Very Long Choice for Testing Narrow Screens",
        "用于验证窄屏布局的超长选项",
      ).repeat(3),
      group: t("items"),
    },
    { value: "a", label: t("name") },
    { value: "b", label: t("name") },
  ];
  function exampleCombo(custom: boolean) {
    const result = el("output", "hint");
    const combo = comboBox({
      items: examples,
      custom,
      leading: custom ? "edit" : undefined,
      arrow: custom,
      change: (v) => {
        result.textContent = v
          ? "custom" in v
            ? local("Custom · ", "自定义 · ") + v.custom
            : local("Preset · ", "预设 · ") + v.preset
          : "";
      },
    });
    return el(
      "div",
      "field",
      field(custom ? t("search") : t("category"), combo.input, "", combo.root)
        .root,
      result,
    );
  }
  const icons = pureSelect(examples, "home", undefined, "overview").control;
  const unavailable = pureSelect(examples, "other").control;
  unavailable.disabled = true;
  const invalid = field(t("category"), pureSelect([], "").control);
  invalid.report(t("invalid"));
  const year = pureSelect({ start: 1000, end: 9999 }, "2027").control;
  const palette = el(
    "details",
    "card",
    el("summary", "", local("Design Tokens", "设计变量")),
  );
  const style = getComputedStyle(document.documentElement);
  for (const key of new Set(tokens.match(/--[\w-]+(?=:)/g))) {
    const value = style.getPropertyValue(key),
      swatch = el("span", "badge", key + " " + value);
    if (value.trim().startsWith("#")) {
      const chip = el("span", "swatch");
      chip.style.setProperty("--sample", value);
      swatch.prepend(chip);
    }
    palette.append(swatch);
  }
  const locked = comboBox({ items: examples, leading: "edit" });
  locked.input.disabled = true;
  const lockedToggle = toggle(t("light"), true, true);
  lockedToggle.querySelector("input")!.disabled = true;
  const readonly = textArea(t("privacy"));
  readonly.disabled = true;
  const upload = fileInput(t("importData"), ".json");
  const confirm = button(
    t("discard"),
    () => confirmDialog(t("dirty"), t("lost"), () => {}, t("discard"), confirm),
    "danger",
  );
  const states = list(
    ...(
      [
        "ready",
        "latest",
        "preparing",
        "checking",
        "downloading",
        "update",
        "applying",
        "unavailable",
        "checkFailed",
      ] as const
    ).map((value) => {
      const row = versionRow(() => {}, session.signal);
      row.update(value);
      return row.root;
    }),
  );
  const focusTarget = textInput();
  const focus = button(local("Focus Field", "聚焦输入框"), () =>
    focusTarget.focus(),
  );
  const toolbar = pureSelect(
    ["CNY", "USDT", "USDC"].map((value) => ({ value, label: value })),
    "USDT",
    undefined,
    undefined,
    "toolbar",
  ).control;
  toolbar.setAttribute("aria-label", t("currency"));
  main.replaceChildren(
    el(
      "div",
      "split",
      el("h1", "", "LifeCost"),
      el("span", "badge", local("Component Gallery", "控件展示室")),
    ),
    el(
      "div",
      "row",
      radios(t("language"), languages, lang, (v) => {
        setLanguage(v);
        show();
      }),
      radios(t("theme"), labels("system", "light", "dark"), theme, (v) => {
        setTheme(v);
        show();
      }),
    ),
    section(
      local("Actions", "操作"),
      el(
        "div",
        "row",
        launch,
        button(t("save"), () => {}, "primary"),
        button(t("cancel"), () => {}),
        button(t("clear"), () => {}, "quiet compact"),
        button(t("discard"), () => {}, "danger"),
        disabled,
        iconButton("calendar", t("pick"), () => {}),
      ),
      el(
        "div",
        "row",
        ...(
          [
            "close",
            "settings",
            "overview",
            "recurring",
            "items",
            "insights",
            "edit",
            "prev",
            "next",
          ] as const
        ).map((i) => iconButton(i, t(i), () => {}, "compact")),
      ),
    ),
    section(
      local("Money and Dates", "金额与日期"),
      events,
      chart(
        t("curve"),
        [-1n, 0n, 2n].map((n, i) => ({
          label: String(i),
          value: { n, d: 1n },
        })),
        (v) => String(v.n),
      ),
      el("div", "metric", "CNY 999,999,999.99"),
      el("div", "amount", "KWD −999,999,999,999,999,999,999.999"),
      moneyInput("CNY", "999999999.99").root,
      moneyInput("JPY", "").root,
      field(t("currency"), currencySelect).root,
      field(
        local(
          "Long Currency Name · United States Dollar",
          "长币种名称 · 美利坚合众国美元",
        ),
        ro,
      ).root,
      dateInput({ today: "2027-01-01", value: "2024-02-29" }).root,
      el(
        "div",

        "past-calendar",
        button(
          t("acquired"),
          () =>
            dateInput({
              today: "2027-01-02",
              value: "2027-01-02",
              max: "2027-01-02",
            }).open.click(),
          "secondary",
          "calendar",
        ),
      ),
    ),
    section(
      local("Select and ComboBox", "下拉框与组合输入框"),
      field(t("category"), icons).root,
      exampleCombo(true),
      exampleCombo(false),
      field(t("category"), unavailable).root,
      invalid.root,
      field(
        t("year"),
        year,
        local(
          "Type a year or use the arrow keys. Press Enter to choose or Escape to cancel.",
          "输入年份数字或使用方向键，按回车选择，按 Esc 取消。",
        ),
      ).root,
    ),
    section(
      local("Fields and States", "字段与状态"),
      bad.root,
      searchInput().root,
      numberInput(t("year"), "integer", 1000, 9999).root,
      numberInput(t("month"), "decimal", 0, 12, 0.5).root,
      toggle(t("confirm")),
      toggle(t("dark"), false, true),
      radios(t("theme"), labels("dark", "light"), "dark", () => {}, false),
      state("empty"),
      state("loading"),
      state("error", t("error"), show),
    ),
    section(
      local("Layout and Feedback", "布局与反馈"),
      metric("monthlyRate", 1200n, "CNY"),
      panel(
        "field",
        infoRow(t("name"), badge("active")),
        infoRow(t("serviceEnd"), "2027-01-31"),
        infoRow(t("category"), badge("overdue")),
      ),
      list(
        infoRow(badge("expired"), badge("due")),
        notice("status", t("saved")),
        notice("alert", t("error")),
      ),
      confirm,
      upload.trigger,
      upload.input,
      lockedToggle,
      field(t("category"), locked.input, "", locked.root).root,
      field(t("name"), readonly).root,
      focus,
      field(t("search"), focusTarget, t("privacy")).root,
      button(local("Very Long Action", "超长操作文字").repeat(9), () => {}),
    ),
    section(t("version"), states),
    section(
      t("currency"),
      el(
        "div",
        "row",
        toolbar,
        languageToggle(() => {
          setLanguage(lang === "en" ? "zh-CN" : "en");
          show();
        }).control,
      ),
      moneyInput("ETH", "0.000000000000000001").root,
    ),
    section(
      t("phases"),
      panel(
        "field",
        infoRow(t("trialEnd"), "2027-01-08"),
        infoRow(t("regularPrice"), moneyDisplay(1999n, "USD")),
      ),
      toggle(t("selectRecords")),
      infoRow(t("perUse"), moneyDisplay(1n, "ETH")),
      infoRow(t("warrantyEnd"), "2028-02-29"),
    ),
    palette,
  );
}
show();
