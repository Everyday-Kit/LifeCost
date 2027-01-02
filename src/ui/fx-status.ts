import { t } from "../i18n";
import type { Exchange } from "../data/fx-cache";
// Include retained legs from earlier batches. A receipt timestamp says
// nothing about the day a particular reference rate was observed.
export function observations(service: Exchange) {
  const dates = Object.values(service.cache.quotes)
    .map((q) => q.date)
    .sort();
  if (!dates.length) return t("noFetch");
  return dates[0] === dates.at(-1) ? dates[0] : dates[0] + " – " + dates.at(-1);
}

export function feedback({ status, cache }: Exchange) {
  if (status === "idle") return "";
  if (status === "fxFailed" && !cache.fetchedAt) return t("fxEmptyFailure");
  return t(status);
}

export function fetchInfo(service: Exchange) {
  const { cache } = service;
  return [
    t(navigator.onLine ? "online" : "offlineFX"),
    feedback(service),
    cache.fetchedAt ? t("observed") + " · " + observations(service) : "",
    cache.fetchedAt
      ? t("lastFX") +
        " " +
        new Date(cache.fetchedAt).toLocaleString(
          document.documentElement.lang,
        ) +
        " · " +
        cache.received +
        "/" +
        service.possible
      : t("noFetch"),
  ]
    .filter(Boolean)
    .join(" · ");
}
