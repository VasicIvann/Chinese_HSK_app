"use client";

import { useEffect } from "react";

/**
 * Good news (a badge, the goal of the day, a new rank) waits for the end of a session: during it,
 * nothing covers the exercise. Errors never wait, they do not come through here.
 */
let sessions = 0;
let held: (() => void)[] = [];

/** Shows the notice now, or at the end of the session in progress. */
export function whenQuietEnds(show: () => void) {
  if (sessions > 0) held.push(show);
  else show();
}

/** Mount in a session screen; `active` is false on its results. */
export function useQuietNotices(active: boolean) {
  useEffect(() => {
    if (!active) return;
    sessions += 1;
    return () => {
      sessions -= 1;
      // Later: the next screen may be a session too, and the results come first.
      setTimeout(() => {
        if (sessions > 0) return;
        const ready = held;
        held = [];
        for (const show of ready) show();
      }, 900);
    };
  }, [active]);
}
