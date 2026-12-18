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

const { registerCalls } = vi.hoisted(() => ({ registerCalls: [] as unknown[] }));
vi.mock("@/lib/api/endpoints", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/endpoints")>()),
  postRegister: async (body: unknown) => {
    registerCalls.push(body);
    return { access_token: "t", token_type: "bearer", user: { id: 1, email: "a@b.co" } };
  },
}));

describe("sign-up form", () => {
  it("asks for a nickname and sends it", async () => {
    const { default: SignUp } = await import("@/app/signup/page");
    render(
      <QueryClientProvider client={new QueryClient()}>
        <SignUp />
      </QueryClientProvider>
    );
    const form = screen.getByLabelText("Pseudo").closest("form")!;
    fireEvent.change(screen.getByLabelText(/e-?mail/i), { target: { value: "new@example.com" } });
    fireEvent.change(screen.getByLabelText("Pseudo"), { target: { value: "x" } });
    fireEvent.change(screen.getByLabelText("Mot de passe"), { target: { value: "password123" } });
    fireEvent.change(screen.getByLabelText("Confirmer le mot de passe"), { target: { value: "password123" } });
    fireEvent.submit(form);
    expect(await screen.findByText(/^3 à 20 caractères/)).toBeInTheDocument();
    expect(registerCalls).toHaveLength(0);

    fireEvent.change(screen.getByLabelText("Pseudo"), { target: { value: " Petit  Panda " } });
    fireEvent.submit(form);
    await vi.waitFor(() => expect(registerCalls).toHaveLength(1));
    expect(registerCalls[0]).toMatchObject({ email: "new@example.com", nickname: "Petit Panda" });
  });
});
