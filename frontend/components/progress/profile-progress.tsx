"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Snowflake, Target, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";

import { GiftSetting } from "@/components/gifts/gift-setting";
import { useProgress } from "@/components/progress/progress-chips";
import { Flame, formatXp, ProfileAvatar, RANK_INK, RANK_KEYS, RankBadge, useRankName } from "@/components/progress/rank";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import {
  deleteAvatar,
  LEADERBOARD_KEY,
  PROGRESS_KEY,
  putAvatar,
  putProfile,
  rankProgress,
  type ProgressSummary,
} from "@/lib/api/progress";
import { messages, useLanguage, useT } from "@/lib/i18n";
import { AVATAR_SOURCE_MAX_BYTES, compressAvatar } from "@/lib/image-resize";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    learner: "HSK Learner",
    rankOf: (n: number) => `rank ${n} of 12`,
    nextAt: (name: string, xp: string) => `${name} at ${xp} XP`,
    top: "Highest rank reached",
    xpBar: "Progress to the next rank",
    streak: "Streak",
    days: (n: number) => `${n} day${n === 1 ? "" : "s"}`,
    milestoneIn: (n: number) => `Milestone in ${n} day${n === 1 ? "" : "s"}`,
    best: "Best streak",
    jokers: "Jokers",
    jokersHow: "+1 at every milestone",
    ranks: "The 12 ranks",
    rankAt: (name: string, xp: string) => `${name}, ${xp} XP`,
    reached: "reached",
    position: (n: number) => `You are number ${n}.`,
    seeLeaderboard: "See the leaderboard",
    nickname: "Displayed nickname",
    nicknameHelp: "3 to 20 characters, shown on the leaderboard instead of your e-mail.",
    save: "Save",
    saved: "Saved.",
    hide: "Don't show me on the public leaderboard",
    capped: (cap: string) => `Up to ${cap} XP count each day.`,
    goal: "Daily goal",
    goalLeft: (xp: string) => `${xp} XP to go today`,
    goalDone: "Reached today",
    seeDetails: "See details",
    ranksTitle: "The 12 ranks of the HSK Learner",
    ranksIntro: "One animal of the Chinese zodiac per rank. Every training earns XP.",
    from: (xp: string) => `from ${xp} XP`,
    yours: "Your rank",
    reachedShort: "Reached",
    toGo: (xp: string) => `${xp} XP to go`,
    close: "Close",
    changePhoto: "Change your profile picture",
    upload: "Upload a picture",
    replace: "Change picture",
    remove: "Use the rank badge",
    photoHelp: "Any photo: it is compressed before sending. Shown on the leaderboard.",
    tooLarge: "This file is too large (40 MB max).",
    badType: "This file is not a picture your browser can read.",
    preparing: "Preparing the picture…",
    photoSaved: "Profile picture updated.",
    photoRemoved: "Your rank badge is your profile picture again.",
  },
  fr: {
    learner: "HSK Learner",
    rankOf: (n: number) => `rang ${n} sur 12`,
    nextAt: (name: string, xp: string) => `${name} à ${xp} XP`,
    top: "Rang le plus élevé atteint",
    xpBar: "Progression vers le rang suivant",
    streak: "Série",
    days: (n: number) => `${n} jour${n > 1 ? "s" : ""}`,
    milestoneIn: (n: number) => `Palier dans ${n} jour${n > 1 ? "s" : ""}`,
    best: "Record",
    jokers: "Jokers",
    jokersHow: "+1 à chaque palier",
    ranks: "Les 12 rangs",
    rankAt: (name: string, xp: string) => `${name}, ${xp} XP`,
    reached: "atteint",
    position: (n: number) => `Tu es ${n === 1 ? "1er" : `${n}e`}.`,
    seeLeaderboard: "Voir le classement",
    nickname: "Pseudo affiché",
    nicknameHelp: "3 à 20 caractères, affiché dans le classement à la place de ton e-mail.",
    save: "Enregistrer",
    saved: "Enregistré.",
    hide: "Ne pas apparaître dans le classement public",
    capped: (cap: string) => `Jusqu'à ${cap} XP comptent chaque jour.`,
    goal: "Objectif du jour",
    goalLeft: (xp: string) => `encore ${xp} XP aujourd'hui`,
    goalDone: "Atteint aujourd'hui",
    seeDetails: "Voir les détails",
    ranksTitle: "Les 12 rangs du HSK Learner",
    ranksIntro: "Un animal du zodiaque chinois par rang. Chaque entraînement rapporte des XP.",
    from: (xp: string) => `dès ${xp} XP`,
    yours: "Ton rang",
    reachedShort: "Atteint",
    toGo: (xp: string) => `encore ${xp} XP`,
    close: "Fermer",
    changePhoto: "Changer ta photo de profil",
    upload: "Importer une photo",
    replace: "Changer la photo",
    remove: "Reprendre le badge du rang",
    photoHelp: "N'importe quelle photo : elle est compressée avant l'envoi. Visible dans le classement.",
    tooLarge: "Ce fichier est trop lourd (40 Mo maximum).",
    badType: "Ce fichier n'est pas une image lisible par ton navigateur.",
    preparing: "Préparation de la photo…",
    photoSaved: "Photo de profil mise à jour.",
    photoRemoved: "Ton badge de rang redevient ta photo de profil.",
  },
});

