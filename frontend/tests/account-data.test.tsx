import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
const signOut = vi.fn();
const apiRequest = vi.fn();
let user = { email: "me@example.com", has_password: true };

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, push: vi.fn() }) }));
vi.mock("@/lib/auth/auth-context", () => ({ useAuth: () => ({ user, signOut }) }));
vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiRequest: (...args: unknown[]) => apiRequest(...args),
}));

import { AccountDataSection } from "@/components/account/data-section";
import { ApiError } from "@/lib/api/client";

describe("account data section", () => {
  beforeEach(() => {
    replace.mockReset();
    signOut.mockReset();
    apiRequest.mockReset();
    user = { email: "me@example.com", has_password: true };
  });

  it("deletes the account with the password, then signs out", async () => {
    apiRequest.mockResolvedValue(undefined);
    render(<AccountDataSection />);
    fireEvent.click(screen.getByRole("button", { name: /supprimer mon compte/i }));
    const confirm = screen.getByRole("button", { name: "Supprimer définitivement" });
    expect(confirm).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/mot de passe/i), { target: { value: "secret123" } });
    fireEvent.click(confirm);
    await waitFor(() => expect(signOut).toHaveBeenCalled());
    expect(apiRequest).toHaveBeenCalledWith("/v1/account", { method: "DELETE", body: { password: "secret123" } });
    expect(replace).toHaveBeenCalledWith("/signin");
  });

  it("shows the server's message on a wrong password and keeps the session", async () => {
    apiRequest.mockRejectedValue(new ApiError(403, "Mot de passe incorrect."));
    render(<AccountDataSection />);
    fireEvent.click(screen.getByRole("button", { name: /supprimer mon compte/i }));
    fireEvent.change(screen.getByLabelText(/mot de passe/i), { target: { value: "bad" } });
    fireEvent.click(screen.getByRole("button", { name: "Supprimer définitivement" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Mot de passe incorrect.");
    expect(signOut).not.toHaveBeenCalled();
  });

  it("asks for the e-mail address when the account has no password", async () => {
    user = { email: "g@example.com", has_password: false };
    apiRequest.mockResolvedValue(undefined);
    render(<AccountDataSection />);
    fireEvent.click(screen.getByRole("button", { name: /supprimer mon compte/i }));
    fireEvent.change(screen.getByLabelText(/g@example.com/), { target: { value: "g@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Supprimer définitivement" }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith("/v1/account", { method: "DELETE", body: { email: "g@example.com" } }));
  });
});
