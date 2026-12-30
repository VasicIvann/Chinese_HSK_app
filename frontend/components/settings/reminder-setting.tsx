"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { SwitchTrack } from "@/components/quiz/quiz-setup";
import { Button } from "@/components/ui/button";
import { REMINDER_KEY } from "@/lib/api/reminders";
import { messages, useT } from "@/lib/i18n";
import { inIosApp } from "@/lib/native";
import {
  calendarReminder,
  deviceOn,
  loadReminder,
  PushRefused,
  pushSupport,
  PushUnreachable,
  saveReminder,
  tryReminder,
  turnOn,
  type PushSupport,
} from "@/lib/reminders";

export const DEFAULT_TIME = "19:00";

export const REMINDER_TEXT = messages({
  en: {
    label: "Daily reminder",
    how: "One notification a day, only if you have not practised yet.",
    time: "Time",
    test: "Try it now",
    sent: "Notification sent. It arrives in a few seconds.",
    notSent: "The notification could not be sent. Turn the reminder off and on again.",
    here: "Also on this device",
    refused: "Notifications were refused. Allow them for this site in the settings of your browser.",
    refusedIos: "Notifications were refused. Allow them in the iPhone settings: Notifications, HSK Trainer.",
    failed: "It did not work. Check your connection.",
    unreachable: "The notification service of your browser does not answer (it is blocked in some countries, such as China).",
    calendar: "Add it to my calendar",
    calendarTitle: "Chinese: 5 minutes on HSK Trainer",
    why: {
      install: "On iPhone and iPad, first add the site to your home screen: Share, then “Add to Home Screen”.",
      blocked: "Notifications are blocked for this site. Allow them in the settings of your browser, then come back here.",
      no: "This browser cannot show notifications.",
      ok: "",
    } as Record<PushSupport, string>,
  },
  fr: {
    label: "Rappel quotidien",
    how: "Une notification par jour, seulement si tu ne t'es pas encore entraîné.",
    time: "Heure",
    test: "Essayer maintenant",
    sent: "Notification envoyée. Elle arrive dans quelques secondes.",
    notSent: "La notification n'est pas partie. Désactive puis réactive le rappel.",
    here: "Aussi sur cet appareil",
    refused: "Les notifications ont été refusées. Autorise-les pour ce site dans les réglages de ton navigateur.",
    refusedIos: "Les notifications ont été refusées. Autorise-les dans les réglages de l'iPhone : Notifications, HSK Trainer.",
    failed: "Ça n'a pas marché. Vérifie ta connexion.",
    unreachable: "Le service de notifications de ton navigateur ne répond pas (il est bloqué dans certains pays, comme la Chine).",
    calendar: "L'ajouter à mon agenda",
    calendarTitle: "Chinois : 5 minutes sur HSK Trainer",
    why: {
      install: "Sur iPhone et iPad, ajoute d'abord le site à ton écran d'accueil : Partager, puis « Sur l'écran d'accueil ».",
      blocked: "Les notifications sont bloquées pour ce site. Autorise-les dans les réglages de ton navigateur, puis reviens ici.",
      no: "Ce navigateur ne sait pas afficher de notifications.",
      ok: "",
    } as Record<PushSupport, string>,
  },
});

/** The daily reminder, as a row of Settings: a switch, then the time and a trial. */
export function ReminderSetting() {
  const t = useT(REMINDER_TEXT);
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: REMINDER_KEY, queryFn: loadReminder });
  // Both depend on this browser: known after the first render.
  const [support, setSupport] = useState<PushSupport>("ok");
  const [here, setHere] = useState(true);
  const [unreachable, setUnreachable] = useState(false);
  useEffect(() => {
    let stale = false;
    deviceOn()
      .catch(() => false)
      .then((on) => {
        if (stale) return;
        setSupport(pushSupport());
        setHere(on);
      });
    return () => {
      stale = true;
    };
  }, [data]);

  const save = useMutation({
    mutationFn: (next: { time: string | null; device?: boolean }) =>
      next.time && next.device ? turnOn(next.time, data?.key) : saveReminder(next.time),
    onSuccess: (fresh, { device }) => {
      queryClient.setQueryData(REMINDER_KEY, fresh);
      setUnreachable(false);
      if (device) setHere(true);
    },
    onError: (error) => {
      setSupport(pushSupport());
      if (error instanceof PushUnreachable) return setUnreachable(true);
      toast.error(!(error instanceof PushRefused) ? t.failed : inIosApp() ? t.refusedIos : t.refused);
    },
  });
  const test = useMutation({
    mutationFn: tryReminder,
    onSuccess: ({ sent }) => (sent ? toast.success(t.sent) : toast.error(t.notSent)),
    onError: () => toast.error(t.failed),
  });

  const on = !!data?.time;
  const usable = support === "ok" || on;
  return (
    <div className="space-y-3 p-5 sm:px-6" id="reminder">
      <div className="flex items-center justify-between gap-6">
        <div className="min-w-0 flex-1">
          <p className="font-medium">{t.label}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{t.how}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={t.label}
          disabled={!data || save.isPending || !usable}
          onClick={() => save.mutate(on ? { time: null } : { time: DEFAULT_TIME, device: true })}
          className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50"
        >
          <SwitchTrack on={on} />
        </button>
      </div>
      {support !== "ok" && <p className="text-sm text-muted-foreground">{t.why[support]}</p>}
      {(unreachable || support !== "ok") && !here && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {unreachable && <p className="text-sm text-muted-foreground">{t.unreachable}</p>}
          <Button asChild variant="outline" size="sm">
            <a
              download="hsk-trainer.ics"
              href={`data:text/calendar;charset=utf-8,${encodeURIComponent(calendarReminder(data?.time ?? DEFAULT_TIME, t.calendarTitle))}`}
            >
              {t.calendar}
            </a>
          </Button>
        </div>
      )}
      {data?.time && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm font-medium">
            {t.time}
            <TimeField key={data.time} value={data.time} onChange={(time) => save.mutate({ time })} />
          </label>
          {here ? (
            <Button variant="ghost" size="sm" disabled={test.isPending} onClick={() => test.mutate()}>
              {t.test}
            </Button>
          ) : (
            support === "ok" && (
              <Button variant="outline" size="sm" disabled={save.isPending} onClick={() => save.mutate({ time: data.time, device: true })}>
                {t.here}
              </Button>
            )
          )}
        </div>
      )}
    </div>
  );
}

/** Saved when the field is left: the value goes through every hour while it is being set. */
export function TimeField({ value, onChange }: { value: string; onChange: (time: string) => void }) {
  const [draft, setDraft] = useState(value);
  return (
    <input
      type="time"
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => (draft ? draft !== value && onChange(draft) : setDraft(value))}
      className="h-10 rounded-lg border border-input bg-background px-3 text-base tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    />
  );
}
