"use client";

import { useMutation } from "@tanstack/react-query";
import { BadgeCheck, LogOut, Monitor, Moon, Sun } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { type ReactNode, useSyncExternalStore } from "react";
import { toast } from "sonner";

import { AccountDataSection } from "@/components/account/data-section";
import { ExamSetting } from "@/components/exam/exam-form";
import { LevelPicker, rememberExerciseLevel } from "@/components/exercises/level-picker";
import { HskVersionToggle } from "@/components/hsk-version-toggle";
import { AvatarEditor, LeaderboardSettings } from "@/components/progress/profile-progress";
import { useProgress } from "@/components/progress/progress-chips";
import { SwitchTrack } from "@/components/quiz/quiz-setup";
import { DesignMotionSwitch, DesignPicker } from "@/components/settings/design-picker";
import { GoalPicker } from "@/components/settings/goal-picker";
import { InstallSetting } from "@/components/settings/install-setting";
import { ReminderSetting } from "@/components/settings/reminder-setting";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import { postForgotPassword } from "@/lib/api/endpoints";
import type { HskLevel } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-context";
import { useHskVersion, usePinyinLock, VERSION_INFO } from "@/lib/hsk-version";
import { type Language, messages, useLanguage, useT } from "@/lib/i18n";
import { useStudySettings } from "@/lib/study-settings";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    title: "Settings",
    intro: "Saved on your account, except the theme and the design, which stay on this device.",
    study: "Study",
    version: "HSK test",
    level: "Your level",
    levelHow: "Selected for you in the vocabulary quiz and the exercise tabs. You can still pick another one there.",
    goal: "Daily goal",
    goalHow: "The streak only needs one practice a day; the goal is there to push you a little further.",
    exam: "Exam goal",
    examHow: "Choose a date: the quiz tells you how many new words to learn each day, and keeps the last week for reviews.",
    pinyin: "Always show pinyin",
    pinyinHow: "In the vocabulary quiz, except when you type the pinyin yourself.",
    welcome: "Welcome steps",
    welcomeHow: "Level, goal and first quiz, as on the first day.",
    welcomeOpen: "See them again",
    look: "Display",
    language: "Language",
    theme: "Theme",
    light: "Light",
    dark: "Dark",
    system: "Automatic",
    design: "Design",
    designHow: "Only the look changes: your progress, the exercises and the pages stay the same.",
    profile: "Profile",
    account: "Account",
    email: "E-mail",
    verified: "Confirmed",
    password: "Password",
    passwordHow: "We send you a link to choose a new one.",
    passwordNoneHow: "You sign in with Google. We send you a link to add a password.",
    passwordSend: "Send me the link",
    passwordSent: (email: string) => `Link sent to ${email}. It works for one hour.`,
    failed: "Could not send the link. Please try again.",
    signOut: "Sign out",
  },
  fr: {
    title: "Réglages",
    intro: "Enregistrés sur ton compte, sauf le thème et le design, qui restent sur cet appareil.",
    study: "Étude",
    version: "Test HSK",
    level: "Ton niveau",
    levelHow: "Choisi d'avance dans le quiz de vocabulaire et les onglets d'exercices. Tu peux toujours en prendre un autre là-bas.",
    goal: "Objectif quotidien",
    goalHow: "La série ne demande qu'un entraînement par jour ; l'objectif sert à aller un peu plus loin.",
    exam: "Objectif d'examen",
    examHow: "Choisis une date : le quiz te dit combien de nouveaux mots apprendre chaque jour, et garde la dernière semaine pour réviser.",
    pinyin: "Pinyin toujours affiché",
    pinyinHow: "Dans le quiz de vocabulaire, sauf quand tu tapes toi-même le pinyin.",
    welcome: "Premiers pas",
    welcomeHow: "Niveau, objectif et premier quiz, comme au premier jour.",
    welcomeOpen: "Les revoir",
    look: "Affichage",
    language: "Langue",
    theme: "Thème",
    light: "Clair",
    dark: "Sombre",
    system: "Automatique",
    design: "Design",
    designHow: "Seule l'apparence change : ta progression, les exercices et les pages restent les mêmes.",
    profile: "Profil",
    account: "Compte",
    email: "E-mail",
    verified: "Confirmée",
    password: "Mot de passe",
    passwordHow: "On t'envoie un lien pour en choisir un nouveau.",
    passwordNoneHow: "Tu te connectes avec Google. On t'envoie un lien pour ajouter un mot de passe.",
    passwordSend: "Envoyer le lien",
    passwordSent: (email: string) => `Lien envoyé à ${email}. Il est valable une heure.`,
    failed: "Impossible d'envoyer le lien. Réessaie.",
    signOut: "Se déconnecter",
  },
});

