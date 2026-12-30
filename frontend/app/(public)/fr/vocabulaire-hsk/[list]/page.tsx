import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { VOCABULARY, VocabularyList } from "@/components/public/vocabulary";
import { VERSION_LEVELS, wordCount } from "@/lib/public/content";
import { findList, listSlug, vocabularyPaths } from "@/lib/public/routes";
import { pageMetadata } from "@/lib/public/seo";

type Props = { params: Promise<{ list: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return (["3.0", "2.0"] as const).flatMap((version) => VERSION_LEVELS[version].map((level) => ({ list: listSlug(version, level, "fr") })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = findList((await params).list, "fr");
  if (!found) return {};
  const { version, level } = found;
  const { added, total } = wordCount(version, level);
  const [a, b] = [added, total].map((n) => n.toLocaleString("fr-FR"));
  return pageMetadata({
    lang: "fr",
    paths: vocabularyPaths(version, level),
    title: VOCABULARY.fr.metaTitle(version, level, a),
    description: VOCABULARY.fr.metaDescription(version, level, a, b),
    image: "vocabulary",
  });
}

export default async function Page({ params }: Props) {
  const found = findList((await params).list, "fr");
  if (!found) notFound();
  return <VocabularyList lang="fr" version={found.version} level={found.level} />;
}
