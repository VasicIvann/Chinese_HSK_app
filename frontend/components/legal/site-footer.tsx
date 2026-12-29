"use client";

import Link from "next/link";

import { FeedbackButton } from "@/components/feedback/feedback";
import { messages, useLanguage, useT } from "@/lib/i18n";
import { FREE_RESOURCES } from "@/lib/public/links";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    privacy: "Privacy",
    terms: "Terms of use",
    notice: "Legal notice",
    links: "Legal information",
    resources: "Free resources",
    independent:
      "HSK Trainer is an independent study tool, not affiliated with Chinese Testing International. HSK is a trademark of its owner.",
  },
  fr: {
    privacy: "Confidentialité",
    terms: "Conditions d'utilisation",
    notice: "Mentions légales",
    links: "Informations légales",
    resources: "Ressources gratuites",
    independent:
      "HSK Trainer est un outil d'entraînement indépendant, sans lien avec Chinese Testing International. HSK est une marque de son propriétaire.",
  },
});

/** Footer of the public pages: copyright, legal links, non-affiliation note. */
export function SiteFooter({ className }: { className?: string }) {
  const t = useT(M);
  const { language } = useLanguage();
  return (
    <footer className={cn("border-t border-border", className)}>
      <nav
        aria-label={t.resources}
        className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-2 px-4 pt-8 text-sm text-muted-foreground sm:px-6"
      >
        {FREE_RESOURCES[language].map((r) => (
          <Link key={r.href} href={r.href} className="underline-offset-4 hover:text-foreground hover:underline">
            {r.title}
          </Link>
        ))}
      </nav>
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-xs text-muted-foreground sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="space-y-2">
          <FeedbackButton className="mb-3" />
          <p>© {new Date().getFullYear()} HSK Trainer</p>
          <nav aria-label={t.links} className="flex flex-wrap gap-x-4 gap-y-1">
            <Link href="/privacy" className="underline-offset-4 hover:text-foreground hover:underline">
              {t.privacy}
            </Link>
            <Link href="/terms" className="underline-offset-4 hover:text-foreground hover:underline">
              {t.terms}
            </Link>
            <Link href="/legal" className="underline-offset-4 hover:text-foreground hover:underline">
              {t.notice}
            </Link>
          </nav>
        </div>
        <p className="max-w-xl sm:text-right">{t.independent}</p>
      </div>
    </footer>
  );
}

/** Compact version, under the app pages. */
export function AppFooterLinks() {
  const t = useT(M);
  return (
    <footer className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-6">
      <FeedbackButton />
      <nav
        aria-label={t.links}
        className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground"
      >
        <Link href="/privacy" className="hover:text-foreground hover:underline">
          {t.privacy}
        </Link>
        <Link href="/terms" className="hover:text-foreground hover:underline">
          {t.terms}
        </Link>
        <Link href="/legal" className="hover:text-foreground hover:underline">
          {t.notice}
        </Link>
      </nav>
    </footer>
  );
}
