"use client";

import { Download, Loader2, Share2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { Celebration } from "@/components/progress/celebration";
import { useProgress } from "@/components/progress/progress-chips";
import { useRankName } from "@/components/progress/rank";
import { Button } from "@/components/ui/button";
import { useDesign } from "@/lib/design";
import { messages, useLanguage, useT } from "@/lib/i18n";
import { gradeOf } from "@/lib/session-result";
import { drawShareCard } from "@/lib/share-card";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    grades: { perfect: "full marks", great: "great", good: "not bad", keep: "keep going" },
    share: "Share",
    title: "Your session as a picture",
    text: (right: number, total: number) => `${right}/${total} on HSK Trainer`,
    send: "Share the picture",
    save: "Download",
    close: "Close",
    failed: "The picture could not be made. Try again.",
    alt: (right: number, total: number) => `Picture of your session: ${right} out of ${total}`,
    sections: {
      vocab: "Vocabulary quiz", listening: "Listening", reading: "Reading", writing: "Writing",
      classifiers: "Measure words", tones: "Tones", speaking: "Speaking", handwriting: "Handwriting", weak: "Weak points",
    },
    right: { words: "words right", questions: "right answers" },
    rank: (name: string) => `Rank: ${name}`,
    streak: (n: number) => `${n} days in a row`,
  },
  fr: {
    grades: { perfect: "sans faute", great: "super", good: "pas mal", keep: "continue" },
    share: "Partager",
    title: "Ta session en image",
    text: (right: number, total: number) => `${right}/${total} sur HSK Trainer`,
    send: "Partager l'image",
    save: "Télécharger",
    close: "Fermer",
    failed: "Impossible de créer l'image. Réessaie.",
    alt: (right: number, total: number) => `Image de ta session : ${right} sur ${total}`,
    sections: {
      vocab: "Quiz de vocabulaire", listening: "Écoute", reading: "Lecture", writing: "Écriture",
      classifiers: "Classificateurs", tones: "Tons", speaking: "Parler", handwriting: "Écrire à la main", weak: "Points faibles",
    },
    right: { words: "mots justes", questions: "bonnes réponses" },
    rank: (name: string) => `Rang ${name}`,
    streak: (n: number) => `${n} jours de suite`,
  },
});

export type SessionKind = keyof (typeof M)["en"]["sections"];

/** Take off when the session was not about words. */
const WISHES = ["好", "学", "棒", "福", "加油"];

/** At the top of the results: a seal that says how it went and, from 60 %, the words that take off. */
export function SessionStamp({ right, total, words = [], className }: { right: number; total: number; words?: string[]; className?: string }) {
  const t = useT(M);
  // The words of the first render: a refresh of the page's data must not throw them again.
  const [flying] = useState(() => (words.length > 0 ? words : WISHES));
  if (total === 0) return null;
  const grade = gradeOf(right, total);
  return (
    <div className={cn("flex flex-col items-center gap-3 pb-1", className)}>
      <div className="session-stamp hanzi" lang="zh-CN" aria-hidden>
        <span>{grade.hanzi}</span>
      </div>
      <p className="text-sm text-muted-foreground">
        <span className="hanzi text-foreground" lang="zh-CN">
          {grade.hanzi}
        </span>{" "}
        {grade.pinyin}
        <span>, « {t.grades[grade.key]} »</span>
      </p>
      {grade.key !== "keep" && <Celebration words={flying} />}
    </div>
  );
}

export function ShareSession({ className, ...props }: { kind: SessionKind; right: number; total: number; className?: string }) {
  const t = useT(M);
  const [open, setOpen] = useState(false);
  if (props.total === 0) return null;
  return (
    <>
      <Button variant="outline" size={className ? "lg" : "default"} className={className} onClick={() => setOpen(true)}>
        <Share2 className="h-4 w-4" />
        {t.share}
      </Button>
      {open && <ShareDialog {...props} onClose={() => setOpen(false)} />}
    </>
  );
}

function ShareDialog({ kind, right, total, onClose }: { kind: SessionKind; right: number; total: number; onClose: () => void }) {
  const t = useT(M);
  const { language } = useLanguage();
  const design = useDesign() ?? "simple";
  const rankName = useRankName();
  const { data: progress } = useProgress();
  const [picture, setPicture] = useState<{ blob: Blob; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!progress) return;
    let gone = false;
    let url = "";
    drawShareCard({
      design,
      nickname: progress.nickname,
      avatarUrl: progress.avatar_url,
      rankIndex: progress.rank.index,
      rankLabel: `${t.rank(rankName(progress.rank.key))} ${progress.rank.hanzi}`,
      right,
      total,
      rightLabel: t.right[["vocab", "tones", "speaking", "handwriting", "weak"].includes(kind) ? "words" : "questions"],
      section: t.sections[kind],
      streakLabel: progress.streak.current > 1 ? t.streak(progress.streak.current) : "",
      date: new Date().toLocaleDateString(language === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric" }),
    })
      .then((blob) => {
        if (gone) return;
        url = URL.createObjectURL(blob);
        setPicture({ blob, url });
      })
      .catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
    // Drawn once, when it opens (and again if the design changes behind it).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [design, Boolean(progress)]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      previous?.focus?.();
    };
  }, []);

  const file = useMemo(() => picture && new File([picture.blob], "hsk-trainer.png", { type: "image/png" }), [picture]);
  const canSend = file !== null && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center overflow-y-auto bg-black/60 sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-label={t.title}
        tabIndex={-1}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Escape") onClose();
        }}
        className="relative flex max-h-[96dvh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-t-3xl bg-popover p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-popover-foreground shadow-2xl outline-none sm:rounded-3xl"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{t.title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mx-auto flex aspect-[4/5] max-h-[62dvh] w-full max-w-[22rem] items-center justify-center overflow-hidden rounded-xl bg-muted">
          {picture ? (
            // eslint-disable-next-line @next/next/no-img-element -- drawn on this device
            <img src={picture.url} alt={t.alt(right, total)} className="h-full w-full object-contain" />
          ) : failed ? (
            <p role="alert" className="px-6 text-center text-sm">
              {t.failed}
            </p>
          ) : (
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          )}
        </div>
        {picture && (
          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            {canSend && (
              <Button
                size="lg"
                className="sm:flex-1"
                onClick={() => {
                  // Closed without sending: nothing to say.
                  navigator.share({ files: [file!], text: `${t.text(right, total)} https://www.hsktrainer.com` }).catch(() => undefined);
                }}
              >
                <Share2 className="h-4 w-4" />
                {t.send}
              </Button>
            )}
            <Button size="lg" variant={canSend ? "outline" : "default"} className="sm:flex-1" asChild>
              <a href={picture.url} download="hsk-trainer.png">
                <Download className="h-4 w-4" />
                {t.save}
              </a>
            </Button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
