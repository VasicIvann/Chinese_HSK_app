import type { Metadata } from "next";

import { VocabularyHub, VOCABULARY } from "@/components/public/vocabulary";
import { hubPaths } from "@/lib/public/routes";
import { pageMetadata } from "@/lib/public/seo";

export const metadata: Metadata = pageMetadata({
  lang: "fr",
  paths: hubPaths("vocabulary"),
  title: VOCABULARY.fr.hubTitle,
  description: VOCABULARY.fr.hubDescription,
  image: "vocabulary",
});

export default function Page() {
  return <VocabularyHub lang="fr" />;
}
