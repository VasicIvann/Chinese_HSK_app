"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, Ear, Mic, Play, RotateCcw, Snail, Square, Volume2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { SessionStamp, ShareSession } from "@/components/progress/session-end";
import { SessionXp, useXpBaseline } from "@/components/progress/session-xp";
import { MelodyChart } from "@/components/speaking/melody-chart";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { messages, useLanguage, useT } from "@/lib/i18n";
import { adviceFor } from "@/lib/pronunciation/advice";
import { trackPitch } from "@/lib/pronunciation/pitch";
import { readProfile, saveProfile } from "@/lib/pronunciation/profile";
import { canListenTwice, checkWord, listenForWord, type WordCheck } from "@/lib/pronunciation/recognition";
import { playSamples, startTake, type MicError, type Take } from "@/lib/pronunciation/recorder";
import {
  scoreWord,
  spokenTones,
  TONE_SHAPES,
  updateProfile,
  type AnalysisProblem,
  type SpokenTone,
  type WordScore,
} from "@/lib/pronunciation/score";
import { loadVoices, nativeContours } from "@/lib/pronunciation/voices";
import { useQuietNotices } from "@/lib/quiet";
import { useChineseSpeech } from "@/lib/speech";
import { markTone, stripTone, toneLabel, type ToneWord } from "@/lib/tones";
import { cn } from "@/lib/utils";

export type SpeakingMode = "repeat" | "read";

const M = messages({
  en: {
    quit: "Quit",
    repeatHow: "Listen, then say it the same way.",
    readHow: "Say this word aloud. The pinyin shows afterwards.",
    listen: "Listen",
    slowly: "Slowly",
    speak: "Speak",
    again: "Say it again",
    starting: "One second…",
    listening: "I'm listening…",
    stop: "I'm done",
    mine: "Hear myself",
    next: "Next word",
    finish: "See my score",
    skip: "Skip this word",
    score: (n: number) => `${n} out of 100`,
    best: (n: number) => `Best try: ${n}`,
    chart: "Melody of the word: the model and your voice",
    great: "Perfect tones!",
    good: "Well said!",
    almost: "Almost.",
    retry: "Not there yet.",
    sandhi: (said: string) => `In speech this word is said ${said}.`,
    heardRight: "Word understood",
    heardWrong: (text: string, py: string) => `Understood: ${text} (${py})`,
    heardNothing: "The word was not understood. That happens with short words.",
    recognitionOff: "Word recognition is not available here (browser or network). Tones are still checked.",
    checkWord: "Check the word too",
    checking: "Say the word once more…",
    keyboard: "Keyboard: Space to speak, L to listen, Enter for the next word",
    errors: {
      unsupported: "This browser cannot use the microphone. Try a recent Chrome, Safari, Edge or Firefox.",
      denied: "The microphone is blocked for this site. Allow it in the address bar (or in your phone's settings), then try again.",
      missing: "No microphone found. Plug one in, then try again.",
      busy: "The microphone is not answering. Close the other apps that use it, then try again.",
    } as Record<MicError, string>,
    problems: {
      silent: "I heard nothing. Speak closer to the microphone.",
      short: "Too short. Say the whole word, without rushing.",
      unclear: "One syllable was not clear enough. Say each one a little longer.",
    } as Record<AnalysisProblem, string>,
    doneTitle: "Your score",
    right: (n: number, total: number) => `Words well said: ${n} of ${total}`,
    restart: "New set",
    back: "Back",
    skipped: "skipped",
    close: "Close",
    keyboardSolo: "Keyboard: Space to speak, L to listen",
  },
  fr: {
    quit: "Quitter",
    repeatHow: "Écoute, puis dis-le de la même façon.",
    readHow: "Dis ce mot à voix haute. Le pinyin s'affiche ensuite.",
    listen: "Écouter",
    slowly: "Lentement",
    speak: "Parler",
    again: "Le redire",
    starting: "Une seconde…",
    listening: "Je t'écoute…",
    stop: "J'ai fini",
    mine: "M'écouter",
    next: "Mot suivant",
    finish: "Voir mon score",
    skip: "Passer ce mot",
    score: (n: number) => `${n} sur 100`,
    best: (n: number) => `Meilleur essai : ${n}`,
    chart: "Mélodie du mot : le modèle et ta voix",
    great: "Tons parfaits !",
    good: "Bien dit !",
    almost: "Presque.",
    retry: "Pas encore.",
    sandhi: (said: string) => `À l'oral, ce mot se dit ${said}.`,
    heardRight: "Mot compris",
    heardWrong: (text: string, py: string) => `Compris : ${text} (${py})`,
    heardNothing: "Le mot n'a pas été compris. Ça arrive avec les mots courts.",
    recognitionOff: "La reconnaissance du mot n'est pas disponible ici (navigateur ou réseau). Les tons restent vérifiés.",
    checkWord: "Vérifier aussi le mot",
    checking: "Redis le mot une fois…",
    keyboard: "Clavier : Espace pour parler, L pour écouter, Entrée pour le mot suivant",
    errors: {
      unsupported: "Ce navigateur ne peut pas utiliser le micro. Essaie un Chrome, Safari, Edge ou Firefox récent.",
      denied: "Le micro est bloqué pour ce site. Autorise-le dans la barre d'adresse (ou les réglages du téléphone), puis réessaie.",
      missing: "Aucun micro trouvé. Branche-en un, puis réessaie.",
      busy: "Le micro ne répond pas. Ferme les autres applis qui l'utilisent, puis réessaie.",
    } as Record<MicError, string>,
    problems: {
      silent: "Je n'ai rien entendu. Parle plus près du micro.",
      short: "Trop court. Dis le mot en entier, sans te presser.",
      unclear: "Une syllabe n'était pas assez nette. Dis chacune un peu plus longuement.",
    } as Record<AnalysisProblem, string>,
    doneTitle: "Ton score",
    right: (n: number, total: number) => `Mots bien dits : ${n} sur ${total}`,
    restart: "Nouvelle série",
    back: "Retour",
    skipped: "passé",
    close: "Fermer",
    keyboardSolo: "Clavier : Espace pour parler, L pour écouter",
  },
});

