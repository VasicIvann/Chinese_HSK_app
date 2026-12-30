"use client";

import { useSyncExternalStore } from "react";

import { inIosApp } from "@/lib/native";

/**
 * The site as an application: service worker (public/sw.js), installation on the home screen,
 * and whether the page runs in a browser tab, installed, or in the Android app (android/).
 */

/** Page of the app on Google Play; null until it is published (docs/ANDROID.md). */
export const PLAY_URL: string | null = null;
/** Application ID of the Android app: it is the referrer of the first page it opens. */
export const ANDROID_APP = "com.hsktrainer.app";

type InstallPrompt = Event & { prompt: () => Promise<{ outcome: "accepted" | "dismissed" }> };

export type Install =
  /** Already on the home screen, or in the Android app. */
  | "installed"
  /** The browser can install it: `install()`. */
  | "ready"
  /** iPhone and iPad: only by hand, from the share menu. */
  | "ios"
  | "no";

let prompt: InstallPrompt | null = null;
let installed = false;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    inAndroidApp() ||
    inIosApp()
  );
}

export function inAndroidApp(): boolean {
  if (typeof document === "undefined") return false;
  try {
    // The referrer is lost after a reload: remembered for this window.
    if (document.referrer.startsWith(`android-app://${ANDROID_APP}`)) sessionStorage.setItem("hsk.androidApp", "1");
    return sessionStorage.getItem("hsk.androidApp") === "1";
  } catch {
    return document.referrer.startsWith(`android-app://${ANDROID_APP}`);
  }
}

export function isApple(): boolean {
  // iPads present themselves as Macs, but have a touch screen.
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

/** Called once, when the site starts. */
export function startPwa(): () => void {
  if (typeof window === "undefined") return () => undefined;
  inAndroidApp();
  const onPrompt = (event: Event) => {
    // No banner of the browser: Settings has a button, used when the learner wants to.
    event.preventDefault();
    prompt = event as InstallPrompt;
    changed();
  };
  const onInstalled = () => {
    prompt = null;
    installed = true;
    changed();
  };
  window.addEventListener("beforeinstallprompt", onPrompt);
  window.addEventListener("appinstalled", onInstalled);
  if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
    const register = () => navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    // After the page: it must not slow the first visit down.
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }
  return () => {
    window.removeEventListener("beforeinstallprompt", onPrompt);
    window.removeEventListener("appinstalled", onInstalled);
  };
}

export async function install(): Promise<boolean> {
  const waiting = prompt;
  if (!waiting) return false;
  prompt = null; // usable only once
  const { outcome } = await waiting.prompt();
  changed();
  return outcome === "accepted";
}

function read(): Install {
  if (installed || isStandalone()) return "installed";
  if (prompt) return "ready";
  return isApple() ? "ios" : "no";
}

export function useInstall(): Install {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read,
    () => "no" as Install
  );
}
