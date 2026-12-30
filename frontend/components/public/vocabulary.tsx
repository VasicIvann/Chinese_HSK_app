import Link from "next/link";

import { StudyList } from "@/components/public/client";
import { LevelLinks, PageTitle, Practise, PublicPage } from "@/components/public/shell";
import { comparedWithOld, type Lang, GRAMMAR_LEVELS, type Level, type Version, VERSION_LEVELS, type Word, wordCount, words } from "@/lib/public/content";
import { grammarLevelPaths, hubPaths, vocabularyPaths } from "@/lib/public/routes";

export const NUMERALS = ["", "一", "二", "三", "四", "五", "六"];
const count = (n: number, lang: Lang) => new Intl.NumberFormat(lang === "fr" ? "fr-FR" : "en-US").format(n);

export const VOCABULARY = {
  en: {
    hub: "HSK vocabulary",
    hubTitle: "HSK vocabulary lists, levels 1 to 6",
    hubDescription:
      "The complete word lists of the new HSK 3.0 (levels 1 to 6) and the old HSK 2.0 (levels 1 to 5), with characters, pinyin and English meaning. Free, no account needed.",
    hubIntro:
      "Since 13 December 2026 the HSK follows a new syllabus, HSK 3.0, with its own word lists. Here are all the words of levels 1 to 6, and the old lists if your book still uses them.",
    now: "New HSK 3.0",
    nowText: "The current lists, from the exam syllabus published in November 2025.",
    old: "Old HSK 2.0",
    oldText: "The 2012 lists, used by the exam until the end of 2026 and by many textbooks.",
    level: (n: number) => `HSK ${n}`,
    counts: (added: string, total: string) => `${added} new words, ${total} in total`,
    listTitle: (v: Version, n: number) => (v === "3.0" ? `HSK ${n} vocabulary list` : `Old HSK ${n} vocabulary list (HSK 2.0)`),
    metaTitle: (v: Version, n: number, added: string) =>
      v === "3.0" ? `HSK ${n} vocabulary list: ${added} words (new HSK 3.0)` : `HSK 2.0 level ${n} vocabulary list: ${added} words`,
    metaDescription: (v: Version, n: number, added: string, total: string) =>
      `All ${added} words added at HSK ${n} in the ${v === "3.0" ? "new HSK 3.0" : "old HSK 2.0"} syllabus, with pinyin and English meaning${n > 1 ? ` (${total} words from HSK 1 to ${n})` : ""}. Hide a column to test yourself.`,
    intro: (n: number, added: string, total: string) =>
      n === 1 ? `The ${added} words to know for HSK 1.` : `HSK ${n} adds ${added} words to the levels below, for a total of ${total}.`,
    compared: (c: { same: string; earlier: string; later: string; absent: string }, n: number) =>
      n > 5
        ? `${c.earlier} of these words were already in levels 1 to 5 of the old HSK 2.0.`
        : `Compared with the old HSK 2.0 lists: ${c.same} of these words were already at HSK ${n}, ${n > 1 ? `${c.earlier} were at a lower level, ` : ""}${c.later} at a higher one, and ${c.absent} were not in levels 1 to 5.`,
    oldNote: "This is the old list. The exam has used the new one since 13 December 2026.",
    seeNew: (n: number) => `See the new HSK ${n} list`,
    seeOld: (n: number) => `See the old HSK ${n} list`,
    grammar: (n: number) => `HSK ${n} grammar`,
    levels: "Levels",
    group: "Test yourself",
    hide: { hanzi: "Hide characters", pinyin: "Hide pinyin", meaning: "Hide meaning" },
    hint: "Hover or tap a row to check.",
    columns: { hanzi: "Word", pinyin: "Pinyin", meaning: "Meaning", kind: "Type" },
    practiseTitle: (n: number) => `Learn the HSK ${n} words for good`,
    practiseText: "HSK Trainer shows you each word again just before you forget it, and trains the exam's own exercises.",
    practiseButton: "Start for free",
    source:
      "Word lists: official HSK syllabus. English meanings adapted in part from CC-CEDICT (CC BY-SA 4.0), then checked by hand.",
    kinds: {
      noun: "noun", verb: "verb", adjective: "adjective", adverb: "adverb", pronoun: "pronoun", number: "number", measure: "measure word",
      preposition: "preposition", conjunction: "conjunction", particle: "particle", interjection: "interjection", onomatopoeia: "sound", prefix: "prefix", suffix: "suffix",
    } as Record<string, string>,
  },
  fr: {
    hub: "Vocabulaire HSK",
    hubTitle: "Listes de vocabulaire HSK, niveaux 1 à 6",
    hubDescription:
      "Les listes complètes du nouveau HSK 3.0 (niveaux 1 à 6) et de l'ancien HSK 2.0 (niveaux 1 à 5), avec caractères, pinyin et traduction en français. Gratuit, sans compte.",
    hubIntro:
      "Depuis le 13 décembre 2026, le HSK suit un nouveau programme, le HSK 3.0, avec ses propres listes de mots. Voici tous les mots des niveaux 1 à 6, et les anciennes listes si ton manuel les utilise encore.",
    now: "Nouveau HSK 3.0",
    nowText: "Les listes actuelles, tirées du programme d'examen publié en novembre 2025.",
    old: "Ancien HSK 2.0",
    oldText: "Les listes de 2012, utilisées par l'examen jusqu'à fin 2026 et par beaucoup de manuels.",
    level: (n: number) => `HSK ${n}`,
    counts: (added: string, total: string) => `${added} nouveaux mots, ${total} au total`,
    listTitle: (v: Version, n: number) =>
      v === "3.0" ? `Liste de vocabulaire HSK ${n}` : `Ancienne liste de vocabulaire HSK ${n} (HSK 2.0)`,
    metaTitle: (v: Version, n: number, added: string) =>
      v === "3.0" ? `Vocabulaire HSK ${n} : liste des ${added} mots (nouveau HSK 3.0)` : `Vocabulaire HSK 2.0 niveau ${n} : liste des ${added} mots`,
    metaDescription: (v: Version, n: number, added: string, total: string) =>
      `Les ${added} mots ajoutés au HSK ${n} dans ${v === "3.0" ? "le nouveau programme HSK 3.0" : "l'ancien programme HSK 2.0"}, avec pinyin et traduction en français${n > 1 ? ` (${total} mots du HSK 1 au HSK ${n})` : ""}. Masque une colonne pour te tester.`,
    intro: (n: number, added: string, total: string) =>
      n === 1 ? `Les ${added} mots à connaître pour le HSK 1.` : `Le HSK ${n} ajoute ${added} mots aux niveaux précédents, soit ${total} au total.`,
    compared: (c: { same: string; earlier: string; later: string; absent: string }, n: number) =>
      n > 5
        ? `${c.earlier} de ces mots étaient déjà dans les niveaux 1 à 5 de l'ancien HSK 2.0.`
        : `Par rapport aux anciennes listes HSK 2.0 : ${c.same} de ces mots étaient déjà au HSK ${n}, ${n > 1 ? `${c.earlier} à un niveau inférieur, ` : ""}${c.later} à un niveau supérieur, et ${c.absent} n'étaient pas dans les niveaux 1 à 5.`,
    oldNote: "C'est l'ancienne liste. L'examen utilise la nouvelle depuis le 13 décembre 2026.",
    seeNew: (n: number) => `Voir la nouvelle liste HSK ${n}`,
    seeOld: (n: number) => `Voir l'ancienne liste HSK ${n}`,
    grammar: (n: number) => `Grammaire HSK ${n}`,
    levels: "Niveaux",
    group: "Teste-toi",
    hide: { hanzi: "Masquer les caractères", pinyin: "Masquer le pinyin", meaning: "Masquer le sens" },
    hint: "Survole ou touche une ligne pour vérifier.",
    columns: { hanzi: "Mot", pinyin: "Pinyin", meaning: "Sens", kind: "Nature" },
    practiseTitle: (n: number) => `Retiens les mots du HSK ${n} pour de bon`,
    practiseText: "HSK Trainer te remontre chaque mot juste avant que tu l'oublies, et t'entraîne aux exercices de l'examen.",
    practiseButton: "Commencer gratuitement",
    source: "Listes de mots : programme officiel du HSK. Traductions françaises rédigées et relues pour HSK Trainer.",
    kinds: {
      noun: "nom", verb: "verbe", adjective: "adjectif", adverb: "adverbe", pronoun: "pronom", number: "nombre", measure: "classificateur",
      preposition: "préposition", conjunction: "conjonction", particle: "particule", interjection: "interjection", onomatopoeia: "onomatopée", prefix: "préfixe", suffix: "suffixe",
    } as Record<string, string>,
  },
};

