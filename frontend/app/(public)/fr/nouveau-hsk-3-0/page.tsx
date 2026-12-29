import type { Metadata } from "next";

import { NewHskPage, NEW_HSK } from "@/components/public/new-hsk";
import { hubPaths } from "@/lib/public/routes";
import { pageMetadata } from "@/lib/public/seo";

export const metadata: Metadata = pageMetadata({
  lang: "fr",
  paths: hubPaths("newHsk"),
  title: NEW_HSK.fr.metaTitle,
  description: NEW_HSK.fr.description,
  image: "vocabulary",
});

export default function Page() {
  return <NewHskPage lang="fr" />;
}
