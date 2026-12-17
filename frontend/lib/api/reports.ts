/** "Report an error" on exercise questions, and the admin list behind it. */

import { apiRequest } from "@/lib/api/client";

export const REPORT_REASONS = ["wrong_answer", "typo", "audio", "translation", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export type ContentReport = {
  id: number;
  user_id: number;
  item_id: string;
  section: string;
  reason: ReportReason;
  comment: string | null;
  created_at: string;
  resolved: boolean;
};

export function postReport(body: { item_id: string; section: string; reason: ReportReason; comment?: string }) {
  return apiRequest<ContentReport>("/v1/reports", { method: "POST", body });
}

export function getAdminReports() {
  return apiRequest<ContentReport[]>("/v1/admin/reports");
}

export function patchAdminReport(id: number, resolved: boolean) {
  return apiRequest<ContentReport>(`/v1/admin/reports/${id}`, { method: "PATCH", body: { resolved } });
}