export function VocabularyHub({ lang }: { lang: Lang }) {
  const t = VOCABULARY[lang];
  const paths = hubPaths("vocabulary");
  return (
    <PublicPage lang={lang} paths={paths} crumbs={[{ name: t.hub, path: paths[lang] }]}>
      <PageTitle hanzi="词汇" title={t.hubTitle}>
        <p>{t.hubIntro}</p>
      </PageTitle>
      {(["3.0", "2.0"] as Version[]).map((version) => (
        <section key={version} className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight">{version === "3.0" ? t.now : t.old}</h2>
          <p className="mt-1 text-muted-foreground">{version === "3.0" ? t.nowText : t.oldText}</p>
          <ul className="mt-5 divide-y divide-border border-y border-border">
            {VERSION_LEVELS[version].map((level) => {
              const { added, total } = wordCount(version, level);
              return (
                <li key={level}>
                  <Link href={vocabularyPaths(version, level)[lang]} className="group flex items-center gap-5 py-4">
                    <span aria-hidden className="hanzi-song w-10 text-center text-3xl text-primary">
                      {NUMERALS[level]}
                    </span>
                    <span className="flex flex-1 flex-wrap items-baseline justify-between gap-x-6">
                      <span className="text-lg font-semibold underline-offset-4 group-hover:underline">{t.level(level)}</span>
                      <span className="tabular-nums text-muted-foreground">{t.counts(count(added, lang), count(total, lang))}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </PublicPage>
  );
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Up to 1,800 rows: written as one HTML string, far lighter for the browser than as many components. */
export function rowsHtml(list: Word[], kinds: Record<string, string>): string {
  return list
    .map(
      (word) =>
        `<tr><th scope="row" lang="zh-CN">${escapeHtml(word.hanzi)}</th><td>${escapeHtml(word.pinyin)}</td><td>${escapeHtml(word.meaning)}</td><td>${escapeHtml(word.kinds.map((k) => kinds[k]).join(", "))}</td></tr>`
    )
    .join("");
}

export function VocabularyList({ lang, version, level }: { lang: Lang; version: Version; level: Level }) {
  const t = VOCABULARY[lang];
  const paths = vocabularyPaths(version, level);
  const { added, total } = wordCount(version, level);
  const c = comparedWithOld(level);
  const other = version === "3.0" ? "2.0" : "3.0";
  const list = words(version, level, lang);
  return (
    <PublicPage
      lang={lang}
      paths={paths}
      wide
      crumbs={[
        { name: t.hub, path: hubPaths("vocabulary")[lang] },
        { name: version === "3.0" ? t.level(level) : `${t.level(level)} (${t.old})`, path: paths[lang] },
      ]}
    >
      <PageTitle hanzi={NUMERALS[level]} title={t.listTitle(version, level)}>
        <p>{t.intro(level, count(added, lang), count(total, lang))}</p>
        {version === "3.0" ? (
          <p className="text-base">
            {t.compared(
              { same: count(c.same, lang), earlier: count(c.earlier, lang), later: count(c.later, lang), absent: count(c.absent, lang) },
              level
            )}
          </p>
        ) : (
          <p className="text-base">{t.oldNote}</p>
        )}
        <p className="flex flex-wrap gap-x-6 gap-y-1 text-base">
          {VERSION_LEVELS[other].includes(level) && (
            <Link href={vocabularyPaths(other, level)[lang]} className="text-primary underline-offset-4 hover:underline">
              {version === "3.0" ? t.seeOld(level) : t.seeNew(level)}
            </Link>
          )}
          {GRAMMAR_LEVELS.includes(level) && (
            <Link href={grammarLevelPaths(level)[lang]} className="text-primary underline-offset-4 hover:underline">
              {t.grammar(level)}
            </Link>
          )}
        </p>
      </PageTitle>
      <div className="mt-10">
        <LevelLinks
          label={t.levels}
          items={VERSION_LEVELS[version].map((l) => ({ name: t.level(l), href: vocabularyPaths(version, l)[lang], current: l === level }))}
        />
      </div>
      <div className="mt-10">
        <StudyList labels={{ group: t.group, hide: t.hide, hint: t.hint }}>
          <table>
            <caption className="sr-only">{t.listTitle(version, level)}</caption>
            <thead>
              <tr>
                <th scope="col">{t.columns.hanzi}</th>
                <th scope="col">{t.columns.pinyin}</th>
                <th scope="col">{t.columns.meaning}</th>
                <th scope="col">{version === "3.0" ? t.columns.kind : ""}</th>
              </tr>
            </thead>
            <tbody dangerouslySetInnerHTML={{ __html: rowsHtml(list, t.kinds) }} />
          </table>
        </StudyList>
      </div>
      <p className="mb-12 mt-4 text-xs text-muted-foreground">{t.source}</p>
      <Practise lang={lang} title={t.practiseTitle(level)} text={t.practiseText} button={t.practiseButton} />
    </PublicPage>
  );
}
