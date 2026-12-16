"use client";

import { useState } from "react";

import { messages, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/*
 * Two small, self-contained previews of the real product for the landing page:
 * a vocabulary review card you can actually use, and a corrected sentence.
 * Nothing here calls the API.
 */

const M = messages({
  en: {
    review: "Review",
    of: "of",
    prompt: "Do you know this word?",
    show: "Show the meaning",
    rate: "How well did you know it?",
    wrong: "Wrong",
    hard: "Hard",
    right: "Right",
    know: "I know it",
    back: "comes back",
    in10m: "in 10 minutes",
    tomorrow: "tomorrow",
    in4d: "in 4 days",
    in9d: "in 9 days",
    w1: "serious, conscientious",
    e1: "She studies very conscientiously.",
    w2: "opportunity, chance",
    e2: "This is a good opportunity.",
    w3: "to plan, to intend",
    e3: "What are you planning to do this weekend?",
    yourText: "Your text",
    corrected: "Corrected",
    wordOrder: "Word order",
    wordOrderText: "A quantity like 很多 comes before the noun it describes: 很多东西.",
    measureLabel: "Measure word",
    measureText: "Books are counted with 本, not 个: 两本书.",
  },
  fr: {
    review: "Révision",
    of: "sur",
    prompt: "Connais-tu ce mot ?",
    show: "Afficher le sens",
    rate: "Le connaissais-tu bien ?",
    wrong: "Raté",
    hard: "Difficile",
    right: "Correct",
    know: "Je connais",
    back: "revient",
    in10m: "dans 10 minutes",
    tomorrow: "demain",
    in4d: "dans 4 jours",
    in9d: "dans 9 jours",
    w1: "sérieux, consciencieux",
    e1: "Elle étudie très sérieusement.",
    w2: "occasion, chance",
    e2: "C’est une bonne occasion.",
    w3: "prévoir, avoir l’intention de",
    e3: "Qu’est-ce que tu prévois de faire ce week-end ?",
    yourText: "Ton texte",
    corrected: "Corrigé",
    wordOrder: "Ordre des mots",
    wordOrderText: "Une quantité comme 很多 se place avant le nom qu’elle décrit : 很多东西.",
    measureLabel: "Classificateur",
    measureText: "Les livres se comptent avec 本, pas 个 : 两本书.",
  },
});

type Word = { hanzi: string; pinyin: string[]; meaning: string; example: string; exampleText: string };

function useWords(t: (typeof M)["en"]): Word[] {
  return [
    { hanzi: "认真", pinyin: ["rèn", "zhēn"], meaning: t.w1, example: "她学习很认真。", exampleText: t.e1 },
    { hanzi: "机会", pinyin: ["jī", "huì"], meaning: t.w2, example: "这是一个好机会。", exampleText: t.e2 },
    { hanzi: "打算", pinyin: ["dǎ", "suan"], meaning: t.w3, example: "你周末打算做什么？", exampleText: t.e3 },
  ];
}

export function ReviewDemo() {
  const t = useT(M);
  const words = useWords(t);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [last, setLast] = useState<string | null>(null);
  const word = words[index]!;

  const ratings = [
    { label: t.wrong, when: t.in10m, tone: "text-red-700 border-red-300 hover:bg-red-50 dark:text-red-300 dark:border-red-900 dark:hover:bg-red-950/40" },
    { label: t.hard, when: t.tomorrow, tone: "text-amber-700 border-amber-300 hover:bg-amber-50 dark:text-amber-300 dark:border-amber-900 dark:hover:bg-amber-950/40" },
    { label: t.right, when: t.in4d, tone: "text-emerald-700 border-emerald-300 hover:bg-emerald-50 dark:text-emerald-300 dark:border-emerald-900 dark:hover:bg-emerald-950/40" },
    { label: t.know, when: t.in9d, tone: "text-sky-700 border-sky-300 hover:bg-sky-50 dark:text-sky-300 dark:border-sky-900 dark:hover:bg-sky-950/40" },
  ];

  function rate(when: string) {
    setLast(`${word.hanzi} ${t.back} ${when}.`);
    setRevealed(false);
    setIndex((i) => (i + 1) % words.length);
  }

  return (
    <div className="w-full rounded-2xl sm:w-[28rem] border border-border bg-card p-6 shadow-[0_1px_0_rgba(60,40,20,0.04),0_24px_48px_-24px_rgba(60,40,20,0.25)] sm:p-8">
      <div className="flex items-center justify-between text-sm">
        <span className="rounded-md bg-accent px-2 py-0.5 font-medium text-accent-foreground">HSK 3</span>
        <span className="text-muted-foreground">
          {t.review} {index + 1} {t.of} {words.length}
        </span>
      </div>

      <div className="mt-8 flex justify-center gap-2" lang="zh-CN">
        {Array.from(word.hanzi).map((char, i) => (
          <div key={`${word.hanzi}-${i}`} className="flex flex-col items-center">
            <span className="mb-2 text-sm text-muted-foreground">{word.pinyin[i]}</span>
            <span className="tianzige flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28">
              <span className="hanzi-song relative z-10 text-[3.75rem] leading-none sm:text-[4.5rem]">{char}</span>
            </span>
          </div>
        ))}
      </div>

      <div className="mt-8 flex min-h-[11.5rem] flex-col justify-center" aria-live="polite">
        {!revealed ? (
          <div className="flex flex-col items-center text-center">
            <p className="text-sm text-muted-foreground">{t.prompt}</p>
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="mt-4 rounded-lg bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            >
              {t.show}
            </button>
            {last && <p className="mt-6 text-sm text-muted-foreground">{last}</p>}
          </div>
        ) : (
          <div>
            <p className="text-center text-lg font-medium">{word.meaning}</p>
            <p className="mt-2 text-center">
              <span className="hanzi" lang="zh-CN">{word.example}</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">{word.exampleText}</span>
            </p>
            <p className="mt-5 text-center text-sm text-muted-foreground">{t.rate}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {ratings.map((r) => (
                <button
                  key={r.label}
                  type="button"
                  onClick={() => rate(r.when)}
                  className={cn(
                    "rounded-lg border px-2 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    r.tone
                  )}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function CorrectionDemo() {
  const t = useT(M);
  return (
    <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
      <p className="text-sm font-medium text-muted-foreground">{t.yourText}</p>
      <p className="hanzi mt-2 text-xl leading-loose sm:text-2xl" lang="zh-CN">
        昨天我去书店买了两
        <del className="line-through text-red-700 decoration-red-500/70 decoration-2 dark:text-red-300">个</del>
        <ins className="rounded-sm bg-emerald-100 px-0.5 text-emerald-800 no-underline dark:bg-emerald-950/60 dark:text-emerald-300">本</ins>
        书，还买了
        <del className="line-through text-red-700 decoration-red-500/70 decoration-2 dark:text-red-300">东西很多</del>
        <ins className="rounded-sm bg-emerald-100 px-0.5 text-emerald-800 no-underline dark:bg-emerald-950/60 dark:text-emerald-300">很多东西</ins>
        。
      </p>

      <p className="mt-6 text-sm font-medium text-muted-foreground">{t.corrected}</p>
      <p className="hanzi mt-2 text-xl sm:text-2xl" lang="zh-CN">昨天我去书店买了两本书，还买了很多东西。</p>

      <ul className="mt-6 space-y-4 border-t border-border pt-6 text-sm">
        {[
          { label: t.measureLabel, text: t.measureText },
          { label: t.wordOrder, text: t.wordOrderText },
        ].map((e) => (
          <li key={e.label} className="flex gap-3">
            <span className="mt-0.5 h-fit shrink-0 rounded-md bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
              {e.label}
            </span>
            <span className="leading-relaxed text-muted-foreground">{e.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
