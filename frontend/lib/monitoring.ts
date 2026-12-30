/**
 * Error reports to Sentry (website side). Off without a DSN.
 *
 * Privacy (see /privacy): no session replay, no performance tracing, no IP address, no
 * user e-mail, no query strings; breadcrumbs keep only page changes, so typed text
 * and API answers never leave the browser.
 */
import * as Sentry from "@sentry/browser";

/** Public DSN of the "hsk-web" Sentry project (not a secret). Empty = off. */
export const SENTRY_DSN =
  process.env.NEXT_PUBLIC_SENTRY_DSN ??
  "https://e6e73617dc5358d796c88a7179c411a7@o4512622156054528.ingest.de.sentry.io/4512622180827216";

let started = false;

export function initMonitoring(): void {
  if (started || !SENTRY_DSN || typeof window === "undefined") return;
  started = true;
  Sentry.init({
    dsn: SENTRY_DSN,
    environment: /^(www\.)?hsktrainer\.com$/.test(window.location.hostname) ? "production" : "preview",
    tracesSampleRate: 0,
    // Collect nothing personal: no user info (IP), cookies, headers, bodies, query strings
    // (e-mailed links carry a token).
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
    beforeSend: (event) => {
      if (event.request?.url) event.request.url = event.request.url.split("?")[0];
      if (event.request) delete event.request.query_string;
      return event;
    },
    beforeBreadcrumb: (crumb) => {
      if (crumb.category !== "navigation") return null;
      for (const key of ["from", "to"]) {
        const value = crumb.data?.[key];
        if (typeof value === "string") crumb.data![key] = value.split("?")[0];
      }
      return crumb;
    },
    // Noise from browser extensions and network hiccups, not bugs of the site.
    ignoreErrors: ["ResizeObserver loop", "Failed to fetch", "NetworkError", "Load failed", "AbortError"],
    denyUrls: [/extensions\//i, /^chrome:\/\//i, /^moz-extension:\/\//i, /^safari-extension:\/\//i],
  });
}

export function reportError(error: unknown): void {
  if (!started) return;
  Sentry.captureException(error);
}
