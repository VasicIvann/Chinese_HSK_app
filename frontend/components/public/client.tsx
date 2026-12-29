"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/auth-context";
import { FixedLanguage, useLanguage, type Language } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** The page has one language (its address says which): its widgets follow it, not the browser. */
export function PageLanguage({ language, other, children }: { language: Language; other: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <FixedLanguage language={language} onLeave={() => router.push(other)}>
      {children}
    </FixedLanguage>
  );
}

/** Link to the sign-up page (to the app when signed in); the app then opens in this page's language. */
export function StartLink({
  signedOut,
  signedIn,
  href = "/signup",
  size = "lg",
  variant = "default",
}: {
  signedOut: string;
  signedIn: string;
  /** Where to go when signed out. */
  href?: string;
  size?: "sm" | "lg";
  variant?: "default" | "outline" | "ghost";
}) {
  const { isAuthenticated } = useAuth();
  const { language, setLanguage } = useLanguage();
  return (
    <Button asChild size={size} variant={variant} className={size === "lg" ? "h-12 px-6 text-base" : undefined}>
      <Link
        href={isAuthenticated ? "/comprehension" : href}
        prefetch={false}
        onClick={() => {
          if (!isAuthenticated) setLanguage(language);
        }}
      >
        {isAuthenticated ? signedIn : signedOut}
      </Link>
    </Button>
  );
}

type Column = "hanzi" | "pinyin" | "meaning";

/** Hides one column of the word list to test yourself; a hidden cell shows again on hover or tap. */
export function StudyList({
  labels,
  children,
}: {
  labels: { group: string; hide: Record<Column, string>; hint: string };
  children: ReactNode;
}) {
  const [hidden, setHidden] = useState<Column | null>(null);
  return (
    <div data-hide={hidden ?? undefined} className="word-list">
      <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label={labels.group}>
        {(["hanzi", "pinyin", "meaning"] as Column[]).map((column) => (
          <button
            key={column}
            type="button"
            aria-pressed={hidden === column}
            onClick={() => setHidden(hidden === column ? null : column)}
            className={cn(
              "h-10 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              hidden === column ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card hover:bg-accent"
            )}
          >
            {labels.hide[column]}
          </button>
        ))}
        {hidden && <p className="text-sm text-muted-foreground">{labels.hint}</p>}
      </div>
      {children}
    </div>
  );
}
