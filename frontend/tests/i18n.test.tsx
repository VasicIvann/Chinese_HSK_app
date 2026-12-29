import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TopNav } from "@/components/top-nav";
import { apiRequest } from "@/lib/api/client";
import { LanguageProvider, messages, useT } from "@/lib/i18n";
import { browserLanguage, getLanguage } from "@/lib/i18n/language";

const putAccountSettings = vi.fn(async (s: object) => s);
vi.mock("@/lib/api/endpoints", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/endpoints")>()),
  getAccountSettings: async () => ({ hsk_version: "3.0", pinyin_locked: false, language: null }),
  putAccountSettings: (s: object) => putAccountSettings(s),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/listening", useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/auth/auth-context", () => ({
  useAuth: () => ({ user: { email: "a@b.c" }, isAuthenticated: true, signOut: vi.fn() }),
}));
vi.mock("@/lib/api/admin", () => ({ useIsAdmin: () => false }));

const M = messages({
  en: { hello: "Hello", count: (n: number) => `${n} words` },
  fr: { hello: "Bonjour", count: (n: number) => `${n} mots` },
});
function Sample() {
  const t = useT(M);
  return (
    <p>
      {t.hello} · {t.count(3)}
    </p>
  );
}

function wrap(ui: React.ReactElement) {
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>
      <LanguageProvider>{ui}</LanguageProvider>
    </QueryClientProvider>
  );
}

describe("language switch", () => {
  it("the browser language decides before any choice", () => {
    expect(browserLanguage()).toBe("en"); // jsdom is en-US
  });

  it("switches every text, remembers the choice and saves it on the account", async () => {
    window.localStorage.setItem("hsk.access_token", "t");
    wrap(
      <>
        <Sample />
        <TopNav />
      </>
    );
    expect(await screen.findByText("Bonjour · 3 mots")).toBeInTheDocument();
    expect(screen.getAllByText("Compréhension").length).toBeGreaterThan(0);
    await act(async () => fireEvent.click(screen.getByTestId("language-toggle")));
    expect(screen.getByText("Hello · 3 words")).toBeInTheDocument();
    expect(screen.getAllByText("Vocabulary").length).toBeGreaterThan(0);
    expect(screen.getByTestId("language-toggle")).toHaveTextContent("EN");
    expect(window.localStorage.getItem("hsk.language")).toBe("en");
    expect(document.documentElement.lang).toBe("en");
    expect(putAccountSettings).toHaveBeenCalledWith({ language: "en" });
    expect(getLanguage()).toBe("en");
    window.localStorage.removeItem("hsk.access_token");
  });

  it("the API client sends the language", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    window.localStorage.setItem("hsk.language", "fr");
    await apiRequest("/v1/x");
    const init = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect((init.headers as Record<string, string>)["X-Language"]).toBeDefined();
    vi.unstubAllGlobals();
  });
});
