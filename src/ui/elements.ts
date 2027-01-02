import { t, type Key } from "../i18n";
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls = "",
  ...children: (Node | string)[]
) {
  const node = document.createElement(tag);
  node.className = cls;
  node.append(...children);
  return node;
}
const paths = {
  housing: "M3 11l9-8 9 8M5 10v11h14V10m-9 11v-7h4v7",
  utilities:
    "M12 2C9 7 5 10 5 14a7 7 0 0 0 14 0c0-4-4-7-7-12M9 14a3 3 0 0 0 3 3",
  telecom:
    "M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0M8 16a6 6 0 0 1 8 0M12 20h.1",
  subscriptions: "M3 5h18v14H3zM10 9l5 3-5 3z",
  software: "M8 7l-5 5 5 5m8-10 5 5-5 5M14 4l-4 16",
  cloud: "M7 19a5 5 0 0 1-1-10 7 7 0 0 1 13 2 4 4 0 0 1-1 8z",
  transport: "M4 11l2-6h12l2 6M3 11h18v7H3zM6 18v2m12-2v2M6 14h2m8 0h2",
  insurance: "M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 11l3 3 5-5",
  health: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z",
  education: "M2 8l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6m4-3v8",
  food: "M4 3v6q3 4 6 0V3M7 3v18m12 0V3q-5 3-4 11h4",
  fitness: "M3 9v6m3-9v12m12-12v12m3-9v6M6 12h12",
  pets: "M6 17q6-12 12 0c2 7-3 2-6 2s-8 5-6-2M4 9v2m5-7v3m6-3v3m5 2v2",
  finance: "M3 9l9-6 9 6zM6 12v5m6-5v5m6-5v5M3 20h18",
  devices: "M11 16H3V4h18v4M7 20h4m-2-4v4m5-9h7v10h-7z",
  accessories: "M8 3v5m8-5v5M5 8h14v3a7 7 0 0 1-14 0zM12 18v3",
  appliances: "M5 2h14v20H5zM5 7h14M8 4.5h1m3 5.5a4.5 4.5 0 1 0 .1 0",
  furniture: "M5 11V6q0-2 2-2h10q2 0 2 2v5M3 10h4v4h10v-4h4v9H3zM5 19v2m14-2v2",
  household: "M3 10h18l-2 10H5zM7 10l3-6m7 6-3-6M10 14v2m4-2v2",
  office: "M3 7h18v13H3zM8 7V4h8v3M3 12h18m-10 0v2h2v-2",
  apparel: "M8 3q4 7 8 0l6 4-3 5-2-1v10H7V11l-2 1-3-5z",
  outdoors: "M2 20L11 4l5 9 2-3 4 10zM8 10l3 2 3-2",
  photo: "M3 7h5l2-3h4l2 3h5v13H3zM12 10a3.5 3.5 0 1 0 .1 0",
  gaming: "M8 6h8q4 0 5 9t-6 1H9q-7 8-6-1t5-9M6 11h4m-2-2v4m7-2h.1m2 2h.1",
  travel: "M5 6h14v14H5zM9 6V3h6v3M9 10v6m6-6v6M7 20v2m10-2v2",
  children:
    "M3 11h18a9 9 0 0 1-18 0M3 11V3a8 8 0 0 1 8 8m9 0 2-4M7 19v2m10-2v2",
  collectibles: "M3 9l5-5h8l5 5-9 12zM3 9h18m-9 12L9 9l3-5 3 5z",

  down: "M5 9l7 7 7-7",
  tick: "M5 12l5 5L20 7",
  close: "M6 6l12 12M6 18L18 6",
  add: "M12 4v16M4 12h16",
  prev: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  calendar: "M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8 14h2m4 0h2m-8 3h2",
  settings: "M3 7h5m4 0h9M3 17h9m4 0h5M8 5h4v4H8zm4 10h4v4h-4z",
  overview: "M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z",
  recurring:
    "M4 10a8 8 0 0114-3l2 2m0-5v5h-5M20 14a8 8 0 01-14 3l-2-2m0 5v-5h5",
  items: "M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10",
  insights: "M4 20V10m8 10V4m8 16v-8",
  edit: "M4 16L16 4l4 4L8 20H4zM13 7l4 4",
};
export type Icon = keyof typeof paths;
export function icon(id: Icon) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"),
    p = document.createElementNS(svg.namespaceURI, "path");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  p.setAttribute("d", paths[id]);
  svg.append(p);
  return svg;
}
type ButtonKind =
  | "secondary"
  | "primary"
  | "danger"
  | "quiet"
  | "quiet compact"
  | "primary toolbar"
  | "version-link"
  | "rate-link"
  | "pure-select";
