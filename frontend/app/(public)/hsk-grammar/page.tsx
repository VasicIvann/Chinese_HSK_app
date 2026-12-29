import type { Metadata } from "next";

import { GrammarHub, GRAMMAR } from "@/components/public/grammar";
import { hubPaths } from "@/lib/public/routes";
import { pageMetadata } from "@/lib/public/seo";

export const metadata: Metadata = pageMetadata({
  lang: "en",
  paths: hubPaths("grammar"),
  title: GRAMMAR.en.hubTitle,
  description: GRAMMAR.en.hubDescription,
  image: "grammar",
});

export default function Page() {
  return <GrammarHub lang="en" />;
}
