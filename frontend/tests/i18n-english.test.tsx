/**
 * Every translated screen rendered in English: no French text may be left.
 * One block per area; add a block whenever an area is translated.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LanguageProvider } from "@/lib/i18n";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/auth/auth-context", () => ({
  useAuth: () => ({ user: null, isAuthenticated: false, isHydrating: false, setSession: vi.fn(), signOut: vi.fn() }),
}));
vi.mock("@/lib/api/admin", () => ({ useIsAdmin: () => false }));

/** Words that only show up in French UI text. */
const FRENCH = /[éèêàùç]|\b(le|la|les|des|du|une|ton|tes|mot de passe|compte|connexion)\b/i;

export function renderEn(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <LanguageProvider>{ui}</LanguageProvider>
    </QueryClientProvider>
  );
}

export function expectNoFrench(container: HTMLElement) {
  const texts = [container.textContent ?? ""];
  container.querySelectorAll("[aria-label],[placeholder],[title]").forEach((el) => {
    // The language switch speaks the other language on purpose.
    if (el.closest("[data-testid=language-toggle]")) return;
    for (const a of ["aria-label", "placeholder", "title"]) texts.push(el.getAttribute(a) ?? "");
  });
  const french = texts.filter((t) => FRENCH.test(t));
  expect(french).toEqual([]);
}

beforeEach(() => {
  window.localStorage.setItem("hsk.language", "en");
});

describe("English: landing and sign in/up", () => {
  it("landing page", async () => {
    const { default: Home } = await import("@/app/page");
    const { container } = renderEn(<Home />);
    expect(await screen.findAllByText(/Create an account/)).not.toHaveLength(0);
    expectNoFrench(container);
  });

  it("sign-in page", async () => {
    const { default: SignIn } = await import("@/app/signin/page");
    const { container } = renderEn(<SignIn />);
    expect(screen.getAllByText("Sign in").length).toBeGreaterThan(0);
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expectNoFrench(container);
  });

  it("sign-up page", async () => {
    const { default: SignUp } = await import("@/app/signup/page");
    const { container } = renderEn(<SignUp />);
    expect(screen.getByLabelText("Confirm password")).toBeInTheDocument();
    expectNoFrench(container);
  });
});
