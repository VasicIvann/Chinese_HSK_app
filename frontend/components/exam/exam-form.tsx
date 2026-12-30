"use client";

import { useState } from "react";
import { toast } from "sonner";

import { LevelPicker } from "@/components/exercises/level-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api/client";
import { dayOf, isoDay, useExam, useSaveExam, type ExamChoice, type ExamPlan } from "@/lib/api/exam";
import type { HskLevel } from "@/lib/api/types";
import { messages, useLanguage, useT } from "@/lib/i18n";
import { useHskVersion } from "@/lib/hsk-version";
import { withinLevels } from "@/lib/levels";
import { useStudySettings } from "@/lib/study-settings";

const M = messages({
  en: {
    add: "Choose an exam",
    level: "Level of the exam",
    date: "Date",
    below: "Count the levels below too",
    belowHow: "Tick it if you have never studied their words on this site and still need to.",
    save: "Save",
    cancel: "Cancel",
    change: "Change",
    remove: "Remove",
    current: (level: number, date: string) => `HSK ${level}, ${date}`,
    pace: (n: number) => `${n} new word${n === 1 ? "" : "s"} a day`,
    saved: (n: number) => (n > 0 ? `${n} new word${n === 1 ? "" : "s"} a day until then` : "Exam saved"),
    failed: "Could not save. Please try again.",
  },
  fr: {
    add: "Choisir un examen",
    level: "Niveau de l'examen",
    date: "Date",
    below: "Compter aussi les niveaux d'avant",
    belowHow: "Coche si tu n'as jamais étudié leurs mots sur ce site et que tu en as encore besoin.",
    save: "Enregistrer",
    cancel: "Annuler",
    change: "Modifier",
    remove: "Retirer",
    current: (level: number, date: string) => `HSK ${level}, le ${date}`,
    pace: (n: number) => `${n} ${n > 1 ? "nouveaux mots" : "nouveau mot"} par jour`,
    saved: (n: number) => (n > 0 ? `${n} ${n > 1 ? "nouveaux mots" : "nouveau mot"} par jour d'ici là` : "Examen enregistré"),
    failed: "Impossible d'enregistrer. Réessaie.",
  },
});

/** Settings: the exam being prepared, if any. */
export function ExamSetting() {
  const t = useT(M);
  const { language } = useLanguage();
  const { data: plan, isLoading } = useExam();
  const save = useSaveExam();
  const [editing, setEditing] = useState(false);
  if (isLoading) return null;
  const onError = (error: unknown) => toast.error(error instanceof ApiError && error.detail ? error.detail : t.failed);

  if (editing) {
    return (
      <ExamForm
        plan={plan ?? null}
        busy={save.isPending}
        onCancel={() => setEditing(false)}
        onSave={(choice) =>
          save.mutate(choice, {
            onSuccess: (saved) => {
              setEditing(false);
              if (saved) toast.success(t.saved(saved.per_day));
            },
            onError,
          })
        }
      />
    );
  }
  if (!plan) {
    return (
      <Button variant="outline" onClick={() => setEditing(true)}>
        {t.add}
      </Button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="min-w-[12rem] flex-1">
        <span className="font-semibold">
          {t.current(plan.level, dayOf(plan.date).toLocaleDateString(language === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric" }))}
        </span>
        {plan.phase === "learn" && <span className="block text-sm text-muted-foreground">{t.pace(plan.per_day)}</span>}
      </p>
      <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
        {t.change}
      </Button>
      <Button variant="ghost" size="sm" disabled={save.isPending} onClick={() => save.mutate(null, { onError })}>
        {t.remove}
      </Button>
    </div>
  );
}

function ExamForm({ plan, busy, onSave, onCancel }: { plan: ExamPlan | null; busy: boolean; onSave: (choice: ExamChoice) => void; onCancel: () => void }) {
  const t = useT(M);
  const { level: accountLevel } = useStudySettings();
  const [level, setLevel] = useState<HskLevel | null>(plan?.level ?? null);
  const [date, setDate] = useState(plan && plan.phase !== "passed" ? plan.date : "");
  const [below, setBelow] = useState(plan?.scope === "all");
  const { version } = useHskVersion();
  const picked = level ?? accountLevel;
  const chosen = picked && withinLevels(picked, version);
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (chosen && date) onSave({ level: chosen, date, scope: below ? "all" : "level" });
      }}
    >
      <div className="space-y-1.5">
        <p className="text-sm font-medium">{t.level}</p>
        <LevelPicker level={(chosen ?? 0) as HskLevel} onChange={setLevel} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="exam-date">{t.date}</Label>
        <Input id="exam-date" type="date" required min={isoDay(1)} max={isoDay(730)} value={date} onChange={(e) => setDate(e.target.value)} className="max-w-56" />
      </div>
      {(chosen ?? 1) > 1 && (
        <label className="flex items-start gap-3">
          <input type="checkbox" checked={below} onChange={(e) => setBelow(e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--primary)]" />
          <span>
            <span className="text-sm font-medium">{t.below}</span>
            <span className="block text-sm text-muted-foreground">{t.belowHow}</span>
          </span>
        </label>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={busy || !chosen || !date}>
          {t.save}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t.cancel}
        </Button>
      </div>
    </form>
  );
}
