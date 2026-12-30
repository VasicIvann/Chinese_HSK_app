/** Addresses of the public pages in both languages, and the link between the two. */
import {
  type GrammarPoint,
  grammarById,
  grammarPoints,
  type Lang,
  GRAMMAR_LEVELS,
  type Level,
  type MeasureWord,
  measureWords,
  type Version,
  VERSION_LEVELS,
} from "@/lib/public/content";
import { LEGAL } from "@/lib/legal";

export const SITE_URL = LEGAL.siteUrl;

const BASE = {
  vocabulary: { en: "/hsk-vocabulary", fr: "/fr/vocabulaire-hsk" },
  grammar: { en: "/hsk-grammar", fr: "/fr/grammaire-hsk" },
  measureWords: { en: "/chinese-measure-words", fr: "/fr/classificateurs-chinois" },
  newHsk: { en: "/new-hsk-3-0", fr: "/fr/nouveau-hsk-3-0" },
  home: { en: "/", fr: "/fr" },
} as const;
export type Hub = keyof typeof BASE;
export type Paths = Record<Lang, string>;

const both = (make: (lang: Lang) => string): Paths => ({ en: make("en"), fr: make("fr") });

export const hubPaths = (hub: Hub): Paths => BASE[hub];

/** "hsk-3" is the current syllabus; "hsk-2-0-level-3" (fr: "-niveau-") the old one. */
export function listSlug(version: Version, level: Level, lang: Lang): string {
  return version === "3.0" ? `hsk-${level}` : `hsk-2-0-${lang === "fr" ? "niveau" : "level"}-${level}`;
}
export const vocabularyPaths = (version: Version, level: Level) =>
  both((lang) => `${BASE.vocabulary[lang]}/${listSlug(version, level, lang)}`);

export const grammarLevelPaths = (level: Level) => both((lang) => `${BASE.grammar[lang]}/hsk-${level}`);
export const grammarPointPaths = (id: string) =>
  both((lang) => {
    const point = grammarById(id, lang);
    return `${BASE.grammar[lang]}/hsk-${point.level}/${point.slug}`;
  });
export const measureWordPaths = (slug: string) => both((lang) => `${BASE.measureWords[lang]}/${slug}`);

export function findList(slug: string, lang: Lang): { version: Version; level: Level } | undefined {
  for (const version of ["3.0", "2.0"] as const)
    for (const level of VERSION_LEVELS[version]) if (listSlug(version, level, lang) === slug) return { version, level };
}
export function findLevel(slug: string): Level | undefined {
  return GRAMMAR_LEVELS.find((level) => slug === `hsk-${level}`);
}
export function findPoint(slug: string, lang: Lang): GrammarPoint | undefined {
  return grammarPoints(lang).find((p) => p.slug === slug);
}
export function findMeasureWord(slug: string, lang: Lang): MeasureWord | undefined {
  return measureWords(lang).find((m) => m.slug === slug);
}

/** Every public page, for the sitemap. */
export function allPaths(): Paths[] {
  return [
    ...(["home", "newHsk", "vocabulary", "grammar", "measureWords"] as Hub[]).map(hubPaths),
    ...VERSION_LEVELS["3.0"].map((level) => vocabularyPaths("3.0", level)),
    ...VERSION_LEVELS["2.0"].map((level) => vocabularyPaths("2.0", level)),
    ...GRAMMAR_LEVELS.map(grammarLevelPaths),
    ...grammarPoints("en").map((p) => grammarPointPaths(p.id)),
    ...measureWords("en").map((m) => measureWordPaths(m.slug)),
  ];
}
