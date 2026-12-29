"use client";

import { useSyncExternalStore } from "react";

/**
 * The look of the site, chosen in Settings and kept on this device like the light / dark theme.
 * Only the look: see app/designs.css.
 */
export const DESIGNS = ["simple", "porcelain", "pixel", "lanterns"] as const;
export type Design = (typeof DESIGNS)[number];

const DESIGN_KEY = "hsk.design";
const MOTION_KEY = "hsk.designMotion";
/** The four designs were shown on this device: in the welcome steps, the prompt or Settings. */
const OFFERED_KEY = "hsk.designOffered";
const CHANGED = "hsk:design";

/** Designs whose scenery moves (Settings shows the switch that stops it). */
export const MOVING: readonly Design[] = ["pixel", "lanterns"];

function isDesign(value: string | null): value is Design {
  return (DESIGNS as readonly (string | null)[]).includes(value);
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage blocked: the simple design
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // storage blocked: kept for this page only
  }
}

// Source of truth while the page is open: the attributes of <html>.
const current = (): Design => {
  const value = document.documentElement.dataset.design ?? null;
  return isDesign(value) ? value : "simple";
};
const moving = () => document.documentElement.dataset.motion !== "off";

function apply(design: Design, motion: boolean) {
  const { dataset } = document.documentElement;
  if (design === "simple") delete dataset.design;
  else dataset.design = design;
  if (motion) delete dataset.motion;
  else dataset.motion = "off";
  window.dispatchEvent(new Event(CHANGED));
}

/** Whether to skip the prompt that presents the designs (components/design/design-prompt.tsx). */
export function designOffered(): boolean {
  try {
    return localStorage.getItem(OFFERED_KEY) === "1" || localStorage.getItem(DESIGN_KEY) !== null;
  } catch {
    return true; // storage blocked: a choice would be lost, and the question would come back every time
  }
}

export function markDesignOffered() {
  write(OFFERED_KEY, "1");
}

export function setDesign(design: Design) {
  markDesignOffered();
  write(DESIGN_KEY, design === "simple" ? null : design);
  apply(design, moving());
}

export function setDesignMotion(on: boolean) {
  write(MOTION_KEY, on ? null : "off");
  apply(current(), on);
}

function subscribe(listener: () => void) {
  // Changed in another tab.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== DESIGN_KEY && event.key !== MOTION_KEY) return;
    const design = read(DESIGN_KEY);
    apply(isDesign(design) ? design : "simple", read(MOTION_KEY) !== "off");
  };
  window.addEventListener(CHANGED, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGED, listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** The design in use; undefined until the browser is known (server render). */
export function useDesign(): Design | undefined {
  return useSyncExternalStore<Design | undefined>(subscribe, current, () => undefined);
}

export function useDesignMotion(): boolean {
  return useSyncExternalStore(subscribe, moving, () => true);
}
