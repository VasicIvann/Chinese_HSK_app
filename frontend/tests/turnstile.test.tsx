import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("Turnstile anti-bot check", () => {
  afterEach(() => {
    vi.resetModules();
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "";
    delete process.env.NEXT_PUBLIC_CAPTCHA_ENABLED;
    delete window.turnstile;
  });

  it("renders the widget with the site key and hands over the token, reset after use", async () => {
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "site-key-test";
    process.env.NEXT_PUBLIC_CAPTCHA_ENABLED = "true";
    let options: Record<string, unknown> = {};
    const api = {
      render: vi.fn((_el: HTMLElement, o: Record<string, unknown>) => {
        options = o;
        return "widget-1";
      }),
      reset: vi.fn(),
      remove: vi.fn(),
    };
    window.turnstile = api;
    const { useTurnstile } = await import("@/components/auth/turnstile");

    let hook: ReturnType<typeof useTurnstile> | null = null;
    function Probe() {
      hook = useTurnstile();
      return (
        <>
          {hook.element}
          <p data-testid="token">{hook.token ?? "none"}</p>
        </>
      );
    }
    render(<Probe />);
    await act(async () => undefined);
    expect(api.render).toHaveBeenCalled();
    expect(options.sitekey).toBe("site-key-test");
    expect(options.language).toBe("fr");

    await act(async () => (options.callback as (t: string) => void)("tok-123"));
    expect(screen.getByTestId("token")).toHaveTextContent("tok-123");

    await act(async () => hook!.reset());
    expect(api.reset).toHaveBeenCalledWith("widget-1");
    expect(screen.getByTestId("token")).toHaveTextContent("none");
  });

  it("is off without a site key", async () => {
    const { useTurnstile } = await import("@/components/auth/turnstile");
    function Probe() {
      const { required, element } = useTurnstile();
      return <p>{required ? "on" : "off"}{element}</p>;
    }
    render(<Probe />);
    expect(screen.getByText("off")).toBeInTheDocument();
  });
});

describe("Turnstile switched off", () => {
  it("shows no widget even with a site key, and needs no token", async () => {
    vi.resetModules();
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "site-key-test";
    delete process.env.NEXT_PUBLIC_CAPTCHA_ENABLED;
    const { TURNSTILE_SITE_KEY } = await import("@/components/auth/turnstile");
    expect(TURNSTILE_SITE_KEY).toBe("");
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "";
  });
});
