import { getReminder, postDevice, postTestReminder, putReminder, removeDevice, type Reminder } from "@/lib/api/reminders";
import { inIosApp, nativeReminder } from "@/lib/native";
import { isApple, isStandalone } from "@/lib/pwa";

/** Notifications of this browser or phone. The time of the reminder is on the account. */

export type PushSupport =
  | "ok"
  /** iPhone and iPad: only once the site is on the home screen. */
  | "install"
  /** Refused earlier: only the settings of the browser can change that. */
  | "blocked"
  | "no";

export function pushSupport(): PushSupport {
  if (typeof window === "undefined") return "no";
  if (inIosApp()) return "ok";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return isApple() && !isStandalone() ? "install" : "no";
  }
  return Notification.permission === "denied" ? "blocked" : "ok";
}

const SYNC_KEY = "hsk.reminderSync";
const SYNC_EVERY = 24 * 60 * 60 * 1000;

function bytes(key: string): Uint8Array<ArrayBuffer> {
  const raw = atob(key.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function text(buffer: ArrayBuffer | null): string {
  return btoa(String.fromCharCode(...new Uint8Array(buffer ?? new ArrayBuffer(0))))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function registration(): Promise<ServiceWorkerRegistration> {
  await navigator.serviceWorker.register("/sw.js");
  return navigator.serviceWorker.ready;
}

async function subscribe(key: string): Promise<void> {
  const { pushManager } = await registration();
  let subscription = await pushManager.getSubscription();
  // Made with an older key of the server: useless.
  if (subscription && text(subscription.options.applicationServerKey) !== key) {
    await subscription.unsubscribe();
    subscription = null;
  }
  if (!subscription) {
    try {
      subscription = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
    } catch {
      throw new PushUnreachable();
    }
  }
  await postDevice({ endpoint: subscription.endpoint, p256dh: text(subscription.getKey("p256dh")), auth: text(subscription.getKey("auth")) });
  remember();
}

function remember() {
  try {
    localStorage.setItem(SYNC_KEY, String(Date.now()));
  } catch {
    // storage blocked: done again at the next visit
  }
}

export class PushRefused extends Error {}
/** The push service of the browser does not answer: blocked in China for Chrome, or private browsing. */
export class PushUnreachable extends Error {}

/** The same reminder as an event of the calendar, every day: works without any push service. */
export function calendarReminder(time: string, title: string, now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, "0");
  const day = `${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}`;
  // No time zone: the clock of the phone, wherever it is.
  const start = `${day}T${time.replace(":", "")}00`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//HSK Trainer//EN",
    "BEGIN:VEVENT",
    "UID:daily-reminder@hsktrainer.com",
    `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART:${start}`,
    "DURATION:PT10M",
    "RRULE:FREQ=DAILY",
    `SUMMARY:${title}`,
    "URL:https://www.hsktrainer.com/comprehension",
    "TRANSP:TRANSPARENT",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${title}`,
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

/** The reminder: kept by the iPhone app when the site runs in it, by the account elsewhere. */
export const loadReminder = (): Promise<Reminder> => (inIosApp() ? nativeReminder.get() : getReminder());
export const saveReminder = (time: string | null): Promise<Reminder> => (inIosApp() ? nativeReminder.set(time) : putReminder(time));
export const tryReminder = (): Promise<{ sent: number }> => (inIosApp() ? nativeReminder.test() : postTestReminder());

/** Whether the browser was never asked about notifications yet. */
export function neverAsked(): boolean {
  if (inIosApp()) return true; // iOS asks once; `turnOn` says what was answered
  return pushSupport() === "ok" && Notification.permission === "default";
}

/** Turns the reminder on: asks for the permission, registers this device, saves the time. */
export async function turnOn(time: string, key?: string): Promise<Reminder> {
  if (inIosApp()) {
    const answer = await nativeReminder.set(time);
    if (!answer.time || answer.refused) throw new PushRefused();
    return answer;
  }
  // First, while the click is recent: some browsers refuse the question later.
  if ((await Notification.requestPermission()) !== "granted") throw new PushRefused();
  await subscribe(key ?? (await getReminder()).key);
  return putReminder(time);
}

/** Whether this very device receives notifications. */
export async function deviceOn(): Promise<boolean> {
  if (inIosApp()) return (await nativeReminder.get()).time !== null;
  if (pushSupport() !== "ok" || Notification.permission !== "granted") return false;
  const found = await navigator.serviceWorker.getRegistration();
  return !!(await found?.pushManager.getSubscription());
}

/**
 * Once a day at most: browsers renew their subscription now and then, and a traveller changes
 * time zone (the server reads it from each request).
 */
export async function syncReminder(): Promise<void> {
  try {
    if (inIosApp() || pushSupport() !== "ok" || Notification.permission !== "granted") return;
    if (Date.now() - Number(localStorage.getItem(SYNC_KEY) ?? 0) < SYNC_EVERY) return;
    const reminder = await getReminder();
    remember();
    if (!reminder.time) return;
    await subscribe(reminder.key);
    await putReminder(reminder.time);
  } catch {
    // no network, or a browser without a push service: tried again tomorrow
  }
}

/** Signing out: this device must not show the reminders of that account any more. */
export async function forgetDevice(token: string | null): Promise<void> {
  try {
    if (inIosApp()) return void (await nativeReminder.set(null));
    localStorage.removeItem(SYNC_KEY);
    if (!("serviceWorker" in navigator)) return;
    const found = await navigator.serviceWorker.getRegistration();
    const subscription = await found?.pushManager?.getSubscription();
    if (!subscription) return;
    if (token) await removeDevice(subscription.endpoint, token).catch(() => undefined);
    await subscription.unsubscribe();
  } catch {
    // nothing to undo
  }
}
