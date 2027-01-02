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
  return { root, input, report };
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
