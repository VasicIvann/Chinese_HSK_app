import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/privacy", useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/auth/auth-context", () => ({ useAuth: () => ({ user: null, isAuthenticated: false, isHydrating: false, signOut: vi.fn() }) }));
vi.mock("@/lib/api/admin", () => ({ useIsAdmin: () => false }));

import LegalNoticePage from "@/app/legal/page";
import PrivacyPage from "@/app/privacy/page";
import TermsPage from "@/app/terms/page";
import { LEGAL } from "@/lib/legal";

describe("legal pages", () => {
  it.each([
    ["privacy", PrivacyPage, "Politique de confidentialité"],
    ["terms", TermsPage, "Conditions d’utilisation"],
    ["notice", LegalNoticePage, "Mentions légales"],
  ])("%s page renders in French with the contact address and the footer links", (_, Page, title) => {
    render(<Page />);
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: LEGAL.contactEmail }).length).toBeGreaterThan(0);
    for (const name of ["Confidentialité", "Conditions d'utilisation", "Mentions légales"]) {
      expect(screen.getAllByRole("link", { name }).length).toBeGreaterThan(0);
    }
  });

  it("names the data controller and the processors in the privacy policy", () => {
    render(<PrivacyPage />);
    expect(screen.getAllByText(new RegExp(LEGAL.controller)).length).toBeGreaterThan(0);
    for (const name of ["Vercel", "Render", "Neon", "Anthropic", "Resend", "Cloudflare", "Sentry"]) {
      expect(screen.getAllByText(new RegExp(name)).length).toBeGreaterThan(0);
    }
  });

  it("legal notice lists the hosts and no phone number", () => {
    render(<LegalNoticePage />);
    expect(screen.getByText(/Covina/)).toBeInTheDocument();
    expect(screen.getByText(/San Francisco/)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\+33|0[1-9]( ?\d\d){4}/);
  });
});
