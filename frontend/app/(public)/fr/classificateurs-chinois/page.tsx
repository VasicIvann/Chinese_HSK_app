import type { Metadata } from "next";

import { MeasureWordsHub, MEASURE_WORDS } from "@/components/public/measure-words";
import { measureWords } from "@/lib/public/content";
import { hubPaths } from "@/lib/public/routes";
import { pageMetadata } from "@/lib/public/seo";

export const metadata: Metadata = pageMetadata({
  lang: "fr",
  paths: hubPaths("measureWords"),
  title: MEASURE_WORDS.fr.hubMeta(measureWords("fr").length),
  description: MEASURE_WORDS.fr.hubDescription(measureWords("fr").length),
  image: "measure-words",
});

export default function Page() {
  return <MeasureWordsHub lang="fr" />;
}
