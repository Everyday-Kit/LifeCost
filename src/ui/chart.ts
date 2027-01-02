import type { Fraction } from "../domain/money";
import { button, el, plotSurface } from "./elements";
import { infoRow } from "./display";
import { t } from "../i18n";
export type Point = {
  label: string;
  value: Fraction | null;
  x?: number;
  actual?: boolean;
};
export function chart(
  title: string,
  points: Point[],
  format: (v: Fraction) => string,
  target?: Fraction,
) {
  const node = el("figure", "field", el("figcaption", "control-label", title));
  if (!points.length || points.length > 128 || !points.some((p) => p.value)) {
    node.append(t("nothing"));
    return node;
  }
  const svg = plotSurface(title),
    table = el("div", "field");
  table.hidden = true;
  const toggle = button(t("values"), () => {
    table.hidden = !table.hidden;
    toggle.setAttribute("aria-expanded", String(!table.hidden));
  });
  toggle.setAttribute("aria-expanded", "false");
  const numeric = (v: Fraction) => Number(v.n) / Number(v.d);
  const data = points.flatMap((p) => (p.value ? [numeric(p.value)] : []));
  if (target) data.push(numeric(target));
  const min = Math.min(0, ...data),
    max = Math.max(0, ...data);
  const y = (v: number) => 120 - (108 * (v - min)) / (max - min || 1);
  const x = (p: Point, i: number) =>
    10 + 300 * (p.x ?? (points.length === 1 ? 0.5 : i / (points.length - 1)));
  function draw(d: string, cls: string) {
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("d", d);
    path.setAttribute("class", cls);
    svg.append(path);
  }
  draw("M10 " + y(0) + "H310", "axis");
  if (target) draw("M10 " + y(numeric(target)) + "H310", "goal");
  let line = "",
    join = false;
  points.forEach((p, i) => {
    table.append(infoRow(p.label, p.value ? format(p.value) : "—"));
    if (!p.value) {
      join = false;
      return;
    }
    const a = x(p, i),
      b = y(numeric(p.value));
    if (p.actual)
      draw("M" + a + " " + (b - 5) + "l5 5 -5 5 -5 -5Z", "observed");
    else {
      line += (join ? "L" : "M") + a + " " + b;
      join = true;
      draw("M" + a + " " + b + "h0", "dot");
    }
  });
  if (line) draw(line, "series");
  const ordered = points
    .filter((p) => p.value)
    .sort((a, b) => numeric(a.value!) - numeric(b.value!));
  node.append(
    infoRow(format(ordered[0].value!), format(ordered.at(-1)!.value!)),
    svg,
    infoRow(points[0].label, points.at(-1)!.label),
    toggle,
    table,
  );
  return node;
}
