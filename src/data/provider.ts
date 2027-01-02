import { isActive, type Active } from "../domain/catalog.ts";
import { ratio, type Quotes } from "../domain/fx.ts";
import { valid } from "../domain/dates.ts";

export const endpoint = "https://api.frankfurter.dev/v2/rates?base=USD";
const maxBytes = 96 * 1024;
export const utcDay = (time: number) =>
  new Date(time).toISOString().slice(0, 10);

// Quote JSON numeric tokens before parsing, skipping strings (including escapes).
// This prevents losing significant digits in engines without JSON.parse context.
function decimalToken(token: string) {
  const [digits, exponent = "0"] = token.toLowerCase().split("e");
  const [whole, fraction = ""] = digits.split(".");
  const point = whole.length + Number(exponent);
  if (
    !Number.isInteger(point) ||
    point > 18 ||
    point < -23 ||
    digits.length > 44
  )
    throw Error("range");
  const all = whole + fraction;
  if (point <= 0) return "0." + "0".repeat(-point) + all;
  const integer = all
    .padEnd(point, "0")
    .slice(0, point)
    .replace(/^0+(?=\d)/, "");
  return integer + (point < all.length ? "." + all.slice(point) : "");
}
export function parseQuotes(
  text: string,
  now: number,
  previous: Quotes = {},
  day = utcDay(now),
) {
  if (text.length > maxBytes) throw Error("size");
  const rows = JSON.parse(
    text.replace(
      /"(?:[^"\\]|\\.)*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/g,
      (t) => (t.startsWith('"') ? t : JSON.stringify(decimalToken(t))),
    ),
  );
  if (!Array.isArray(rows) || !rows.length || rows.length > 512)
    throw Error("rows");
  const quotes = { ...previous },
    seen = new Set<string>(),
    accepted = new Set<Active>();
  for (const row of rows) {
    const { quote, base, date, rate } = row;
    if (
      base !== "USD" ||
      typeof quote !== "string" ||
      !/^[A-Z0-9]{2,12}$/.test(quote) ||
      seen.has(quote) ||
      !valid(date) ||
      date > utcDay(now) ||
      date > day
    )
      throw Error("quote");
    seen.add(quote);
    const { n, d } = ratio(rate);
    if (quote === "USD" && n !== d) throw Error("identity");
    if (!isActive(quote) || quote === "USD") continue;
    if ((previous[quote]?.date ?? "") > date) continue;
    quotes[quote] = { date, rate, fetchedAt: now };
    accepted.add(quote);
  }
  if (!accepted.size) throw Error("empty");
  return { quotes, received: accepted.size };
}

export async function requestRates(signal: AbortSignal, day?: string) {
  if (day !== undefined && (!valid(day) || day > utcDay(Date.now())))
    throw Error("date");
  const response = await fetch(day ? endpoint + "&date=" + day : endpoint, {
    method: "GET",
    signal,
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer",
    cache: "no-store",
  });
  if (
    !response.ok ||
    !response.body ||
    Number(response.headers.get("Content-Length")) > maxBytes
  )
    throw Error("response");
  const reader = response.body.getReader(),
    decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0,
    text = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > maxBytes) {
      void reader.cancel();
      throw Error("size");
    }
    text += decoder.decode(value, { stream: true });
  }
}
