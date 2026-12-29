import type { Metadata } from "next";

import { LandingPage } from "@/components/landing/landing-page";
import { PageLanguage } from "@/components/public/client";
import { JsonLd } from "@/components/public/shell";
import { HOME } from "@/lib/public/home";
import { hubPaths } from "@/lib/public/routes";
import { appJsonLd, pageMetadata } from "@/lib/public/seo";

export const metadata: Metadata = pageMetadata({ lang: "fr", paths: hubPaths("home"), ...HOME.fr, absoluteTitle: true });

export default function Page() {
  return (
    <PageLanguage language="fr" other="/">
      <JsonLd data={appJsonLd("fr", HOME.fr.description)} />
      <div lang="fr" className="flex flex-1 flex-col">
        <LandingPage />
      </div>
    </PageLanguage>
  );
}
