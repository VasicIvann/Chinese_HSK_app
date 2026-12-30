"use client";

import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { rememberExerciseLevel } from "@/components/exercises/level-picker";
import { HskVersionToggle } from "@/components/hsk-version-toggle";
import { ListenButton } from "@/components/listen-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SKILL_ICONS, WEAK_M } from "@/components/weak/skills";
import { WeakSession } from "@/components/weak/weak-session";
import { getWeakPoints, SKILLS, WEAK_KEY, type Skill } from "@/lib/api/weak";
import { useT } from "@/lib/i18n";
import { micSupported } from "@/lib/pronunciation/recorder";
import { cn } from "@/lib/utils";
import { weakTurns, type WeakTurn } from "@/lib/weak-session";

const SIZE = 10;
const SHOWN = 12;

export function WeakPage() {
  const t = useT(WEAK_M);
  const query = useQuery({ queryKey: WEAK_KEY, queryFn: getWeakPoints, staleTime: 0 });
  const [off, setOff] = useState<Skill[]>([]);
  const [all, setAll] = useState(false);
  const [session, setSession] = useState<{ turns: WeakTurn[]; n: number } | null>(null);

  const words = query.data?.words ?? [];
  const canSpeak = micSupported();
  const usable = (skill: Skill) => (query.data?.counts[skill] ?? 0) > 0 && (skill !== "speaking" || canSpeak);
  const chosen = SKILLS.filter((s) => usable(s) && !off.includes(s));
  const size = weakTurns(words, chosen, SIZE).length;

  const start = () => {
    setSession((s) => ({ turns: weakTurns(words, chosen, SIZE), n: (s?.n ?? 0) + 1 }));
    window.scrollTo?.({ top: 0 });
  };

  if (session) {
    return (
      <WeakSession
        key={session.n}
        turns={session.turns}
        onExit={() => {
          setSession(null);
          window.scrollTo?.({ top: 0 });
          void query.refetch();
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

      {query.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : query.isError || !query.data ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">{t.failed}</CardContent>
        </Card>
      ) : (
        <>
          {words.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
                <span className="hanzi text-5xl text-primary" lang="zh-CN" aria-hidden>
                  稳
                </span>
                <h2 className="text-lg font-semibold">{t.nothing}</h2>
                <p className="max-w-md text-muted-foreground">{t.nothingHow}</p>
                <Button asChild>
                  <Link href="/comprehension">{t.toQuiz}</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>{t.choose}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
                  {SKILLS.map((skill) => {
                    const Icon = SKILL_ICONS[skill];
                    const on = chosen.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        aria-pressed={on}
                        disabled={!usable(skill)}
                        onClick={() => setOff((o) => (o.includes(skill) ? o.filter((s) => s !== skill) : [...o, skill]))}
                        className={cn(
                          "relative flex flex-col gap-1 rounded-xl border-2 p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                          on ? "border-primary bg-accent/50" : "border-border"
                        )}
                      >
                        <span className="flex items-center gap-2 text-sm font-medium">
                          <Icon className="h-4 w-4 text-primary" aria-hidden />
                          {t.skills[skill]}
                        </span>
                        <span className="text-2xl font-semibold tabular-nums">{query.data.counts[skill]}</span>
                        {on && <Check className="absolute bottom-4 right-3 h-4 w-4 text-primary" aria-hidden />}
                      </button>
                    );
                  })}
                </div>
                {!canSpeak && query.data.counts.speaking > 0 && <p className="text-sm text-muted-foreground">{t.noMic}</p>}
                <Button size="lg" onClick={start} disabled={size === 0} className="sm:self-start">
                  {t.start(size)}
                </Button>
              </CardContent>
            </Card>
          )}

          {words.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>{t.words}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <ul className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                  {(all ? words : words.slice(0, SHOWN)).map((word) => (
                    <li key={word.id} className="flex items-center gap-3 border-b border-border py-2.5">
                      <span className="hanzi shrink-0 text-2xl">{word.hanzi}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{word.pinyin}</span>
                        <span className="block truncate text-sm text-muted-foreground">{word.translation}</span>
                      </span>
                      <span className="flex shrink-0 gap-1.5 text-primary">
                        {SKILLS.filter((s) => word.skills[s] !== undefined).map((s) => {
                          const Icon = SKILL_ICONS[s];
                          return (
                            <span key={s} title={t.skills[s]}>
                              <Icon className="h-4 w-4" aria-hidden />
                              <span className="sr-only">{t.skills[s]}</span>
                            </span>
                          );
                        })}
                      </span>
                      <ListenButton text={word.hanzi} />
                    </li>
                  ))}
                </ul>
                {words.length > SHOWN && (
                  <Button variant="ghost" className="self-center" onClick={() => setAll((v) => !v)}>
                    {all ? t.less : t.all(words.length)}
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {query.data.papers.length + query.data.grammar.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>{t.papers}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col">
                {[
                  ...query.data.papers.map((p) => ({ ...p, key: `${p.section}-${p.level}`, name: t.paper[p.section], href: `/${p.section}` })),
                  ...query.data.grammar.map((g) => ({ ...g, key: g.id, name: g.title, href: `/grammar?point=${g.id}` })),
                ].map((item) => (
                  <Link
                    key={item.key}
                    href={item.href}
                    // The page opens on this level.
                    onClick={() => rememberExerciseLevel(item.level)}
                    className="flex items-center justify-between gap-4 border-b border-border py-3 last:border-0 hover:text-primary"
                  >
                    <span className="min-w-0">
                      <span className="font-medium">{item.name}</span> <span className="whitespace-nowrap text-sm text-muted-foreground">HSK {item.level}</span>
                    </span>
                    <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{t.rate(Math.round(item.rate * 100))}</span>
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
