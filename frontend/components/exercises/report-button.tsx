"use client";

import { useMutation } from "@tanstack/react-query";
import { Check, Flag, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { postReport, REPORT_REASONS, type ReportReason } from "@/lib/api/reports";
import { messages, useT } from "@/lib/i18n";

const M = messages({
  en: {
    report: "Report an error",
    title: "What is wrong with this question?",
    reasons: {
      wrong_answer: "The correct answer is wrong",
      typo: "Typo or characters",
      audio: "Audio problem",
      translation: "Translation problem",
      other: "Something else",
    },
    comment: "Details (optional)",
    send: "Send the report",
    cancel: "Cancel",
    thanks: "Thanks! The report was sent.",
    failed: "Could not send the report.",
  },
  fr: {
    report: "Signaler une erreur",
    title: "Qu'est-ce qui ne va pas dans cette question ?",
    reasons: {
      wrong_answer: "La bonne réponse est fausse",
      typo: "Faute ou caractères",
      audio: "Problème d'audio",
      translation: "Problème de traduction",
      other: "Autre chose",
    },
    comment: "Précisions (facultatif)",
    send: "Envoyer le signalement",
    cancel: "Annuler",
    thanks: "Merci ! Le signalement a été envoyé.",
    failed: "Impossible d'envoyer le signalement.",
  },
});

/** Small "report an error" form under an exercise question. */
export function ReportButton({ itemId, section }: { itemId: string; section: string }) {
  const t = useT(M);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>("wrong_answer");
  const [comment, setComment] = useState("");
  const [sent, setSent] = useState(false);

  const send = useMutation({
    mutationFn: () => postReport({ item_id: itemId, section, reason, comment: comment.trim() || undefined }),
    onSuccess: () => {
      setSent(true);
      setOpen(false);
      toast.success(t.thanks);
    },
    onError: (error) => toast.error(error instanceof ApiError && error.detail ? error.detail : t.failed),
  });

  if (sent) {
    return (
      <p className="flex items-center justify-center gap-1 text-xs text-muted-foreground" role="status">
        <Check className="h-3.5 w-3.5" />
        {t.thanks}
      </p>
    );
  }
  if (!open) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="self-center text-xs text-muted-foreground"
        onClick={() => setOpen(true)}
      >
        <Flag className="h-3.5 w-3.5" />
        {t.report}
      </Button>
    );
  }
  return (
    <form
      className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        send.mutate();
      }}
    >
      <p className="text-sm font-medium">{t.title}</p>
      <label className="flex flex-col gap-1 text-sm">
        <span className="sr-only">{t.title}</span>
        <select
          value={reason}
          onChange={(e) => setReason(e.target.value as ReportReason)}
          className="rounded-md border border-input bg-background px-3 py-2"
        >
          {REPORT_REASONS.map((value) => (
            <option key={value} value={value}>
              {t.reasons[value]}
            </option>
          ))}
        </select>
      </label>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={2}
        maxLength={1000}
        placeholder={t.comment}
        aria-label={t.comment}
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={send.isPending}>
          {send.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {t.send}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => setOpen(false)}>
          {t.cancel}
        </Button>
      </div>
    </form>
  );
}
