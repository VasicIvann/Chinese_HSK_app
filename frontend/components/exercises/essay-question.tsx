"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Sparkles } from "lucide-react";
import { useRef, useState } from "react";

import { Verdict, type QuestionResult } from "@/components/exercises/questions";
import { CorrectionView } from "@/components/expression/correction-view";
import { Button } from "@/components/ui/button";
import { getStoredToken } from "@/lib/auth/storage";
import { expressionCorrectUrl } from "@/lib/api/endpoints";
import type { EssayItem, ExerciseLevel } from "@/lib/api/exercises";
import { streamSse } from "@/lib/api/sse";
import type { CorrectionPayload } from "@/lib/api/types";
import { useTr } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Score from which an essay counts as a right answer (the exam's pass mark). */
export const ESSAY_PASS = 60;

const HAN = /[一-鿿]/g;
export const countHanzi = (text: string) => (text.match(HAN) ?? []).length;

/**
 * HSK 4-5 writing: a short essay (topic, words to use, or pictures to tell).
 * Claude corrects it like a free-writing text (same quota, saved in the history);
 * it counts as right from 60 / 100.
 */
export function EssayQuestion({
  item,
  level,
  result,
  onAnswer,
}: {
  item: EssayItem;
  level: ExerciseLevel;
  result?: QuestionResult;
  onAnswer: (r: QuestionResult) => void;
}) {
  const t = useTr();
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [tokens, setTokens] = useState(0);
  const [correction, setCorrection] = useState<CorrectionPayload | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const count = countHanzi(text);

  // What Claude is told the task was, in the interface language.
  const subject = [
    item.prompt,
    item.words.length ? `${t("Use all these words:", "Utilise tous ces mots :")} ${item.words.join("、")}` : "",
    item.scenes.length
      ? `${t("The pictures show:", "Les images montrent :")} ${item.scenes.map((s, i) => `(${i + 1}) ${s}`).join(" ")}`
      : "",
    t(`At least ${item.min_chars} characters.`, `Au moins ${item.min_chars} caractères.`),
  ]
    .filter(Boolean)
    .join(" ");

  const submit = () => {
    const token = getStoredToken();
    if (!token) return;
    setStreaming(true);
    setFailed(null);
    setTokens(0);
    const controller = new AbortController();
    abortRef.current = controller;
    const given = text.trim();
    streamSse<{ delta?: string; correction?: CorrectionPayload; message?: string }>(
      expressionCorrectUrl(),
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ level, subject: subject.slice(0, 500), user_text: given }),
      },
      {
        signal: controller.signal,
        onEvent: ({ event, data }) => {
          if (event === "partial" && data.delta) {
            setTokens((n) => n + 1);
          } else if (event === "complete" && data.correction) {
            setCorrection(data.correction);
            setStreaming(false);
            onAnswer({ correct: (data.correction.score ?? 0) >= ESSAY_PASS, given });
          } else if (event === "persisted") {
            queryClient.invalidateQueries({ queryKey: ["expression-attempts"] });
            queryClient.invalidateQueries({ queryKey: ["expression-quota"] });
          } else if (event === "error") {
            setStreaming(false);
            setFailed(data.message ?? t("The correction failed.", "La correction a échoué."));
          }
        },
        onError: (err) => {
          setStreaming(false);
          setFailed(err.message || t("The correction failed.", "La correction a échoué."));
        },
      }
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-5">
        <p className="font-medium">{item.prompt}</p>
        {item.words.length > 0 && (
          <div className="flex flex-wrap gap-2" aria-label={t("Words to use", "Mots à utiliser")}>
            {item.words.map((w) => (
              <span
                key={w}
                className={cn(
                  "hanzi rounded-md border px-2.5 py-1 text-lg",
                  text.includes(w) ? "border-emerald-500/60 bg-emerald-500/10" : "border-input"
                )}
              >
                {w}
              </span>
            ))}
          </div>
        )}
        {item.scenes.length > 0 && (
          <ol className="grid gap-2 sm:grid-cols-2">
            {item.scenes.map((scene, i) => (
              <li key={i} className="rounded-lg border-2 border-dashed border-border p-3 text-sm italic">
                🖼 {item.scenes.length > 1 ? `${i + 1}. ` : ""}
                {scene}
              </li>
            ))}
          </ol>
        )}
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={!!result || streaming}
        rows={7}
        lang="zh-CN"
        maxLength={1500}
        placeholder={t("Your text in Chinese…", "Ton texte en chinois…")}
        className="hanzi w-full rounded-md border border-input bg-background px-3 py-2 text-lg leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-80"
        aria-label={t("Your text", "Ton texte")}
      />
      <p className={cn("-mt-2 text-right text-sm", count >= item.min_chars ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground")}>
        {t(`${count} / ${item.min_chars} characters`, `${count} / ${item.min_chars} caractères`)}
      </p>

      {!result && !failed && (
        <Button type="button" onClick={submit} disabled={count < 10 || streaming}>
          {streaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {streaming ? t("Correcting…", "Correction…") : t("Have Claude correct it", "Faire corriger par Claude")}
        </Button>
      )}
      {!result && failed && (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/40 p-4">
          <p className="text-sm text-destructive">{failed}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <Button type="button" variant="outline" onClick={submit}>
              {t("Try again", "Réessayer")}
            </Button>
            <Button type="button" variant="outline" onClick={() => onAnswer({ correct: false, given: text.trim() })}>
              {t("Skip the correction", "Passer la correction")}
            </Button>
          </div>
        </div>
      )}

      {result && correction && (
        <Verdict correct={result.correct}>
          <span className="ml-1">
            — {correction.score ?? 0} / 100 ({t(`${ESSAY_PASS} needed`, `${ESSAY_PASS} requis`)})
          </span>
        </Verdict>
      )}
      <CorrectionView isStreaming={streaming} tokensReceived={tokens} correction={correction} relearnedCount={0} />
    </div>
  );
}
