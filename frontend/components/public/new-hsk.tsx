import Link from "next/link";
import type { ReactNode } from "react";

import { Heading, PageTitle, Practise, PublicPage } from "@/components/public/shell";
import { comparedWithOld, droppedWords, type Lang, LEVELS, VERSION_LEVELS, wordCount } from "@/lib/public/content";
import { hubPaths, vocabularyPaths } from "@/lib/public/routes";

/** Words asked in total at each level by the old (2012) syllabus, as officially announced. */
const OLD_TOTALS = [150, 300, 600, 1200, 2500, 5000];
/** Questions of the new papers: listening, reading, writing (published exam structure, December 2025).
 * tests/test_public_content.py checks them against backend/data/exercises/formats.json. */
export const NEW_PAPERS: [number, number, number][] = [
  [20, 20, 0],
  [25, 25, 10],
  [30, 30, 10],
  [32, 32, 6],
  [35, 35, 2],
  [40, 40, 2],
];

export const NEW_HSK = {
  en: {
    crumb: "The new HSK 3.0",
    title: "The new HSK 3.0: what changed",
    metaTitle: "HSK 3.0 vs HSK 2.0: what changed in December 2026",
    description:
      "The HSK moved to HSK 3.0 on 13 December 2026. Words to know at each level, old and new, the parts of the new papers, and what to do if you studied with the old lists.",
    intro:
      "Since 13 December 2026, HSK levels 1 to 6 follow a new syllabus, known as HSK 3.0. A level keeps its number but not its content: check which version your book and your word lists use.",
    datesTitle: "The dates",
    dates: [
      ["November 2025", "The new exam syllabus is published, with its lists of words and grammar."],
      ["January and September 2026", "Trial sessions in selected test centres."],
      ["13 December 2026", "The new format starts worldwide for levels 1 to 6."],
    ],
    wordsTitle: "Words to know at each level",
    wordsText: "Total number of words, all lower levels included.",
    thLevel: "Level",
    thOld: "Old HSK 2.0",
    thNew: "New HSK 3.0",
    changeTitle: "Your old list is not lost, but the levels moved",
    changeText: (absent: string, dropped: string) =>
      `We compared levels 1 to 5 of the two official lists word by word. ${absent} words of the new lists were not in the old ones, and ${dropped} words of the old lists are no longer there, even at HSK 6.`,
    thSame: "Same level",
    thEarlier: "From a lower level",
    thLater: "From a higher level",
    thAbsent: "Not in the old 1–5",
    changeCaption: "Where the words added at each new level come from.",
    paperTitle: "The new papers",
    paperText: "Number of questions per part. Writing now starts at HSK 2.",
    listening: "Listening",
    reading: "Reading",
    writing: "Writing",
    none: "none",
    adviceTitle: "If you studied with the old lists",
    advice: [
      "Keep what you know. Most of the everyday words are still there, sometimes one level higher or lower.",
      "Go through the new list of your level and look for the words you have never met. That is your real to-do list.",
      "Do at least one full practice in the new format before the day: the parts are not the same.",
    ],
    lists: "See the new and old lists",
    official: "Dates, fees and test centres change: always check with your centre and on the official site,",
    practiseTitle: "Train for the version you will take",
    practiseText: "HSK Trainer has both: new HSK 3.0 or old HSK 2.0, one switch, and your progress follows.",
    practiseButton: "Start for free",
  },
  fr: {
    crumb: "Le nouveau HSK 3.0",
    title: "Le nouveau HSK 3.0 : ce qui change",
    metaTitle: "HSK 3.0 ou HSK 2.0 : ce qui a changé en décembre 2026",
    description:
      "Le HSK est passé au HSK 3.0 le 13 décembre 2026. Les mots à connaître à chaque niveau, avant et maintenant, les parties des nouvelles épreuves, et quoi faire si tu as révisé avec les anciennes listes.",
    intro:
      "Depuis le 13 décembre 2026, les niveaux 1 à 6 du HSK suivent un nouveau programme, appelé HSK 3.0. Un niveau garde son numéro mais pas son contenu : vérifie quelle version suivent ton manuel et tes listes de mots.",
    datesTitle: "Les dates",
    dates: [
      ["Novembre 2025", "Le nouveau programme d'examen est publié, avec ses listes de mots et de grammaire."],
      ["Janvier et septembre 2026", "Sessions d'essai dans certains centres d'examen."],
      ["13 décembre 2026", "Le nouveau format commence dans le monde entier pour les niveaux 1 à 6."],
    ],
    wordsTitle: "Les mots à connaître à chaque niveau",
    wordsText: "Nombre total de mots, niveaux inférieurs compris.",
    thLevel: "Niveau",
    thOld: "Ancien HSK 2.0",
    thNew: "Nouveau HSK 3.0",
    changeTitle: "Ton ancienne liste n'est pas perdue, mais les niveaux ont bougé",
    changeText: (absent: string, dropped: string) =>
      `Nous avons comparé mot par mot les niveaux 1 à 5 des deux listes officielles. ${absent} mots des nouvelles listes n'étaient pas dans les anciennes, et ${dropped} mots des anciennes listes n'y sont plus, même au HSK 6.`,
    thSame: "Même niveau",
    thEarlier: "Venus d'un niveau inférieur",
    thLater: "Venus d'un niveau supérieur",
    thAbsent: "Absents des anciens 1–5",
    changeCaption: "D'où viennent les mots ajoutés à chaque nouveau niveau.",
    paperTitle: "Les nouvelles épreuves",
    paperText: "Nombre de questions par partie. L'écriture commence désormais au HSK 2.",
    listening: "Écoute",
    reading: "Lecture",
    writing: "Écriture",
    none: "aucune",
    adviceTitle: "Si tu as révisé avec les anciennes listes",
    advice: [
      "Garde ce que tu sais. La plupart des mots courants sont toujours là, parfois un niveau plus haut ou plus bas.",
      "Parcours la nouvelle liste de ton niveau et cherche les mots que tu n'as jamais rencontrés. C'est ça, ta vraie liste à apprendre.",
      "Fais au moins un entraînement complet au nouveau format avant le jour J : les parties ne sont pas les mêmes.",
    ],
    lists: "Voir les nouvelles et les anciennes listes",
    official: "Dates, tarifs et centres changent : vérifie toujours auprès de ton centre et sur le site officiel,",
    practiseTitle: "Entraîne-toi à la version que tu passeras",
    practiseText: "HSK Trainer a les deux : nouveau HSK 3.0 ou ancien HSK 2.0, un seul bouton, et ta progression suit.",
    practiseButton: "Commencer gratuitement",
  },
};

