import { historicalCache } from "./history.ts";
import { active, isActive } from "../domain/catalog.ts";
import { ratio, type Quotes } from "../domain/fx.ts";
import { valid } from "../domain/dates.ts";
import { parseQuotes, requestRates, utcDay } from "./provider.ts";

type Cache = {
  version: 1;
  provider: "Frankfurter v2";
  anchor: "USD";
  quotes: Quotes;
  fetchedAt: number;
  lastAttemptAt: number;
  failures: number;
  received: number;
};
const blank = (): Cache => ({
  version: 1,
  provider: "Frankfurter v2",
  anchor: "USD",
  quotes: {},
  fetchedAt: 0,
  lastAttemptAt: 0,
  failures: 0,
  received: 0,
});
function verify(c: Cache) {
  if (
    c?.version !== 1 ||
    c.provider !== "Frankfurter v2" ||
    c.anchor !== "USD" ||
    !c.quotes ||
    Array.isArray(c.quotes) ||
    typeof c.quotes !== "object" ||
    ![c.fetchedAt, c.lastAttemptAt, c.failures, c.received].every(
      (x) => Number.isSafeInteger(x) && x >= 0,
    )
  )
    throw Error("cache");
  for (const [code, q] of Object.entries(c.quotes)) {
    if (
      !isActive(code) ||
      code === "USD" ||
      !valid(q.date) ||
      !Number.isSafeInteger(q.fetchedAt) ||
      q.fetchedAt > c.fetchedAt ||
      q.date > utcDay(q.fetchedAt)
    )
      throw Error("cache");
    ratio(q.rate);
  }
  return c;
}
export function delay(c: Cache, now: number, manual: boolean) {
  const retry =
    manual || !c.failures
      ? 60000
      : Math.min(6 * 3600000, 900000 * 2 ** (c.failures - 1));
  return Math.max(
    0,
    c.lastAttemptAt ? c.lastAttemptAt + retry - now : 0,
    !manual && c.fetchedAt ? c.fetchedAt + 86400000 - now : 0,
  );
}
// Read eligibility and reserve a time slot inside the same cross-tab
// transaction. No IDB transaction stays open over a network round trip.
function transaction(update?: (c: Cache) => boolean) {
  return new Promise<Cache>((resolve, reject) => {
    const open = indexedDB.open("lifecost-fx", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("rates");
    open.onerror = open.onblocked = () => reject(Error("cache"));
    open.onsuccess = () => {
      const db = open.result,
        tx = db.transaction("rates", update ? "readwrite" : "readonly"),
        store = tx.objectStore("rates");
      db.close();
      let current: Cache;
      tx.onabort = () => reject(Error("cache"));
      tx.oncomplete = () => resolve(current);
      const get = store.get("latest");
      get.onsuccess = () => {
        try {
          current = verify(get.result ?? blank());
          const last = current.fetchedAt;
          if (!update?.(current)) return;
          store.put(current, "latest");
          if (current.fetchedAt !== last) {
            // One observation set per fetch day. Automatic IDB key order is chronological for ISO dates.
            store.put(current, utcDay(current.fetchedAt));
            const keys = store.getAllKeys(IDBKeyRange.upperBound("9999-12-31"));
            keys.onsuccess = () => {
              for (const key of keys.result.slice(0, -30)) store.delete(key);
            };
          }
        } catch {
          tx.abort();
        }
      };
    };
  });
}

export type FetchState =
  | "idle"
  | "refreshing"
  | "fxFailed"
  | "throttled"
  | "fxSaved"
  | "cacheError"
  | "disconnected";
export function exchange(changed: () => void) {
  const history = historicalCache(changed);
  void history.load();
  let current = blank(),
    status: FetchState = "idle",
    running: AbortController | undefined,
    auto = false,
    ready = false,
    timer = 0;
  const channel =
    typeof BroadcastChannel === "function"
      ? new BroadcastChannel("lifecost-fx")
      : null;
  function publish(s: FetchState) {
    status = s;
    changed();
  }
  function schedule() {
    clearTimeout(timer);
    if (!ready || !auto || !navigator.onLine || document.hidden || running)
      return;
    const ms = delay(current, Date.now(), false);
    timer = window.setTimeout(
      () => void refresh(false),
      Math.min(ms || (status === "cacheError" ? 900000 : 0), 86400000),
    );
  }
  async function load() {
    try {
      const next = await transaction();
      if (next.lastAttemptAt >= current.lastAttemptAt) current = next;
      ready = true;
      if (!running) publish(current.failures ? "fxFailed" : "idle");
    } catch {
      ready = true;
      publish("cacheError");
    }
    schedule();
  }
  async function refresh(manual = true) {
    if (running || (!manual && !auto)) return;
    if (!navigator.onLine) {
      publish("disconnected");
      return;
    }
    const controller = new AbortController();
    running = controller;
    const timeout = setTimeout(() => controller.abort(), 10000);
    let reserved = false;
    const now = Date.now();
    try {
      current = await transaction((c) => {
        if (controller.signal.aborted || delay(c, now, manual)) return false;
        c.lastAttemptAt = now;
        reserved = true;
        return true;
      });
      if (!reserved) {
        if (manual) publish("throttled");
        return;
      }
      if (controller.signal.aborted) return;
      publish("refreshing");
      try {
        const text = await requestRates(controller.signal);
        const fetchedAt = Date.now();
        const parsed = parseQuotes(text, fetchedAt, current.quotes);
        controller.signal.throwIfAborted();
        current = await transaction((c) => {
          if (c.lastAttemptAt !== now || controller.signal.aborted)
            return false;
          Object.assign(c, parsed, { fetchedAt, failures: 0 });
          return true;
        });
        publish(current.fetchedAt === fetchedAt ? "fxSaved" : "idle");
      } catch {
        current = await transaction((c) => {
          if (c.lastAttemptAt !== now) return false;
          c.failures = Math.min(8, c.failures + 1);
          return true;
        });
        publish("fxFailed");
      }
      channel?.postMessage("changed");
    } catch {
      publish("cacheError");
    } finally {
      clearTimeout(timeout);
      running = undefined;
      ready = true;
      schedule();
    }
  }
  if (channel) channel.onmessage = load;
  window.addEventListener("online", load);
  window.addEventListener("offline", () => {
    running?.abort();
    publish("disconnected");
    schedule();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) void load();
    else schedule();
  });
  return {
    history,
    load,
    refresh,
    get cache() {
      return current;
    },
    get status() {
      return status;
    },
    get possible() {
      return Object.keys(active).length - 1;
    },
    enable(value: boolean) {
      if (value === auto) return;
      auto = value;
      if (!value) {
        running?.abort();
        history.cancel();
      }
      schedule();
    },
  };
}
export type Exchange = ReturnType<typeof exchange>;
