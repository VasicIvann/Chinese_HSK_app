"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";

import { useProgress } from "@/components/progress/progress-chips";
import { ProfileAvatar } from "@/components/progress/rank";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api/client";
import { LEADERBOARD_KEY, PROGRESS_KEY, putProfile, type ProgressSummary } from "@/lib/api/progress";
import { messages, useT } from "@/lib/i18n";
import { cleanNickname, isValidNickname } from "@/lib/nickname";

const M = messages({
  en: {
    title: "Choose your nickname",
    intro: (current: string) =>
      `It is shown on the leaderboard instead of your email. For now you are “${current}”.`,
    label: "Nickname",
    help: "3 to 20 characters: letters, digits, spaces, . - _ or '",
    save: "Save",
    never: "Don't ask again",
    close: "Close",
    saved: (name: string) => `Welcome to the leaderboard, ${name}!`,
  },
  fr: {
    title: "Choisis ton pseudo",
    intro: (current: string) =>
      `Il s'affiche dans le classement à la place de ton e-mail. Pour l'instant, tu es « ${current} ».`,
    label: "Pseudo",
    help: "3 à 20 caractères : lettres, chiffres, espaces, . - _ ou '",
    save: "Enregistrer",
    never: "Ne plus demander",
    close: "Fermer",
    saved: (name: string) => `Bienvenue dans le classement, ${name} !`,
  },
});

// Closed with the cross: asked again at the next visit (new tab or new sign-in), not before.
const CLOSED_KEY = "hsk.nicknamePromptClosed";

function closedThisSession(): boolean {
  try {
    return sessionStorage.getItem(CLOSED_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Mounted in the app layout: asks accounts that still have their generated nickname to pick
 * one. The cross closes it for this visit; "Don't ask again" keeps the generated nickname.
 */
export function NicknamePrompt() {
  const { data } = useProgress();
  // Read once in the browser; the first (server) render shows nothing anyway: no data yet.
  const [closed, setClosed] = useState(() => typeof window !== "undefined" && closedThisSession());
  if (!data?.nickname_prompt || closed) return null;
  return (
    <NicknameDialog
      progress={data}
      onClose={() => {
        try {
          sessionStorage.setItem(CLOSED_KEY, "1");
        } catch {
          // private mode: closed for this page only
        }
        setClosed(true);
      }}
    />
  );
}

export function NicknameDialog({ progress, onClose }: { progress: ProgressSummary; onClose: () => void }) {
  const t = useT(M);
  const queryClient = useQueryClient();
  const titleId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: putProfile,
    onSuccess: (fresh, body) => {
      queryClient.setQueryData(PROGRESS_KEY, fresh);
      queryClient.invalidateQueries({ queryKey: LEADERBOARD_KEY });
      if (body.nickname) toast.success(t.saved(fresh.nickname));
    },
    onError: (err) => setError(err instanceof ApiError ? err.detail : String(err)),
  });

  useEffect(() => {
    input.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = () => {
    if (!isValidNickname(value)) return setError(t.help);
    mutation.mutate({ nickname: cleanNickname(value) });
  };

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center bg-black/55 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-sm rounded-3xl bg-card p-6 text-card-foreground shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="flex flex-col items-center text-center">
          <ProfileAvatar
            avatarUrl={progress.avatar_url}
            rankIndex={progress.rank.index}
            rankKey={progress.rank.key}
            size={88}
          />
          <h2 id={titleId} className="mt-4 text-xl font-bold tracking-tight">
            {t.title}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t.intro(progress.nickname)}</p>
        </div>
        <form
          className="mt-5 space-y-1.5"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <Label htmlFor="nickname-prompt">{t.label}</Label>
          <Input
            id="nickname-prompt"
            ref={input}
            value={value}
            maxLength={20}
            placeholder={progress.nickname}
            onChange={(e) => {
              setValue(e.target.value);
              setError(null);
            }}
            aria-invalid={!!error}
            aria-describedby="nickname-prompt-help"
          />
          <p id="nickname-prompt-help" className={error ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
            {error ?? t.help}
          </p>
          <div className="flex flex-col gap-2 pt-3">
            <Button type="submit" disabled={mutation.isPending || value.trim() === ""}>
              {t.save}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate({ nickname_prompt_off: true })}
            >
              {t.never}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
