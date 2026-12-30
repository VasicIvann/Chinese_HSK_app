import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/hsk-grammar/hsk-1", useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

import { TrafficSection } from "@/components/admin/traffic-section";
import { inAppBrowser } from "@/components/auth/google-button";
import { FeedbackButton, FeedbackHost } from "@/components/feedback/feedback";
import { Stories } from "@/components/landing/stories";
import { STORIES } from "@/lib/public/stories";
import { serverDate } from "@/lib/utils";

const wrap = (ui: React.ReactNode) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const reply = (status: number, body?: unknown) =>
  ({ ok: status < 400, status, statusText: "", json: async () => body }) as Response;

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn(async () => reply(204));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
const sent = (i = 0) => JSON.parse(fetchMock.mock.calls[i][1].body);

describe("feedback form", () => {
  it("opens from the button, sends the message with the page, and closes", async () => {
    wrap(<><FeedbackButton /><FeedbackHost /></>);
    fireEvent.click(screen.getByRole("button", { name: "Donner mon avis" }));
    const button = screen.getByRole("button", { name: "Envoyer" });
    expect(button).toBeDisabled();
    fireEvent.click(screen.getByRole("radio", { name: "Une idée" }));
    fireEvent.change(screen.getByLabelText("Ton message"), { target: { value: "Ajouter le HSK 6" } });
    fireEvent.click(button);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/v1\/feedback$/);
    expect(sent()).toEqual({ kind: "idea", message: "Ajouter le HSK 6", page: "/hsk-grammar/hsk-1", website: "" });
  });

  it("keeps the message when it could not be sent, and checks the e-mail", async () => {
    fetchMock.mockResolvedValue(reply(429, { detail: "Trop de requêtes. Réessaie dans 5 min." }));
    wrap(<><FeedbackButton /><FeedbackHost /></>);
    fireEvent.click(screen.getByRole("button", { name: "Donner mon avis" }));
    fireEvent.change(screen.getByLabelText("Ton message"), { target: { value: "Le son ne marche pas" } });
    const email = screen.getByLabelText(/Ton e-mail/);
    fireEvent.change(email, { target: { value: "moi@" } });
    fireEvent.click(screen.getByRole("button", { name: "Envoyer" }));
    expect(screen.getByRole("alert")).toHaveTextContent("semble incorrecte");
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.change(email, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Envoyer" }));
    expect(await screen.findByText("Trop de requêtes. Réessaie dans 5 min.")).toBeInTheDocument();
    expect(screen.getByLabelText("Ton message")).toHaveValue("Le son ne marche pas");
    act(() => void fireEvent.keyDown(document, { key: "Escape" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("visit counter", () => {
  const load = async (referrer: string, search = "") => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_COUNT_VISITS", "1");
    vi.spyOn(document, "referrer", "get").mockReturnValue(referrer);
    window.history.replaceState(null, "", `/${search}`);
    return import("@/lib/api/site");
  };
  afterEach(() => vi.restoreAllMocks());

  it("counts one visit, then only pages, and stores nothing in the browser", async () => {
    localStorage.clear();
    const site = await load("https://www.linkedin.com/feed/?trk=abc", "?utm_source=post");
    site.countPage("/");
    site.countPage("/signup");
    site.countSignup();
    site.countSignup();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(sent(0)).toMatchObject({ path: "/", entry: true, referrer: "www.linkedin.com", utm: "post" });
    expect(sent(1)).toMatchObject({ path: "/signup", entry: false });
    expect(sent(2)).toMatchObject({ signup: true, referrer: "www.linkedin.com" });
    expect(fetchMock.mock.calls[0][1].credentials).toBe("omit");
    expect(localStorage.length + sessionStorage.length + document.cookie.length).toBe(0);
  });

  it("is off outside the real site", async () => {
    const site = await load("");
    vi.stubEnv("NEXT_PUBLIC_COUNT_VISITS", "");
    site.countPage("/");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("visits report", () => {
  it("shows the sources, the sign-ups and the AI spending", async () => {
    fetchMock.mockResolvedValue(
      reply(200, {
        days: 30,
        per_day: [{ day: "2026-12-29", visits: 40, pages: 90, signups: 8, active: 6 }],
        visits: 40,
        pages_seen: 90,
        pages: [{ key: "/", count: 40 }],
        sources: [{ key: "linkedin", count: 30 }, { key: "direct", count: 10 }],
        devices: [{ key: "mobile", count: 25 }],
        languages: [{ key: "fr", count: 38 }],
        signup_sources: [{ key: "linkedin", count: 7 }],
        funnel: { signups: 8, practised: 6, came_back: 2 },
        exercises: [{ section: "vocabulary", sets: 60, questions: 60, people: 6 }],
        ai: { spent_today: 0.42, budget: 3 },
      })
    );
    wrap(<TrafficSection />);
    expect((await screen.findAllByText("LinkedIn")).length).toBe(2);
    expect(screen.getByText("Direct ou inconnu")).toBeInTheDocument();
    expect(screen.getByText(/20\s%\sdes visites/)).toBeInTheDocument();
    expect(screen.getByText(/0,42 \$ sur une limite de 3,00 \$/)).toBeInTheDocument();
  });
});

describe("stories on the home page", () => {
  it("shows a statement without quotation marks and a quote with them", () => {
    const { rerender } = render(<Stories stories={[STORIES[0]]} />);
    expect(screen.getByText(/HSK 3 obtenu/)).toBeInTheDocument();
    expect(document.querySelector("blockquote")).toBeNull();
    rerender(<Stories stories={[STORIES[0], { name: "Test", level: 2, date: STORIES[0].date, quote: { en: "Good", fr: "Bien" } }]} />);
    expect(screen.getByText(/«\sBien\s»/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Ils ont eu leur HSK");
  });

  it("never has a quote without its translation", () => {
    for (const story of STORIES) {
      const words = story.quote ?? story.text;
      expect(words?.en && words?.fr).toBeTruthy();
    }
  });
});

describe("Google button", () => {
  it("is not offered in the browsers of apps where Google refuses to sign in", () => {
    expect(inAppBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) AppleWebKit/605.1.15 Mobile/15E148 [LinkedInApp]/9.30")).toBe(true);
    expect(inAppBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 26_0) AppleWebKit/605.1.15 HSKTrainerApp/1.0.0")).toBe(true);
    expect(inAppBrowser("Mozilla/5.0 (Linux; Android 15; Pixel 9; wv) AppleWebKit/537.36 Chrome/140 Mobile")).toBe(true);
    expect(inAppBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Version/18.0 Mobile/15E148 Safari/604.1")).toBe(false);
  });
});

describe("dates of the API", () => {
  it("are read as UTC in every time zone", () => {
    expect(serverDate("2026-12-29T10:00:00").toISOString()).toBe("2026-12-29T10:00:00.000Z");
    expect(serverDate("2026-12-29T10:00:00.123456").toISOString()).toBe("2026-12-29T10:00:00.123Z");
    expect(serverDate("2026-12-29T10:00:00+08:00").toISOString()).toBe("2026-12-29T02:00:00.000Z");
  });
});
