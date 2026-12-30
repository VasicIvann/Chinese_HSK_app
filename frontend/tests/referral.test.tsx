import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ReferralCard } from "@/components/referral/referral-card";
import type { Referral } from "@/lib/api/referral";
import { forgetCode, rememberedCode } from "@/lib/referral";

const NONE: Referral = { code: null, started: 0, waiting: 0, coins: 1000, start_xp: 50, can_claim: false };
let state: Referral;
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiRequest: async (path: string) => {
    if (path === "/v1/referral/code") state = { ...state, code: "MEI7K3QX" };
    return state;
  },
}));

beforeEach(() => {
  state = NONE;
  localStorage.removeItem("hsk.referral");
  window.history.replaceState(null, "", "/");
});

describe("referral", () => {
  it("creates the code, then copies the link of the invitation", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ReferralCard />
      </QueryClientProvider>
    );
    fireEvent.click(await screen.findByRole("button", { name: "Créer mon code" }));
    expect(await screen.findByText("MEI7K3QX")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Copier le lien" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Lien copié" })).toBeInTheDocument());
    expect(writeText).toHaveBeenCalledWith("https://www.hsktrainer.com/signup?code=MEI7K3QX");
  });

  it("says who came", async () => {
    state = { ...NONE, code: "MEI7K3QX", started: 2, waiting: 1 };
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ReferralCard />
      </QueryClientProvider>
    );
    expect(await screen.findByText("2 amis apprennent grâce à toi, 1 inscrit, pas encore lancé")).toBeInTheDocument();
  });

  it("keeps the code of the link until it is used", () => {
    expect(rememberedCode()).toBe("");
    window.history.replaceState(null, "", "/signup?code=MEI7K3QX");
    expect(rememberedCode()).toBe("MEI7K3QX");
    window.history.replaceState(null, "", "/welcome");
    expect(rememberedCode()).toBe("MEI7K3QX");
    forgetCode();
    expect(rememberedCode()).toBe("");
  });
});
