export type Civil = string;
export const first = "1000-01-01",
  last = "9999-12-31";
export const pad = (n: number) => String(n).padStart(2, "0");
export function daysIn(y: number, m: number) {
  return [
    31,
    y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ][m - 1];
}
export function valid(d: unknown): d is Civil {
  if (typeof d !== "string" || !/^\d{4}-\d\d-\d\d$/.test(d) || d < first)
    return false;
  const [y, m, a] = parts(d);
  return a >= 1 && a <= daysIn(y, m);
}
export function civil(d: string) {
  if (!valid(d)) throw RangeError("civil");
  return d;
}
export function parts(d: Civil) {
  return d.split("-").map(Number);
}
export function date(y: number, m: number, d: number) {
  return civil(y + "-" + pad(m) + "-" + pad(d));
}
// UTC noon is only an internal Gregorian day index. Never interpret a civil value as a local instant.
function noon(d: Civil) {
  const [y, m, a] = parts(civil(d));
  return Date.UTC(y, m - 1, a, 12);
}
export function weekday(d: Civil) {
  return new Date(noon(d)).getUTCDay();
}
export function diff(a: Civil, b: Civil) {
  return (noon(b) - noon(a)) / 86400000;
}
export function inclusive(a: Civil, b: Civil) {
  if (a > b) throw RangeError("range");
  return diff(a, b) + 1;
}
export function move(
  d: Civil,
  n: number,
  unit: "day" | "week" | "month" | "year" = "day",
  end = false,
) {
  if (!Number.isSafeInteger(n)) throw RangeError("step");
  const [y, m, a] = parts(civil(d));
  if (unit === "day" || unit === "week") {
    const v = new Date(noon(d) + 86400000 * n * (unit === "week" ? 7 : 1));
    return date(v.getUTCFullYear(), v.getUTCMonth() + 1, v.getUTCDate());
  }
  // Always use the original day. Iterating from a February clamp loses day 31.
  const total = y * 12 + m - 1 + n * (unit === "year" ? 12 : 1),
    yy = Math.floor(total / 12),
    mm = (total % 12) + 1;
  return date(yy, mm, end ? daysIn(yy, mm) : Math.min(a, daysIn(yy, mm)));
}
