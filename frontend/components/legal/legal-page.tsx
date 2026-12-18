"use client";

import type { ReactNode } from "react";

import { SiteFooter } from "@/components/legal/site-footer";
import { TopNav } from "@/components/top-nav";
import { messages, useLanguage, useT } from "@/lib/i18n";
import { LEGAL } from "@/lib/legal";

export type LegalSection = { title: string; body: ReactNode };

const M = messages({
  en: { updated: (d: string) => `Last updated: ${d}` },
  fr: { updated: (d: string) => `Dernière mise à jour : ${d}` },
});

/** Layout of the privacy, terms and legal-notice pages. */
export function LegalPage({ title, intro, sections }: { title: string; intro?: ReactNode; sections: LegalSection[] }) {
  const t = useT(M);
  const { language } = useLanguage();
  return (
    <div className="flex min-h-screen flex-col">
      <TopNav />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-3xl font-semibold tracking-[-0.02em] text-balance sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t.updated(LEGAL.updated[language])}</p>
        {intro && <div className="legal-prose mt-6">{intro}</div>}
        <div className="mt-8 space-y-8">
          {sections.map((section) => (
            <section key={section.title} className="legal-prose">
              <h2>{section.title}</h2>
              {section.body}
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

/** A mailto link to the contact address. */
export function ContactEmail() {
  return (
    <a href={`mailto:${LEGAL.contactEmail}`} className="underline underline-offset-4">
      {LEGAL.contactEmail}
    </a>
  );
}
