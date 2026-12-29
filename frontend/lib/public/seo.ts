import type { Metadata } from "next";

import type { Lang } from "@/lib/public/content";
import { type Paths, SITE_URL } from "@/lib/public/routes";

export type ShareImage = "home" | "vocabulary" | "grammar" | "measure-words";

/** Title, description, canonical address, the other language's page and the share preview. */
export function pageMetadata({
  lang,
  paths,
  title,
  description,
  image = "home",
  absoluteTitle = false,
}: {
  lang: Lang;
  paths: Paths;
  title: string;
  description: string;
  image?: ShareImage;
  absoluteTitle?: boolean;
}): Metadata {
  const shareImage = { url: `/share/${image}-${lang}.png`, width: 1200, height: 630, alt: title };
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: paths[lang],
      languages: { en: paths.en, fr: paths.fr, "x-default": paths.en },
    },
    openGraph: {
      type: "website",
      siteName: "HSK Trainer",
      locale: lang === "fr" ? "fr_FR" : "en_US",
      url: paths[lang],
      title,
      description,
      images: [shareImage],
    },
    twitter: { card: "summary_large_image", title, description, images: [shareImage.url] },
  };
}

/** The first sentences of a text, cut at a word near 155 characters (what search results show). */
export function summary(text: string, max = 155): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 30)).replace(/[\s,;:.]+$/, "")}…`;
}

export type Crumb = { name: string; path: string };

export function breadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: crumb.name,
      item: `${SITE_URL}${crumb.path}`,
    })),
  };
}

export function appJsonLd(lang: Lang, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "HSK Trainer",
    url: `${SITE_URL}${lang === "fr" ? "/fr" : "/"}`,
    description,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Any",
    inLanguage: ["en", "fr"],
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
  };
}
