import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MEASURE_WORDS, MeasureWordPage } from "@/components/public/measure-words";
import { measureWords } from "@/lib/public/content";
import { findMeasureWord, measureWordPaths } from "@/lib/public/routes";
import { pageMetadata, summary } from "@/lib/public/seo";

type Props = { params: Promise<{ word: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return measureWords("en").map((m) => ({ word: m.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = findMeasureWord((await params).word, "en");
  if (!item) return {};
  return pageMetadata({
    lang: "en",
    paths: measureWordPaths(item.slug),
    title: MEASURE_WORDS.en.meta(item),
    description: summary(`${item.usage} ${item.explanation}`),
    image: "measure-words",
  });
}

export default async function Page({ params }: Props) {
  const item = findMeasureWord((await params).word, "en");
  if (!item) notFound();
  return <MeasureWordPage lang="en" item={item} />;
}