// Same as RANKS in backend/app/services/progress_service.py.
const HANZI = ["鼠", "鸡", "兔", "羊", "猪", "狗", "猴", "马", "牛", "蛇", "虎", "龙"];
const THRESHOLDS = [0, 600, 2_000, 5_000, 10_000, 20_000, 40_000, 70_000, 120_000, 200_000, 500_000, 1_000_000];

/** Top of the Account page: rank, XP, daily goal, streak and the 12 ranks. */
export function ProfileProgress() {
  const { data } = useProgress();
  if (!data) return <Skeleton className="h-72 w-full rounded-3xl" />;
  return <ProfileProgressView progress={data} />;
}

export function ProfileProgressView({ progress }: { progress: ProgressSummary }) {
  const t = useT(M);
  const { language } = useLanguage();
  const rankName = useRankName();
  const { rank, streak } = progress;
  const pct = Math.round(rankProgress(progress.xp, rank) * 100);
  const ink = RANK_INK[rank.key];
  const toMilestone = streak.next_milestone - streak.current;
  const [details, setDetails] = useState(false);

  return (
    <section id="progress" className="scroll-mt-24 space-y-4">
      <div className="flex flex-col items-center gap-6 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-center">
        <AvatarEditor progress={progress} />
        <div className="w-full min-w-0 flex-1 space-y-3 text-center sm:text-left">
          <div>
            <p className="text-sm font-semibold text-muted-foreground">
              {progress.nickname} · {t.learner}
            </p>
            <h2 className="text-3xl font-bold tracking-tight">
              {rankName(rank.key)}{" "}
              <span className="hanzi" style={{ color: ink }}>
                {rank.hanzi}
              </span>
              <span className="ml-2 text-base font-semibold tracking-normal text-muted-foreground">
                · {t.rankOf(rank.index)}
              </span>
            </h2>
          </div>
          <div className="space-y-1.5">
            <div
              className="h-2.5 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label={t.xpBar}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
            >
              <div className="h-2.5 rounded-full" style={{ width: `${pct}%`, background: ink }} />
            </div>
            <div className="flex flex-wrap justify-between gap-x-4 text-sm text-muted-foreground">
              <span className="font-semibold tabular-nums text-foreground">{formatXp(progress.xp, language)} XP</span>
              <span>
                {rank.next_key && rank.next_xp !== null
                  ? t.nextAt(rankName(rank.next_key), formatXp(rank.next_xp, language))
                  : t.top}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {t.capped(formatXp(progress.daily_cap, language))}
            </p>
            <p className="text-sm">
              {progress.position !== null && <span>{t.position(progress.position)} </span>}
              <Link href="/leaderboard" className="text-primary underline-offset-4 hover:underline">
                {t.seeLeaderboard}
              </Link>
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-400/25 dark:bg-emerald-950/30">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-900 dark:text-emerald-200">
            <Target className="h-4 w-4" aria-hidden />
            {t.goal}
          </p>
          <p className="text-2xl font-bold tabular-nums">
            {formatXp(progress.today_xp, language)}
            <span className="text-base font-semibold text-muted-foreground"> / {formatXp(progress.daily_goal, language)} XP</span>
          </p>
          <p className="text-xs text-emerald-900 dark:text-emerald-200">
            {progress.today_xp >= progress.daily_goal
              ? t.goalDone
              : t.goalLeft(formatXp(progress.daily_goal - progress.today_xp, language))}
          </p>
        </div>
        <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4 dark:border-orange-400/25 dark:bg-orange-950/30">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-orange-800 dark:text-orange-300">
            <Flame size={16} lit={streak.today_done} />
            {t.streak}
          </p>
          <p className="text-2xl font-bold tabular-nums">{t.days(streak.current)}</p>
          <p className="text-xs text-orange-800 dark:text-orange-300">{t.milestoneIn(toMilestone)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-sm font-semibold text-muted-foreground">{t.best}</p>
          <p className="text-2xl font-bold tabular-nums">{t.days(streak.best)}</p>
        </div>
        <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 dark:border-sky-400/25 dark:bg-sky-950/30">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-sky-900 dark:text-sky-200">
            <Snowflake className="h-4 w-4" aria-hidden />
            {t.jokers}
          </p>
          <p className="text-2xl font-bold tabular-nums">
            {streak.freezes} / {streak.max_freezes}
          </p>
          <p className="text-xs text-sky-900 dark:text-sky-200">{t.jokersHow}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4">
        <h3 className="mb-3 text-sm font-semibold">{t.ranks}</h3>
        <ol className="grid grid-cols-6 gap-y-3 sm:grid-cols-12">
          {RANK_KEYS.map((key, i) => {
            const reached = i + 1 <= rank.index;
            const label = `${t.rankAt(rankName(key), formatXp(THRESHOLDS[i], language))}${reached ? ` (${t.reached})` : ""}`;
            return (
              <li key={key} className="flex flex-col items-center gap-1" title={label}>
                <RankBadge index={i + 1} size={40} muted={!reached} />
                <span className={cn("text-[11px]", reached ? "font-semibold" : "text-muted-foreground")}>
                  {rankName(key)}
                </span>
                <span className="sr-only">{label}</span>
              </li>
            );
          })}
        </ol>
        <div className="mt-3 flex justify-center">
          <Button variant="outline" size="sm" onClick={() => setDetails(true)}>
            {t.seeDetails}
          </Button>
        </div>
      </div>
      {details && <RanksDialog current={rank.index} xp={progress.xp} onClose={() => setDetails(false)} />}

    </section>
  );
}

/** Every rank in large, in colour, with the XP it takes. */
function RanksDialog({ current, xp, onClose }: { current: number; xp: number; onClose: () => void }) {
  const t = useT(M);
  const { language } = useLanguage();
  const rankName = useRankName();
  const titleId = useId();
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // the page behind does not scroll
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  // Rendered at the root of the page: an ancestor of the Account page makes its own stacking
  // context, which let later blocks of the page paint over the window.
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-3 sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-card text-card-foreground shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-7">
          <div>
            <h2 id={titleId} className="text-xl font-bold tracking-tight sm:text-2xl">
              {t.ranksTitle}
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{t.ranksIntro}</p>
          </div>
          <button
            ref={closeButton}
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <ol className="grid grid-cols-2 gap-3 overflow-y-auto p-4 sm:grid-cols-3 sm:gap-4 sm:p-6 lg:grid-cols-4">
          {RANK_KEYS.map((key, i) => {
            const index = i + 1;
            const isCurrent = index === current;
            const reached = index <= current;
            return (
              <li
                key={key}
                className={cn(
                  "flex flex-col items-center rounded-2xl border px-3 pb-4 pt-3 text-center",
                  isCurrent ? "border-2" : "border-border"
                )}
                style={isCurrent ? { borderColor: RANK_INK[key], background: `${RANK_INK[key]}14` } : undefined}
              >
                <span className="self-start text-xs font-semibold tabular-nums text-muted-foreground">{index}</span>
                <RankBadge index={index} size={132} label={rankName(key)} className="-mt-2 h-auto w-full max-w-[132px]" />
                <p className="mt-2 text-lg font-bold leading-tight">
                  {rankName(key)}{" "}
                  <span className="hanzi" style={{ color: RANK_INK[key] }}>
                    {HANZI[i]}
                  </span>
                </p>
                <p className="text-sm font-semibold tabular-nums">
                  {i === 0 ? formatXp(0, language) + " XP" : t.from(formatXp(THRESHOLDS[i], language))}
                </p>
                <p
                  className={cn("mt-1 text-xs", isCurrent ? "font-semibold" : "text-muted-foreground")}
                  style={isCurrent ? { color: RANK_INK[key] } : undefined}
                >
                  {isCurrent ? t.yours : reached ? t.reachedShort : t.toGo(formatXp(THRESHOLDS[i] - xp, language))}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    </div>,
    document.body
  );
}

/** The profile picture (Account and Settings pages): a click on it opens the file picker. */
export function AvatarEditor({ progress }: { progress: ProgressSummary }) {
  const t = useT(M);
  const rankName = useRankName();
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const onSuccess = (fresh: ProgressSummary, message: string) => {
    queryClient.setQueryData(PROGRESS_KEY, fresh);
    queryClient.invalidateQueries({ queryKey: LEADERBOARD_KEY });
    toast.success(message);
  };
  const onError = (err: unknown) => toast.error(err instanceof ApiError ? err.detail : String(err));
  const upload = useMutation({ mutationFn: putAvatar, onSuccess: (fresh) => onSuccess(fresh, t.photoSaved), onError });
  const remove = useMutation({ mutationFn: deleteAvatar, onSuccess: (fresh) => onSuccess(fresh, t.photoRemoved), onError });


  const [preparing, setPreparing] = useState(false);
  const busy = preparing || upload.isPending || remove.isPending;
  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (file.type && !file.type.startsWith("image/")) return toast.error(t.badType);
    if (file.size > AVATAR_SOURCE_MAX_BYTES) return toast.error(t.tooLarge);
    setPreparing(true);
    try {
      // Only a 512 px square leaves the phone; the original is never sent nor stored.
      upload.mutate(await compressAvatar(file));
    } catch {
      toast.error(t.badType);
    } finally {
      setPreparing(false);
    }
  };

  return (
    <div className="flex shrink-0 flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={busy}
        aria-label={t.changePhoto}
        className="group relative rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
      >
        <ProfileAvatar
          avatarUrl={progress.avatar_url}
          rankIndex={progress.rank.index}
          rankKey={progress.rank.key}
          size={136}
          className={cn("transition-opacity", busy && "opacity-50")}
        />
        <span
          aria-hidden
          className="absolute left-1/2 top-[6%] flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full bg-foreground/80 text-background opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <Camera className="h-4 w-4" />
        </span>
      </button>
      <span className="sr-only">{rankName(progress.rank.key)}</span>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        data-testid="avatar-input"
        onChange={(event) => {
          pick(event.target.files?.[0]);
          event.target.value = ""; // the same file can be picked again
        }}
      />
      <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs">
        <button
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
          className="font-semibold text-primary underline-offset-4 hover:underline disabled:opacity-50"
        >
          {progress.avatar_url ? t.replace : t.upload}
        </button>
        {progress.avatar_url && (
          <button
            type="button"
            disabled={busy}
            onClick={() => remove.mutate()}
            className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-50"
          >
            {t.remove}
          </button>
        )}
      </div>
      <p className="max-w-[12rem] text-center text-[11px] leading-snug text-muted-foreground" aria-live="polite">
        {preparing ? t.preparing : t.photoHelp}
      </p>
    </div>
  );
}

/** Settings page: nickname and visibility on the leaderboard. */
export function LeaderboardSettings({ progress }: { progress: ProgressSummary }) {
  const t = useT(M);
  const queryClient = useQueryClient();
  const [nickname, setNickname] = useState(progress.nickname);
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: putProfile,
    onSuccess: (fresh) => {
      queryClient.setQueryData(PROGRESS_KEY, fresh);
      queryClient.invalidateQueries({ queryKey: LEADERBOARD_KEY });
      setError(null);
      toast.success(t.saved);
    },
    onError: (err) => setError(err instanceof ApiError ? err.detail : String(err)),
  });

  return (
    <div className="min-w-0 flex-1 space-y-4">
      <form
        className="space-y-1.5"
        onSubmit={(event) => {
          event.preventDefault();
          mutation.mutate({ nickname });
        }}
      >
        <Label htmlFor="nickname">{t.nickname}</Label>
        <div className="flex gap-2">
          <Input
            id="nickname"
            value={nickname}
            maxLength={20}
            onChange={(e) => setNickname(e.target.value)}
            aria-describedby="nickname-help"
            aria-invalid={!!error}
          />
          <Button type="submit" disabled={mutation.isPending || nickname.trim() === progress.nickname}>
            {t.save}
          </Button>
        </div>
        <p id="nickname-help" className={cn("text-xs", error ? "text-destructive" : "text-muted-foreground")}>
          {error ?? t.nicknameHelp}
        </p>
      </form>
      <label className="flex items-center gap-2.5 text-sm">
        <input
          type="checkbox"
          className="h-4 w-4 accent-[var(--primary)]"
          checked={progress.hidden}
          disabled={mutation.isPending}
          onChange={(e) => mutation.mutate({ hidden: e.target.checked })}
        />
        {t.hide}
      </label>
      <GiftSetting />
    </div>
  );
}
