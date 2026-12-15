import "@testing-library/jest-dom/vitest";

// Most component tests check the French texts; English ones set "en" themselves.
import { afterEach, beforeEach } from "vitest";

beforeEach(() => {
  window.localStorage.setItem("hsk.language", "fr");
});
afterEach(() => {
  window.localStorage.removeItem("hsk.language");
});
