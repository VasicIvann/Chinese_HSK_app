"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { rememberExerciseLevel } from "@/components/exercises/level-picker";
import { HskVersionToggle } from "@/components/hsk-version-toggle";
import { LanguageToggle } from "@/components/language-toggle";
import { useProgress } from "@/components/progress/progress-chips";
import { Flame, RankBadge } from "@/components/progress/rank";
import { DesignPicker } from "@/components/settings/design-picker";
import { GoalPicker } from "@/components/settings/goal-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api/client";
import { getQuizzes } from "@/lib/api/endpoints";
import { EXAM_KEY, isoDay, putExam } from "@/lib/api/exam";
import { PROGRESS_KEY, putProfile } from "@/lib/api/progress";
import { claimReferral, getReferral, REFERRAL_KEY } from "@/lib/api/referral";
import { countSignup } from "@/lib/api/site";
import type { DailyGoal, HskLevel } from "@/lib/api/types";
import { markDesignOffered } from "@/lib/design";
import { useHskVersion, VERSION_INFO } from "@/lib/hsk-version";
import { messages, useT } from "@/lib/i18n";
import { topLevel, withinLevels } from "@/lib/levels";
import { cleanNickname, isValidNickname } from "@/lib/nickname";
import { forgetCode, rememberedCode } from "@/lib/referral";
import { useStudySettings } from "@/lib/study-settings";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    step: (n: number, total: number) => `Step ${n} of ${total}`,
    skip: "Skip",
    back: "Back",
    next: "Continue",
    levelTitle: "Where are you with Chinese?",
    levelIntro: "Pick the HSK level you are working on. Not sure? Take the lower one: you can change it at any time.",
    levels: {
      "1": { name: "I'm starting out", can: "Introduce yourself, count, talk about your family." },
      "2": { name: "I know the basics", can: "Talk about your day, shop, ask your way." },
      "3": { name: "I get by", can: "Travel, tell a story, say what you think." },
      "4": { name: "I can hold a conversation", can: "Talk about varied topics without much effort." },
      "5": { name: "I read and argue", can: "Follow articles and films, give a talk." },
      "6": { name: "I'm at ease", can: "Follow almost everything, write long texts, discuss any subject." },
    } as Record<string, { name: string; can: string }>,
    test: "HSK test",
    goalTitle: "How much each day?",
    goalIntro: "Each answer earns XP. A little every day beats a lot once a week.",
    exam: "Do you have an exam date?",
    examHow: (level: number) => `For HSK ${level}. We work out the words to learn each day. Leave it empty if you have none.`,
    referral: "Referral code",
    referralHow: "If a friend gave you one: you each get 1,000 coins. Leave it empty otherwise.",
    nickname: "Your nickname",
    nicknameHow: "Shown on the leaderboard instead of your e-mail. Leave it empty to keep the one we picked.",
    badNickname: "3 to 20 characters: letters, digits, spaces, . - _ or '",
    designTitle: "Pick your design",
    designIntro: "Only the look changes. You can switch at any time in Settings.",
    readyTitle: "Ready for your first ten words",
    how1: "A word appears. Do you know its meaning and its pinyin?",
    how2: "Reveal the answer, then say how it went. A wrong answer is useful: the word comes back sooner.",
    how3: "Your first quiz lights the flame. Come back tomorrow to keep it burning.",
    start: "Start my first quiz",
    explore: "Look around first",
    saveFailed: "Could not save. Please try again.",
  },
  fr: {
    step: (n: number, total: number) => `Étape ${n} sur ${total}`,
    skip: "Passer",
    back: "Retour",
    next: "Continuer",
    levelTitle: "Où en es-tu en chinois ?",
    levelIntro: "Choisis le niveau HSK que tu travailles. Tu hésites ? Prends le plus bas : tu peux en changer à tout moment.",
    levels: {
      "1": { name: "Je débute", can: "Te présenter, compter, parler de ta famille." },
      "2": { name: "J'ai les bases", can: "Raconter ta journée, faire des achats, demander ton chemin." },
      "3": { name: "Je me débrouille", can: "Voyager, raconter une histoire, dire ce que tu penses." },
      "4": { name: "Je tiens une conversation", can: "Parler de sujets variés sans trop d'effort." },
      "5": { name: "Je lis et j'argumente", can: "Suivre des articles et des films, faire un exposé." },
      "6": { name: "Je suis à l'aise", can: "Comprendre presque tout, écrire de longs textes, débattre de tout." },
    } as Record<string, { name: string; can: string }>,
    test: "Test HSK",
    goalTitle: "Combien chaque jour ?",
    goalIntro: "Chaque réponse rapporte des XP. Un peu tous les jours vaut mieux que beaucoup une fois par semaine.",
    exam: "Tu as une date d'examen ?",
    examHow: (level: number) => `Pour le HSK ${level}. On calcule les mots à apprendre chaque jour. Laisse vide si tu n'en as pas.`,
    referral: "Code de parrainage",
    referralHow: "Si un ami t'en a donné un : vous gagnez 1 000 pièces chacun. Sinon, laisse vide.",
    nickname: "Ton pseudo",
    nicknameHow: "Affiché dans le classement à la place de ton e-mail. Laisse vide pour garder celui qu'on t'a donné.",
    badNickname: "3 à 20 caractères : lettres, chiffres, espaces, . - _ ou '",
    designTitle: "Choisis ton design",
    designIntro: "Seule l'apparence change. Tu peux en changer à tout moment dans les réglages.",
    readyTitle: "Prêt pour tes dix premiers mots",
    how1: "Un mot s'affiche. Connais-tu son sens et son pinyin ?",
    how2: "Révèle la réponse, puis dis comment ça s'est passé. Une erreur est utile : le mot reviendra plus vite.",
    how3: "Ton premier quiz allume la flamme. Reviens demain pour la garder.",
    start: "Lancer mon premier quiz",
    explore: "Explorer d'abord",
    saveFailed: "Impossible d'enregistrer. Réessaie.",
  },
});

