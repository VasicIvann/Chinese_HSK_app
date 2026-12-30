import { apiRequest } from "@/lib/api/client";

export type Reminder = {
  /** Public key of the server, needed to subscribe. */
  key: string;
  /** "19:30" on the user's clock; null when the reminder is off. */
  time: string | null;
  /** Phones and browsers that receive it. */
  devices: number;
};

export const REMINDER_KEY = ["reminder"] as const;

export const getReminder = () => apiRequest<Reminder>("/v1/reminders");
export const putReminder = (time: string | null) => apiRequest<Reminder>("/v1/reminders", { method: "PUT", body: { time } });
export const postDevice = (device: { endpoint: string; p256dh: string; auth: string }) =>
  apiRequest<void>("/v1/reminders/devices", { method: "POST", body: device });
export const removeDevice = (endpoint: string, token?: string | null) =>
  apiRequest<void>("/v1/reminders/devices/remove", { method: "POST", body: { endpoint }, token });
export const postTestReminder = () => apiRequest<{ sent: number }>("/v1/reminders/test", { method: "POST" });
