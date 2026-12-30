import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render as rtlRender, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ReminderPrompt } from "@/components/reminder-prompt";
import { InstallSetting } from "@/components/settings/install-setting";
import { ReminderSetting } from "@/components/settings/reminder-setting";
import { startPwa } from "@/lib/pwa";
import { forgetDevice, pushSupport, syncReminder } from "@/lib/reminders";

const api = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiRequest: api,
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
const progress = vi.hoisted(() => ({ value: { streak: { current: 2, today_done: true }, nickname_prompt: false } }));
vi.mock("@/components/progress/progress-chips", () => ({ useProgress: () => ({ data: progress.value }) }));

const KEY = "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8";
let reminder: { key: string; time: string | null; devices: number };
let calls: [string, unknown][];
let subscription: { endpoint: string; options: { applicationServerKey: ArrayBuffer }; getKey: () => ArrayBuffer; unsubscribe: () => Promise<boolean> } | null;
const permission = { current: "default" as NotificationPermission, answer: "granted" as NotificationPermission };
const subscribe = vi.fn();

beforeEach(() => {
  reminder = { key: KEY, time: null, devices: 0 };
  calls = [];
  subscription = null;
  permission.current = "default";
  permission.answer = "granted";
  progress.value = { streak: { current: 2, today_done: true }, nickname_prompt: false };
  toast.success.mockClear();
  toast.error.mockClear();
  subscribe.mockReset().mockImplementation(async ({ applicationServerKey }: { applicationServerKey: Uint8Array<ArrayBuffer> }) => {
    subscription = {
      endpoint: "https://fcm.googleapis.com/fcm/send/abc",
      options: { applicationServerKey: applicationServerKey.buffer },
      getKey: () => new Uint8Array([1, 2, 250]).buffer,
      unsubscribe: vi.fn(async () => {
        subscription = null;
        return true;
      }),
    };
    return subscription;
  });
  const registration = { pushManager: { getSubscription: async () => subscription, subscribe } };
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: { register: vi.fn(async () => registration), ready: Promise.resolve(registration), getRegistration: async () => registration },
  });
  vi.stubGlobal("PushManager", class {});
  vi.stubGlobal(
    "Notification",
    class {
      static get permission() {
        return permission.current;
      }
      static requestPermission = async () => (permission.current = permission.answer);
    }
  );
  api.mockReset().mockImplementation(async (url: string, init?: { method?: string; body?: { time?: string | null } }) => {
    if (init?.method) calls.push([url, init.body]);
    if (url === "/v1/reminders") {
      if (init?.method === "PUT") reminder = { ...reminder, time: init.body!.time ?? null };
      return reminder;
    }
    if (url === "/v1/reminders/test") return { sent: 1 };
    return undefined;
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "serviceWorker");
  localStorage.removeItem("hsk.reminderAsked");
  localStorage.removeItem("hsk.reminderSync");
});

const render = (ui: ReactElement) =>
  rtlRender(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);

describe("daily reminder in Settings", () => {
  it("asks for the permission, registers the device and saves the time", async () => {
    render(<ReminderSetting />);
    const toggle = await screen.findByRole("switch", { name: "Rappel quotidien" });
    await waitFor(() => expect(toggle).toBeEnabled());
    fireEvent.click(toggle);
    await waitFor(() => expect(toggle).toBeChecked());
    expect(calls).toEqual([
      ["/v1/reminders/devices", { endpoint: "https://fcm.googleapis.com/fcm/send/abc", p256dh: "AQL6", auth: "AQL6" }],
      ["/v1/reminders", { time: "19:00" }],
    ]);
    expect(subscribe.mock.calls[0][0].applicationServerKey).toHaveLength(65);

    const field = screen.getByLabelText("Heure");
    fireEvent.change(field, { target: { value: "08:15" } });
    expect(calls).toHaveLength(2); // not while it is being typed
    fireEvent.blur(field);
    await waitFor(() => expect(calls.at(-1)).toEqual(["/v1/reminders", { time: "08:15" }]));

    fireEvent.click(await screen.findByRole("button", { name: "Essayer maintenant" }));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    fireEvent.click(toggle);
    await waitFor(() => expect(calls.at(-1)).toEqual(["/v1/reminders", { time: null }]));
    await waitFor(() => expect(toggle).not.toBeChecked());
  });

  it("says what to do when notifications are refused or impossible", async () => {
    permission.answer = "denied";
    render(<ReminderSetting />);
    const toggle = await screen.findByRole("switch", { name: "Rappel quotidien" });
    await waitFor(() => expect(toggle).toBeEnabled());
    fireEvent.click(toggle);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("refusées")));
    expect(await screen.findByText(/sont bloquées pour ce site/)).toBeInTheDocument();
    expect(toggle).toBeDisabled();
    expect(calls).toEqual([]);
  });

  it("offers the calendar where the push service is blocked", async () => {
    subscribe.mockRejectedValue(new DOMException("push service error", "AbortError"));
    render(<ReminderSetting />);
    const toggle = await screen.findByRole("switch", { name: "Rappel quotidien" });
    await waitFor(() => expect(toggle).toBeEnabled());
    fireEvent.click(toggle);
    expect(await screen.findByText(/bloqué dans certains pays/)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "L'ajouter à mon agenda" });
    const file = decodeURIComponent(link.getAttribute("href")!.split(",").slice(1).join(","));
    expect(file).toMatch(/DTSTART:\d{8}T190000\r\n/);
    expect(file).toContain("RRULE:FREQ=DAILY\r\n");
    expect(toggle).not.toBeChecked();
    expect(calls).toEqual([]);
  });

  it("offers this device when the reminder is only on another one", async () => {
    reminder.time = "19:00";
    render(<ReminderSetting />);
    fireEvent.click(await screen.findByRole("button", { name: "Aussi sur cet appareil" }));
    expect(await screen.findByRole("button", { name: "Essayer maintenant" })).toBeInTheDocument();
    expect(calls.map(([url]) => url)).toEqual(["/v1/reminders/devices", "/v1/reminders"]);
  });

  it("tells iPhone users to add the site to the home screen first", () => {
    vi.stubGlobal("PushManager", undefined);
    Reflect.deleteProperty(window, "PushManager");
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)");
    expect(pushSupport()).toBe("install");
    vi.restoreAllMocks();
    expect(pushSupport()).toBe("no");
  });
});

