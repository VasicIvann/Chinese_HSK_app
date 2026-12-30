/**
 * Content of the public pages (word lists, grammar, measure words), read at build time from
 * content/*.json (written by backend/scripts/export_public_content.py). Server only: every
 * page using it is generated statically, nothing of it reaches the browser bundle.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

export type Lang = "en" | "fr";
export type Version = "3.0" | "2.0";
export const LANGS: Lang[] = ["en", "fr"];
export const LEVELS = [1, 2, 3, 4, 5, 6] as const;
export type Level = (typeof LEVELS)[number];
/** Levels of the word lists: HSK 6 only exists here in the new version. */
export const VERSION_LEVELS: Record<Version, Level[]> = { "3.0": [1, 2, 3, 4, 5, 6], "2.0": [1, 2, 3, 4, 5] };
/** Levels whose grammar and measure words are written. */
export const GRAMMAR_LEVELS: Level[] = [1, 2, 3, 4, 5, 6];
export const MEASURE_WORD_LEVELS: Level[] = [1, 2, 3, 4, 5, 6];

export type Word = { hanzi: string; pinyin: string; meaning: string; kinds: string[] };
export type Example = { zh: string; text: string };
export type GrammarPoint = {
  id: string;
  level: Level;
  title: string;
  explanation: string;
  pattern: string;
  examples: Example[];
  quiz: { q: string; options: string[]; answer: number; why: string }[];
  topic: string;
  category: string;
  slug: string;
};
export type MeasureWord = {
  hanzi: string;
  pinyin: string;
  kind: "nominal" | "verbal" | "both";
  levels: Record<Version, Level | null>;
  usage: string;
  explanation: string;
  traps: string;
  nouns: Example[];
  examples: Example[];
  slug: string;
};

function load<T>(name: string): T {
  return JSON.parse(readFileSync(path.join(process.cwd(), "content", name), "utf8")) as T;
}

function once<K extends string, T>(make: (key: K) => T): (key: K) => T {
  const cache = new Map<K, T>();
  return (key) => {
    if (!cache.has(key)) cache.set(key, make(key));
    return cache.get(key)!;
  };
}

/** "Quantité : 一点儿" → "quantite": the words before the characters, without accents. */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    // "会 and 能: know how to" → "know-how-to": the joining word alone says nothing.
    .replace(/^(?:(?:and|or|et|ou)-)+/, "")
    .split("-")
    .slice(0, 8)
    .join("-");
}

// --- vocabulary ---------------------------------------------------------------------------

type RawWord = [hanzi: string, pinyin: string, en: string, fr: string, kinds: string];
const rawVocabulary = once((name: "all") => {
  void name;
  return load<Record<Version, Record<string, RawWord[]>>>("vocabulary.json");
});

export function words(version: Version, level: Level, lang: Lang): Word[] {
  return rawVocabulary("all")[version][String(level)].map(([hanzi, pinyin, en, fr, kinds]) => ({
    hanzi,
    pinyin,
    meaning: lang === "fr" ? fr : en,
    kinds: kinds ? kinds.split(" ") : [],
  }));
}

export function wordCount(version: Version, level: Level): { added: number; total: number } {
  const lists = rawVocabulary("all")[version];
  const total = VERSION_LEVELS[version].filter((l) => l <= level).reduce((sum, l) => sum + lists[String(l)].length, 0);
  return { added: lists[String(level)].length, total };
}

function firstLevels(version: Version): Map<string, Level> {
  const lists = rawVocabulary("all")[version];
  const map = new Map<string, Level>();
  for (const level of VERSION_LEVELS[version]) for (const [hanzi] of lists[String(level)]) if (!map.has(hanzi)) map.set(hanzi, level);
  return map;
}
const levelOf = once(firstLevels);

/** Where the words of a 3.0 level stood in the old lists. */
export function comparedWithOld(level: Level): { same: number; earlier: number; later: number; absent: number } {
  const old = levelOf("2.0");
  const out = { same: 0, earlier: 0, later: 0, absent: 0 };
  for (const [hanzi, now] of levelOf("3.0")) {
    if (now !== level) continue;
    const before = old.get(hanzi);
    if (before === undefined) out.absent++;
    else if (before === level) out.same++;
    else if (before < level) out.earlier++;
    else out.later++;
  }
  return out;
}

/** Words of the old levels 1 to 5 that the new levels 1 to 6 do not list. */
export function droppedWords(): number {
  const now = levelOf("3.0");
  return [...levelOf("2.0").keys()].filter((hanzi) => !now.has(hanzi)).length;
}

// --- grammar ------------------------------------------------------------------------------

export const grammarPoints = once((lang: Lang): GrammarPoint[] =>
  load<Omit<GrammarPoint, "slug">[]>(`grammar.${lang}.json`).map((p) => ({
    ...p,
    slug: [slugify(p.title), p.id].filter(Boolean).join("-"),
  }))
);

export function grammarOfLevel(level: Level, lang: Lang): GrammarPoint[] {
  return grammarPoints(lang).filter((p) => p.level === level);
}

export function grammarById(id: string, lang: Lang): GrammarPoint {
  return grammarPoints(lang).find((p) => p.id === id)!;
}

// --- measure words ------------------------------------------------------------------------

export const measureWords = once((lang: Lang): MeasureWord[] => {
  const used = new Map<string, number>();
  return load<Omit<MeasureWord, "slug">[]>(`measure-words.${lang}.json`).map((m) => {
    // 只 and 支 are both "zhi": the second one becomes zhi-2 (the order of the file is stable).
    const base = slugify(m.pinyin);
    const n = (used.get(base) ?? 0) + 1;
    used.set(base, n);
    return { ...m, slug: n === 1 ? base : `${base}-${n}` };
  });
});
