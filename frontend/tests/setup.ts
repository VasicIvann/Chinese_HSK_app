import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/react";

// The whole suite runs in parallel: under load a render can take more than the default
// 1 s, so findBy / waitFor wait up to 4 s.
configure({ asyncUtilTimeout: 4000 });

// Most component tests check the French texts; English ones set "en" themselves.
import { afterEach, beforeEach } from "vitest";

beforeEach(() => {
  window.localStorage.setItem("hsk.language", "fr");
});
afterEach(() => {
  window.localStorage.removeItem("hsk.language");
});

// No Cloudflare Turnstile in tests (tests/turnstile.test.tsx checks it on its own).
process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "";
// Nor "Sign in with Google" (tests/google-sign-in.test.tsx checks it on its own).
process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = "";
// Nor Sentry.
process.env.NEXT_PUBLIC_SENTRY_DSN = "";
