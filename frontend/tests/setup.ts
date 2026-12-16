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
