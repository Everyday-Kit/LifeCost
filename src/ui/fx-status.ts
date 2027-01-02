import { t } from "../i18n";
import type { Exchange } from "../data/fx-cache";
export function fetchInfo(service: Exchange) {
  const { cache, status } = service;
  return [
    t(navigator.onLine ? "online" : "offlineFX"),
    status !== "idle" ? t(status) : "",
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
