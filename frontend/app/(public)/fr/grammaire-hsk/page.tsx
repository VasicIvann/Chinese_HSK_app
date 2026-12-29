import type { Metadata } from "next";

import { GrammarHub, GRAMMAR } from "@/components/public/grammar";
import { hubPaths } from "@/lib/public/routes";
import { pageMetadata } from "@/lib/public/seo";

export const metadata: Metadata = pageMetadata({
  lang: "fr",
  paths: hubPaths("grammar"),
  title: GRAMMAR.fr.hubTitle,
  description: GRAMMAR.fr.hubDescription,
  image: "grammar",
});

export default function Page() {
  return <GrammarHub lang="fr" />;
}
