"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Crosshair } from "lucide-react";
import Link from "next/link";

import { getWeakPoints, WEAK_KEY } from "@/lib/api/weak";
import { messages, useT } from "@/lib/i18n";

const M = messages({
  en: {
    title: (n: number) => `${n} words to strengthen`,
    text: "The ones you often miss: meaning, tones, pronunciation, handwriting.",
  },
  fr: {
    title: (n: number) => `${n} mots à renforcer`,
    text: "Ceux que tu rates souvent : sens, tons, prononciation, écriture.",
  },
});

const ENOUGH = 3;

/** On the quiz home, once there is something to work on. */
export function WeakCard() {
  const t = useT(M);
  const { data } = useQuery({ queryKey: WEAK_KEY, queryFn: getWeakPoints, staleTime: 30_000 });
  if (!data?.words || data.words.length < ENOUGH) return null;
  return (
    <Link
      href="/weak"
      className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 text-card-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-6"
    >
      <Crosshair className="h-6 w-6 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{t.title(data.words.length)}</span>
        <span className="block text-sm text-muted-foreground">{t.text}</span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}
