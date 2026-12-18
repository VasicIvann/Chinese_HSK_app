/**
 * Tiny typed fetch wrapper for the HSK API.
 *
 * Types are auto-generated from /openapi.json into ./types.ts via the
 * `npm run gen:api` script. The runtime here is intentionally minimal:
 * - Adds the JSON content-type
 * - Attaches the Bearer token from localStorage when available
 * - Sends the browser time zone (X-Timezone) so "today" follows the user's clock
 * - On 401 for an authenticated call, signals the auth context to sign out
 * - Throws an `ApiError` with the parsed detail on non-2xx responses
 * - Reports slow or failed requests to `server-status` (server waking up / down)
 */

import { browserTimeZone, notifyUnauthorized } from "@/lib/auth/session-events";
import { getStoredToken } from "@/lib/auth/storage";
import { trackRequest } from "@/lib/api/server-status";
import { getLanguage } from "@/lib/i18n/language";

const DEFAULT_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail || `HTTP ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  /** Bearer token to use. Falls back to the one in localStorage. */
  token?: string | null;
  /** Pass `false` to call an unauthenticated endpoint (e.g. /healthz). */
  withAuth?: boolean;
  /** Forwarded to fetch(). */
  signal?: AbortSignal;
};

export async function apiRequest<TResponse>(
  path: string,
  options: RequestOptions = {}
): Promise<TResponse> {
  const { method = "GET", body, token, withAuth = true, signal } = options;
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  // A Blob / File (e.g. a profile picture) is sent as is, with its own type.
  const raw = typeof Blob !== "undefined" && body instanceof Blob;
  if (body !== undefined) {
    headers["Content-Type"] = raw ? body.type || "application/octet-stream" : "application/json";
  }
  const timeZone = browserTimeZone();
  if (timeZone) {
    headers["X-Timezone"] = timeZone;
  }
  // The server answers (content, messages, Claude) in the interface language.
  headers["X-Language"] = getLanguage();
  let sentToken = false;
  if (withAuth) {
    const bearer = token ?? (typeof window !== "undefined" ? getStoredToken() : null);
    if (bearer) {
      headers["Authorization"] = `Bearer ${bearer}`;
      sentToken = true;
    }
  }

  const done = trackRequest();
  let res: Response;
  try {
    res = await fetch(`${DEFAULT_BASE_URL}${path}`, {
      method,
      headers,
      body: raw ? (body as Blob) : body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    done(signal?.aborted ? "aborted" : "down");
    throw error;
  }
  // 502/503/504 come from the hosting platform (instance starting, suspended…), not the API.
  done(res.status === 502 || res.status === 503 || res.status === 504 ? "down" : "ok");

  if (!res.ok) {
    if (res.status === 401 && sentToken) {
      notifyUnauthorized();
    }
    let detail = "";
    try {
      const payload = await res.json();
      detail =
        typeof payload?.detail === "string"
          ? payload.detail
          : JSON.stringify(payload);
    } catch {
      detail = res.statusText;
    }
    throw new ApiError(res.status, detail);
  }

  if (res.status === 204) {
    return undefined as TResponse;
  }
  return (await res.json()) as TResponse;
}

export function apiUrl(path: string): string {
  return `${DEFAULT_BASE_URL}${path}`;
}
