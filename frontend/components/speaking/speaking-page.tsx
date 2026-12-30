"use client";

import { useQuery } from "@tanstack/react-query";
import { BookOpen, Mic, Repeat2 } from "lucide-react";
import { useState } from "react";

import { LevelPicker, useExerciseLevel } from "@/components/exercises/level-picker";
import { HskVersionToggle } from "@/components/hsk-version-toggle";
import { SpeakingSession, type SpeakingMode } from "@/components/speaking/speaking-session";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { postExerciseResult } from "@/lib/api/exercises";
import { useHskVersion } from "@/lib/hsk-version";
import { messages, useT } from "@/lib/i18n";
import { recognitionSupported, recognitionWanted, setRecognitionWanted } from "@/lib/pronunciation/recognition";
import { micSupported } from "@/lib/pronunciation/recorder";
import { hasRecording } from "@/lib/pronunciation/voices";
import { loadToneWords, sample, toneWordsKey } from "@/lib/tone-words";
import type { ToneWord } from "@/lib/tones";

const SIZES = [5, 10, 20] as const;

const M = messages({
  en: {
    title: "Speaking",
    intro: "Say the word into your microphone: the melody of your voice is drawn next to a native one, and each tone is graded.",
    privacy: "Your voice is analysed on your device. It is neither sent nor saved.",
    modes: {
      repeat: { title: "Listen and repeat", text: "You hear the word, you say it the same way. The pinyin is shown." },
      read: { title: "Read aloud", text: "Only the characters are shown: you say the word without help." },
    },
    perSet: "Words per set:",
    start: (n: number) => `Start (${n} words)`,
    recognition: "Also check the word",
    recognitionHow:
      "Your browser says which word it understood. For this option only, it sends your voice to its maker (Google for Chrome, Apple for Safari).",
    noMic: "This browser cannot use the microphone. Try a recent Chrome, Safari, Edge or Firefox.",
    failed: "Could not load the words.",
    credit: "Native recordings: Yue Tan,",
  },
  fr: {
    title: "Parler",
    intro: "Dis le mot dans ton micro : la mélodie de ta voix se dessine à côté d'une voix native, et chaque ton est noté.",
    privacy: "Ta voix est analysée sur ton appareil. Elle n'est ni envoyée, ni enregistrée.",
    modes: {
      repeat: { title: "Écoute et répète", text: "Tu entends le mot, tu le dis de la même façon. Le pinyin est affiché." },
      read: { title: "Lis à voix haute", text: "Seuls les caractères s'affichent : tu dis le mot sans aide." },
    },
    perSet: "Mots par série :",
    start: (n: number) => `Commencer (${n} mots)`,
    recognition: "Vérifier aussi le mot",
    recognitionHow:
      "Ton navigateur dit quel mot il a compris. Pour cette option seulement, il envoie ta voix à son éditeur (Google pour Chrome, Apple pour Safari).",
    noMic: "Ce navigateur ne peut pas utiliser le micro. Essaie un Chrome, Safari, Edge ou Firefox récent.",
    failed: "Impossible de charger les mots.",
    credit: "Enregistrements natifs : Yue Tan,",
  },
});

const ICONS = { repeat: Repeat2, read: BookOpen } as const;

export function SpeakingPage() {
  const t = useT(M);
  const { version } = useHskVersion();
  const [level, setLevel] = useExerciseLevel("words");
  const [size, setSize] = useState<(typeof SIZES)[number]>(10);
  const [recognise, setRecognise] = useState(recognitionWanted);
  const [session, setSession] = useState<{ mode: SpeakingMode; words: ToneWord[]; n: number } | null>(null);
  const query = useQuery({
    queryKey: toneWordsKey(level, version),
    queryFn: () => loadToneWords(level, version),
    staleTime: 10 * 60_000,
  });
  // Up to four syllables: longer entries are phrases, too long to judge syllable by syllable.
  const pool = (query.data ?? []).filter((w) => w.audioSafe && w.syllables.length <= 4);

  const start = (mode: SpeakingMode) => {
    // Words with a native recording first: there is a real voice to imitate.
    const recorded = pool.filter((w) => hasRecording(w.hanzi));
    const source = recorded.length >= size ? recorded : pool;
    setSession((prev) => ({ mode, words: sample(source, size), n: (prev?.n ?? 0) + 1 }));
    window.scrollTo({ top: 0 });
  };

  if (session) {
    return (
      <SpeakingSession
        key={session.n}
        mode={session.mode}
        words={session.words}
        recognise={recognise}
        title={`${t.modes[session.mode].title} · HSK ${level}`}
        onExit={() => setSession(null)}
        onRestart={() => start(session.mode)}
        onFinish={(answers) => {
          postExerciseResult({ section: "speaking", version, level, part: session.mode, answers }).catch(() => undefined);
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
      {!micSupported() && (
        <p role="alert" className="rounded-xl bg-amber-500/10 px-4 py-3 text-sm">
          {t.noMic}
        </p>
      )}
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
          {(["repeat", "read"] as const).map((mode) => {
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
                    <Mic className="h-4 w-4" />
                    {t.start(Math.min(size, pool.length))}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
      {recognitionSupported() && (
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-card p-4">
          <input
            type="checkbox"
            checked={recognise}
            onChange={(e) => {
              setRecognise(e.target.checked);
              setRecognitionWanted(e.target.checked);
            }}
            className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary)]"
          />
          <span>
            <span className="block text-sm font-medium">{t.recognition}</span>
            <span className="block text-sm text-muted-foreground">{t.recognitionHow}</span>
          </span>
        </label>
      )}
      <p className="text-sm text-muted-foreground">
        {t.privacy}{" "}
        <span>
          {t.credit}{" "}
          <a href="https://github.com/hugolpz/audio-cmn" target="_blank" rel="noreferrer" className="underline underline-offset-4">
            audio-cmn
          </a>{" "}
          (CC BY-SA 4.0).
        </span>
      </p>
    </div>
  );
}
