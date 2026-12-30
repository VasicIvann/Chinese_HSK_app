"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, X } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { toast } from "sonner";

import { useProgress } from "@/components/progress/progress-chips";
import { DEFAULT_TIME, REMINDER_TEXT } from "@/components/settings/reminder-setting";
import { Button } from "@/components/ui/button";
import { getReminder, REMINDER_KEY } from "@/lib/api/reminders";
import { messages, useT } from "@/lib/i18n";
import { PushRefused, pushSupport, PushUnreachable, turnOn } from "@/lib/reminders";

const M = messages({
  en: {
    title: (days: number) => `${days} days in a row!`,
    intro: "Want a notification each day, only when you have not practised yet?",
    time: "At what time?",
    yes: "Remind me",
    no: "No, thanks",
    close: "Close",
    done: (time: string) => `See you tomorrow at ${time}!`,
  },
  fr: {
    title: (days: number) => `${days} jours de suite !`,
    intro: "Tu veux une notification par jour, seulement quand tu ne t'es pas encore entraîné ?",
    time: "À quelle heure ?",
    yes: "Me le rappeler",
    no: "Non merci",
    close: "Fermer",
    done: (time: string) => `À demain, ${time} !`,
  },
});

const ASKED_KEY = "hsk.reminderAsked";
/** A habit is starting: the question makes sense, and the learner knows the site. */
const FROM_DAYS = 2;

function asked(): boolean {
  try {
    return localStorage.getItem(ASKED_KEY) === "1";
  } catch {
    return true;
  }
}

function markAsked() {
  try {
    localStorage.setItem(ASKED_KEY, "1");
  } catch {
    // storage blocked: `asked` says yes, so the question never comes
  }
}

/** Offers the daily reminder, once, after a second day in a row. Settings has it afterwards. */
export function ReminderPrompt() {
  const { data: progress } = useProgress();
  const [closed, setClosed] = useState(() => asked() || pushSupport() !== "ok" || Notification.permission !== "default");
  const days = progress?.streak.current ?? 0;
  const worth = !closed && days >= FROM_DAYS && !!progress?.streak.today_done;
  const { data: reminder } = useQuery({ queryKey: REMINDER_KEY, queryFn: getReminder, enabled: worth });
  if (!worth || !reminder || reminder.time) return null;
  return (
    <ReminderDialog
      days={days}
      serverKey={reminder.key}
      onClose={() => {
        markAsked();
        setClosed(true);
      }}
    />
  );
}

function ReminderDialog({ days, serverKey, onClose }: { days: number; serverKey: string; onClose: () => void }) {
  const t = useT(M);
  const texts = useT(REMINDER_TEXT);
  const titleId = useId();
  const queryClient = useQueryClient();
  const [time, setTime] = useState(DEFAULT_TIME);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  const mutation = useMutation({
    mutationFn: () => turnOn(time || DEFAULT_TIME, serverKey),
    onSuccess: (fresh) => {
      queryClient.setQueryData(REMINDER_KEY, fresh);
      toast.success(t.done(fresh.time ?? time));
      onClose();
    },
    onError: (error) => {
      const unreachable = error instanceof PushUnreachable;
      toast.error(error instanceof PushRefused ? texts.refused : unreachable ? texts.unreachable : texts.failed);
      if (unreachable || error instanceof PushRefused) onClose();
    },
  });

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center bg-black/55 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-sm rounded-3xl bg-card p-6 text-center text-card-foreground shadow-2xl"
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
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Bell className="h-8 w-8" aria-hidden />
        </span>
        <h2 id={titleId} className="mt-4 text-xl font-bold tracking-tight">
          {t.title(days)}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t.intro}</p>
        <label className="mt-5 flex items-center justify-center gap-3 font-medium">
          {t.time}
          <input
            type="time"
            value={time}
            onChange={(event) => setTime(event.target.value)}
            className="h-11 rounded-lg border border-input bg-background px-3 text-lg tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
        <div className="mt-5 flex flex-col gap-2">
          <Button size="lg" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
            {t.yes}
          </Button>
          <Button variant="ghost" disabled={mutation.isPending} onClick={onClose}>
            {t.no}
          </Button>
        </div>
      </div>
    </div>
  );
}
