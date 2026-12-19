"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useLanguage } from "@/lib/i18n";

/**
 * Anti-bot check switched off on 2026-12-19 at Ivann's request (the widget does not load from
 * China). To switch it back on: default to true here and CAPTCHA_ENABLED in
 * backend/app/core/config.py.
 */
const CAPTCHA_ENABLED = (process.env.NEXT_PUBLIC_CAPTCHA_ENABLED ?? "false") === "true";

/** Public site key of the Cloudflare Turnstile widget (not a secret). Empty = no check. */
export const TURNSTILE_SITE_KEY = CAPTCHA_ENABLED
  ? (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "0x4AAAAAAG1uyUdefWXdo2cC")
  : "";

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type TurnstileApi = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile")));
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("turnstile"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/**
 * The anti-bot check of the sign-in, sign-up and forgotten-password forms.
 * Each token works once: call `reset()` after a failed submission.
 */
export function useTurnstile() {
  const { language } = useLanguage();
  const container = useRef<HTMLDivElement | null>(null);
  const widget = useRef<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const required = !!TURNSTILE_SITE_KEY;

  useEffect(() => {
    if (!required || !container.current) return;
    let cancelled = false;
    loadTurnstile()
      .then((api) => {
        if (cancelled || !container.current) return;
        widget.current = api.render(container.current, {
          sitekey: TURNSTILE_SITE_KEY,
          theme: "auto",
          language,
          callback: (value: string) => setToken(value),
          "expired-callback": () => setToken(null),
          "error-callback": () => setToken(null),
        });
      })
      .catch(() => undefined); // blocked script: the server answers with a clear message
    return () => {
      cancelled = true;
      if (widget.current) window.turnstile?.remove(widget.current);
      widget.current = null;
    };
  }, [required, language]);

  const reset = useCallback(() => {
    setToken(null);
    if (widget.current) window.turnstile?.reset(widget.current);
  }, []);

  const element = required ? <div ref={container} className="flex min-h-[65px] justify-center" /> : null;
  return { token, required, reset, element };
}
