"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowLeft, Flag } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { QuizQuestion } from "@/components/quiz/quiz-question";
import { WheelCard } from "@/components/game/wheel-card";
import { QuizSetup, type QuizStartParams } from "@/components/quiz/quiz-setup";
import { useXpBaseline } from "@/components/progress/session-xp";
import { QuizSummary } from "@/components/quiz/quiz-summary";
import { Button } from "@/components/ui/button";
import { SaveWordButton } from "@/components/vocab/save-word-button";
import { ApiError } from "@/lib/api/client";
import { getDueEntries, postRate } from "@/lib/api/endpoints";
import { EXAM_KEY } from "@/lib/api/exam";
import { getSavedWordEntries } from "@/lib/api/saved-words";
import { startWheelQuiz, WHEEL_KEY } from "@/lib/api/wheel";
import type { DueEntry, MasterySnapshotResponse, RatingEnum } from "@/lib/api/types";
import { useQuizSession } from "@/lib/hooks/use-quiz-session";
import { quizLabel } from "@/lib/hsk-version";
import { messages, useT } from "@/lib/i18n";
import { useQuietNotices } from "@/lib/quiet";

type Phase = "setup" | "loading" | "running" | "summary";

type SessionConfig = QuizStartParams;

type RateVars = {
  entryId: number;
  rating: RatingEnum;
  mode?: SessionConfig["mode"];
  elapsedMs?: number;
  replacesLast?: boolean;
};

const M = messages({
  en: {
    ratings: { again: "Wrong", hard: "Hard", good: "Right", easy: "I know it" },
    network: "Network error",
    notSaved: (d: string) => `Rating not saved: ${d}`,
    retryLater: "It will be saved again automatically on your next action.",
    noNew: "No new words in these levels: you have already seen them all.",
    noSeen: "No words seen yet in these levels: start with new words.",
    noCards: "No cards to study for these levels.",
    loadFailed: (d: string) => `Could not load the session: ${d}`,
    back: "Back to the previous word",
    backTitle: "Back to the previous word to change your rating",
    newTag: " · New",
    reviewTag: " · Review",
    question: "Question",
    rateFirst: "Rate this word first",
    stopHere: "Stop here: the words already rated are saved",
    finish: "Finish",
    quit: "Quit",
    youHad: (r: string) => `You had chosen “${r}”. Pick the right rating.`,
    savedWords: "Saved words",
    wheelQuiz: "Quiz of the wheel",
    noSaved: "No saved words to review yet.",
  },
  fr: {
    ratings: { again: "Faux", hard: "Difficile", good: "Juste", easy: "Je connais" },
    network: "Erreur réseau",
    notSaved: (d: string) => `Rating non sauvegardé : ${d}`,
    retryLater: "L'enregistrement réessaiera automatiquement à la prochaine action.",
    noNew: "Aucun nouveau mot dans ces niveaux : tu les as tous déjà vus.",
    noSeen: "Aucun mot déjà vu dans ces niveaux : commence par de nouveaux mots.",
    noCards: "Aucune carte à étudier pour ces niveaux.",
    loadFailed: (d: string) => `Impossible de charger la session : ${d}`,
    back: "Revenir au mot précédent",
    backTitle: "Revenir au mot précédent pour changer ta note",
    newTag: " · Nouveaux",
    reviewTag: " · Révision",
    question: "Question",
    rateFirst: "Choisis d'abord la note de ce mot",
    stopHere: "Arrêter ici : les mots déjà notés sont enregistrés",
    finish: "Terminer",
    quit: "Quitter",
    youHad: (r: string) => `Tu avais mis « ${r} ». Choisis la bonne note.`,
    savedWords: "Mots sauvegardés",
    wheelQuiz: "Quiz de la roue",
    noSaved: "Aucun mot sauvegardé à réviser pour l'instant.",
  },
});

