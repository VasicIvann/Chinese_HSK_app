"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Flag, RotateCcw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import { getAdminReports, patchAdminReport, type ContentReport } from "@/lib/api/reports";
import { messages, useLocale, useT } from "@/lib/i18n";
import { cn, serverDate } from "@/lib/utils";

const M = messages({
  en: {
    title: "Reported errors",
    how: "Errors learners reported on exercise questions, newest first.",
    empty: "No error reported yet.",
    failed: "Could not load the reports.",
    showResolved: "Show resolved",
    resolved: "Resolved",
    markResolved: "Mark resolved",
    reopen: "Reopen",
    updateFailed: "Could not update the report.",
    reasons: {
      wrong_answer: "Wrong correct answer",
      typo: "Typo or characters",
      audio: "Audio problem",
      translation: "Translation problem",
      other: "Something else",
    },
  },
  fr: {
    title: "Erreurs signalées",
    how: "Les erreurs signalées par les apprenants sur les questions d'exercices, les plus récentes d'abord.",
    empty: "Aucune erreur signalée pour l'instant.",
    failed: "Impossible de charger les signalements.",
    showResolved: "Afficher les résolus",
    resolved: "Résolu",
    markResolved: "Marquer résolu",
    reopen: "Rouvrir",
    updateFailed: "Impossible de mettre à jour le signalement.",
    reasons: {
      wrong_answer: "Bonne réponse fausse",
      typo: "Faute ou caractères",
      audio: "Problème d'audio",
      translation: "Problème de traduction",
      other: "Autre chose",
    },
  },
});

/** Admin section: content error reports, with a resolved toggle per report. */
export function ReportsSection() {
  const t = useT(M);
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [showResolved, setShowResolved] = useState(false);
  const query = useQuery({ queryKey: ["admin-reports"], queryFn: getAdminReports, retry: false });
  const update = useMutation({
    mutationFn: ({ id, resolved }: { id: number; resolved: boolean }) => patchAdminReport(id, resolved),
    onSuccess: (report) =>
      queryClient.setQueryData<ContentReport[]>(["admin-reports"], (old) =>
        old?.map((r) => (r.id === report.id ? report : r))
      ),
    onError: (error) => toast.error(error instanceof ApiError && error.detail ? error.detail : t.updateFailed),
  });

  const reports = (query.data ?? []).filter((r) => showResolved || !r.resolved);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Flag className="h-5 w-5" />
          {t.title}
        </CardTitle>
        <CardDescription>{t.how}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[var(--primary)]"
            checked={showResolved}
            onChange={(e) => setShowResolved(e.target.checked)}
          />
          {t.showResolved}
        </label>
        {query.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : query.isError ? (
          <p className="text-sm text-muted-foreground">{t.failed}</p>
        ) : reports.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t.empty}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {reports.map((report) => (
              <li
                key={report.id}
                className={cn(
                  "flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border px-3 py-2",
                  report.resolved && "opacity-60"
                )}
              >
                <div className="min-w-0 text-sm">
                  <p className="font-medium">
                    {t.reasons[report.reason] ?? report.reason}
                    <span className="ml-2 font-mono text-xs font-normal text-muted-foreground">
                      {report.section} · {report.item_id}
                    </span>
                    {report.resolved && <span className="ml-2 text-xs font-normal text-muted-foreground">{t.resolved}</span>}
                  </p>
                  {report.comment && <p className="mt-0.5 break-words">{report.comment}</p>}
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {serverDate(report.created_at).toLocaleString(locale)}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={update.isPending}
                  onClick={() => update.mutate({ id: report.id, resolved: !report.resolved })}
                >
                  {report.resolved ? <RotateCcw className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                  {report.resolved ? t.reopen : t.markResolved}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