export function NewHskPage({ lang }: { lang: Lang }) {
  const t = NEW_HSK[lang];
  const paths = hubPaths("newHsk");
  const fmt = (n: number) => new Intl.NumberFormat(lang === "fr" ? "fr-FR" : "en-US").format(n);
  const moves = VERSION_LEVELS["2.0"].map((level) => ({ level, ...comparedWithOld(level) }));
  const absent = moves.reduce((sum, m) => sum + m.absent, 0);
  return (
    <PublicPage lang={lang} paths={paths} crumbs={[{ name: t.crumb, path: paths[lang] }]}>
      <article className="space-y-14">
        <PageTitle hanzi="新" title={t.title}>
          <p>{t.intro}</p>
        </PageTitle>

        <section className="space-y-4">
          <Heading>{t.datesTitle}</Heading>
          <dl className="divide-y divide-border border-y border-border">
            {t.dates.map(([when, what]) => (
              <div key={when} className="grid gap-1 py-3.5 sm:grid-cols-[13rem_1fr] sm:gap-6">
                <dt className="font-semibold">{when}</dt>
                <dd className="text-muted-foreground">{what}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="space-y-4">
          <Heading>{t.wordsTitle}</Heading>
          <p className="text-muted-foreground">{t.wordsText}</p>
          <Table
            caption={t.wordsTitle}
            head={[t.thLevel, t.thOld, t.thNew]}
            rows={LEVELS.map((level) => [
              <Link key="l" href={vocabularyPaths("3.0", level)[lang]} className="text-primary underline-offset-4 hover:underline">
                HSK {level}
              </Link>,
              fmt(OLD_TOTALS[level - 1]),
              <strong key="n">{fmt(wordCount("3.0", level).total)}</strong>,
            ])}
          />
        </section>

        <section className="space-y-4">
          <Heading>{t.changeTitle}</Heading>
          <p className="leading-relaxed">{t.changeText(fmt(absent), fmt(droppedWords()))}</p>
          <Table
            caption={t.changeCaption}
            head={[t.thLevel, t.thSame, t.thEarlier, t.thLater, t.thAbsent]}
            rows={moves.map((m) => [`HSK ${m.level}`, fmt(m.same), fmt(m.earlier), fmt(m.later), fmt(m.absent)])}
          />
          <p className="text-sm text-muted-foreground">{t.changeCaption}</p>
          <p>
            <Link href={hubPaths("vocabulary")[lang]} className="text-primary underline-offset-4 hover:underline">
              {t.lists}
            </Link>
          </p>
        </section>

        <section className="space-y-4">
          <Heading>{t.paperTitle}</Heading>
          <p className="text-muted-foreground">{t.paperText}</p>
          <Table
            caption={t.paperTitle}
            head={[t.thLevel, t.listening, t.reading, t.writing]}
            rows={NEW_PAPERS.map((parts, i) => [`HSK ${i + 1}`, ...parts.map((n) => (n ? fmt(n) : t.none))])}
          />
        </section>

        <section className="space-y-4">
          <Heading>{t.adviceTitle}</Heading>
          <ul className="list-disc space-y-2 pl-5 leading-relaxed">
            {t.advice.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">
            {t.official}{" "}
            <a href="https://www.chinesetest.cn/" rel="noopener" className="underline underline-offset-4 hover:text-foreground">
              chinesetest.cn
            </a>
            .
          </p>
        </section>

        <Practise lang={lang} title={t.practiseTitle} text={t.practiseText} button={t.practiseButton} />
      </article>
    </PublicPage>
  );
}

function Table({ caption, head, rows }: { caption: string; head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left tabular-nums">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b-2 border-foreground/70 text-sm">
            {head.map((cell) => (
              <th key={cell} scope="col" className="py-2 pr-4 align-bottom font-semibold">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-border">
              {row.map((cell, j) => (
                <td key={j} className="py-3 pr-4 first:whitespace-nowrap">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
