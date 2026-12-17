"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { messages, useT } from "@/lib/i18n";

const M = messages({
  en: {
    notFoundTitle: "Page not found",
    notFoundBody: "This page does not exist (or no longer does).",
    errorTitle: "Something went wrong",
    errorBody: "An unexpected error occurred. You can try again, or go back home.",
    home: "Back to home",
    retry: "Try again",
  },
  fr: {
    notFoundTitle: "Page introuvable",
    notFoundBody: "Cette page n'existe pas (ou plus).",
    errorTitle: "Quelque chose s'est mal passé",
    errorBody: "Une erreur inattendue s'est produite. Tu peux réessayer, ou revenir à l'accueil.",
    home: "Retour à l'accueil",
    retry: "Réessayer",
  },
});

/** Shared simple layout for the 404 and error pages. */
export function StatusPage({
  kind,
  onRetry,
}: {
  kind: "not-found" | "error";
  onRetry?: () => void;
}) {
  const t = useT(M);
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <p className="text-5xl font-bold text-muted-foreground">
        {kind === "not-found" ? "404" : "!"}
      </p>
      <h1 className="text-2xl font-semibold">
        {kind === "not-found" ? t.notFoundTitle : t.errorTitle}
      </h1>
      <p className="text-muted-foreground">
        {kind === "not-found" ? t.notFoundBody : t.errorBody}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {onRetry ? (
          <Button type="button" onClick={onRetry}>
            {t.retry}
          </Button>
        ) : null}
        <Button asChild variant={onRetry ? "outline" : "default"}>
          <Link href="/">{t.home}</Link>
        </Button>
      </div>
    </main>
  );
}
