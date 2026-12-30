"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

import { useExerciseLevel } from "@/components/exercises/level-picker";
import { AttemptsList } from "@/components/expression/attempts-list";
import { CorrectionView } from "@/components/expression/correction-view";
import { SubjectPicker } from "@/components/expression/subject-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { expressionCorrectUrl, getQuota } from "@/lib/api/endpoints";
import { streamSse } from "@/lib/api/sse";
import type { CorrectionPayload } from "@/lib/api/types";
import { getStoredToken } from "@/lib/auth/storage";
import { messages, useT } from "@/lib/i18n";

const HANZI_REGEX = /[一-鿿]/;

const M = messages({
  en: {
    guidance: {
      l1: "1 to 2 short sentences",
      l2: "2 to 4 sentences",
      l3: "A short paragraph of 4 to 7 sentences",
      l4: "A structured paragraph (80 to 200 characters)",
      l5: "One or two paragraphs (100 to 300 characters)",
      l6: "Several paragraphs (300 to 600 characters)",
    },
    pickTopic: "Choose a topic first.",
    needHanzi: "The text must contain Chinese characters.",
    quotaReached: "Daily limit reached. Try again tomorrow.",
    signedOut: "You are no longer signed in. Please sign in again.",
    claudeError: "Claude error",
    streamCut: (m: string) => `Stream interrupted: ${m}`,
    title: "Free writing",
    intro: "Write in Chinese and get your text corrected. The words you got wrong come back in your reviews.",
    corrections: "Corrections left:",
    generations: "Topic generations left:",
    yourText: "Your text",
    howMuch: (g: string, max: number) => `${g} in Chinese (max ${max} characters).`,
    count: (n: number, max: number) => `${n} / ${max} characters`,
    detected: "✓ Chinese characters detected",
    ime: "Type in pinyin: your device's Chinese keyboard turns it into characters.",
    analysing: "Analysing…",
    ask: "Ask for a correction",
  },
  fr: {
    guidance: {
      l1: "1 à 2 phrases courtes",
      l2: "2 à 4 phrases",
      l3: "Petit paragraphe de 4 à 7 phrases",
      l4: "Un paragraphe structuré (80 à 200 caractères)",
      l5: "Un ou deux paragraphes (100 à 300 caractères)",
      l6: "Plusieurs paragraphes (300 à 600 caractères)",
    },
    pickTopic: "Choisis un sujet d'abord.",
    needHanzi: "Le texte doit contenir des caractères chinois.",
    quotaReached: "Quota quotidien atteint. Réessaie demain.",
    signedOut: "Tu n'es plus connecté. Reconnecte-toi.",
    claudeError: "Erreur Claude",
    streamCut: (m: string) => `Stream interrompu : ${m}`,
    title: "Expression écrite",
    intro: "Écris en chinois et fais corriger ton texte. Les mots mal employés reviennent dans tes révisions.",
    corrections: "Corrections restantes :",
    generations: "Nouveaux sujets restants :",
    yourText: "Ton texte",
    howMuch: (g: string, max: number) => `${g} en chinois (max ${max} caractères).`,
    count: (n: number, max: number) => `${n} / ${max} caractères`,
    detected: "✓ Caractères chinois détectés",
    ime: "Tape en pinyin : le clavier chinois de ton appareil le transforme en caractères.",
    analysing: "Analyse en cours…",
    ask: "Demander la correction",
  },
});

type Phase = "idle" | "streaming" | "complete" | "error";

