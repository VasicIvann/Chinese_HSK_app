import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
const setSession = vi.fn();
const updateUser = vi.fn();
let search = new URLSearchParams();
let authUser: Record<string, unknown> | null = null;
const api = {
  postVerifyEmail: vi.fn(),
  postForgotPassword: vi.fn(),
  postResetPassword: vi.fn(),
  postResendVerification: vi.fn(),
  getMe: vi.fn(),
};

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, push: vi.fn() }), useSearchParams: () => search }));
vi.mock("@/lib/auth/auth-context", () => ({
  useAuth: () => ({ user: authUser, isAuthenticated: !!authUser, setSession, updateUser }),
}));
vi.mock("@/lib/api/endpoints", () => ({
  postVerifyEmail: (...a: unknown[]) => api.postVerifyEmail(...a),
  postForgotPassword: (...a: unknown[]) => api.postForgotPassword(...a),
  postResetPassword: (...a: unknown[]) => api.postResetPassword(...a),
  postResendVerification: (...a: unknown[]) => api.postResendVerification(...a),
  getMe: (...a: unknown[]) => api.getMe(...a),
}));

import ForgotPasswordPage from "@/app/forgot-password/page";
import ResetPasswordPage from "@/app/reset-password/page";
import VerifyEmailPage from "@/app/verify-email/page";
import { VerifyEmailBanner } from "@/components/auth/verify-email-banner";
import { ApiError } from "@/lib/api/client";

function wrap(node: ReactNode) {
  return render(<QueryClientProvider client={new QueryClient()}>{node}</QueryClientProvider>);
}

beforeEach(() => {
  Object.values(api).forEach((f) => f.mockReset());
  replace.mockReset();
  setSession.mockReset();
  updateUser.mockReset();
  search = new URLSearchParams();
  authUser = null;
});

describe("e-mail flows", () => {
  it("confirms the address from the link and updates the session", async () => {
    search = new URLSearchParams("token=abc.def.ghi");
    authUser = { id: 1, email: "me@example.com", email_verified: false };
    const verified = { id: 1, email: "me@example.com", email_verified: true };
    api.postVerifyEmail.mockResolvedValue(verified);
    wrap(<VerifyEmailPage />);
    expect(await screen.findByText("Ton adresse e-mail est confirmée. Merci !")).toBeInTheDocument();
    expect(api.postVerifyEmail).toHaveBeenCalledWith("abc.def.ghi");
    expect(updateUser).toHaveBeenCalledWith(verified);
  });

  it("explains an expired confirmation link", async () => {
    search = new URLSearchParams("token=old.token.value");
    api.postVerifyEmail.mockRejectedValue(new ApiError(400, "Ce lien est invalide ou a expiré. Demandes-en un nouveau."));
    wrap(<VerifyEmailPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Ce lien est invalide");
    expect(screen.getByRole("link", { name: "Se connecter" })).toHaveAttribute("href", "/signin");
  });

  it("forgotten password: same confirmation whatever the address", async () => {
    api.postForgotPassword.mockResolvedValue({ status: "sent" });
    wrap(<ForgotPasswordPage />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "who@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Envoyer le lien" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Si un compte existe pour who@example.com");
  });

  it("new password: checks the confirmation, then signs in", async () => {
    search = new URLSearchParams("token=reset.token.value");
    const payload = { access_token: "t", token_type: "bearer", user: { id: 1, email: "me@example.com" } };
    api.postResetPassword.mockResolvedValue(payload);
    wrap(<ResetPasswordPage />);
    fireEvent.change(screen.getByLabelText("Nouveau mot de passe"), { target: { value: "abcdef1" } });
    fireEvent.change(screen.getByLabelText("Confirmer le mot de passe"), { target: { value: "abcdef2" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer et me connecter" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Les mots de passe ne correspondent pas");
    fireEvent.change(screen.getByLabelText("Confirmer le mot de passe"), { target: { value: "abcdef1" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer et me connecter" }));
    await waitFor(() => expect(setSession).toHaveBeenCalledWith(payload));
    expect(api.postResetPassword).toHaveBeenCalledWith("reset.token.value", "abcdef1");
    expect(replace).toHaveBeenCalledWith("/comprehension");
  });

  it("banner: shown until the address is confirmed, with a resend button", async () => {
    authUser = { id: 1, email: "me@example.com", email_verified: false };
    api.getMe.mockResolvedValue(authUser);
    api.postResendVerification.mockResolvedValue(undefined);
    wrap(<VerifyEmailBanner />);
    expect(screen.getByRole("status")).toHaveTextContent("nous avons envoyé un lien à me@example.com");
    fireEvent.click(screen.getByRole("button", { name: "Le renvoyer" }));
    await waitFor(() => expect(api.postResendVerification).toHaveBeenCalled());
  });

  it("banner: hidden once confirmed (even if confirmed on another device)", async () => {
    authUser = { id: 1, email: "me@example.com", email_verified: false };
    api.getMe.mockResolvedValue({ ...authUser, email_verified: true });
    const { container } = wrap(<VerifyEmailBanner />);
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });
});
