import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { StatusPage } from "@/components/status-page";

// Vitest runs in French by default (see tests/setup).
describe("StatusPage", () => {
  it("404 page links back home", () => {
    render(<StatusPage kind="not-found" />);
    expect(screen.getByText("Page introuvable")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Retour à l'accueil" }).getAttribute("href")).toBe("/");
  });

  it("error page offers a retry button", () => {
    const onRetry = vi.fn();
    render(<StatusPage kind="error" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
