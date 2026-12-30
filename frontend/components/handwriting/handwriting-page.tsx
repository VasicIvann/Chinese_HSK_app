"use client";

import { useQuery } from "@tanstack/react-query";
import { Brain, PenLine, Route } from "lucide-react";
import { useState } from "react";

import { LevelPicker, useExerciseLevel } from "@/components/exercises/level-picker";
import { HandwritingSession } from "@/components/handwriting/handwriting-session";
import type { BoardMode } from "@/components/handwriting/hanzi-board";
import { HskVersionToggle } from "@/components/hsk-version-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { postExerciseResult } from "@/lib/api/exercises";
import { useHskVersion } from "@/lib/hsk-version";
import { messages, useT } from "@/lib/i18n";
import { hanCharacters } from "@/lib/strokes";
import { loadToneWords, sample, toneWordsKey } from "@/lib/tone-words";
import type { ToneWord } from "@/lib/tones";

const SIZES = [5, 10, 20] as const;

const M = messages({
  en: {
    title: "Handwriting",
    intro: "Write the characters with your finger, a stylus or the mouse. Each stroke is checked: its shape, its place and its order.",
    modes: {
      guided: { title: "With the model", text: "The character shows through: you trace it in the right order." },
      memory: { title: "From memory", text: "Only the pinyin and the meaning are shown: you write the character alone." },
    },
    perSet: "Words per set:",
    start: (n: number) => `Start (${n} words)`,
    failed: "Could not load the words.",
    credit: "Strokes: Make Me a Hanzi and Hanzi Writer (Arphic Public License).",
  },
  fr: {
    title: "Écrire à la main",
    intro: "Écris les caractères au doigt, au stylet ou à la souris. Chaque trait est vérifié : sa forme, sa place et son ordre.",
    modes: {
      guided: { title: "Avec le modèle", text: "Le caractère apparaît en transparence : tu le repasses dans le bon ordre." },
      memory: { title: "De mémoire", text: "Seuls le pinyin et le sens s'affichent : tu écris le caractère tout seul." },
    },
    perSet: "Mots par série :",
    start: (n: number) => `Commencer (${n} mots)`,
    failed: "Impossible de charger les mots.",
    credit: "Tracés : Make Me a Hanzi et Hanzi Writer (Arphic Public License).",
  },
});

const ICONS = { guided: Route, memory: Brain } as const;

export function HandwritingPage() {
  const t = useT(M);
  const { version } = useHskVersion();
  const [level, setLevel] = useExerciseLevel("words");
  const [size, setSize] = useState<(typeof SIZES)[number]>(5);
  const [session, setSession] = useState<{ mode: BoardMode; words: ToneWord[]; n: number } | null>(null);
  const query = useQuery({
    queryKey: toneWordsKey(level, version),
    queryFn: () => loadToneWords(level, version),
    staleTime: 10 * 60_000,
  });
  const pool = (query.data ?? []).filter((w) => {
    const n = hanCharacters(w.hanzi).length;
    return n >= 1 && n <= 4;
  });
  const start = (mode: BoardMode) => {
    setSession((prev) => ({ mode, words: sample(pool, size), n: (prev?.n ?? 0) + 1 }));
    window.scrollTo({ top: 0 });
  };

  if (session) {
    return (
      <HandwritingSession
        key={session.n}
        mode={session.mode}
        words={session.words}
        title={`${t.modes[session.mode].title} · HSK ${level}`}
        onExit={() => setSession(null)}
        onRestart={() => start(session.mode)}
        onFinish={(answers) => {
          postExerciseResult({ section: "handwriting", version, level, part: session.mode, answers }).catch(() => undefined);
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t.title}</h1>
          <p className="mt-1 text-muted-foreground">{t.intro}</p>
        </div>
        <HskVersionToggle />
      </div>
      <LevelPicker level={level} onChange={setLevel} />
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">{t.perSet}</span>
        {SIZES.map((n) => (
          <Button key={n} size="sm" variant={size === n ? "default" : "outline"} aria-pressed={size === n} onClick={() => setSize(n)}>
            {n}
          </Button>
        ))}
      </div>
      {query.isLoading ? (
        <Skeleton className="h-44 w-full" />
      ) : query.isError ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">{t.failed}</CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {(["guided", "memory"] as const).map((mode) => {
            const Icon = ICONS[mode];
            return (
              <Card key={mode} className="flex flex-col">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Icon className="h-5 w-5 text-primary" aria-hidden />
                    {t.modes[mode].title}
                  </CardTitle>
                  <CardDescription>{t.modes[mode].text}</CardDescription>
                </CardHeader>
                <CardContent className="mt-auto">
                  <Button size="lg" className="w-full" onClick={() => start(mode)} disabled={pool.length === 0}>
                    <PenLine className="h-4 w-4" />
                    {t.start(Math.min(size, pool.length))}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
      <p className="text-sm text-muted-foreground">{t.credit}</p>
    </div>
  );
}
