/** Links to the public pages, for the home page and the footers (usable in the browser: no
 * content is loaded here; tests/public-pages.test.tsx checks the addresses exist). */
type Resource = { href: string; hanzi: string; title: string; text: string };

export const FREE_RESOURCES: Record<"en" | "fr", Resource[]> = {
  en: [
    { href: "/new-hsk-3-0", hanzi: "新", title: "The new HSK 3.0", text: "What changed in December 2026, level by level." },
    { href: "/hsk-vocabulary", hanzi: "词汇", title: "HSK vocabulary lists", text: "Every word of levels 1 to 6, with pinyin and meaning." },
    { href: "/hsk-grammar", hanzi: "语法", title: "HSK grammar", text: "357 points explained, each with examples and a question." },
    { href: "/chinese-measure-words", hanzi: "量词", title: "Chinese measure words", text: "71 measure words and the nouns they go with." },
  ],
  fr: [
    { href: "/fr/nouveau-hsk-3-0", hanzi: "新", title: "Le nouveau HSK 3.0", text: "Ce qui a changé en décembre 2026, niveau par niveau." },
    { href: "/fr/vocabulaire-hsk", hanzi: "词汇", title: "Listes de vocabulaire HSK", text: "Tous les mots des niveaux 1 à 6, avec pinyin et sens." },
    { href: "/fr/grammaire-hsk", hanzi: "语法", title: "Grammaire du HSK", text: "357 points expliqués, chacun avec des exemples et une question." },
    { href: "/fr/classificateurs-chinois", hanzi: "量词", title: "Classificateurs chinois", text: "71 classificateurs et les noms qui vont avec." },
  ],
};

const STATIC_PAGES = ["/", "/fr", "/privacy", "/terms", "/legal"];

/** Pages that work without the API: no message there when it is asleep or down. */
export function worksWithoutServer(pathname: string | null): boolean {
  if (!pathname) return false;
  if (STATIC_PAGES.includes(pathname) || pathname.startsWith("/fr/")) return true;
  return FREE_RESOURCES.en.some((r) => pathname === r.href || pathname.startsWith(`${r.href}/`));
}
