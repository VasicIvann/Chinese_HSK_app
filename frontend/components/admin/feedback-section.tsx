"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, MessageSquareText, RotateCcw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminFeedback, patchAdminFeedback, type FeedbackItem } from "@/lib/api/site";
import { messages, useLocale, useT } from "@/lib/i18n";
import { cn, serverDate } from "@/lib/utils";

const M = messages({
  en: {
    title: "Feedback",
    how: "Messages sent with “Give feedback”, newest first. You also get them by e-mail (10 a day at most).",
    empty: "No message to handle.",
    failed: "Could not load the messages.",
    showResolved: "Show handled",
    done: "Handled",
    reopen: "Reopen",
    updateFailed: "Could not update the message.",
    kinds: { problem: "Problem", idea: "Idea", praise: "Likes" },
  },
  fr: {
    title: "Avis reçus",
    how: "Les messages envoyés avec « Donner mon avis », les plus récents d'abord. Tu les reçois aussi par e-mail (10 par jour au plus).",
    empty: "Aucun message à traiter.",
    failed: "Impossible de charger les messages.",
    showResolved: "Afficher les traités",
    done: "Traité",
    reopen: "Rouvrir",
    updateFailed: "Impossible de mettre à jour le message.",
    kinds: { problem: "Problème", idea: "Idée", praise: "Aime" },
  },
});

export function FeedbackSection() {
  const t = useT(M);
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [showResolved, setShowResolved] = useState(false);
  const query = useQuery({ queryKey: ["admin-feedback"], queryFn: getAdminFeedback, retry: false });
  const update = useMutation({
    mutationFn: ({ id, resolved }: { id: number; resolved: boolean }) => patchAdminFeedback(id, resolved),
    onSuccess: (item) =>
      queryClient.setQueryData<FeedbackItem[]>(["admin-feedback"], (old) => old?.map((f) => (f.id === item.id ? item : f))),
    onError: () => toast.error(t.updateFailed),
  });
  const items = (query.data ?? []).filter((f) => showResolved || !f.resolved);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquareText className="h-5 w-5" />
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
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t.empty}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {items.map((f) => (
              <li
                key={f.id}
                className={cn(
                  "flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border px-3 py-2",
                  f.resolved && "opacity-60"
                )}
              >
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-medium">
                    {t.kinds[f.kind] ?? f.kind}
                    <span className="ml-2 text-xs font-normal text-muted-foreground">{f.page}</span>
                  </p>
                  <p className="mt-0.5 whitespace-pre-wrap break-words">{f.message}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {serverDate(f.created_at).toLocaleString(locale)}
                    {f.email && (
                      <>
                        {" "}
                        <a href={`mailto:${f.email}`} className="ml-2 underline underline-offset-4">
                          {f.email}
                        </a>
                      </>
                    )}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={update.isPending}
                  onClick={() => update.mutate({ id: f.id, resolved: !f.resolved })}
                >
                  {f.resolved ? <RotateCcw className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                  {f.resolved ? t.reopen : t.done}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
