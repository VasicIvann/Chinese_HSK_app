import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ReportsSection } from "@/components/admin/reports-section";
import { ReportButton } from "@/components/exercises/report-button";
import type { ContentReport } from "@/lib/api/reports";

const postReport = vi.fn();
const getAdminReports = vi.fn();
const patchAdminReport = vi.fn();
vi.mock("@/lib/api/reports", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/reports")>()),
  postReport: (body: unknown) => postReport(body),
  getAdminReports: () => getAdminReports(),
  patchAdminReport: (id: number, resolved: boolean) => patchAdminReport(id, resolved),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

function wrap(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  postReport.mockReset().mockResolvedValue({ id: 1 });
  getAdminReports.mockReset();
  patchAdminReport.mockReset();
});

describe("report an error button", () => {
  it("opens a small form and sends reason + optional comment", async () => {
    wrap(<ReportButton itemId="2-pic_choice-001" section="listening" />);
    fireEvent.click(screen.getByRole("button", { name: /signaler une erreur/i }));
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "audio" } });
    fireEvent.change(screen.getByLabelText(/précisions/i), { target: { value: "On n'entend rien." } });
    fireEvent.click(screen.getByRole("button", { name: /envoyer le signalement/i }));

    await waitFor(() =>
      expect(postReport).toHaveBeenCalledWith({
        item_id: "2-pic_choice-001",
        section: "listening",
        reason: "audio",
        comment: "On n'entend rien.",
      })
    );
    expect(await screen.findByText(/merci/i)).toBeInTheDocument();
  });

  it("can be cancelled without sending", () => {
    wrap(<ReportButton itemId="x" section="reading" />);
    fireEvent.click(screen.getByRole("button", { name: /signaler une erreur/i }));
    fireEvent.click(screen.getByRole("button", { name: /annuler/i }));
    expect(postReport).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /signaler une erreur/i })).toBeInTheDocument();
  });
});

const report = (id: number, resolved: boolean): ContentReport => ({
  id,
  user_id: 7,
  item_id: `2-pic_choice-00${id}`,
  section: "listening",
  reason: "wrong_answer",
  comment: id === 1 ? "B est juste." : null,
  created_at: "2026-12-16T10:00:00",
  resolved,
});

describe("admin reports section", () => {
  it("lists open reports and marks one resolved", async () => {
    getAdminReports.mockResolvedValue([report(1, false), report(2, true)]);
    patchAdminReport.mockResolvedValue(report(1, true));
    wrap(<ReportsSection />);

    expect(await screen.findByText("B est juste.")).toBeInTheDocument();
    // The resolved one is hidden until asked for.
    expect(screen.queryByText(/2-pic_choice-002/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /marquer résolu/i }));
    await waitFor(() => expect(patchAdminReport).toHaveBeenCalledWith(1, true));
    await waitFor(() => expect(screen.queryByText("B est juste.")).not.toBeInTheDocument());

    fireEvent.click(screen.getByLabelText(/afficher les résolus/i));
    expect(await screen.findByText(/2-pic_choice-002/)).toBeInTheDocument();
  });
});