const LEVELS: { level: HskLevel; hanzi: string }[] = [
  { level: 1, hanzi: "一" },
  { level: 2, hanzi: "二" },
  { level: 3, hanzi: "三" },
  { level: 4, hanzi: "四" },
  { level: 5, hanzi: "五" },
  { level: 6, hanzi: "六" },
];
const STEPS = 4;
const FIRST_QUIZ_WORDS = 10;

/** First visit of a new account: level, daily goal, design, first quiz. Reachable again from Settings. */
export function WelcomePage() {
  const t = useT(M);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { version } = useHskVersion();
  const settings = useStudySettings();
  const { data: progress } = useProgress();
  const quizzes = useQuery({ queryKey: ["quizzes", version], queryFn: () => getQuizzes(version) });

  // Every new account passes here once, whether it was made by e-mail or with Google.
  const { onboarding } = settings;
  useEffect(() => {
    if (onboarding) countSignup();
  }, [onboarding]);

  const [step, setStep] = useState(1);
  const [pickedLevel, setLevel] = useState<HskLevel | null>(null);
  const [pickedGoal, setGoal] = useState<DailyGoal | null>(null);
  const [nickname, setNickname] = useState("");
  const [examDate, setExamDate] = useState("");
  // Asked here to the accounts made with Google; the sign-up form asks the others.
  const referral = useQuery({ queryKey: REFERRAL_KEY, queryFn: getReferral });
  const [code, setCode] = useState(rememberedCode);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const wanted = pickedLevel ?? settings.level;
  const level = wanted && withinLevels(wanted, version);
  const goal = pickedGoal ?? settings.goal;
  const askNickname = progress?.nickname_prompt ?? false;

  // Each step starts at its title, for the eye and for screen readers.
  const heading = useRef<HTMLHeadingElement>(null);
  const firstStep = useRef(true);
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    window.scrollTo?.({ top: 0 });
    heading.current?.focus();
  }, [step]);

  /** Runs a save; stays on the step with a message when it fails. */
  const attempt = async (work: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
      return true;
    } catch (err) {
      setError(err instanceof ApiError && err.detail ? err.detail : t.saveFailed);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const leave = async (href: string) => {
    if (!(await attempt(() => settings.save({ onboarding: false })))) return;
    // Skipped or not, the prompt for returning learners is not for them.
    markDesignOffered();
    router.replace(href);
  };

  const next = async () => {
    if (step === 1 && level) {
      rememberExerciseLevel(level);
      if (await attempt(() => settings.save({ hsk_level: level }))) setStep(2);
      return;
    }
    if (step === 3) return setStep(4); // the design is applied and saved as soon as it is picked
    const name = cleanNickname(nickname);
    if (askNickname && name && !isValidNickname(name)) return setError(t.badNickname);
    const saved = await attempt(async () => {
      if (askNickname) {
        const fresh = await putProfile(name ? { nickname: name } : { nickname_prompt_off: true });
        queryClient.setQueryData(PROGRESS_KEY, fresh);
      }
      if (referral.data?.can_claim && code.trim()) {
        queryClient.setQueryData(REFERRAL_KEY, await claimReferral(code));
        forgetCode();
      }
      if (examDate && level) queryClient.setQueryData(EXAM_KEY, await putExam({ level, date: examDate, scope: "level" }));
      await settings.save({ daily_goal: goal });
    });
    if (saved) setStep(3);
  };

  const firstQuiz = quizzes.data?.find((q) => q.level === level)?.key;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-8">
      <div className="flex items-center gap-4">
        <div className="flex flex-1 gap-1.5" role="img" aria-label={t.step(step, STEPS)}>
          {Array.from({ length: STEPS }, (_, i) => (
            <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors", i < step ? "bg-primary" : "bg-muted")} />
          ))}
        </div>
        <LanguageToggle />
        <Button variant="ghost" size="sm" disabled={busy} onClick={() => leave("/comprehension")}>
          {t.skip}
        </Button>
      </div>

      {step === 1 && (
        <div className="space-y-6">
          <Title ref={heading} title={t.levelTitle} intro={t.levelIntro} />
          <div role="radiogroup" aria-label={t.levelTitle} className="space-y-2">
            {LEVELS.filter((l) => l.level <= topLevel(version)).map(({ level: value, hanzi }) => {
              const active = value === level;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setLevel(value)}
                  className={cn(
                    "flex w-full items-center gap-4 rounded-2xl border-2 bg-card p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active ? "border-primary" : "border-border hover:border-primary/50"
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "tianzige hanzi-song flex h-14 w-14 shrink-0 items-center justify-center text-3xl",
                      active ? "text-primary" : "text-foreground"
                    )}
                  >
                    {hanzi}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">
                      HSK {value}
                      <span className="font-normal text-muted-foreground">, {t.levels[String(value)].name}</span>
                    </span>
                    <span className="block text-sm text-muted-foreground">{t.levels[String(value)].can}</span>
                  </span>
                  {active && <Check className="mr-1 h-5 w-5 shrink-0 text-primary" aria-hidden />}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-[12rem] flex-1">
              <p className="text-sm font-medium">{t.test}</p>
              <p className="text-sm text-muted-foreground">{VERSION_INFO[version].hint}</p>
            </div>
            <HskVersionToggle />
          </div>
        </div>
      )}

      {step === 2 && (
        <form
          id="welcome-goal"
          className="space-y-6"
          onSubmit={(event) => {
            event.preventDefault();
            void next();
          }}
        >
          <Title ref={heading} title={t.goalTitle} intro={t.goalIntro} />
          <GoalPicker value={goal} onChange={setGoal} />
          <div className="space-y-1.5">
            <Label htmlFor="welcome-exam">{t.exam}</Label>
            <Input
              id="welcome-exam"
              type="date"
              min={isoDay(1)}
              max={isoDay(730)}
              value={examDate}
              aria-describedby="welcome-exam-help"
              onChange={(e) => setExamDate(e.target.value)}
              className="max-w-56"
            />
            <p id="welcome-exam-help" className="text-xs text-muted-foreground">
              {t.examHow(level ?? 1)}
            </p>
          </div>
          {referral.data?.can_claim && (
            <div className="space-y-1.5">
              <Label htmlFor="welcome-referral">{t.referral}</Label>
              <Input
                id="welcome-referral"
                value={code}
                maxLength={40}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-describedby="welcome-referral-help"
                onChange={(e) => {
                  setCode(e.target.value);
                  setError(null);
                }}
              />
              <p id="welcome-referral-help" className="text-xs text-muted-foreground">
                {t.referralHow}
              </p>
            </div>
          )}
          {askNickname && (
            <div className="space-y-1.5">
              <Label htmlFor="welcome-nickname">{t.nickname}</Label>
              <Input
                id="welcome-nickname"
                value={nickname}
                maxLength={20}
                autoComplete="nickname"
                placeholder={progress?.nickname}
                aria-describedby="welcome-nickname-help"
                onChange={(e) => {
                  setNickname(e.target.value);
                  setError(null);
                }}
              />
              <p id="welcome-nickname-help" className="text-xs text-muted-foreground">
                {t.nicknameHow}
              </p>
            </div>
          )}
        </form>
      )}

      {step === 3 && (
        <div className="space-y-6">
          <Title ref={heading} title={t.designTitle} intro={t.designIntro} />
          <DesignPicker compact />
        </div>
      )}

      {step === STEPS && (
        <div className="space-y-6">
          <Title ref={heading} title={t.readyTitle} />
          <ol className="space-y-5">
            <HowRow icon={<span className="hanzi-song text-3xl text-primary">你</span>}>{t.how1}</HowRow>
            <HowRow icon={<RankBadge index={1} size={48} />}>{t.how2}</HowRow>
            <HowRow icon={<Flame size={40} />}>{t.how3}</HowRow>
          </ol>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        {step > 1 && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t.back}
            disabled={busy}
            onClick={() => {
              setError(null);
              setStep(step - 1);
            }}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
        )}
        {step < STEPS ? (
          <Button
            type={step === 2 ? "submit" : "button"}
            form={step === 2 ? "welcome-goal" : undefined}
            size="lg"
            className="flex-1"
            disabled={busy || !level}
            onClick={step === 2 ? undefined : next}
          >
            {t.next}
          </Button>
        ) : (
          <Button
            size="lg"
            className="flex-1"
            disabled={busy || quizzes.isLoading}
            onClick={() => leave(firstQuiz ? `/comprehension?quiz=${firstQuiz}&count=${FIRST_QUIZ_WORDS}` : "/comprehension")}
          >
            {t.start}
          </Button>
        )}
      </div>
      {step === STEPS && (
        <Button variant="link" className="-mt-4 self-center" disabled={busy} onClick={() => leave("/comprehension")}>
          {t.explore}
        </Button>
      )}
    </div>
  );
}

function Title({ title, intro, ref }: { title: string; intro?: string; ref: React.Ref<HTMLHeadingElement> }) {
  return (
    <div>
      <h1 ref={ref} tabIndex={-1} className="text-3xl font-bold tracking-tight outline-none sm:text-4xl">
        {title}
      </h1>
      {intro && <p className="mt-2 text-muted-foreground">{intro}</p>}
    </div>
  );
}

function HowRow({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-4">
      <span aria-hidden className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-muted">
        {icon}
      </span>
      <p className="leading-snug">{children}</p>
    </li>
  );
}
