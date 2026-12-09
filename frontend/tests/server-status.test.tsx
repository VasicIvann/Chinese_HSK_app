import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ServerStatusBanner } from "@/components/server-status-banner";
import { apiRequest } from "@/lib/api/client";
import { getServerStatus, resetServerStatus, SLOW_REQUEST_MS } from "@/lib/api/server-status";

type Pending = { resolve: (r: Response) => void; reject: (e: unknown) => void };
let pending: Pending[] = [];

function answer(status: number, body: unknown = { status: "ok" }) {
  pending.shift()!.resolve(new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));
}

beforeEach(() => {
  vi.useFakeTimers();
  resetServerStatus();
  pending = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(() => new Promise<Response>((resolve, reject) => pending.push({ resolve, reject })))
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("server status", () => {
  it("a fast answer never shows anything", async () => {
    const req = apiRequest("/v1/x");
    answer(200);
    await req;
    act(() => vi.advanceTimersByTime(SLOW_REQUEST_MS * 2));
    expect(getServerStatus().state).toBe("ok");
  });

  it("a slow request means 'waking', cleared by the answer", async () => {
    const req = apiRequest("/v1/x");
    act(() => vi.advanceTimersByTime(SLOW_REQUEST_MS + 10));
    expect(getServerStatus().state).toBe("waking");
    answer(200);
    await req;
    expect(getServerStatus().state).toBe("ok");
  });

  it("503 or a network error means 'down'; an error from the API itself does not", async () => {
    const a = apiRequest("/v1/x").catch(() => undefined);
    answer(404, { detail: "nope" });
    await a;
    expect(getServerStatus().state).toBe("ok");
    const b = apiRequest("/v1/x").catch(() => undefined);
    answer(503);
    await b;
    expect(getServerStatus().state).toBe("down");
    const c = apiRequest("/v1/x").catch(() => undefined);
    answer(200);
    await c;
    expect(getServerStatus().state).toBe("ok");
    const d = apiRequest("/v1/x").catch(() => undefined);
    pending.shift()!.reject(new TypeError("Failed to fetch"));
    await d;
    expect(getServerStatus().state).toBe("down");
  });

  it("the banner explains the wait, then goes away", async () => {
    const client = new QueryClient();
    render(
      <QueryClientProvider client={client}>
        <ServerStatusBanner />
      </QueryClientProvider>
    );
    // The banner pings /healthz on mount to start waking the server.
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining("/healthz"), expect.anything());
    await act(async () => vi.advanceTimersByTime(SLOW_REQUEST_MS + 1000));
    expect(screen.getByText(/le serveur se réveille/i)).toBeInTheDocument();
    expect(screen.getByText(/jusqu'à une minute/i)).toBeInTheDocument();
    await act(async () => answer(200));
    expect(screen.queryByText(/le serveur se réveille/i)).not.toBeInTheDocument();
  });

  it("shows a retry button when the server is down", async () => {
    const client = new QueryClient();
    render(
      <QueryClientProvider client={client}>
        <ServerStatusBanner />
      </QueryClientProvider>
    );
    await act(async () => answer(503));
    expect(screen.getByText(/ne répond pas/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Réessayer" })).toBeInTheDocument();
    // Automatic check 15 s later; the server is back.
    await act(async () => vi.advanceTimersByTime(15_000));
    await act(async () => answer(200));
    expect(screen.queryByText(/ne répond pas/i)).not.toBeInTheDocument();
  });
});
