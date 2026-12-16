"use client";

import { Check, X } from "lucide-react";
import { useMemo, useState } from "react";

import { AudioPanel } from "@/components/exercises/audio-panel";
import { toPinyin, ZhText } from "@/components/exercises/zh-text";
import { ListenButton } from "@/components/listen-button";
import { Button } from "@/components/ui/button";
import type { DictationItem } from "@/lib/api/exercises";
import { dictationDiff, type Mark } from "@/lib/dictation";
import { useTr } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Result = { correct: boolean; given: string };

function Marks({ marks, label }: { marks: Mark[]; label: string }) {
  return (
    <p className="hanzi flex flex-wrap text-2xl" aria-label={label}>
      {marks.map((m, i) => (
        <span
          key={i}
          className={cn(
            "rounded px-[1px]",
            m.ok ? "text-emerald-700 dark:text-emerald-300" : "bg-destructive/15 text-destructive underline decoration-2"
          )}
        >
          {m.char}
        </span>
      ))}
    </p>
  );
}

/** Hear a sentence (twice, then as often as wanted), write it, see each character checked. */
export function DictationQuestion({
  item,
  showPinyin,
  result,
  onAnswer,
}: {
  item: DictationItem;
  showPinyin: boolean;
  result?: Result;
  onAnswer: (r: Result) => void;
}) {
  const t = useTr();
  const [value, setValue] = useState("");
  const script = useMemo(() => [{ s: "n" as const, t: item.text }], [item.text]);
  const diff = useMemo(() => (result ? dictationDiff(item.text, result.given) : null), [item.text, result]);

  const submit = () => {
    const given = value.trim();
    if (!given) return;
    onAnswer({ correct: dictationDiff(item.text, given).correct, given });
  };

  return (
    <div className="flex flex-col gap-4">
      <AudioPanel script={script} />
      {item.history === "failed" && !result && (
        <p className="self-center rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">{t("Missed last time", "Ratée la dernière fois")}</p>
      )}
      {showPinyin && !result && (
        <p className="text-center text-lg text-muted-foreground" data-testid="dictation-pinyin">
          {toPinyin(item.text)}
        </p>
      )}
      {!result ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <textarea
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              // Enter also confirms the input method's characters: submit only once it is done.
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            rows={2}
            lang="zh-CN"
            maxLength={80}
            placeholder={t("Write the sentence in characters…", "Écris la phrase en caractères…")}
            className="hanzi w-full rounded-md border border-input bg-background px-3 py-2 text-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t("The sentence you heard", "La phrase entendue")}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
          <Button type="submit" disabled={!value.trim()}>
            {t("Check", "Vérifier")}
          </Button>
        </form>
      ) : (
        diff && (
          <>
            <div
              role="status"
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium",
                result.correct
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "bg-destructive/10 text-destructive"
              )}
            >
              {result.correct ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
              {result.correct
                ? t("Perfect sentence", "Phrase parfaite")
                : t(
                    `${diff.found} of ${diff.total} characters right`,
                    `${diff.found} caractère${diff.found > 1 ? "s" : ""} juste${diff.found > 1 ? "s" : ""} sur ${diff.total}`
                  )}
            </div>
            {!result.correct && (
              <div className="flex flex-col gap-1 rounded-lg border border-border bg-card p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t("What you wrote", "Ce que tu as écrit")}</p>
                <Marks marks={diff.typed} label={t("What you wrote", "Ce que tu as écrit")} />
              </div>
            )}
            <div className="flex items-start justify-between gap-2 rounded-lg border border-border bg-muted/40 p-4">
              <div className="flex flex-col gap-1">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t("The sentence", "La phrase")}</p>
                {!result.correct && <Marks marks={diff.expected} label={t("The sentence, mistakes in red", "La phrase, fautes en rouge")} />}
                <ZhText text={item.text} showPinyin className="text-lg" />
                <p className="text-sm italic">{item.fr}</p>
              </div>
              <ListenButton text={item.text} />
            </div>
          </>
        )
      )}
    </div>
  );
}
