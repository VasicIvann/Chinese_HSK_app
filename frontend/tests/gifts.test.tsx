import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { GiveFromSite } from "@/components/admin/gifts-section";
import { GiftDialog } from "@/components/gifts/gift-dialog";
import { GiftInbox } from "@/components/gifts/gift-inbox";
import type { AdminUser } from "@/lib/api/admin";
import type { Gift, GiftBox } from "@/lib/api/gifts";
import { useQuietNotices } from "@/lib/quiet";

const calls: { path: string; body?: unknown }[] = [];
let box: GiftBox;
let coins = 300;
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiRequest: async (path: string, options: { method?: string; body?: unknown } = {}) => {
    if (options.method) calls.push({ path, body: options.body });
    if (path === "/v1/progress/me") return { xp: 900, rank: RANK, nickname: "Moi", game: { coins, chests: 0, gifts: box.inbox.length } };
    if (path === "/v1/gifts" && !options.method) return box;
    if (path.endsWith("/open")) {
      const id = Number(path.split("/")[3]);
      box = { ...box, inbox: box.inbox.filter((g) => g.id !== id) };
      return { coins: 88 };
    }
    return {};
  },
}));

const RANK = { index: 2, key: "rooster" as const, hanzi: "鸡", floor: 600, next_key: "rabbit" as const, next_xp: 2000 };
const MEI = { nickname: "Mei", avatar_url: null, rank: RANK };
const gift = (id: number, over: Partial<Gift> = {}): Gift => ({ id, coins: 88, message: "加油！", created_at: "2026-12-30T10:00:00", from_site: false, sender: MEI, ...over });
const wrap = (ui: React.ReactNode) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

beforeEach(() => {
  calls.length = 0;
  coins = 300;
  box = { inbox: [], left: { gifts: 10, coins: 1000 }, can_send: true, accept: true };
});

describe("giving coins", () => {
  it("sends the amount and the words", async () => {
    const onClose = vi.fn();
    wrap(<GiftDialog to={MEI} onClose={onClose} />);
    fireEvent.click(await screen.findByRole("button", { name: /88/ }));
    fireEvent.change(screen.getByLabelText("Un petit mot"), { target: { value: " Bravo ! " } });
    fireEvent.click(screen.getByRole("button", { name: "Offrir 88 pièces" }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(calls).toEqual([{ path: "/v1/gifts", body: { to: "Mei", coins: 88, message: "Bravo !" } }]);
  });

  it("cannot give more than what one has", async () => {
    coins = 50;
    wrap(<GiftDialog to={MEI} onClose={vi.fn()} />);
    await waitFor(() => expect(screen.getByRole("button", { name: /66/ })).toBeDisabled());
    fireEvent.change(screen.getByLabelText("Un autre montant"), { target: { value: "51" } });
    expect(screen.getByRole("button", { name: "Offrir 51 pièces" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Un autre montant"), { target: { value: "50" } });
    expect(screen.getByRole("button", { name: "Offrir 50 pièces" })).toBeEnabled();
  });

  it("explains what is missing to a new account", async () => {
    box = { ...box, can_send: false };
    wrap(<GiftDialog to={MEI} onClose={vi.fn()} />);
    expect(await screen.findByText(/à partir de 200 XP/)).toBeInTheDocument();
  });
});

describe("receiving", () => {
  it("opens the envelopes one after the other", async () => {
    box = { ...box, inbox: [gift(1), gift(2, { from_site: true, sender: null, message: "Merci !" })] };
    wrap(<GiftInbox />);
    expect(await screen.findByText("Mei t'envoie une enveloppe")).toBeInTheDocument();
    expect(screen.queryByText("加油！")).toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: "L'ouvrir" })[0]);
    expect(await screen.findByText("加油！")).toBeInTheDocument();
    expect(screen.getByText("+88 pièces")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Signaler ce message" }));
    expect(calls.map((c) => c.path)).toEqual(["/v1/gifts/1/open", "/v1/gifts/1/report"]);
    fireEvent.click(screen.getByRole("button", { name: "La suivante (1)" }));
    expect(screen.getByText("HSK Trainer t'envoie une enveloppe")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "L'ouvrir" })[0]);
    expect(await screen.findByText("Merci !")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Offrir en retour" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Merci" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("waits for the end of a session", async () => {
    box = { ...box, inbox: [gift(1)] };
    function Session() {
      const [running, setRunning] = useState(true);
      useQuietNotices(running);
      return <button onClick={() => setRunning(false)}>end</button>;
    }
    wrap(<><Session /><GiftInbox /></>);
    await act(() => new Promise((r) => setTimeout(r, 300)));
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByText("end"));
    expect(await screen.findByRole("dialog", { name: "Tu as un cadeau" })).toBeInTheDocument();
  });
});

describe("the site's bank", () => {
  it("gives from the page of an account", async () => {
    wrap(<GiveFromSite user={{ id: 7, email: "mei@x.com", nickname: "Mei", coins: 12 } as AdminUser} />);
    fireEvent.click(screen.getByRole("button", { name: "Offrir des pièces" }));
    fireEvent.change(screen.getByLabelText("Pièces"), { target: { value: "2500" } });
    fireEvent.click(screen.getByRole("button", { name: /Envoyer 2.500 pièces/ }));
    await waitFor(() => expect(calls).toEqual([{ path: "/v1/admin/gifts", body: { user_id: 7, coins: 2500, message: "" } }]));
  });
});
