"use client";

import { useQuery } from "@tanstack/react-query";
import { Eye, Headphones } from "lucide-react";
import { useState } from "react";

import { LevelPicker, useExerciseLevel } from "@/components/exercises/level-picker";
import { HskVersionToggle } from "@/components/hsk-version-toggle";
import { ToneSession, type ToneMode } from "@/components/tones/tone-session";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getQuizEntries, getQuizzes } from "@/lib/api/endpoints";
import { postExerciseResult, type ExerciseLevel } from "@/lib/api/exercises";
import type { HskVersion } from "@/lib/api/types";
import { useHskVersion, VERSION_INFO } from "@/lib/hsk-version";
import { toToneWord, type ToneWord } from "@/lib/tones";
import { messages, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const SIZES = [10, 20] as const;

/** Every word of levels 1..level of the version, split into syllables and tones. */
async function loadWords(level: ExerciseLevel, version: HskVersion): Promise<ToneWord[]> {
  const quizzes = (await getQuizzes(version)).filter((q) => (q.level ?? 99) <= level);
  const lists = await Promise.all(quizzes.map((q) => getQuizEntries(q.key)));
  const seen = new Set<number>();
  const words: ToneWord[] = [];
  for (const entry of lists.flat()) {
    if (seen.has(entry.id)) continue;
    seen.add(entry.id);
    const word = toToneWord(entry);
    if (word) words.push(word);
  }
  return words;
}

function sample<T>(items: T[], n: number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}

const MODE_ICONS: Record<ToneMode, typeof Eye> = { read: Eye, listen: Headphones };

const M = messages({
  en: {
    modes: {
      read: {
        title: "Find the tone",
        text: "The word is shown in characters: give the tone of each syllable with the 5 buttons (1, 2, 3, 4 or neutral).",
        tip: "A button shows the pinyin without the tone if you don't know the pronunciation.",
      },
      listen: {
        title: "Dictation",
        text: "You hear a word without seeing it: write the pinyin of each syllable and choose its tone.",
        tip: "Listen again as often as you like, slowed down too.",
      },
    },
    title: "Tones",
    intro: (label: string) =>
      `The four tones and the neutral tone, on the words of the chosen level and the levels before (${label}). The expected answer is the pinyin of the HSK list.`,
    tones: { t1: "high and flat", t2: "rising", t3: "falls then rises", t4: "falling", t5: "neutral, short" },
    perSet: "Words per set:",
    missedBack: "· a missed word comes back once in the set",
    loadFailed: "Could not load the words.",
    available: (n: number) => `${n} word${n === 1 ? "" : "s"} available`,
    start: (n: number) => `Start (${n} word${n === 1 ? "" : "s"})`,
  },
  fr: {
    modes: {
      read: {
        title: "Trouve le ton",
        text: "Le mot s'affiche en caractères : donne le ton de chaque syllabe avec les 5 boutons (1, 2, 3, 4 ou neutre).",
        tip: "Un bouton affiche le pinyin sans le ton si tu ne connais pas la prononciation.",
      },
      listen: {
        title: "Dictée",
        text: "Tu entends un mot sans le voir : écris le pinyin de chaque syllabe et choisis son ton.",
        tip: "Réécoute autant que tu veux, y compris au ralenti.",
      },
    },
    title: "Tons",
    intro: (label: string) =>
      `Les quatre tons et le ton neutre, sur les mots du niveau choisi et des niveaux précédents (${label}). La réponse attendue est le pinyin de la liste HSK.`,
    tones: { t1: "haut et plat", t2: "montant", t3: "descend puis remonte", t4: "descendant", t5: "neutre, court" },
    perSet: "Mots par série :",
    missedBack: "· un mot raté revient une fois dans la série",
    loadFailed: "Impossible de charger les mots.",
    available: (n: number) => `${n} mots disponibles`,
    start: (n: number) => `Commencer (${n} mots)`,
  },
});

export function TonesPage() {
  const { version } = useHskVersion();
  const [level, setLevel] = useExerciseLevel();
  const t = useT(M);
  const [size, setSize] = useState<(typeof SIZES)[number]>(10);
  const [session, setSession] = useState<{ mode: ToneMode; words: ToneWord[]; n: number } | null>(null);

  const query = useQuery({ queryKey: ["tone-words", level, version], queryFn: () => loadWords(level, version), staleTime: 10 * 60_000 });
  const words = query.data ?? [];
  const pool = (mode: ToneMode) => (mode === "listen" ? words.filter((w) => w.audioSafe) : words);
  // `n` makes each new series a fresh session (new key).
  const start = (mode: ToneMode) => setSession((prev) => ({ mode, words: sample(pool(mode), size), n: (prev?.n ?? 0) + 1 }));

  if (session) {
    return (
      <ToneSession
        key={session.n}
        mode={session.mode}
        words={session.words}
        title={`${t.modes[session.mode].title} · HSK ${level}`}
        onExit={() => setSession(null)}
        onRestart={() => start(session.mode)}
        onFinish={(answers) => {
          // Saved for the Account statistics; a failure only loses that data point.
          postExerciseResult({ section: "tones", version, level, part: session.mode, answers }).catch(() => undefined);
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t.title}</h1>
          <p className="mt-1 text-muted-foreground">{t.intro(VERSION_INFO[version].label)}</p>
        </div>
        <HskVersionToggle />
      </div>
      <LevelPicker level={level} onChange={setLevel} />

      <Card>
        <CardContent className="grid grid-cols-5 gap-2 pt-6 text-center">
          {[
            ["1", "mā", t.tones.t1, "ˉ"],
            ["2", "má", t.tones.t2, "ˊ"],
            ["3", "mǎ", t.tones.t3, "ˇ"],
            ["4", "mà", t.tones.t4, "ˋ"],
            ["∅", "ma", t.tones.t5, "·"],
          ].map(([n, ex, how, sign]) => (
            <div key={n} className="flex flex-col items-center gap-0.5">
              <span className="text-lg font-semibold">
                {n} <span className="text-muted-foreground">{sign}</span>
              </span>
              <span className="text-base">{ex}</span>
              <span className="text-[11px] leading-tight text-muted-foreground">{how}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">{t.perSet}</span>
        {SIZES.map((n) => (
          <Button key={n} size="sm" variant={size === n ? "default" : "outline"} onClick={() => setSize(n)}>
            {n}
          </Button>
        ))}
        <span className="text-xs text-muted-foreground">{t.missedBack}</span>
      </div>

      {query.isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : query.isError ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">{t.loadFailed}</CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {(["read", "listen"] as ToneMode[]).map((mode) => {
            const m = t.modes[mode];
            const Icon = MODE_ICONS[mode];
            const available = pool(mode).length;
            return (
              <Card key={mode} className="flex flex-col">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Icon className="h-5 w-5 text-primary" />
                    {m.title}
                  </CardTitle>
                  <CardDescription>{m.text}</CardDescription>
                </CardHeader>
                <CardContent className="mt-auto flex flex-col gap-3">
                  <p className="text-sm text-muted-foreground">{m.tip}</p>
                  <p className={cn("text-xs text-muted-foreground")}>{t.available(available)}</p>
                  <Button size="lg" onClick={() => start(mode)} disabled={available === 0}>
                    <Icon className="h-4 w-4" />
                    {t.start(Math.min(size, available))}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
