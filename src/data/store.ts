import { ahead } from "../domain/cost.ts";
import {
  volume,
  usageLimit,
  historyBytes,
  coreBytes,
  maxBytes,
  decode,
  encode,
  futureFacts,
} from "../backup/codec.ts";
import { empty, type Data } from "../domain/model.ts";
export type Snapshot = { near?: boolean; revision: number; data: Data };
const database = "lifecost-local";
const channel = "lifecost-invalidate";
export function reassign(data: Data, from: string, to = "other") {
  if (
    from === "other" ||
    from === to ||
    ![from, to].every((id) => data.categories.some((c) => c.id === id))
  )
    throw Error("category");
  const result = structuredClone(data);
  result.categories = result.categories.filter((c) => c.id !== from);
  for (const x of [
    ...result.expenses,
    ...result.items,
    ...(result.presets ?? []),
  ])
    if (x.categoryId === from) x.categoryId = to;
  return result;
}
// A single bounded snapshot gives restore and category reassignment one commit point.
// Revision comparison belongs inside the same transaction to reject stale editors.
export function connect(
  today: () => string,
  changed: () => void,
  unavailable: () => void,
) {
  const bus =
    typeof BroadcastChannel === "function"
      ? new BroadcastChannel(channel)
      : null;
  if (bus) bus.onmessage = changed;
  function notify() {
    if (bus) bus.postMessage("changed");
    else
      try {
        localStorage.setItem(channel, crypto.randomUUID());
      } catch {
        /* foreground reload also checks revision */
      }
  }
  function storage(e: StorageEvent) {
    if (e.key === channel) changed();
  }
  return new Promise<Repository>((resolve, reject) => {
    let blocked = false;
    const request = indexedDB.open(database, 2);
    request.onblocked = () => {
      blocked = true;
      bus?.close();
      reject(Error("blocked"));
    };
    request.onerror = () => {
      bus?.close();
      reject(request.error);
    };
    request.onupgradeneeded = (e) => {
      const db = request.result;
      if (blocked) {
        request.transaction!.abort();
        return;
      }
      if (e.oldVersion === 0)
        db.createObjectStore("state").put(
          { revision: 0, raw: encode(empty(), today()) },
          "current",
        );
      else {
        // v1 pilot stored the validated JSON envelope directly, without a write generation.
        const s = request.transaction!.objectStore("state"),
          old = s.get("current");
        old.onsuccess = () => {
          try {
            decode(old.result, today());
            s.put({ revision: 0, raw: old.result }, "current");
          } catch {
            request.transaction!.abort();
          }
        };
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      if (blocked) {
        db.close();
        return;
      }
      window.addEventListener("storage", storage);
      function close() {
        db.close();
        bus?.close();
        window.removeEventListener("storage", storage);
      }
      db.onversionchange = db.onclose = () => {
        close();
        unavailable();
      };
      function transact(write?: { revision: number; data: Data }) {
        return new Promise<Snapshot>((ok, fail) => {
          const day = today(),
            raw = write ? encode(write.data, day, true) : null;
          const tx = db.transaction("state", write ? "readwrite" : "readonly"),
            store = tx.objectStore("state"),
            get = store.get("current");
          let result: Snapshot, reason: unknown;
          get.onsuccess = () => {
            try {
              const row = get.result;
              if (
                !row ||
                !Number.isSafeInteger(row.revision) ||
                row.revision < 0
              )
                throw Error("invalid state");
              const data = decode(row.raw, day, true);
              if (write && raw) {
                if (row.revision !== write.revision) throw Error("conflict");
                // A future local date is allowed only for an unchanged,
                // previously saved observation after a timezone change.
                // encode already validated these exact immutable bytes before the transaction.
                const next: Data = JSON.parse(raw).data;
                const existing = futureFacts(data, day);
                for (const fact of futureFacts(next, day))
                  if (!existing.has(fact)) throw Error("date");
                for (const x of next.items)
                  if (ahead(x, day)) {
                    const prior = data.items.find((v) => v.id === x.id);
                    if (
                      !prior ||
                      prior.acquired !== x.acquired ||
                      prior.end !== x.end ||
                      prior.firstUse !== x.firstUse
                    )
                      throw Error("date");
                  }
                for (const m of next.fx.manual)
                  if (
                    m.date > day &&
                    !data.fx.manual.some(
                      (old) =>
                        old.source === m.source &&
                        old.base === m.base &&
                        old.date === m.date &&
                        old.rate === m.rate,
                    )
                  )
                    throw Error("date");
                store.put({ revision: row.revision + 1, raw }, "current");
                result = {
                  revision: row.revision + 1,
                  data: next,
                };
              } else result = { revision: row.revision, data };
              const v = volume(result.data),
                bytes = raw ?? row.raw;
              result.near =
                v.usage >= usageLimit * 0.9 ||
                v.financial >= 9000 ||
                (bytes.length >= maxBytes * 0.3 &&
                  coreBytes(result.data) >= maxBytes * 0.9) ||
                (bytes.length > historyBytes * 0.3 &&
                  new TextEncoder().encode(bytes).length >= historyBytes * 0.9);
            } catch (error) {
              reason = error;
              try {
                tx.abort();
              } catch {
                fail(error);
              }
            }
          };
          tx.onabort = () => fail(reason ?? tx.error ?? Error("aborted"));
          tx.oncomplete = () => {
            ok(result);
            if (write) notify();
          };
        });
      }
      resolve({
        read: () => transact(),
        write: (revision, data) => transact({ revision, data }),
        close,
      });
    };
  });
}
export type Repository = {
  read: () => Promise<Snapshot>;
  write: (revision: number, data: Data) => Promise<Snapshot>;
  close: () => void;
};
