import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";

import { Examples, Paragraphs } from "@/components/public/examples";
import { Heading, LevelLinks, PageTitle, Practise, PublicPage } from "@/components/public/shell";
import { NUMERALS } from "@/components/public/vocabulary";
import { grammarOfLevel, type GrammarPoint, type Lang, type Level, GRAMMAR_LEVELS } from "@/lib/public/content";
import { grammarLevelPaths, grammarPointPaths, hubPaths, vocabularyPaths } from "@/lib/public/routes";

export const GRAMMAR = {
  en: {
    hub: "HSK grammar",
    hubTitle: "HSK grammar, point by point",
    hubDescription:
      "Every grammar point of the new HSK 3.0 syllabus, levels 1 to 5: a clear explanation, the pattern, example sentences with pinyin and a question to check.",
    hubIntro:
      "The official syllabus of the new HSK lists the grammar of each level. All of it is here, explained in plain English, with the pattern, examples and a question to check you have it.",
    level: (n: number) => `HSK ${n}`,
    points: (n: number) => `${n} points`,
    levelTitle: (n: number) => `HSK ${n} grammar`,
    levelMeta: (n: number, k: number) => `HSK ${n} grammar: all ${k} points explained (HSK 3.0)`,
    levelDescription: (n: number, k: number) =>
      `The ${k} grammar points of HSK ${n} in the new HSK 3.0 syllabus, each with an explanation in English, the pattern, examples with pinyin and a quick question.`,
    levelIntro: (n: number, k: number) => `${k} points in the new syllabus. Open one for its explanation, examples and a question.`,
    pointMeta: (title: string, n: number) => `${title} (HSK ${n} grammar)`,
    pattern: "Pattern",
    examples: "Examples",
    check: "Check yourself",
    answer: "Show the answer",
    related: "Close to this point",
    previous: "Previous",
    next: "Next",
    words: (n: number) => `HSK ${n} vocabulary list`,
    levels: "Levels",
    practiseTitle: "Reading it is half the work",
    practiseText: "HSK Trainer turns every grammar point into a short quiz and keeps track of the ones to redo.",
    practiseButton: "Practise for free",
    topics: {
      词类: "Words and their uses", 句子的类型: "Types of sentence", 句子成分: "Parts of the sentence", 短语: "Phrases", 口语格式: "Spoken patterns",
      固定格式: "Set patterns", 强调的方法: "Emphasis", 提问的方法: "Asking questions", 特殊表达法: "Numbers, dates and special forms", 动作的态: "Aspect of the action", 语素: "Word building", 句群: "Linking sentences",
    } as Record<string, string>,
  },
  fr: {
    hub: "Grammaire HSK",
    hubTitle: "La grammaire du HSK, point par point",
    hubDescription:
      "Tous les points de grammaire du nouveau programme HSK 3.0, niveaux 1 à 5 : une explication claire, la structure, des phrases d'exemple avec pinyin et une question pour vérifier.",
    hubIntro:
      "Le programme officiel du nouveau HSK liste la grammaire de chaque niveau. Elle est ici en entier, expliquée simplement en français, avec la structure, des exemples et une question pour vérifier.",
    level: (n: number) => `HSK ${n}`,
    points: (n: number) => `${n} points`,
    levelTitle: (n: number) => `Grammaire HSK ${n}`,
    levelMeta: (n: number, k: number) => `Grammaire HSK ${n} : les ${k} points expliqués (HSK 3.0)`,
    levelDescription: (n: number, k: number) =>
      `Les ${k} points de grammaire du HSK ${n} dans le nouveau programme HSK 3.0, chacun avec une explication en français, la structure, des exemples avec pinyin et une petite question.`,
    levelIntro: (n: number, k: number) =>
      `${k} points au nouveau programme. Ouvre celui que tu veux pour son explication, ses exemples et une question.`,
    pointMeta: (title: string, n: number) => `${title} (grammaire HSK ${n})`,
    pattern: "Structure",
    examples: "Exemples",
    check: "Vérifie",
    answer: "Voir la réponse",
    related: "Proches de ce point",
    previous: "Précédent",
    next: "Suivant",
    words: (n: number) => `Liste de vocabulaire HSK ${n}`,
    levels: "Niveaux",
    practiseTitle: "Lire, c'est la moitié du travail",
    practiseText: "HSK Trainer transforme chaque point de grammaire en petit quiz et retient ceux à refaire.",
    practiseButton: "S'entraîner gratuitement",
    topics: {
      词类: "Les mots et leurs emplois", 句子的类型: "Types de phrases", 句子成分: "Éléments de la phrase", 短语: "Groupes de mots", 口语格式: "Tournures orales",
      固定格式: "Structures figées", 强调的方法: "Mise en relief", 提问的方法: "Poser des questions", 特殊表达法: "Nombres, dates et formes spéciales", 动作的态: "Aspect de l'action", 语素: "Formation des mots", 句群: "Enchaîner les phrases",
    } as Record<string, string>,
  },
};

