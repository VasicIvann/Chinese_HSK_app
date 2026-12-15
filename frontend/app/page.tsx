"use client";

import { motion } from "framer-motion";
import { ArrowRight, BrainCircuit, PencilLine, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { TopNav } from "@/components/top-nav";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/auth-context";
import { messages, useT } from "@/lib/i18n";

const M = messages({
  en: {
    title: "Make real progress in Chinese, beyond endless flashcards",
    intro:
      "HSK Trainer combines an FSRS review scheduler with exam-format practice and AI-corrected writing to transform your exam preparation.",
    signUp: "Create a free account",
    signIn: "I already have an account",
    f1Title: "Spaced repetition (FSRS)",
    f1Text: "A modern algorithm that shows you each word right before you would forget it. Optimal for exam prep.",
    f2Title: "Corrected writing",
    f2Text: "Write in Chinese: Claude analyses your text, points out your mistakes and sends back a corrected, annotated version.",
    f3Title: "Topics at your level",
    f3Text: "Curated topics plus on-demand ones, matched to the HSK vocabulary you already know.",
  },
  fr: {
    title: "Progresse en chinois, sans flashcards stériles",
    intro:
      "HSK Trainer combine un planificateur de révisions FSRS et une correction d'expression écrite par IA pour transformer ta préparation à l'examen.",
    signUp: "Créer un compte gratuit",
    signIn: "J'ai déjà un compte",
    f1Title: "Révisions SRS (FSRS)",
    f1Text: "Algorithme moderne qui te montre chaque mot juste avant que tu l'oublies. Optimal pour ta préparation.",
    f2Title: "Expression écrite corrigée",
    f2Text: "Rédige en chinois, Claude analyse, identifie tes erreurs et te renvoie une version corrigée commentée.",
    f3Title: "Sujets adaptés à ton niveau",
    f3Text: "Pool de sujets curatés + génération à la demande, calés sur le vocabulaire HSK que tu maîtrises.",
  },
});

export default function LandingPage() {
  const router = useRouter();
  const { isAuthenticated, isHydrating } = useAuth();
  const t = useT(M);
  const features = [
    { icon: BrainCircuit, title: t.f1Title, description: t.f1Text },
    { icon: PencilLine, title: t.f2Title, description: t.f2Text },
    { icon: Sparkles, title: t.f3Title, description: t.f3Text },
  ];

  useEffect(() => {
    if (!isHydrating && isAuthenticated) {
      router.replace("/comprehension");
    }
  }, [isAuthenticated, isHydrating, router]);

  return (
    <div className="flex min-h-full flex-col">
      <TopNav />
      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-4 pb-12 pt-16 sm:px-6 lg:pt-24">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="hanzi text-5xl text-primary">学习 中文</p>
            <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-5xl">
              {t.title}
            </h1>
            <p className="mt-5 text-lg text-muted-foreground">
              {t.intro}
            </p>
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <Button asChild size="lg">
                <Link href="/signup">
                  {t.signUp}
                  <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/signin">{t.signIn}</Link>
              </Button>
            </div>
          </motion.div>
        </section>

        <section className="mx-auto max-w-5xl px-4 pb-24 sm:px-6">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, idx) => (
              <motion.article
                key={feature.title}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 * idx, ease: "easeOut" }}
                className="rounded-xl border border-border bg-card p-6 shadow-sm"
              >
                <feature.icon className="h-8 w-8 text-primary" />
                <h3 className="mt-4 text-lg font-semibold">{feature.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {feature.description}
                </p>
              </motion.article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
