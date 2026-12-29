import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** A date sent by the API. They are in UTC without saying so ("2026-12-29T10:00:00"), which
 * `new Date` alone would read as local time: 8 hours off in Shanghai. */
export function serverDate(iso: string): Date {
  return new Date(/(Z|[+-]\d\d:?\d\d)$/.test(iso) || !iso.includes("T") ? iso : `${iso}Z`);
}
