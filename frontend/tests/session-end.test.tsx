import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionStamp, ShareSession } from "@/components/progress/session-end";
import { gradeOf } from "@/lib/session-result";
import type { ShareCard } from "@/lib/share-card";

const drawShareCard = vi.fn();
vi.mock("@/lib/share-card", () => ({ drawShareCard: (card: ShareCard) => drawShareCard(card) }));
vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiRequest: async () => ({
    xp: 900, nickname: "Ivann", avatar_url: null, streak: { current: 12 }, today_xp: 0, daily_goal: 100,
    rank: { index: 2, key: "rooster", hanzi: "鸡", floor: 600, next_key: "rabbit", next_xp: 2000 },
  }),
}));

const wrap = (ui: React.ReactNode) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

beforeEach(() => {
  drawShareCard.mockReset().mockResolvedValue(new Blob(["x"], { type: "image/png" }));
  URL.createObjectURL = vi.fn(() => "blob:card");
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => {
  Reflect.deleteProperty(navigator, "share");
  Reflect.deleteProperty(navigator, "canShare");
});

describe("the end of a session", () => {
  it("grades the score", () => {
    expect([gradeOf(10, 10), gradeOf(8, 10), gradeOf(6, 10), gradeOf(5, 10), gradeOf(0, 0)].map((g) => g.hanzi)).toEqual(["满分", "很棒", "不错", "加油", "加油"]);
  });

  it("stamps the result, and throws the words only when it went well", () => {
    const { unmount } = wrap(<SessionStamp right={9} total={10} words={["学习"]} />);
    expect(screen.getByText(/hěn bàng/)).toBeInTheDocument();
    expect(screen.getByTestId("celebration")).toHaveAttribute("aria-hidden");
    unmount();
    const { container } = wrap(<SessionStamp right={2} total={10} />);
    expect(screen.getByText(/jiāyóu/)).toBeInTheDocument();
    expect(screen.queryByTestId("celebration")).toBeNull();
    expect(container).toHaveTextContent("continue");
  });

  it("makes a picture with the nickname, the rank, the streak and the score", async () => {
    wrap(<ShareSession kind="vocab" right={18} total={20} />);
    fireEvent.click(screen.getByRole("button", { name: "Partager" }));
    expect(await screen.findByRole("img", { name: "Image de ta session : 18 sur 20" })).toHaveAttribute("src", "blob:card");
    expect(drawShareCard).toHaveBeenCalledTimes(1);
    expect(drawShareCard.mock.calls[0][0]).toMatchObject({
      design: "simple", nickname: "Ivann", rankLabel: "Rang Coq 鸡", right: 18, total: 20,
      rightLabel: "mots justes", section: "Quiz de vocabulaire", streakLabel: "12 jours de suite",
    });
    expect(screen.getByRole("link", { name: "Télécharger" })).toHaveAttribute("download", "hsk-trainer.png");
    // This browser cannot share files.
    expect(screen.queryByRole("button", { name: "Partager l'image" })).toBeNull();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("hands the picture to the apps of the phone", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { share, canShare: () => true });
    wrap(<ShareSession kind="reading" right={3} total={5} />);
    fireEvent.click(screen.getByRole("button", { name: "Partager" }));
    fireEvent.click(await screen.findByRole("button", { name: "Partager l'image" }));
    expect(share.mock.calls[0][0].files[0].name).toBe("hsk-trainer.png");
    expect(drawShareCard.mock.calls[0][0].rightLabel).toBe("bonnes réponses");
  });

  it("says when the picture fails", async () => {
    drawShareCard.mockRejectedValue(new Error("x"));
    wrap(<ShareSession kind="tones" right={3} total={5} />);
    fireEvent.click(screen.getByRole("button", { name: "Partager" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Impossible de créer l'image");
  });
});
