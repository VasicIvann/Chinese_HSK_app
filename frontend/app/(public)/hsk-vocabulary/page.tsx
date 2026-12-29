import type { Metadata } from "next";

import { VocabularyHub, VOCABULARY } from "@/components/public/vocabulary";
import { hubPaths } from "@/lib/public/routes";
import { pageMetadata } from "@/lib/public/seo";

export const metadata: Metadata = pageMetadata({
  lang: "en",
  paths: hubPaths("vocabulary"),
  title: VOCABULARY.en.hubTitle,
  description: VOCABULARY.en.hubDescription,
  image: "vocabulary",
});

export default function Page() {
  return <VocabularyHub lang="en" />;
}
