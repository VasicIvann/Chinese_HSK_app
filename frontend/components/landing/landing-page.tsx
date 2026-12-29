"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { CorrectionDemo, ReviewDemo } from "@/components/landing/demos";
import { PracticeShowcase } from "@/components/landing/practice-showcase";
import { Stories } from "@/components/landing/stories";
import { SiteFooter } from "@/components/legal/site-footer";
import { FREE_RESOURCES } from "@/lib/public/links";
import { TopNav } from "@/components/top-nav";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/auth-context";
import { messages, useLanguage, useT } from "@/lib/i18n";

const M = messages({
  en: {
    title: "Prepare for the HSK with practice that matches the real exam",
    intro:
      "Review each word just before you would forget it, train listening, reading and writing in the exam’s own format, and get your written Chinese corrected.",
    signUp: "Create a free account",
    signIn: "Sign in",
    scope: "HSK 1 to 5, for both the 2.0 and the new 3.0 syllabus.",
    examTitle: "Every part of the exam, in one place",
    examIntro: "Each section follows the question types you will meet on exam day, at the level you choose.",
    vocab: "Vocabulary",
    vocabText: "Spaced review of the official word lists, with meanings, examples and audio.",
    listening: "Listening",
    listeningText: "Questions read aloud in the exam formats, plus sentence dictation.",
    reading: "Reading",
    readingText: "Matching, gap-fill and passages, with pinyin available when you need it.",
    writing: "Writing",
    writingText: "Reorder words into sentences, write characters and build sentences from a given word.",
    grammar: "Grammar",
    grammarText: "Every point of the official grammar syllabus, explained, each with its own short quiz.",
    measure: "Measure words",
    measureText: "Learn which measure word goes with which noun, then use it in context.",
    tones: "Tones",
    tonesText: "Hear a word, pick its tones, and learn the tone-change rules.",
    essay: "Free writing",
    essayText: "Write on a topic at your level and get a corrected, annotated version.",
    freeTitle: "Open to read, no account needed",
    freeText: "The official lists and grammar of the new HSK 3.0, explained in plain English.",
    correctionTitle: "Write in Chinese, see exactly what to fix",
    correctionText:
      "Submit a short text on a topic at your level. Each mistake is marked in place, labelled by type and explained in plain English, with a note on what to work on next.",
    ctaTitle: "Start with the level you are preparing for",
    ctaText: "Free to use. Choose your level and your first review takes less than a minute.",
  },
  fr: {
    title: "Prépare le HSK avec des exercices fidèles au vrai examen",
    intro:
      "Revois chaque mot juste avant de l’oublier, entraîne-toi à l’écoute, la lecture et l’écriture au format de l’examen, et fais corriger tes textes en chinois.",
    signUp: "Créer un compte gratuit",
    signIn: "Se connecter",
    scope: "Du HSK 1 au HSK 5, pour l’ancien programme 2.0 comme pour le nouveau 3.0.",
    examTitle: "Toutes les épreuves, au même endroit",
    examIntro: "Chaque partie reprend les types de questions du jour de l’examen, au niveau que tu choisis.",
    vocab: "Vocabulaire",
    vocabText: "Révision espacée des listes officielles, avec sens, exemples et audio.",
    listening: "Écoute",
    listeningText: "Questions lues à voix haute aux formats de l’examen, et dictée de phrases.",
    reading: "Lecture",
    readingText: "Associations, textes à trous et passages, avec le pinyin si besoin.",
    writing: "Écriture",
    writingText: "Remets les mots dans l’ordre, écris les caractères, construis des phrases avec un mot imposé.",
    grammar: "Grammaire",
    grammarText: "Tous les points du programme officiel de grammaire, expliqués, chacun avec son petit quiz.",
    measure: "Classificateurs",
    measureText: "Apprends quel classificateur va avec quel nom, puis emploie-le en contexte.",
    tones: "Tons",
    tonesText: "Écoute un mot, choisis ses tons et apprends les règles de changement de ton.",
    essay: "Expression écrite",
    essayText: "Écris sur un sujet de ton niveau et reçois une version corrigée et commentée.",
    freeTitle: "En libre accès, sans compte",
    freeText: "Les listes et la grammaire officielles du nouveau HSK 3.0, expliquées simplement en français.",
    correctionTitle: "Écris en chinois, vois exactement quoi corriger",
    correctionText:
      "Envoie un court texte sur un sujet de ton niveau. Chaque erreur est signalée à sa place, classée par type et expliquée simplement, avec un conseil pour la suite.",
    ctaTitle: "Commence par le niveau que tu prépares",
    ctaText: "Gratuit. Choisis ton niveau, ta première révision prend moins d’une minute.",
  },
});