type IconSize = "" | "compact" | "compact quiet" | "toolbar";
export function button(
  label: string,
  action: () => void,
  kind: ButtonKind | `square ${IconSize}` = "secondary",
  glyph?: Icon,
) {
  const b = el("button", kind, label);
  b.type = "button";
  b.onclick = action;
  if (glyph) b.prepend(icon(glyph));
  return b;
}
export function iconButton(
  id: Icon,
  label: string,
  action: () => void,
  size: IconSize = "",
) {
  const b = button("", action, `square ${size}`, id);
  b.setAttribute("aria-label", label);
  b.title = label;
  return b;
}
// Keep the action mounted across language changes, including keyboard focus.
export function languageToggle(action: () => void) {
  const control = button("", action, "square toolbar");
  const glyph = el("span", "language-glyph");
  glyph.setAttribute("aria-hidden", "true");
  control.append(glyph);
  function update() {
    control.title = t("switchLanguage");
    control.setAttribute("aria-label", control.title);
    glyph.textContent = t("targetLanguage");
  }
  update();
  return { control, update };
}
export function state(
  kind: "loading" | "empty" | "error",
  message: string | HTMLElement[] = t(kind),
  retry?: () => void,
) {
  const p = el(
    "div",
    "state",
    ...(typeof message === "string" ? [message] : message),
  );
  p.setAttribute("role", kind === "error" ? "alert" : "status");
  if (retry) p.append(button(t("retry"), retry));
  return p;
}
let seq = 0;
export function field(
  label: string,
  input: HTMLElement,
  help = "",
  content: HTMLElement = input,
) {
  input.id = "control-" + ++seq;
  const title = el("label", "", label);
  title.htmlFor = input.id;
  const hint = el("small", "", help),
    error = el("small");
  hint.id = input.id + "-help";
  error.id = input.id + "-error";
  error.setAttribute("role", "alert");
  input.setAttribute("aria-describedby", hint.id + " " + error.id);
  const root = el("div", "field", title, content, hint, error);
  function report(text = "") {
    error.textContent = text;
    input.setAttribute("aria-invalid", String(!!text));
    return !text;
  }
  input.addEventListener("input", () => report());
  return { root, input, report, caption: title };
}
export function textInput(value = "", type = "text") {
  const a = el("input");
  a.type = type;
  a.value = value;
  return a;
}
// A file picker stays inside its owning session. The visible trigger is a
// normal button, while the hidden native input retains platform permissions.
export function fileInput(label: string, accept: string) {
  const input = textInput("", "file");
  input.hidden = true;
  input.accept = accept;
  input.setAttribute("aria-label", label);
  return { input, trigger: button(label, () => input.click()) };
}
export function submitButton(form: HTMLFormElement, label: string) {
  const submit = button(label, () => {}, "primary");
  submit.type = "submit";
  submit.setAttribute("form", form.id);
  return submit;
}
export function textArea(value = "") {
  const a = el("textarea");
  a.value = value;
  return a;
}
export function searchInput() {
  const a = textInput("", "search");
  return field(
    t("search"),
    a,
    "",
    el(
      "div",
      "row",
      a,
      iconButton("close", t("clear"), () => {
        a.value = "";
        a.dispatchEvent(new Event("input", { bubbles: true }));
        a.focus();
      }),
    ),
  );
}
export function numberInput(
  label: string,
  mode: "integer" | "decimal",
  min: number,
  max: number,
  step = 1,
) {
  const a = textInput();
  a.inputMode = mode === "integer" ? "numeric" : "decimal";
  const f = field(label, a);
  function check() {
    const v = Number(a.value);
    return f.report(
      /^-?\d+(\.\d+)?$/.test(a.value) &&
        v >= min &&
        v <= max &&
        (mode === "decimal" || Number.isSafeInteger(v)) &&
        Math.abs((v - min) / step - Math.round((v - min) / step)) < 1e-9
        ? ""
        : t("invalid"),
    );
  }
  a.onblur = check;
  return { ...f, control: a, check };
}
export function toggle(label: string, checked = false, switchMode = false) {
  const a = textInput("", "checkbox");
  a.checked = checked;
  if (switchMode) a.setAttribute("role", "switch");
  return el("label", "row", a, label);
}
export function group(label: string, ...children: HTMLElement[]) {
  return el("fieldset", "stack", el("legend", "", label), ...children);
}
export function radios(
  label: string,
  options: Record<string, string>,
  value: string,
  change: (v: string) => void,
  segments = true,
  repeatSelection = false,
) {
  const name = "choice-" + ++seq,
    box = el("div", segments ? "segments" : "row");
  for (const [v, title] of Object.entries(options)) {
    const a = textInput(v, "radio");
    a.name = name;
    a.checked = value === v;
    // Clicking an already checked locale default can explicitly pin it.
    if (repeatSelection) a.onclick = () => change(v);
    else a.onchange = () => change(v);
    box.append(el("label", "row", a, el("span", "", title)));
  }
  return group(label, box);
}
export function labels(...keys: Key[]) {
  return Object.fromEntries(keys.map((k) => [k, t(k)]));
}
// SVG layout uses dimensionless viewBox coordinates. Money never flows back from pixels.
export function plotSurface(label: string) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 320 132");
  svg.classList.add("chart");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", label);
  return svg;
}
