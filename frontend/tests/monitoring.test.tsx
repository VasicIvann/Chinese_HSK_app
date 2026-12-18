import { afterEach, describe, expect, it, vi } from "vitest";

const init = vi.fn();
vi.mock("@sentry/browser", () => ({ init: (o: unknown) => init(o), captureException: vi.fn() }));

describe("Sentry (website)", () => {
  afterEach(() => {
    vi.resetModules();
    init.mockReset();
    process.env.NEXT_PUBLIC_SENTRY_DSN = "";
  });

  it("is off without a DSN", async () => {
    const { initMonitoring } = await import("@/lib/monitoring");
    initMonitoring();
    expect(init).not.toHaveBeenCalled();
  });

  it("collects nothing personal and strips query strings", async () => {
    process.env.NEXT_PUBLIC_SENTRY_DSN = "https://public@o1.ingest.de.sentry.io/2";
    const { initMonitoring } = await import("@/lib/monitoring");
    initMonitoring();
    const options = init.mock.calls[0][0];
    expect(options.tracesSampleRate).toBe(0);
    expect(options.dataCollection).toMatchObject({ userInfo: false, cookies: false, urlQueryParams: false });
    const event = options.beforeSend({ request: { url: "https://hsktrainer.com/reset-password?token=abc", query_string: "token=abc" } });
    expect(event.request).toEqual({ url: "https://hsktrainer.com/reset-password" });
    expect(options.beforeBreadcrumb({ category: "ui.input" })).toBeNull();
    const crumb = options.beforeBreadcrumb({ category: "navigation", data: { from: "/signin", to: "/verify-email?token=abc" } });
    expect(crumb.data).toEqual({ from: "/signin", to: "/verify-email" });
  });
});
