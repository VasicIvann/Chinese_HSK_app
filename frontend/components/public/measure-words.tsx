import Link from "next/link";

import { ListenButton } from "@/components/listen-button";
import { Examples, Paragraphs } from "@/components/public/examples";
import { Heading, PageTitle, Practise, PublicPage } from "@/components/public/shell";
import { type Lang, MEASURE_WORD_LEVELS, type MeasureWord, measureWords } from "@/lib/public/content";
import { hubPaths, measureWordPaths } from "@/lib/public/routes";

export const MEASURE_WORDS = {
  en: {
    hub: "Chinese measure words",
    hubTitle: "Chinese measure words, and what they count",
    hubMeta: (n: number) => `Chinese measure words: ${n} classifiers with examples`,
    hubDescription: (n: number) =>
      `The ${n} measure words (量词) of HSK 1 to 6: what each one counts, the nouns it goes with, example sentences and common mistakes.`,
    hubIntro:
      "In Chinese you do not say “three books” but “three volumes of book”: 三本书. The word in the middle depends on the noun. Here are the ones the HSK asks for, level by level.",
    level: (n: number) => `HSK ${n}`,
    title: (m: MeasureWord) => `The measure word ${m.hanzi} (${m.pinyin})`,
    meta: (m: MeasureWord) => `${m.hanzi} (${m.pinyin}): how to use this measure word`,
    learnt: (n: number) => `HSK ${n} in the new syllabus`,
    nouns: "Nouns it goes with",
    examples: "Examples",
    traps: "Common mistakes",
    others: (n: number) => `Other HSK ${n} measure words`,
    practiseTitle: "Which one goes with which noun?",
    practiseText: "HSK Trainer quizzes you on the right measure word, in real sentences, until it comes by itself.",
    practiseButton: "Practise for free",
  },
  fr: {
    hub: "Classificateurs chinois",
    hubTitle: "Les classificateurs chinois, et ce qu'ils comptent",
    hubMeta: (n: number) => `Classificateurs chinois : ${n} spécificatifs avec exemples`,
    hubDescription: (n: number) =>
      `Les ${n} classificateurs (量词) du HSK 1 au HSK 6 : ce que chacun compte, les noms qui vont avec, des phrases d'exemple et les erreurs fréquentes.`,
    hubIntro:
      "En chinois, on ne dit pas « trois livres » mais « trois volumes de livre » : 三本书. Le mot du milieu dépend du nom. Voici ceux que le HSK demande, niveau par niveau.",
    level: (n: number) => `HSK ${n}`,
    title: (m: MeasureWord) => `Le classificateur ${m.hanzi} (${m.pinyin})`,
    meta: (m: MeasureWord) => `${m.hanzi} (${m.pinyin}) : comment utiliser ce classificateur`,
    learnt: (n: number) => `HSK ${n} dans le nouveau programme`,
    nouns: "Les noms qui vont avec",
    examples: "Exemples",
    traps: "Erreurs fréquentes",
    others: (n: number) => `Autres classificateurs du HSK ${n}`,
    practiseTitle: "Quel classificateur avec quel nom\u00a0?",
    practiseText: "HSK Trainer te fait choisir le bon classificateur dans de vraies phrases, jusqu'à ce qu'il vienne tout seul.",
    practiseButton: "S'entraîner gratuitement",
  },
};

export function MeasureWordsHub({ lang }: { lang: Lang }) {
  const t = MEASURE_WORDS[lang];
  const paths = hubPaths("measureWords");
  const all = measureWords(lang);
  return (
    <PublicPage lang={lang} paths={paths} crumbs={[{ name: t.hub, path: paths[lang] }]}>
      <PageTitle hanzi="量词" title={t.hubTitle}>
        <p>{t.hubIntro}</p>
      </PageTitle>
      <div className="mb-16 mt-14 space-y-14">
        {MEASURE_WORD_LEVELS.map((level) => (
          <section key={level}>
            <Heading>{t.level(level)}</Heading>
            <ul className="mt-4 divide-y divide-border border-y border-border">
              {all
                .filter((m) => m.levels["3.0"] === level)
                .map((m) => (
                  <li key={m.slug}>
                    <Link href={measureWordPaths(m.slug)[lang]} prefetch={false} className="group flex items-center gap-5 py-4">
                      <span className="w-14 shrink-0 text-center">
                        <span lang="zh-CN" className="hanzi-song block text-3xl leading-none text-primary">
                          {m.hanzi}
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">{m.pinyin}</span>
                      </span>
                      <span className="underline-offset-4 group-hover:underline">{m.usage}</span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
      <Practise lang={lang} title={t.practiseTitle} text={t.practiseText} button={t.practiseButton} />
    </PublicPage>
  );
}

export function MeasureWordPage({ lang, item }: { lang: Lang; item: MeasureWord }) {
  const t = MEASURE_WORDS[lang];
  const paths = measureWordPaths(item.slug);
  const level = item.levels["3.0"];
  const others = measureWords(lang).filter((m) => m.levels["3.0"] === level && m.slug !== item.slug);
  return (
    <PublicPage
      lang={lang}
      paths={paths}
      crumbs={[
        { name: t.hub, path: hubPaths("measureWords")[lang] },
        { name: `${item.hanzi} ${item.pinyin}`, path: paths[lang] },
      ]}
    >
      <article>
        <PageTitle hanzi={item.hanzi} title={t.title(item)}>
          <p>{item.usage}</p>
          {level && <p className="text-base">{t.learnt(level)}</p>}
        </PageTitle>
        <div className="mt-10 text-lg">
          <Paragraphs text={item.explanation} />
        </div>
        {item.nouns.length > 0 && (
          <section className="mt-12 space-y-4">
            <Heading>{t.nouns}</Heading>
            <ul className="grid gap-x-8 sm:grid-cols-2">
              {item.nouns.map((noun) => (
                <li key={noun.zh} className="flex items-center gap-2 border-b border-border py-2.5">
                  <span lang="zh-CN" className="hanzi text-xl">
                    一<span className="text-primary">{item.hanzi}</span>
                    {noun.zh}
                  </span>
                  <span className="flex-1 text-right text-muted-foreground">{noun.text}</span>
                  <ListenButton text={`一${item.hanzi}${noun.zh}`} />
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="mt-12 space-y-4">
          <Heading>{t.examples}</Heading>
          <Examples items={item.examples} />
        </section>
        {item.traps && (
          <section className="mt-12 space-y-3">
            <Heading>{t.traps}</Heading>
            <Paragraphs text={item.traps} />
          </section>
        )}
      </article>
      {level && others.length > 0 && (
        <section className="mb-14 mt-14 space-y-4">
          <h2 className="text-lg font-semibold">{t.others(level)}</h2>
          <ul className="flex flex-wrap gap-2">
            {others.map((m) => (
              <li key={m.slug}>
                <Link
                  href={measureWordPaths(m.slug)[lang]}
                  prefetch={false}
                  className="flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 hover:border-primary/50"
                >
                  <span lang="zh-CN" className="hanzi text-lg text-primary">
                    {m.hanzi}
                  </span>
                  <span className="text-sm text-muted-foreground">{m.pinyin}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Practise lang={lang} title={t.practiseTitle} text={t.practiseText} button={t.practiseButton} />
    </PublicPage>
  );
}