export function SettingsPage() {
  const t = useT(M);
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { version } = useHskVersion();
  const { level, goal, save } = useStudySettings();
  const pinyin = usePinyinLock();
  const { data: progress } = useProgress();

  const chooseLevel = (next: HskLevel) => {
    rememberExerciseLevel(next);
    save({ hsk_level: next }).catch(() => undefined); // the hook already says it failed
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t.title}</h1>
        <p className="mt-1 text-muted-foreground">{t.intro}</p>
      </header>

      <Section id="study" title={t.study}>
        <Row label={t.version} how={VERSION_INFO[version].hint} control={<HskVersionToggle />} />
        <Row label={t.level} how={t.levelHow}>
          {/* No level chosen yet: nothing is highlighted. */}
          <LevelPicker level={(level ?? 0) as HskLevel} onChange={chooseLevel} />
        </Row>
        <Row label={t.goal} how={t.goalHow}>
          <GoalPicker value={goal} onChange={(next) => void save({ daily_goal: next }).catch(() => undefined)} />
        </Row>
        <Row label={t.exam} how={t.examHow}>
          <ExamSetting />
        </Row>
        <ReminderSetting />
        <Row
          label={t.pinyin}
          how={t.pinyinHow}
          control={
            <button
              type="button"
              role="switch"
              aria-checked={pinyin.locked}
              aria-label={t.pinyin}
              onClick={pinyin.toggle}
              className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <SwitchTrack on={pinyin.locked} />
            </button>
          }
        />
        <Row
          label={t.welcome}
          how={t.welcomeHow}
          control={
            <Button asChild variant="outline" size="sm">
              <Link href="/welcome">{t.welcomeOpen}</Link>
            </Button>
          }
        />
      </Section>

      <Section id="display" title={t.look}>
        <Row label={t.language} control={<LanguagePicker label={t.language} />} />
        <Row label={t.theme} control={<ThemePicker />} />
        <Row label={t.design} how={t.designHow}>
          <DesignPicker />
          <DesignMotionSwitch />
        </Row>
        <InstallSetting />
      </Section>

      <Section id="profile" title={t.profile}>
        {progress ? (
          <div className="flex flex-col gap-6 p-5 sm:flex-row sm:items-start sm:p-6">
            <AvatarEditor progress={progress} />
            <LeaderboardSettings progress={progress} />
          </div>
        ) : (
          <Skeleton className="m-5 h-40" />
        )}
      </Section>

      <Section id="account" title={t.account}>
        <Row
          label={t.email}
          how={user?.email}
          control={
            user?.email_verified ? (
              <span className="flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                <BadgeCheck className="h-4 w-4" aria-hidden />
                {t.verified}
              </span>
            ) : undefined
          }
        />
        {/* Only when the server can send e-mails. */}
        {user?.email_verification_required && <PasswordRow email={user.email} hasPassword={user.has_password !== false} />}
        <div className="p-5 sm:px-6">
          <Button
            variant="outline"
            onClick={() => {
              signOut();
              router.push("/");
            }}
          >
            <LogOut className="h-4 w-4" aria-hidden />
            {t.signOut}
          </Button>
        </div>
      </Section>

      <AccountDataSection />
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24">
      <h2 id={`${id}-title`} className="mb-3 text-lg font-semibold tracking-tight">
        {title}
      </h2>
      <div className="divide-y divide-border rounded-2xl border border-border bg-card">{children}</div>
    </section>
  );
}

/** A setting: `control` on the right of its label, or `children` below when it needs the width. */
function Row({ label, how, control, children }: { label: string; how?: string; control?: ReactNode; children?: ReactNode }) {
  return (
    <div className="space-y-3 p-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="min-w-[12rem] flex-1">
          <p className="font-medium">{label}</p>
          {how && <p className="mt-0.5 break-words text-sm text-muted-foreground">{how}</p>}
        </div>
        {control}
      </div>
      {children}
    </div>
  );
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | undefined;
  options: { value: T; label: string; icon?: ReactNode }[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border border-input bg-background p-1">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            {option.icon}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function LanguagePicker({ label }: { label: string }) {
  const { language, setLanguage } = useLanguage();
  return (
    <Segmented<Language>
      label={label}
      value={language}
      onChange={setLanguage}
      options={[
        { value: "en", label: "English" },
        { value: "fr", label: "Français" },
      ]}
    />
  );
}

function ThemePicker() {
  const t = useT(M);
  const { theme, setTheme } = useTheme();
  // The theme is only known in the browser: nothing is highlighted before that.
  const mounted = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false
  );
  return (
    <Segmented
      label={t.theme}
      value={mounted ? (theme as "light" | "dark" | "system" | undefined) : undefined}
      onChange={setTheme}
      options={[
        { value: "light", label: t.light, icon: <Sun className="h-4 w-4" aria-hidden /> },
        { value: "dark", label: t.dark, icon: <Moon className="h-4 w-4" aria-hidden /> },
        { value: "system", label: t.system, icon: <Monitor className="hidden h-4 w-4 sm:block" aria-hidden /> },
      ]}
    />
  );
}

function PasswordRow({ email, hasPassword }: { email: string; hasPassword: boolean }) {
  const t = useT(M);
  const mutation = useMutation({
    mutationFn: () => postForgotPassword(email),
    onSuccess: () => toast.success(t.passwordSent(email)),
    onError: (error) => toast.error(error instanceof ApiError && error.status === 429 ? error.detail : t.failed),
  });
  return (
    <Row
      label={t.password}
      how={hasPassword ? t.passwordHow : t.passwordNoneHow}
      control={
        <Button variant="outline" size="sm" disabled={mutation.isPending || mutation.isSuccess} onClick={() => mutation.mutate()}>
          {t.passwordSend}
        </Button>
      }
    />
  );
}