export default function ExpressionPage() {
  const queryClient = useQueryClient();
  const t = useT(M);
  const [level, setLevel] = useExerciseLevel("expression", 2);
  const [subject, setSubject] = useState<{ subject: string; keywords: string[] } | null>(null);
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [tokensReceived, setTokensReceived] = useState(0);
  const [correction, setCorrection] = useState<CorrectionPayload | null>(null);
  const [relearned, setRelearned] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  const quotaQuery = useQuery({
    queryKey: ["expression-quota"],
    queryFn: getQuota,
  });

  const remainingCorrections = quotaQuery.data?.correction.remaining ?? 15;

  const submit = useCallback(() => {
    if (!subject) {
      toast.error(t.pickTopic);
      return;
    }
    if (!HANZI_REGEX.test(text)) {
      toast.error(t.needHanzi);
      return;
    }
    if (remainingCorrections <= 0) {
      toast.error(t.quotaReached);
      return;
    }

    const token = getStoredToken();
    if (!token) {
      toast.error(t.signedOut);
      return;
    }

    setPhase("streaming");
    setTokensReceived(0);
    setCorrection(null);
    setRelearned(0);
    const controller = new AbortController();
    abortRef.current = controller;

    streamSse<{ delta?: string; correction?: CorrectionPayload; usage?: { input_tokens: number; output_tokens: number }; attempt_id?: number; relearned_count?: number; message?: string }>(
      expressionCorrectUrl(),
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          level,
          subject: subject.subject,
          user_text: text,
        }),
      },
      {
        signal: controller.signal,
        onEvent: ({ event, data }) => {
          if (event === "partial" && data.delta) {
            setTokensReceived((n) => n + 1);
          } else if (event === "complete" && data.correction) {
            setCorrection(data.correction);
          } else if (event === "persisted") {
            setRelearned(data.relearned_count ?? 0);
            setPhase("complete");
            queryClient.invalidateQueries({ queryKey: ["expression-attempts"] });
            queryClient.invalidateQueries({ queryKey: ["expression-quota"] });
            queryClient.invalidateQueries({ queryKey: ["account-overview"] });
            queryClient.invalidateQueries({ queryKey: ["srs-stats"] });
          } else if (event === "error") {
            toast.error(data.message ?? t.claudeError);
            setPhase("error");
          }
        },
        onError: (err) => {
          toast.error(t.streamCut(err.message));
          setPhase("error");
        },
      }
    );
  }, [subject, text, remainingCorrections, level, queryClient, t]);

  const charCount = text.length;
  const maxChars = ({ 1: 200, 2: 400, 3: 700, 4: 900, 5: 1200, 6: 2000 } as const)[level];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t.title}</h1>
        <p className="mt-1 text-muted-foreground">{t.intro}</p>
      </div>

      <div className="flex flex-wrap gap-3 text-sm">
        <div className="rounded-lg border border-border bg-card px-3 py-2">
          {t.corrections}{" "}
          <strong>
            {remainingCorrections}/{quotaQuery.data?.correction.limit ?? 15}
          </strong>
        </div>
        <div className="rounded-lg border border-border bg-card px-3 py-2">
          {t.generations}{" "}
          <strong>
            {quotaQuery.data?.subject_generation.remaining ?? 15}/{quotaQuery.data?.subject_generation.limit ?? 15}
          </strong>
        </div>
      </div>

      <SubjectPicker
        level={level}
        onLevelChange={setLevel}
        selectedSubject={subject}
        onSelectSubject={setSubject}
      />

      <Card>
        <CardHeader>
          <CardTitle>{t.yourText}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Label htmlFor="expression-text" className="text-sm text-muted-foreground">
            {t.howMuch(t.guidance[`l${level}`], maxChars)}
          </Label>
          <textarea
            id="expression-text"
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, maxChars))}
            disabled={phase === "streaming"}
            placeholder="例如 : 我今天很高兴…"
            lang="zh"
            inputMode="text"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className="hanzi flex min-h-32 w-full rounded-md border border-input bg-background px-3 py-2 text-lg shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          />
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              {t.count(charCount, maxChars)}
            </span>
            {HANZI_REGEX.test(text) ? (
              <span className="text-emerald-600 dark:text-emerald-400">{t.detected}</span>
            ) : (
              <span>{t.ime}</span>
            )}
          </div>
          <Button
            type="button"
            size="xl"
            className="w-full"
            disabled={phase === "streaming" || !subject || !HANZI_REGEX.test(text)}
            onClick={submit}
          >
            <Send className="h-4 w-4" />
            {phase === "streaming" ? t.analysing : t.ask}
          </Button>
        </CardContent>
      </Card>

      <CorrectionView
        isStreaming={phase === "streaming"}
        tokensReceived={tokensReceived}
        correction={correction}
        relearnedCount={relearned}
      />

      <AttemptsList limit={5} />
    </div>
  );
}
