import type { Metadata } from "next";

import { LandingPage } from "@/components/landing/landing-page";
import { JsonLd } from "@/components/public/shell";
import { HOME } from "@/lib/public/home";
import { hubPaths } from "@/lib/public/routes";
import { appJsonLd, pageMetadata } from "@/lib/public/seo";

export const metadata: Metadata = pageMetadata({ lang: "en", paths: hubPaths("home"), ...HOME.en, absoluteTitle: true });

export default function Page() {
  return (
    <>
      <JsonLd data={appJsonLd("en", HOME.en.description)} />
      <LandingPage />
    </>
  );
}
