/**
 * Whether the API is answering, as seen from the requests the app makes.
 *
 * The API runs on a free Render instance that falls asleep after a quiet period: the
 * first request then waits up to about a minute while it starts. Instead of an endless
 * spinner, the app shows a banner while a request is slow (`waking`), and another one
 * when the server answers 502/503/504 or cannot be reached (`down`).
 */

export type ServerStatus =
  | { state: "ok" }
  | { state: "waking"; since: number }
  | { state: "down"; since: number };

/** A request slower than this is taken as the server waking up. */
export const SLOW_REQUEST_MS = 2500;

let status: ServerStatus = { state: "ok" };
let slowRequests = 0;
const listeners = new Set<() => void>();

function set(next: ServerStatus) {
  if (next.state === status.state) return;
  status = next;
  listeners.forEach((listener) => listener());
}

export function getServerStatus(): ServerStatus {
  return status;
}

export function subscribeServerStatus(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Call when a request starts; call the returned function with its outcome when it ends:
 * `"ok"` for any HTTP answer from the API itself, `"down"` for a network error or a
 * 502/503/504 from the hosting platform.
 */
export function trackRequest(now: () => number = Date.now): (outcome: "ok" | "down" | "aborted") => void {
  let slow = false;
  const timer = setTimeout(() => {
    slow = true;
    slowRequests += 1;
    if (status.state === "ok") set({ state: "waking", since: now() });
  }, SLOW_REQUEST_MS);

  return (outcome) => {
    clearTimeout(timer);
    if (slow) slowRequests = Math.max(0, slowRequests - 1);
    if (outcome === "ok") {
      if (slowRequests === 0) set({ state: "ok" });
    } else if (outcome === "down") {
      if (status.state !== "down") set({ state: "down", since: now() });
    } else if (slowRequests === 0 && status.state === "waking") {
      set({ state: "ok" });
    }
  };
}

/** Test helper. */
export function resetServerStatus() {
  status = { state: "ok" };
  slowRequests = 0;
}
