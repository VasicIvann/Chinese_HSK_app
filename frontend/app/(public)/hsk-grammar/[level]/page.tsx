import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GRAMMAR, GrammarLevel } from "@/components/public/grammar";
import { GRAMMAR_LEVELS, grammarOfLevel } from "@/lib/public/content";
import { findLevel, grammarLevelPaths } from "@/lib/public/routes";
import { pageMetadata } from "@/lib/public/seo";

type Props = { params: Promise<{ level: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return GRAMMAR_LEVELS.map((level) => ({ level: `hsk-${level}` }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const level = findLevel((await params).level);
  if (!level) return {};
  const n = grammarOfLevel(level, "en").length;
  return pageMetadata({
    lang: "en",
    paths: grammarLevelPaths(level),
    title: GRAMMAR.en.levelMeta(level, n),
    description: GRAMMAR.en.levelDescription(level, n),
    image: "grammar",
  });
}

export default async function Page({ params }: Props) {
  const level = findLevel((await params).level);
  if (!level) notFound();
  return <GrammarLevel lang="en" level={level} />;
}