export function GrammarHub({ lang }: { lang: Lang }) {
  const t = GRAMMAR[lang];
  const paths = hubPaths("grammar");
  return (
    <PublicPage lang={lang} paths={paths} crumbs={[{ name: t.hub, path: paths[lang] }]}>
      <PageTitle hanzi="语法" title={t.hubTitle}>
        <p>{t.hubIntro}</p>
      </PageTitle>
      <ul className="mb-16 mt-12 divide-y divide-border border-y border-border">
        {GRAMMAR_LEVELS.map((level) => {
          const points = grammarOfLevel(level, lang);
          return (
            <li key={level}>
              <Link href={grammarLevelPaths(level)[lang]} className="group flex items-start gap-5 py-5">
                <span aria-hidden className="hanzi-song w-10 text-center text-3xl leading-tight text-primary">
                  {NUMERALS[level]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-6">
                    <span className="text-lg font-semibold underline-offset-4 group-hover:underline">{t.level(level)}</span>
                    <span className="tabular-nums text-muted-foreground">{t.points(points.length)}</span>
                  </span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">
                    {[...new Set(points.map((p) => t.topics[p.topic]))].slice(0, 5).join(", ")}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Practise lang={lang} title={t.practiseTitle} text={t.practiseText} button={t.practiseButton} />
    </PublicPage>
  );
}

function PointList({ points, lang }: { points: GrammarPoint[]; lang: Lang }) {
  return (
    <ul className="divide-y divide-border border-y border-border">
      {points.map((p) => (
        <li key={p.id}>
          <Link href={grammarPointPaths(p.id)[lang]} prefetch={false} className="block py-3 underline-offset-4 hover:text-primary hover:underline">
            {p.title}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function GrammarLevel({ lang, level }: { lang: Lang; level: Level }) {
  const t = GRAMMAR[lang];
  const paths = grammarLevelPaths(level);
  const points = grammarOfLevel(level, lang);
  const topics = [...new Set(points.map((p) => p.topic))];
  return (
    <PublicPage
      lang={lang}
      paths={paths}
      crumbs={[
        { name: t.hub, path: hubPaths("grammar")[lang] },
        { name: t.level(level), path: paths[lang] },
      ]}
    >
      <PageTitle hanzi={NUMERALS[level]} title={t.levelTitle(level)}>
        <p>{t.levelIntro(level, points.length)}</p>
        <p className="text-base">
          <Link href={vocabularyPaths("3.0", level)[lang]} className="text-primary underline-offset-4 hover:underline">
            {t.words(level)}
          </Link>
        </p>
      </PageTitle>
      <div className="mt-10">
        <LevelLinks
          label={t.levels}
          items={GRAMMAR_LEVELS.map((l) => ({ name: t.level(l), href: grammarLevelPaths(l)[lang], current: l === level }))}
        />
      </div>
      <div className="mb-16 mt-12 space-y-12">
        {topics.map((topic) => (
          <section key={topic} className="space-y-3">
            <Heading>
              {t.topics[topic]}{" "}
              <span lang="zh-CN" className="hanzi ml-1 text-base font-normal text-muted-foreground">
                {topic}
              </span>
            </Heading>
            <PointList points={points.filter((p) => p.topic === topic)} lang={lang} />
          </section>
        ))}
      </div>
      <Practise lang={lang} title={t.practiseTitle} text={t.practiseText} button={t.practiseButton} />
    </PublicPage>
  );
}

export function GrammarPointPage({ lang, point }: { lang: Lang; point: GrammarPoint }) {
  const t = GRAMMAR[lang];
  const paths = grammarPointPaths(point.id);
  const points = grammarOfLevel(point.level, lang);
  const at = points.findIndex((p) => p.id === point.id);
  const previous = points[at - 1];
  const next = points[at + 1];
  const related = points
    .filter((p) => p.topic === point.topic && p.category === point.category && ![point.id, previous?.id, next?.id].includes(p.id))
    .sort((a, b) => Math.abs(points.indexOf(a) - at) - Math.abs(points.indexOf(b) - at))
    .slice(0, 4);
  return (
    <PublicPage
      lang={lang}
      paths={paths}
      crumbs={[
        { name: t.hub, path: hubPaths("grammar")[lang] },
        { name: t.level(point.level), path: grammarLevelPaths(point.level)[lang] },
        { name: point.title, path: paths[lang] },
      ]}
    >
      <article>
        <PageTitle title={point.title} />
        {point.pattern && (
          <div className="mt-8 border-l-4 border-primary bg-card py-4 pl-5 pr-4">
            <p className="text-sm text-muted-foreground">{t.pattern}</p>
            <p className="hanzi mt-1 whitespace-pre-line text-lg font-medium">{point.pattern}</p>
          </div>
        )}
        <div className="mt-8 text-lg">
          <Paragraphs text={point.explanation} />
        </div>
        <section className="mt-12 space-y-4">
          <Heading>{t.examples}</Heading>
          <Examples items={point.examples} />
        </section>
        {point.quiz.length > 0 && (
          <section className="mt-12 space-y-6">
            <Heading>{t.check}</Heading>
            {point.quiz.map((quiz) => (
              <div key={quiz.q}>
                <p className="hanzi text-xl leading-snug">{quiz.q}</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {quiz.options.map((option) => (
                    <li key={option} className="hanzi rounded-lg border border-border bg-card px-3 py-1.5">
                      {option}
                    </li>
                  ))}
                </ul>
                <details className="mt-3">
                  <summary className="w-fit cursor-pointer text-sm font-medium text-primary underline-offset-4 hover:underline">
                    {t.answer}
                  </summary>
                  <p className="mt-2">
                    <strong className="hanzi">{quiz.options[quiz.answer]}</strong> — {quiz.why}
                  </p>
                </details>
              </div>
            ))}
          </section>
        )}
      </article>
      <nav className="mt-14 grid gap-3 sm:grid-cols-2">
        {previous ? <Neighbour label={t.previous} point={previous} lang={lang} side="previous" /> : <span />}
        {next && <Neighbour label={t.next} point={next} lang={lang} side="next" />}
      </nav>
      {related.length > 0 && (
        <section className="mt-12 space-y-3">
          <h2 className="text-lg font-semibold">{t.related}</h2>
          <PointList points={related} lang={lang} />
        </section>
      )}
      <div className="mt-14">
        <Practise lang={lang} title={t.practiseTitle} text={t.practiseText} button={t.practiseButton} />
      </div>
    </PublicPage>
  );
}

function Neighbour({ label, point, lang, side }: { label: string; point: GrammarPoint; lang: Lang; side: "previous" | "next" }) {
  const Icon = side === "previous" ? ArrowLeft : ArrowRight;
  return (
    <Link
      href={grammarPointPaths(point.id)[lang]}
      prefetch={false}
      className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/50"
    >
      {side === "previous" && <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />}
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-muted-foreground">{label}</span>
        <span className="block font-medium">{point.title}</span>
      </span>
      {side === "next" && <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />}
    </Link>
  );
}
