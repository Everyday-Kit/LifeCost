import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { relative } from "node:path";
import ts from "typescript";
import postcss from "postcss";
import { styles, literal } from "../scripts/ui-audit.mjs";

// Check syntax, not comments, translated strings or arbitrary variable names.
function markup(path, source) {
  const errors = [];
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  const report = (n, why) =>
    errors.push(
      path +
        ":" +
        (file.getLineAndCharacterOfPosition(n.getStart()).line + 1) +
        " " +
        why,
    );
  const callNames = new Set(["el", "createElement"]);
  function visit(node) {
    if (ts.isImportSpecifier(node) && node.propertyName?.text === "el")
      callNames.add(node.name.text);
    if (ts.isCallExpression(node)) {
      const expr = node.expression;
      const name = ts.isPropertyAccessExpression(expr)
        ? expr.name.text
        : expr.getText();
      const arg = node.arguments[0];
      const tag =
        arg && ts.isStringLiteralLike(arg) ? arg.text.toLowerCase() : "";
      if (
        callNames.has(name) &&
        /^(input|textarea|select|button|label|fieldset|dialog)$/.test(tag)
      ) {
        const owner = tag === "dialog" ? "dialog" : "elements";
        if (path !== "src/ui/" + owner + ".ts")
          report(node, "use shared " + owner + " for " + tag);
      }
      if (name === "showModal" && path !== "src/ui/dialog.ts")
        report(node, "use dialog()");
      if (
        ["alert", "prompt", "confirm"].includes(name) &&
        (ts.isIdentifier(expr) || expr.getText().startsWith("window."))
      )
        report(node, "use shared feedback");
      if (
        name === "createElementNS" &&
        path !== "src/ui/elements.ts" &&
        node.arguments[1]?.getText().match(/^['"]svg['"]$/)
      )
        report(node, "use icon()");
      if (name === "setAttribute" && tag === "style")
        report(node, "inline CSS");
    }
    if (ts.isPropertyAccessExpression(node)) {
      const sample =
        path === "gallery.ts" &&
        node.name.text === "style" &&
        ts.isCallExpression(node.parent.parent) &&
        node.parent.getText() === "chip.style.setProperty" &&
        node.parent.parent.arguments[0]?.getText() === '"--sample"';
      if (
        node.name.text === "style" &&
        !["src/ui/select.ts", "src/ui/dialog.ts", "src/ui/popup.ts"].includes(
          path,
        ) &&
        !sample
      )
        report(node, "move presentation to CSS");
      if (
        ["innerHTML", "outerHTML", "insertAdjacentHTML"].includes(
          node.name.text,
        )
      )
        report(node, "compose DOM nodes");
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return errors;
}
const control =
  /(?:^|[^.\w-])(?:button|label|input|select|textarea|dialog|fieldset|legend|svg)(?![\w-])|\.(?:badge|card|panel|segments|combo|pure-select|option-list|control-label|dialog-body|version-row)\b|\[role\s*=/;
function stylesheet(path, sheet) {
  const errors = [];
  const registry = path === "src/styles/tokens.css";
  const external = !path.startsWith("src/styles/");
  const add = (node, message) =>
    errors.push(path + ":" + node.source.start.line + " " + message);
  sheet.walkRules((r) => {
    if (/#[\w-]+/.test(r.selector)) add(r, "avoid ID specificity");
    if (external && control.test(r.selector))
      add(r, "layout belongs on a wrapper");
    const seen = new Set();
    r.each((d) => {
      if (d.type !== "decl") return;
      if (seen.has(d.prop)) add(d, "duplicate property " + d.prop);
      seen.add(d.prop);
      if (
        d.important &&
        !(
          path === "src/styles/global.css" &&
          r.selector === "[hidden]" &&
          d.prop === "display" &&
          d.value === "none"
        )
      )
        add(d, "unexpected !important");
      if (
        !registry &&
        (d.value.match(literal) ||
          (/^(font-weight|stroke-width|line-height)$/.test(d.prop) &&
            /^\d/.test(d.value)))
      )
        add(d, "use a token for " + d.prop);
      if (external && d.prop.startsWith("--")) add(d, "local token override");
      if (
        path.startsWith("src/features/") &&
        /^(?:color|font|background|border|outline|box-shadow|text-shadow|line-height|transition)(?:-|$)/.test(
          d.prop,
        )
      )
        add(d, "use a shared variant");
    });
  });
  return errors;
}
test("shared DOM ownership and shell markup", () => {
  for (const name of readdirSync("src", { recursive: true })
    .filter((n) => n.endsWith(".ts"))
    .map((n) => "src/" + n)
    .concat("gallery.ts")) {
    assert.deepEqual(markup(name, readFileSync(name, "utf8")), []);
  }
  for (const name of ["index.html", "gallery.html"])
    assert.doesNotMatch(
      readFileSync(name, "utf8"),
      /<(?:dialog|input|select|button|textarea|style)\b|\sstyle\s*=/i,
    );
});
test("CSS ownership and token discipline", () => {
  for (const sheet of styles()) {
    const path = relative(process.cwd(), sheet.source.input.file).replaceAll(
      "\\",
      "/",
    );
    assert.deepEqual(stylesheet(path, sheet), []);
  }
});
test("ownership checks reject drift and allow layout, data and geometry", () => {
  const page = "src/features/example.ts",
    css = "src/features/example.css";
  for (const bad of [
    'el("button")',
    'document.createElement("input")',
    'import {el as h} from "../ui/elements";h("dialog")',
    "d.showModal()",
    'a.style.height="1px"',
    'window.confirm("x")',
    "a.innerHTML=x",
  ])
    assert.ok(markup(page, bad).length, bad);
  assert.deepEqual(
    markup(
      page,
      '// el("button")\nbutton(t("save"),save); const value="12px";',
    ),
    [],
  );
  for (const bad of [
    ".x button{height:var(--normal)}",
    ".x{color:var(--text)}",
    ".x{margin:7px}",
    ".x{display:grid!important}",
    ".x{--radius:0}",
    ".x{gap:0;gap:0}",
  ])
    assert.ok(stylesheet(css, postcss.parse(bad)).length, bad);
  assert.deepEqual(
    stylesheet(
      css,
      postcss.parse(".rows{display:grid;gap:var(--s2);width:100%}"),
    ),
    [],
  );
});
