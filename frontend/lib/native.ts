import type { Reminder } from "@/lib/api/reminders";

/**
 * The iPhone and iPad app (ios/): the site runs inside it and can ask it a few things. Everywhere
 * else, the Android app included, `inIosApp()` is false and nothing here does anything.
 */

type Handler = { postMessage: (message: Record<string, unknown>) => Promise<Record<string, unknown> | undefined> };

function handler(): Handler | null {
  if (typeof window === "undefined") return null;
  const { webkit } = window as unknown as { webkit?: { messageHandlers?: { hsk?: Handler } } };
  return webkit?.messageHandlers?.hsk ?? null;
}

export function inIosApp(): boolean {
  return handler() !== null;
}

async function ask(type: string, more: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
  return (await handler()?.postMessage({ type, ...more })) ?? {};
}

/** For what needs no answer: never fails, does nothing outside the app. */
function tell(type: string, more?: Record<string, unknown>) {
  void ask(type, more).catch(() => undefined);
}

export type NativeReminder = Reminder & { blocked: boolean; refused: boolean };

function reminder(answer: Record<string, unknown>): NativeReminder {
  const time = typeof answer.time === "string" ? answer.time : null;
  return { key: "", time, devices: time ? 1 : 0, blocked: answer.blocked === true, refused: answer.refused === true };
}

/** The reminder is kept by the phone itself: it works offline and in every country. */
export const nativeReminder = {
  get: async () => reminder(await ask("reminder.get")),
  set: async (time: string | null) => reminder(await ask("reminder.set", { time })),
  test: async () => ({ sent: Number((await ask("reminder.test")).sent ?? 0) }),
};

/** Practised today: the phone drops today's reminder. */
export const practisedToday = () => tell("practised");

/** Felt in the hand: `style` on iPhone, a vibration of `pattern` milliseconds on Android. */
export function haptic(style: "light" | "heavy" | "success", pattern: number | number[]) {
  if (inIosApp()) return tell("haptic", { style });
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // refused by the browser: nothing to feel
  }
}