describe("reminder pop-up", () => {
  it("comes once, after a second day in a row", async () => {
    const { unmount } = render(<ReminderPrompt />);
    expect(await screen.findByRole("dialog", { name: "2 jours de suite !" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Me le rappeler" }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("À demain, 19:00 !"));
    expect(screen.queryByRole("dialog")).toBeNull();
    unmount();
    permission.current = "default";
    reminder.time = null;
    render(<ReminderPrompt />);
    await act(async () => undefined);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("does not come on the first day, nor when a reminder is already on", async () => {
    progress.value = { ...progress.value, streak: { current: 1, today_done: true } };
    const { unmount } = render(<ReminderPrompt />);
    await act(async () => undefined);
    expect(api).not.toHaveBeenCalled();
    unmount();
    progress.value = { ...progress.value, streak: { current: 9, today_done: true } };
    reminder.time = "07:00";
    render(<ReminderPrompt />);
    await waitFor(() => expect(api).toHaveBeenCalled());
    await act(async () => undefined);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("this device", () => {
  it("is refreshed once a day, and with the new key of the server", async () => {
    permission.current = "granted";
    reminder.time = "19:00";
    await syncReminder();
    await syncReminder();
    expect(calls.filter(([url]) => url === "/v1/reminders/devices")).toHaveLength(1);
    const old = subscription!;
    localStorage.removeItem("hsk.reminderSync");
    reminder.key = `BA${KEY.slice(2)}`;
    await syncReminder();
    expect(old.unsubscribe).toHaveBeenCalled();
    expect(subscribe).toHaveBeenCalledTimes(2);
  });

  it("is forgotten when signing out", async () => {
    permission.current = "granted";
    reminder.time = "19:00";
    await syncReminder();
    await forgetDevice("token");
    expect(calls.at(-1)).toEqual(["/v1/reminders/devices/remove", { endpoint: "https://fcm.googleapis.com/fcm/send/abc" }]);
    expect(subscription).toBeNull();
  });
});

describe("inside the iPhone app", () => {
  const asked: Record<string, unknown>[] = [];
  let time: string | null;
  let refused: boolean;
  beforeEach(() => {
    asked.length = 0;
    time = null;
    refused = false;
    Reflect.deleteProperty(navigator, "serviceWorker");
    const postMessage = async (message: Record<string, unknown>) => {
      asked.push(message);
      if (message.type === "reminder.set") time = refused ? null : (message.time as string | null);
      if (message.type === "reminder.test") return { sent: 1 };
      return { time, refused: refused || undefined };
    };
    Object.assign(window, { webkit: { messageHandlers: { hsk: { postMessage } } } });
  });
  afterEach(() => Reflect.deleteProperty(window, "webkit"));

  it("lets the phone keep the reminder, without the server", async () => {
    render(<ReminderSetting />);
    const toggle = await screen.findByRole("switch", { name: "Rappel quotidien" });
    await waitFor(() => expect(toggle).toBeEnabled());
    fireEvent.click(toggle);
    await waitFor(() => expect(toggle).toBeChecked());
    expect(asked).toContainEqual({ type: "reminder.set", time: "19:00" });
    fireEvent.click(await screen.findByRole("button", { name: "Essayer maintenant" }));
    await waitFor(() => expect(asked.at(-1)).toEqual({ type: "reminder.test" }));
    fireEvent.click(toggle);
    await waitFor(() => expect(toggle).not.toBeChecked());
    expect(api).not.toHaveBeenCalled();
  });

  it("explains where to allow notifications when they are refused", async () => {
    refused = true;
    render(<ReminderSetting />);
    const toggle = await screen.findByRole("switch", { name: "Rappel quotidien" });
    await waitFor(() => expect(toggle).toBeEnabled());
    fireEvent.click(toggle);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("réglages de l'iPhone")));
    expect(toggle).not.toBeChecked();
  });

  it("does not offer to install the app, and forgets the reminder when signing out", async () => {
    render(<InstallSetting />);
    expect(screen.queryByText("Installer l'application")).toBeNull();
    await forgetDevice("token");
    expect(asked.at(-1)).toEqual({ type: "reminder.set", time: null });
  });
});

describe("installation", () => {
  it("shows a button once the browser allows it, and nothing when installed", async () => {
    const stop = startPwa();
    render(<InstallSetting />);
    expect(screen.queryByRole("button")).toBeNull();
    const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt: vi.fn(async () => ({ outcome: "accepted" })) });
    act(() => void window.dispatchEvent(event));
    expect(event.defaultPrevented).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Installer" }));
    expect(event.prompt).toHaveBeenCalled();
    act(() => void window.dispatchEvent(new Event("appinstalled")));
    await waitFor(() => expect(screen.queryByText("Installer l'application")).toBeNull());
    stop();
  });
});

describe("service worker", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/sw.js"), "utf8");
  type Handler = (event: Record<string, unknown>) => void;

  function worker(online = true) {
    const handlers: Record<string, Handler> = {};
    const stored = new Map<string, unknown>([["/offline.html", "offline page"]]);
    const cache = { match: async (r: { url: string }) => stored.get(r.url), put: async (r: { url: string }, v: unknown) => void stored.set(r.url, v), keys: async () => [] };
    const fetched: string[] = [];
    const shown: [string, NotificationOptions][] = [];
    const self = {
      location: { origin: "https://www.hsktrainer.com" },
      addEventListener: (type: string, handler: Handler) => (handlers[type] = handler),
      registration: { showNotification: async (title: string, options: NotificationOptions) => void shown.push([title, options]) },
      clients: { matchAll: async () => [] as unknown[], openWindow: vi.fn() },
    };
    vm.runInNewContext(source, {
      self,
      URL,
      Request,
      Response,
      Math,
      Promise,
      caches: { open: async () => cache, match: async (key: string) => stored.get(key), keys: async () => [] },
      fetch: async (r: { url: string }) => {
        fetched.push(r.url);
        if (!online) throw new TypeError("offline");
        return { status: 200, type: "basic", clone: () => `copy of ${r.url}`, body: r.url };
      },
    });
    const get = async (url: string, extra: Record<string, unknown> = {}) => {
      let answer: Promise<unknown> | undefined;
      const request = { url: `https://www.hsktrainer.com${url}`, method: "GET", mode: "cors", headers: new Headers(), ...extra };
      handlers.fetch({ request, respondWith: (value: Promise<unknown>) => (answer = value) });
      return answer;
    };
    return { handlers, get, fetched, shown, self };
  }

  it("keeps pictures and strokes, never the pages, and leaves the rest alone", async () => {
    const { get, fetched } = worker();
    await get("/card-art/nature-snow.webp");
    await get("/card-art/nature-snow.webp");
    expect(fetched).toHaveLength(1);
    await get("/reading", { mode: "navigate" });
    await get("/reading", { mode: "navigate" });
    expect(fetched).toHaveLength(3);
    expect(await get("/voice/7231.mp3")).toBeUndefined();
    expect(await get("/x", { method: "POST" })).toBeUndefined();
    expect(await get("", { url: "https://api.hsktrainer.com/v1/game" })).toBeUndefined();
  });

  it("shows the offline page when a page cannot be loaded", async () => {
    expect(await worker(false).get("/reading", { mode: "navigate" })).toBe("offline page");
  });

  it("shows a reminder and opens its page, only on this site", async () => {
    const { handlers, shown, self } = worker();
    const push = async (content: object) => {
      let done: Promise<unknown> | undefined;
      handlers.push({ data: { json: () => content }, waitUntil: (p: Promise<unknown>) => (done = p) });
      await done;
    };
    await push({ title: "12 jours de suite 🔥", body: "x", url: "/comprehension", tag: "daily" });
    await push({ title: "?", url: "https://evil.example" });
    expect(shown[0][0]).toBe("12 jours de suite 🔥");
    expect(shown[1][1].data).toEqual({ url: "/comprehension" });
    let done: Promise<unknown> | undefined;
    handlers.notificationclick({ notification: { close: vi.fn(), data: shown[0][1].data }, waitUntil: (p: Promise<unknown>) => (done = p) });
    await done;
    expect(self.clients.openWindow).toHaveBeenCalledWith("https://www.hsktrainer.com/comprehension");
  });
});
