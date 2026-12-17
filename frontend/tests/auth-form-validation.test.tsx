import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/signin" }));
vi.mock("@/lib/auth/auth-context", () => ({
  useAuth: () => ({ user: null, isAuthenticated: false, isHydrating: false, setSession: vi.fn(), signOut: vi.fn() }),
}));

describe("sign-in form validation", () => {
  it("shows the field errors instead of crashing on invalid input", async () => {
    const { default: SignIn } = await import("@/app/signin/page");
    render(
      <QueryClientProvider client={new QueryClient()}>
        <SignIn />
      </QueryClientProvider>
    );
    fireEvent.change(screen.getByLabelText(/e-?mail/i), { target: { value: "not-an-email" } });
    fireEvent.change(screen.getByLabelText(/mot de passe/i), { target: { value: "123" } });
    fireEvent.submit(screen.getByLabelText(/e-?mail/i).closest("form")!);
    expect(await screen.findByText("Email invalide")).toBeInTheDocument();
    expect(screen.getByText("Mot de passe trop court (min. 6 caractères)")).toBeInTheDocument();
  });
});