/** A word counts as well said from this score, with no syllable on the wrong tone. */
export const PASS = 70;
const passed = (score: WordScore) => score.score >= PASS && score.syllables.every((s) => s.verdict !== "wrong");

type Result = { word: ToneWord; score: number | null; ok: boolean };

type Props = {
  mode: SpeakingMode;
  words: ToneWord[];
  title: string;
  /** Also ask the browser which word it understood. */
  recognise: boolean;
  onExit: () => void;
  onRestart: () => void;
  onFinish: (answers: { id: string; correct: boolean }[]) => void;
};

export function SpeakingSession({ mode, words, title, recognise, onExit, onRestart, onFinish }: Props) {
  const t = useT(M);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const xpBaseline = useXpBaseline(true);
  const reported = useRef(false);
  const done = index >= words.length;
  useQuietNotices(!done);

  useEffect(() => {
    // Skipped words don't count; a set where everything was skipped is not saved.
    const spoken = results.filter((r) => r.score !== null);
    if (!done || reported.current || spoken.length === 0) return;
    reported.current = true;
    onFinish(spoken.map((r) => ({ id: String(r.word.id), correct: r.ok })));
  }, [done, results, onFinish]);

  const next = (result: Omit<Result, "word">) => {
    setResults((r) => [...r, { word: words[index], ...result }]);
    setIndex((i) => i + 1);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">
          {title}
          {!done && (
            <span className="text-muted-foreground">
              {" "}
              · {index + 1} / {words.length}
            </span>
          )}
        </p>
        <Button variant="ghost" size="sm" onClick={onExit}>
          {t.quit}
        </Button>
      </div>
      {!done && (
        <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full bg-primary transition-all" style={{ width: `${(index / words.length) * 100}%` }} />
        </div>
      )}
      {done ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
            <SessionStamp
              right={results.filter((r) => r.ok).length}
              total={results.some((r) => r.score !== null) ? results.length : 0}
              words={results.filter((r) => r.ok).map((r) => r.word.hanzi)}
            />
            <h2 className="text-sm text-muted-foreground">{t.doneTitle}</h2>
            <p className="text-balance text-2xl font-semibold sm:text-3xl">{t.right(results.filter((r) => r.ok).length, results.length)}</p>
            {results.some((r) => r.score !== null) && <SessionXp baseline={xpBaseline} />}
            <ul className="flex w-full max-w-md flex-col gap-1.5 text-left text-sm">
              {results.map((r) => (
                <li key={r.word.id} className="flex items-center gap-2">
                  {r.ok ? (
                    <Check className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
                  ) : (
                    <X className="h-4 w-4 shrink-0 text-destructive" aria-hidden />
                  )}
                  <span className="min-w-0 flex-1 truncate">
                    <span className="hanzi font-medium">{r.word.hanzi}</span>{" "}
                    {r.word.syllables.map((s) => s.pinyin).join(" ")}
                    <span className="text-muted-foreground"> · {r.word.translation}</span>
                  </span>
                  <span className="tabular-nums text-muted-foreground">{r.score ?? t.skipped}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={onRestart}>
                <RotateCcw className="h-4 w-4" />
                {t.restart}
              </Button>
              <Button variant="outline" onClick={onExit}>
                {t.back}
              </Button>
              <ShareSession kind="speaking" right={results.filter((r) => r.ok).length} total={results.length} />
            </div>
          </CardContent>
        </Card>
      ) : (
        <SpeakCard
          key={index}
          mode={mode}
          word={words[index]}
          recognise={recognise}
          last={index + 1 === words.length}
          onNext={next}
        />
      )}
    </div>
  );
}

type Phase = "idle" | "starting" | "recording" | "checking";

/** The card alone, for one word, inside another page (the vocabulary quiz). */
export type SoloSpeaking = {
  /** The quiz has not given the answer yet: left out until the word is said (pinyin), or until the solution (meaning). */
  hidePinyin: boolean;
  hideMeaning: boolean;
  /** Each time the word is said and graded: whether one of the tries was good. */
  onTry: (wellSaid: boolean) => void;
};

export function SpeakCard({
  mode,
  word,
  recognise,
  last,
  onNext,
  solo,
  footer,
}: {
  mode: SpeakingMode;
  word: ToneWord;
  recognise: boolean;
  last: boolean;
  /** Next word; on its own, closes the card. */
  onNext: (result: Omit<Result, "word">) => void;
  solo?: SoloSpeaking;
  /** Foot of the card, under the exercise. */
  footer?: ReactNode;
}) {
  const t = useT(M);
  const { language } = useLanguage();
  const { speak, stop, speakingKey } = useChineseSpeech();
  const voices = useQuery({ queryKey: ["native-voices"], queryFn: loadVoices, staleTime: Infinity, retry: 1 });
  const expected = useMemo(() => spokenTones(word.syllables), [word]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [level, setLevel] = useState(0);
  const [live, setLive] = useState<number[] | null>(null);
  const [score, setScore] = useState<WordScore | null>(null);
  const [center, setCenter] = useState<number | null>(null);
  const [best, setBest] = useState<{ score: number; ok: boolean } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [check, setCheck] = useState<WordCheck | "nothing" | "unavailable" | null>(null);
  const [recording, setRecording] = useState<Float32Array | null>(null);
  const verdict = useRef<HTMLDivElement>(null);
  const take = useRef<Take | null>(null);
  const alive = useRef(true);
  const stopReplay = useRef<(() => void) | null>(null);
  // The model can be heard. A voice reads some characters alone in another way (长 zhǎng, read cháng):
  // these have no model to listen to.
  const revealed = mode === "repeat" || score !== null;
  const audible = revealed && word.audioSafe;
  const pinyinShown = revealed && !(solo?.hidePinyin && score === null);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      take.current?.cancel();
      stopReplay.current?.();
    };
  }, []);

  const model = useMemo(() => {
    const native = word.audioSafe ? nativeContours(voices.data, word.hanzi) : null;
    if (native) return native;
    return expected.map((tone) => (tone === 5 ? null : TONE_SHAPES[tone as SpokenTone]));
  }, [voices.data, word, expected]);

  const play = useCallback(
    (rate: number) => {
      stopReplay.current?.();
      const error = speak(word.hanzi, { key: `say-${rate}`, rate });
      if (error) toast.error(error);
    },
    [speak, word]
  );

  // "Repeat": the model is heard once when the word appears.
  useEffect(() => {
    if (mode !== "repeat") return;
    const id = window.setTimeout(() => play(0.85), 250);
    return () => window.clearTimeout(id);
  }, [mode, play]);

  const recogniseWith = useCallback(
    async (listener: ReturnType<typeof listenForWord>) => {
      const heard = await listener.result;
      if (!alive.current) return;
      setCheck(heard.status === "heard" ? (checkWord(word.syllables, heard.texts) ?? "nothing") : heard.status);
    },
    [word]
  );

  const start = useCallback(async () => {
    if (phase !== "idle") return;
    stop();
    stopReplay.current?.();
    setProblem(null);
    setCheck(null);
    setLive(null);
    setPhase("starting");
    const profile = readProfile();
    const middle = profile?.median;
    try {
      const current = await startTake({
        maxMs: 2500 + word.syllables.length * 900,
        onProgress: (loudness, samples) => {
          if (!alive.current) return;
          setLevel(loudness);
          const { semitones } = trackPitch(samples());
          const known = Array.from(semitones).filter((v) => !Number.isNaN(v));
          if (known.length < 3) return;
          const mid = middle ?? known.sort((a, b) => a - b)[known.length >> 1];
          setLive(Array.from(semitones, (v) => v - mid));
        },
      });
      if (!alive.current) return current.cancel();
      take.current = current;
      setPhase("recording");
      const listener = recognise && canListenTwice() ? listenForWord() : null;
      if (listener) void recogniseWith(listener);
      const samples = await current.done;
      listener?.stop();
      take.current = null;
      if (!alive.current || !samples) return;
      setPhase("idle");
      setLevel(0);
      setLive(null);
      const result = scoreWord(samples, expected, profile);
      setRecording(samples);
      if ("problem" in result) {
        setProblem(t.problems[result.problem]);
        return;
      }
      // Wrong tones say little about where the voice sits: they don't move a known profile.
      const updated = profile && result.score < 50 ? profile : updateProfile(profile, result, expected);
      saveProfile(updated);
      setCenter(updated.median);
      setScore(result);
      const ok = passed(result);
      solo?.onTry(ok);
      setBest((b) => (b && b.score >= result.score ? { score: b.score, ok: b.ok || ok } : { score: result.score, ok: ok || Boolean(b?.ok) }));
    } catch (error) {
      if (!alive.current) return;
      setPhase("idle");
      setProblem(typeof error === "string" && error in t.errors ? t.errors[error as MicError] : t.errors.busy);
    }
  }, [phase, stop, word, expected, recognise, recogniseWith, t, solo]);

  const checkApart = async () => {
    setPhase("checking");
    setCheck(null);
    await recogniseWith(listenForWord());
    if (alive.current) setPhase("idle");
  };

  const advance = useCallback(() => {
    onNext(best ?? { score: null, ok: false });
  }, [best, onNext]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      // On a page with other fields and buttons, these keep their own keys.
      if (solo && e.target instanceof HTMLElement && e.target.closest("input, textarea, select, button, a, [role=dialog]")) return;
      if (e.key === " ") {
        e.preventDefault();
        if (phase === "recording") take.current?.stop();
        else void start();
      } else if (e.key.toLowerCase() === "l" && audible && phase === "idle") play(0.85);
      else if (e.key === "Enter" && !solo && best && phase === "idle" && !(e.target instanceof HTMLButtonElement)) advance();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, start, play, advance, best, audible, solo]);

  const replay = () => {
    if (!recording) return;
    stop();
    stopReplay.current?.();
    stopReplay.current = playSamples(recording);
  };

  // On a phone the verdict appears below the chart: brought above the bar of buttons.
  useEffect(() => {
    if (score) verdict.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [score]);

  const press = () => (phase === "recording" ? take.current?.stop() : void start());
  const micLabel = phase === "recording" ? t.stop : phase === "starting" ? t.starting : best ? t.again : t.speak;
  const status = phase === "recording" ? t.listening : phase === "starting" ? t.starting : phase === "checking" ? t.checking : t.speak;
  const ok = score ? passed(score) : false;
  const headline = score && (ok ? (score.score >= 92 ? t.great : t.good) : score.score >= 50 ? t.almost : t.retry);
  const said = word.syllables.map((s, i) => (expected[i] === s.tone ? s.pinyin : markTone(stripTone(s.pinyin), expected[i])));
  const changed = expected.some((tone, i) => tone !== word.syllables[i].tone);

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-5 pt-6">
        <p className="text-sm text-muted-foreground">{mode === "repeat" ? t.repeatHow : t.readHow}</p>

        <div className="flex flex-wrap justify-center gap-2" data-testid="speak-word">
          {word.syllables.map((s, i) => {
            const verdict = score?.syllables[i].verdict;
            return (
              <div
                key={i}
                className={cn(
                  "flex min-w-20 flex-col items-center gap-1 rounded-2xl border-2 px-3 py-3 transition-colors",
                  !verdict && "border-transparent",
                  verdict === "good" && "border-emerald-500 bg-emerald-500/10",
                  verdict === "close" && "border-amber-500 bg-amber-500/10",
                  verdict === "wrong" && "border-destructive bg-destructive/10"
                )}
              >
                <span className="hanzi text-6xl leading-none sm:text-7xl">{s.hanzi}</span>
                <span className="h-7 text-xl font-medium">{pinyinShown ? s.pinyin : ""}</span>
              </div>
            );
          })}
        </div>
        {!solo?.hideMeaning && <p className="-mt-2 text-center text-muted-foreground">{word.translation}</p>}

        {revealed && (
          <div className="flex flex-wrap justify-center gap-2">
            {audible && (
              <>
                <Button variant="outline" onClick={() => play(0.85)} disabled={phase !== "idle"}>
                  <Volume2 className={cn("h-4 w-4", speakingKey === "say-0.85" && "animate-pulse text-primary")} />
                  {t.listen}
                </Button>
                <Button variant="outline" onClick={() => play(0.55)} disabled={phase !== "idle"}>
                  <Snail className={cn("h-4 w-4", speakingKey === "say-0.55" && "animate-pulse text-primary")} />
                  {t.slowly}
                </Button>
              </>
            )}
            {recording && (
              <Button variant="outline" onClick={replay} disabled={phase !== "idle"}>
                <Play className="h-4 w-4" />
                {t.mine}
              </Button>
            )}
          </div>
        )}

        {(revealed || live) && (
          <MelodyChart
            label={t.chart}
            model={revealed ? model : model.map(() => null)}
            mine={
              score && center !== null && !live
                ? score.syllables.map((s) => ({ contour: s.trace.contour.map((v) => v - center), verdict: s.verdict }))
                : null
            }
            live={live}
          />
        )}

        {score && phase === "idle" && (
          <div ref={verdict} role="status" className="flex w-full max-w-xl scroll-mb-28 flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-xl font-semibold">{headline}</p>
              <p className="text-right">
                <span className={cn("text-3xl font-bold tabular-nums", ok ? "text-emerald-600 dark:text-emerald-400" : "text-foreground")}>
                  {score.score}
                </span>
                <span className="text-sm text-muted-foreground"> / 100</span>
              </p>
            </div>
            <ul className="flex flex-col gap-2 text-sm">
              {score.syllables.map((s, i) => {
                const advice = adviceFor(s, language);
                return (
                  <li key={i} className="flex gap-3 rounded-xl bg-muted/60 px-3.5 py-2.5">
                    <span className="hanzi text-xl leading-6">{word.syllables[i].hanzi}</span>
                    <span>
                      <span className="font-medium">
                        {said[i]} <span className="font-normal text-muted-foreground">({toneLabel(s.expected)})</span>
                      </span>
                      {advice && <span className="block text-muted-foreground">{advice}</span>}
                    </span>
                    {!advice && <Check className="ml-auto h-5 w-5 shrink-0 text-emerald-600" aria-hidden />}
                  </li>
                );
              })}
            </ul>
            {changed && <p className="text-sm text-muted-foreground">{t.sandhi(said.join(" "))}</p>}
          </div>
        )}

        {check && phase === "idle" && (
          <p
            className={cn(
              "flex items-center gap-2 rounded-full border px-4 py-2 text-sm",
              typeof check === "object" && check.match ? "border-emerald-500/50 bg-emerald-500/10" : "border-border bg-muted/50"
            )}
          >
            <Ear className="h-4 w-4 shrink-0" aria-hidden />
            {check === "nothing"
              ? t.heardNothing
              : check === "unavailable"
                ? t.recognitionOff
                : check.match
                  ? t.heardRight
                  : t.heardWrong(check.text, check.pinyin)}
          </p>
        )}

        {problem && phase === "idle" && (
          <p role="alert" className="max-w-md rounded-xl bg-amber-500/10 px-4 py-3 text-center text-sm">
            {problem}
          </p>
        )}

        {best ? (
          // Within reach of the thumb, however long the advice above is.
          <div className="sticky bottom-0 z-10 -mx-6 -mb-6 flex w-[calc(100%+3rem)] flex-col items-center gap-1.5 rounded-b-xl border-t border-border bg-card/95 px-6 pb-[max(0.9rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
            <div className="flex w-full max-w-md items-center gap-3">
              <MicButton small phase={phase} level={level} label={micLabel} onClick={press} />
              <p aria-live="polite" className="min-w-0 flex-1 text-sm font-medium leading-tight">
                {phase === "idle" ? t.again : status}
                {score && best.score > score.score && <span className="block text-xs font-normal text-muted-foreground">{t.best(best.score)}</span>}
              </p>
              <Button size="lg" onClick={advance} disabled={phase !== "idle"}>
                {solo ? t.close : last ? t.finish : t.next}
              </Button>
            </div>
            {recognise && !canListenTwice() && (
              <Button variant="ghost" size="sm" onClick={() => void checkApart()} disabled={phase !== "idle"}>
                <Ear className="h-4 w-4" />
                {t.checkWord}
              </Button>
            )}
            {footer}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 pt-2">
            <MicButton phase={phase} level={level} label={micLabel} onClick={press} />
            <p aria-live="polite" className="mt-2 h-5 text-sm font-medium">
              {status}
            </p>
            {!solo && (
              <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={advance} disabled={phase !== "idle"}>
                {t.skip}
              </Button>
            )}
          </div>
        )}
        {!best && <p className="hidden text-xs text-muted-foreground md:block">{solo ? t.keyboardSolo : t.keyboard}</p>}
        {!best && footer}
      </CardContent>
    </Card>
  );
}

function MicButton({ phase, level, label, small, onClick }: { phase: Phase; level: number; label: string; small?: boolean; onClick: () => void }) {
  const recording = phase === "recording";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      disabled={phase === "starting" || phase === "checking"}
      className={cn(
        "relative flex shrink-0 items-center justify-center rounded-full text-primary-foreground shadow-lg transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/50 disabled:opacity-60",
        small ? "h-14 w-14" : "h-24 w-24",
        recording ? "bg-foreground text-background" : "bg-primary hover:bg-primary/90"
      )}
    >
      {/* The ring follows the loudness of the voice. */}
      {recording && (
        <span
          aria-hidden
          className="absolute inset-0 rounded-full border-4 border-primary transition-transform duration-100"
          style={{ transform: `scale(${1.06 + level * 0.24})`, opacity: 0.35 + level * 0.5 }}
        />
      )}
      {recording ? <Square className={cn("fill-current", small ? "h-5 w-5" : "h-8 w-8")} aria-hidden /> : <Mic className={small ? "h-6 w-6" : "h-10 w-10"} aria-hidden />}
    </button>
  );
}