/** Home page: / follows the visitor's language, /fr is always in French. */
export function LandingPage() {
  const router = useRouter();
  const { isAuthenticated, isHydrating } = useAuth();
  const t = useT(M);
  const reduce = useReducedMotion();
  const { language } = useLanguage();

  useEffect(() => {
    if (!isHydrating && isAuthenticated) {
      router.replace("/comprehension");
    }
  }, [isAuthenticated, isHydrating, router]);

  const sections = [
    { hanzi: "词汇", pinyin: "cíhuì", title: t.vocab, text: t.vocabText },
    { hanzi: "听力", pinyin: "tīnglì", title: t.listening, text: t.listeningText },
    { hanzi: "阅读", pinyin: "yuèdú", title: t.reading, text: t.readingText },
    { hanzi: "书写", pinyin: "shūxiě", title: t.writing, text: t.writingText },
    { hanzi: "语法", pinyin: "yǔfǎ", title: t.grammar, text: t.grammarText },
    { hanzi: "量词", pinyin: "liàngcí", title: t.measure, text: t.measureText },
    { hanzi: "声调", pinyin: "shēngdiào", title: t.tones, text: t.tonesText },
    { hanzi: "写作", pinyin: "xiězuò", title: t.essay, text: t.essayText },
  ];

  // One orchestrated entrance: the text, then the review card.
  const enter = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <div className="flex min-h-full flex-col">
      <TopNav />
      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-12 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pb-28 lg:pt-20">
          <motion.div {...enter(0)} className="max-w-xl">
            <h1 className="text-[2.5rem] font-semibold leading-[1.08] tracking-[-0.025em] text-balance sm:text-[3.25rem]">
              {t.title}
            </h1>
            <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-muted-foreground">{t.intro}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-12 px-6 text-base">
                <Link href="/signup">{t.signUp}</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
                <Link href="/signin">{t.signIn}</Link>
              </Button>
            </div>
            <p className="mt-6 text-sm text-muted-foreground">{t.scope}</p>
          </motion.div>
          <motion.div {...enter(0.15)} className="lg:justify-self-end">
            <ReviewDemo />
          </motion.div>
        </section>

        {/* The exam sections */}
        <section className="border-t border-border bg-card/60">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-semibold tracking-[-0.02em] sm:text-[2.25rem]">{t.examTitle}</h2>
              <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{t.examIntro}</p>
            </div>
            <ul className="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
              {sections.map((s) => (
                <li key={s.hanzi} className="border-t border-border pt-6">
                  <p className="hanzi-song text-[2rem] leading-none text-primary" lang="zh-CN">
                    {s.hanzi}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">{s.pinyin}</p>
                  <h3 className="mt-5 text-base font-semibold">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <PracticeShowcase />

        {/* Corrected writing */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:gap-16 lg:py-28">
          <div className="max-w-lg">
            <h2 className="text-3xl font-semibold tracking-[-0.02em] sm:text-[2.25rem]">{t.correctionTitle}</h2>
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{t.correctionText}</p>
          </div>
          <CorrectionDemo />
        </section>

        <Stories />

        {/* Public pages */}
        <section className="border-t border-border bg-card/60">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.4fr] lg:gap-16 lg:py-24">
            <div className="max-w-md">
              <h2 className="text-3xl font-semibold tracking-[-0.02em] sm:text-[2.25rem]">{t.freeTitle}</h2>
              <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{t.freeText}</p>
            </div>
            <ul className="divide-y divide-border border-y border-border">
              {FREE_RESOURCES[language].map((r) => (
                <li key={r.href}>
                  <Link href={r.href} className="group flex items-center gap-5 py-5">
                    <span aria-hidden className="hanzi-song w-20 shrink-0 text-2xl text-primary">
                      {r.hanzi}
                    </span>
                    <span>
                      <span className="block font-semibold underline-offset-4 group-hover:underline">{r.title}</span>
                      <span className="block text-sm text-muted-foreground">{r.text}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Closing call to action */}
        <section className="border-t border-border">
          <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-16 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:py-20">
            <div className="max-w-xl">
              <h2 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">{t.ctaTitle}</h2>
              <p className="mt-3 text-muted-foreground">{t.ctaText}</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-12 px-6 text-base">
                <Link href="/signup">{t.signUp}</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
                <Link href="/signin">{t.signIn}</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
