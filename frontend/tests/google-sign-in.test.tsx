import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
const setSession = vi.fn();
const postGoogleSignIn = vi.fn();

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, push: vi.fn() }) }));
vi.mock("@/lib/auth/auth-context", () => ({ useAuth: () => ({ setSession }) }));
vi.mock("@/lib/api/endpoints", () => ({ postGoogleSignIn: (...a: unknown[]) => postGoogleSignIn(...a) }));

describe("Sign in with Google", () => {
  afterEach(() => {
    vi.resetModules();
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = "";
    delete window.google;
  });

  it("renders Google's button and signs in with the credential", async () => {
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = "client-test.apps.googleusercontent.com";
    let init: Record<string, unknown> = {};
    const renderButton = vi.fn();
    window.google = {
      accounts: { id: { initialize: (o: Record<string, unknown>) => void (init = o), renderButton } },
    };
    const payload = { access_token: "t", token_type: "bearer", user: { id: 1, email: "g@example.com" } };
    postGoogleSignIn.mockResolvedValue(payload);
    const { GoogleSignIn } = await import("@/components/auth/google-button");
    const { container } = render(
      <QueryClientProvider client={new QueryClient()}>
        <GoogleSignIn />
      </QueryClientProvider>
    );
    await act(async () => undefined);
    expect(init.client_id).toBe("client-test.apps.googleusercontent.com");
    expect(renderButton).toHaveBeenCalled();
    expect(container).toHaveTextContent("ou");
    await act(async () => (init.callback as (r: { credential: string }) => void)({ credential: "google-id-token" }));
    expect(postGoogleSignIn).toHaveBeenCalledWith("google-id-token", "fr");
    expect(setSession).toHaveBeenCalledWith(payload);
    expect(replace).toHaveBeenCalledWith("/comprehension");
  });

  it("shows nothing without a client ID", async () => {
    const { GoogleSignIn } = await import("@/components/auth/google-button");
    const { container } = render(
      <QueryClientProvider client={new QueryClient()}>
        <GoogleSignIn />
      </QueryClientProvider>
    );
    expect(container).toBeEmptyDOMElement();
  });
});