export default function ComprehensionPage() {
  // Arriving from the account page (?saved=1) starts loading right away.
  const [phase, setPhase] = useState<Phase>(() =>
    typeof window !== "undefined" && /[?&](saved=1|quiz=)/.test(window.location.search)
      ? "loading"
      : "setup"
  );
  // XP when the session started: the summary shows what it earned.
  const xpBaseline = useXpBaseline(phase === "running" || phase === "summary");
  useQuietNotices(phase === "running");
  const [config, setConfig] = useState<SessionConfig | null>(null);
  const [questions, setQuestions] = useState<DueEntry[]>([]);
  // Words chosen for the session: the saved ones (Account → "Review these words"), or the quiz that opens the wheel.
  const [special, setSpecial] = useState<"saved" | "wheel" | null>(null);
  const queryClient = useQueryClient();
  const t = useT(M);

  const session = useQuizSession(questions);

  // Ratings are sent one after the other: a correction must reach the server after
  // the rating it replaces.
  const rateQueue = useRef<Promise<unknown>>(Promise.resolve());
  // Ratings sent but not yet confirmed by the server.
  const [pending, setPending] = useState(0);
  const rateMutation = useMutation({
    onMutate: () => setPending((n) => n + 1),
    onSettled: () => setPending((n) => Math.max(0, n - 1)),
    mutationFn: ({ entryId, rating, mode, elapsedMs, replacesLast }: RateVars) => {
      const next = rateQueue.current
        .catch(() => undefined)
        .then(() =>
          postRate({
            entry_id: entryId,
            rating,
            mode,
            elapsed_ms: elapsedMs,
            ...(replacesLast ? { replaces_last: true } : {}),
          })
        );
      rateQueue.current = next;
      return next;
    },
    onSuccess: (snapshot: MasterySnapshotResponse) => {
      session.attachSnapshot(snapshot.entry_id, {
        nextReviewAt: snapshot.next_review_at,
        stabilityDays: snapshot.stability_days,
      });
      // Invalidate cached stats so the next setup screen shows fresh counts.
      queryClient.invalidateQueries({ queryKey: ["srs-stats"] });
      queryClient.invalidateQueries({ queryKey: ["mastery"] });
      queryClient.invalidateQueries({ queryKey: ["account-overview"] });
      queryClient.invalidateQueries({ queryKey: EXAM_KEY });
      queryClient.invalidateQueries({ queryKey: WHEEL_KEY });
    },
    onError: (error: unknown) => {
      const detail = error instanceof ApiError ? error.detail : t.network;
      toast.error(t.notSaved(detail), { description: t.retryLater });
    },
    retry: 2,
  });

  const handleStart = useCallback(
    async (cfg: SessionConfig) => {
      setPhase("loading");
      try {
        const entries = await getDueEntries(cfg.quizzes, cfg.count, {
          onlyNew: cfg.words === "new",
          onlySeen: cfg.words === "seen",
        });
        if (entries.length === 0) {
          toast.info(
            cfg.words === "new"
              ? t.noNew
              : cfg.words === "seen"
                ? t.noSeen
                : t.noCards
          );
          setPhase("setup");
          return;
        }
        setConfig(cfg);
        setSpecial(null);
        setQuestions(entries);
        session.reset(entries);
        setPhase("running");
      } catch (error) {
        const detail = error instanceof ApiError ? error.detail : t.network;
        toast.error(t.loadFailed(detail));
        setPhase("setup");
      }
    },
    [session, t]
  );

  // The quiz of the day, chosen by the server: twenty words to review, or those left of it.
  const handleWheelQuiz = useCallback(async () => {
    setPhase("loading");
    try {
      // The last answers first: a word already rated must not come back.
      await rateQueue.current.catch(() => undefined);
      const entries = await startWheelQuiz();
      if (entries.length === 0) {
        void queryClient.invalidateQueries({ queryKey: WHEEL_KEY });
        setPhase("setup");
        return;
      }
      setConfig({ quizzes: [], count: entries.length, mode: "auto-assess", words: "seen" });
      setQuestions(entries);
      session.reset(entries);
      setSpecial("wheel");
      setPhase("running");
    } catch (error) {
      toast.error(t.loadFailed(error instanceof ApiError ? error.detail : t.network));
      setPhase("setup");
    }
  }, [session, t, queryClient]);

  // Arriving from the account page (?saved=1): review the saved words only.
  const savedStarted = useRef(false);
  useEffect(() => {
    if (savedStarted.current) return;
    if (new URLSearchParams(window.location.search).get("saved") !== "1") return;
    savedStarted.current = true;
    getSavedWordEntries()
      .then((entries) => {
        if (entries.length === 0) {
          toast.info(t.noSaved);
          setPhase("setup");
          return;
        }
        setConfig({ quizzes: [], count: entries.length, mode: "auto-assess", words: "seen" });
        setQuestions(entries);
        session.reset(entries);
        setSpecial("saved");
        setPhase("running");
      })
      .catch((error) => {
        const detail = error instanceof ApiError ? error.detail : t.network;
        toast.error(t.loadFailed(detail));
        setPhase("setup");
      });
    // Once on arrival; t/session are only read for this first load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Arriving from the welcome steps (?quiz=HSK1&count=10): that session starts right away.
  const linkStarted = useRef(false);
  useEffect(() => {
    if (linkStarted.current) return;
    const params = new URLSearchParams(window.location.search);
    const quiz = params.get("quiz");
    if (!quiz) return;
    linkStarted.current = true;
    // Reloading the page later must not start another session.
    window.history.replaceState(null, "", window.location.pathname);
    const count = Math.min(50, Math.max(1, Number(params.get("count")) || 10));
    void Promise.resolve().then(() => handleStart({ quizzes: [quiz], count, mode: "auto-assess", words: "all" }));
    // Once on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When the current card appeared, to record the time spent on it.
  const shownAt = useRef<number>(0);
  const currentEntryId = session.currentEntry?.id;
  useEffect(() => {
    shownAt.current = Date.now();
  }, [currentEntryId]);

  // The card that is leaving (during its exit animation) keeps its old buttons: a second
  // quick click there must not rate the same word again. Updated in a layout effect, i.e.
  // in the same commit as the new card: with a passive effect, a click landing right after
  // the card appeared (fast hands, or a busy machine) was silently ignored.
  const currentRef = useRef<DueEntry | undefined>(undefined);
  useLayoutEffect(() => {
    currentRef.current = session.currentEntry;
  });

  const handleRate = useCallback(
    (entryId: number, rating: RatingEnum, meta?: { userInput?: string; inputCorrect?: boolean }) => {
      const entry = session.currentEntry;
      if (!entry || currentRef.current?.id !== entryId) return;
      const replacesLast = session.state.correcting?.entryId === entry.id;
      session.recordRating(rating, meta);
      rateMutation.mutate({
        entryId: entry.id,
        rating,
        mode: config?.mode,
        elapsedMs: shownAt.current ? Math.max(0, Date.now() - shownAt.current) : undefined,
        replacesLast,
      });
      // Once the last question is answered, switch to summary.
      if (session.state.currentIndex + 1 >= session.state.questions.length) {
        setPhase("summary");
      }
    },
    [session, rateMutation, config]
  );

  // Warn before closing the page while answers are still being sent.
  useEffect(() => {
    if (pending === 0) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pending]);

  // Stop before the last card: every answer given so far is already sent, show the summary.
  const handleFinish = useCallback(() => setPhase("summary"), []);

  const handleRestart = useCallback(() => {
    setPhase("setup");
    setConfig(null);
    setQuestions([]);
    setSpecial(null);
  }, []);

  if (phase === "setup" || phase === "loading") {
    return <QuizSetup onStart={handleStart} onWheelQuiz={handleWheelQuiz} isLoading={phase === "loading"} />;
  }

  if (phase === "summary") {
    return (
      <QuizSummary
        history={session.state.history}
        onRestart={handleRestart}
        plannedCount={session.state.questions.length}
        saving={pending > 0}
        xpBaseline={xpBaseline}
        reward={special === "wheel" ? <WheelCard onQuiz={handleWheelQuiz} disabled={pending > 0} /> : undefined}
        onBack={
          session.canGoBack
            ? () => {
                session.goBack();
                setPhase("running");
              }
            : undefined
        }
      />
    );
  }

  // phase === "running"
  const currentEntry = session.currentEntry;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={session.goBack}
          disabled={!session.canGoBack}
          aria-label={t.back}
          title={t.backTitle}
          className="h-8 w-8 shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <p className="flex-1 text-sm text-muted-foreground">
          {special === "saved" ? t.savedWords : special === "wheel" ? t.wheelQuiz : config?.quizzes.map(quizLabel).join(" + ")}
          {!special && config?.words === "new" ? t.newTag : !special && config?.words === "seen" ? t.reviewTag : ""} · {t.question} {Math.min(session.state.currentIndex + 1, session.state.questions.length)} /{" "}
          {session.state.questions.length}
        </p>
        {currentEntry && <SaveWordButton entry={currentEntry} />}
        {session.state.history.length > 0 || session.state.correcting ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleFinish}
            disabled={session.state.correcting !== null}
            title={
              session.state.correcting
                ? t.rateFirst
                : t.stopHere
            }
          >
            <Flag className="mr-1 h-4 w-4" />
            {t.finish}
          </Button>
        ) : (
          <Button variant="ghost" size="sm" onClick={handleRestart}>
            {t.quit}
          </Button>
        )}
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <motion.div
          className="h-full bg-primary"
          initial={false}
          animate={{ width: `${session.progress * 100}%` }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        />
      </div>

      {session.state.correcting && (
        <p className="rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-center text-sm" role="status">
          {t.youHad(t.ratings[session.state.correcting.previous])}
        </p>
      )}

      {currentEntry && config && (
        <QuizQuestion
          entry={currentEntry}
          mode={config.mode}
          onRate={(rating, meta) => handleRate(currentEntry.id, rating, meta)}
        />
      )}
    </div>
  );
}
