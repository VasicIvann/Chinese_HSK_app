import type { Metadata } from "next";

import { NewHskPage, NEW_HSK } from "@/components/public/new-hsk";
import { hubPaths } from "@/lib/public/routes";
import { pageMetadata } from "@/lib/public/seo";

export const metadata: Metadata = pageMetadata({
  lang: "en",
  paths: hubPaths("newHsk"),
  title: NEW_HSK.en.metaTitle,
  description: NEW_HSK.en.description,
  image: "vocabulary",
});

export default function Page() {
  return <NewHskPage lang="en" />;
}
