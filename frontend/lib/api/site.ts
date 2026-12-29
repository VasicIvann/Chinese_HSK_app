/** Anonymous visit counters, the feedback form, and what the admin reads of both. */

import { apiRequest, apiUrl } from "@/lib/api/client";
import { getLanguage } from "@/lib/i18n/language";

// --- visits -----------------------------------------------------------------------------

type Arrival = { referrer: string; utm: string };
/** Where this browser came from; only in memory: nothing is written on the visitor's device. */
let arrival: Arrival | null = null;
let signupSent = false;

/** Off on local copies of the site, so that they never count. */
function counting(): boolean {
  if (typeof window === "undefined" || navigator.webdriver) return false;
  return process.env.NEXT_PUBLIC_COUNT_VISITS === "1" || /(^|\.)hsktrainer\.com$/.test(window.location.hostname);
}

function send(body: Record<string, unknown>) {
  // text/plain: no CORS preflight. keepalive: also sent when the page is being left.
  fetch(apiUrl("/v1/visits"), {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify(body),
    keepalive: true,
    credentials: "omit",
  }).catch(() => undefined);
}

function host(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

export function countPage(path: string): void {
  if (!counting()) return;
  let entry = false;
  if (!arrival) {
    const referrer = host(document.referrer);
    const utm = (new URLSearchParams(window.location.search).get("utm_source") ?? "").slice(0, 60);
    arrival = { referrer: referrer === window.location.hostname ? "" : referrer, utm };
    const navigation = performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined;
    // A reload, the "back" button or a second tab opened from the site is not a new visit.
    entry = (navigation?.type ?? "navigate") === "navigate" && referrer !== window.location.hostname;
  }
  send({ path, entry, ...arrival, mobile: window.innerWidth < 768, language: getLanguage() });
}

/** A new account was created: counted once, with where the visit came from (never who). */
export function countSignup(): void {
  if (!counting() || signupSent) return;
  signupSent = true;
  send({ path: "/", signup: true, ...(arrival ?? { referrer: "", utm: "" }) });
}

// --- feedback ---------------------------------------------------------------------------

export const FEEDBACK_KINDS = ["problem", "idea", "praise"] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

export type FeedbackBody = { kind: FeedbackKind; message: string; email?: string; page: string; website: string };

export function postFeedback(body: FeedbackBody) {
  return apiRequest<void>("/v1/feedback", { method: "POST", body });
}

const OPEN_FEEDBACK = "hsk:feedback";
export function openFeedback(): void {
  window.dispatchEvent(new Event(OPEN_FEEDBACK));
}
export function onOpenFeedback(listener: () => void): () => void {
  window.addEventListener(OPEN_FEEDBACK, listener);
  return () => window.removeEventListener(OPEN_FEEDBACK, listener);
}

// --- admin ------------------------------------------------------------------------------

export type FeedbackItem = {
  id: number;
  kind: FeedbackKind;
  message: string;
  email: string | null;
  page: string;
  language: string;
  created_at: string;
  resolved: boolean;
};

export const TRAFFIC_PERIODS = [7, 30, 90] as const;
export type TrafficPeriod = (typeof TRAFFIC_PERIODS)[number];
type Counted = { key: string; count: number };

export type Traffic = {
  days: number;
  per_day: { day: string; visits: number; pages: number; signups: number; active: number }[];
  visits: number;
  pages_seen: number;
  pages: Counted[];
  sources: Counted[];
  devices: Counted[];
  languages: Counted[];
  signup_sources: Counted[];
  funnel: { signups: number; practised: number; came_back: number };
  exercises: { section: string; sets: number; questions: number; people: number }[];
  ai: { spent_today: number; budget: number };
};

export function getTraffic(days: TrafficPeriod) {
  return apiRequest<Traffic>(`/v1/admin/traffic?days=${days}`);
}
export function getAdminFeedback() {
  return apiRequest<FeedbackItem[]>("/v1/admin/feedback");
}
export function patchAdminFeedback(id: number, resolved: boolean) {
  return apiRequest<FeedbackItem>(`/v1/admin/feedback/${id}`, { method: "PATCH", body: { resolved } });
}
