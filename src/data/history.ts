import { valid } from "../domain/dates.ts";
import { isActive } from "../domain/catalog.ts";
import { ratio, type Quotes } from "../domain/fx.ts";
import { parseQuotes, requestRates, utcDay } from "./provider.ts";
type Batch = {
  day: string;
  provider: "Frankfurter v2";
  fetchedAt: number;
  quotes: Quotes;
};
type History = { last: number; batches: Batch[] };
// Separate from the latest-rate snapshots. Retain immutable batches until explicit eviction.
function transaction(change?: (h: History) => void) {
  return new Promise<History>((ok, fail) => {
    const db = indexedDB.open("lifecost-history", 1);
    db.onupgradeneeded = () => db.result.createObjectStore("history");
    db.onerror = db.onblocked = () => fail(Error("cache"));
    db.onsuccess = () => {
      const tx = db.result.transaction(
          "history",
          change ? "readwrite" : "readonly",
        ),
        store = tx.objectStore("history"),
        request = store.get("days");
      db.result.close();
      let h: History;
      tx.onabort = () => fail(Error("cache"));
      tx.oncomplete = () => ok(h);
      request.onsuccess = () => {
        try {
          h = request.result ?? { last: 0, batches: [] };
          if (
            !Number.isSafeInteger(h.last) ||
            !Array.isArray(h.batches) ||
            h.batches.length > 30
          )
            throw Error();
          for (const b of h.batches) {
            if (
              !valid(b.day) ||
              b.provider !== "Frankfurter v2" ||
              !Number.isSafeInteger(b.fetchedAt) ||
              b.day > utcDay(b.fetchedAt) ||
              b.fetchedAt > Date.now()
            )
              throw Error();
            for (const [code, q] of Object.entries(b.quotes)) {
              if (
                !isActive(code) ||
                !valid(q.date) ||
                q.date > b.day ||
                q.fetchedAt !== b.fetchedAt
              )
                throw Error();
              ratio(q.rate);
            }
          }
          if (change) {
            change(h);
            store.put(h, "days");
          }
        } catch {
          tx.abort();
        }
      };
    };
  });
}
export function historicalCache(changed: () => void) {
  let batches: Batch[] = [],
    pending: AbortController | undefined;
  const bus =
    typeof BroadcastChannel === "function"
      ? new BroadcastChannel("lifecost-history")
      : null;
  async function load() {
    try {
      batches = (await transaction()).batches;
      changed();
    } catch {
      /* Missing cache never enables a fallback to current prices. */
    }
  }
  if (bus) bus.onmessage = load;
  const cancel = () => pending?.abort();
  window.addEventListener("offline", cancel);
  async function request(day: string, signal: AbortSignal) {
    if (
      !valid(day) ||
      day > utcDay(Date.now()) ||
      pending ||
      signal.aborted ||
      !navigator.onLine
    )
      throw Error();
    const c = (pending = new AbortController()),
      now = Date.now(),
      timeout = setTimeout(() => c.abort(), 10000);
    signal.addEventListener("abort", cancel, { once: true });
    try {
      let reserved = false;
      const h = await transaction((h) => {
        if (h.batches.some((b) => b.day === day) || now - h.last < 60000)
          return;
        h.last = now;
        reserved = true;
      });
      if (!reserved) {
        batches = h.batches;
        return batches.some((b) => b.day === day) ? "fxSaved" : "throttled";
      }
      c.signal.throwIfAborted();
      const raw = await requestRates(c.signal, day),
        fetchedAt = Date.now(),
        { quotes } = parseQuotes(raw, fetchedAt, {}, day);
      batches = (
        await transaction((h) => {
          if (c.signal.aborted || h.last !== now) throw Error();
          h.batches = [
            { day, provider: "Frankfurter v2" as const, fetchedAt, quotes },
            ...h.batches,
          ].slice(0, 30);
        })
      ).batches;
      bus?.postMessage("changed");
      changed();
      return "fxSaved";
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener("abort", cancel);
      pending = undefined;
    }
  }
  return {
    load,
    cancel,
    request,
    get batches() {
      return batches;
    },
    quotes: (day: string) => batches.find((b) => b.day === day)?.quotes ?? {},
  };
}
