import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GRAMMAR, GrammarPointPage } from "@/components/public/grammar";
import { grammarPoints } from "@/lib/public/content";
import { findPoint, grammarPointPaths } from "@/lib/public/routes";
import { pageMetadata, summary } from "@/lib/public/seo";

type Props = { params: Promise<{ level: string; point: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return grammarPoints("fr").map((p) => ({ level: `hsk-${p.level}`, point: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const point = findPoint((await params).point, "fr");
  if (!point) return {};
  return pageMetadata({
    lang: "fr",
    paths: grammarPointPaths(point.id),
    title: GRAMMAR.fr.pointMeta(point.title, point.level),
    description: summary(point.explanation),
    image: "grammar",
  });
}

export default async function Page({ params }: Props) {
  const point = findPoint((await params).point, "fr");
  if (!point) notFound();
  return <GrammarPointPage lang="fr" point={point} />;
}
