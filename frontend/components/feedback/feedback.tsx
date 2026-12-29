"use client";

import { useMutation } from "@tanstack/react-query";
import { Loader2, MessageSquarePlus, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api/client";
import { FEEDBACK_KINDS, onOpenFeedback, openFeedback, postFeedback, type FeedbackKind } from "@/lib/api/site";
import { messages, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    open: "Give feedback",
    title: "Tell me what you think",
    intro: "HSK Trainer is made by one person. Every message is read.",
    kind: "What is it about?",
    kinds: { problem: "A problem", idea: "An idea", praise: "Something I like" },
    message: "Your message",
    placeholders: {
      problem: "What happened, and what did you expect?",
      idea: "What would help you study?",
      praise: "What works well for you?",
    },
    email: "Your e-mail, if you want an answer (optional)",
    badEmail: "This e-mail address does not look right.",
    send: "Send",
    close: "Close",
    thanks: "Thank you! Your message was sent.",
    failed: "Could not send the message. Try again in a moment.",
  },
  fr: {
    open: "Donner mon avis",
    title: "Dis-moi ce que tu en penses",
    intro: "HSK Trainer est fait par une seule personne. Chaque message est lu.",
    kind: "De quoi s'agit-il\u00a0?",
    kinds: { problem: "Un problème", idea: "Une idée", praise: "Ce que j'aime" },
    message: "Ton message",
    placeholders: {
      problem: "Que s'est-il passé, et à quoi t'attendais-tu\u00a0?",
      idea: "Qu'est-ce qui t'aiderait à réviser\u00a0?",
      praise: "Qu'est-ce qui marche bien pour toi\u00a0?",
    },
    email: "Ton e-mail, si tu veux une réponse (facultatif)",
    badEmail: "Cette adresse e-mail semble incorrecte.",
    send: "Envoyer",
    close: "Fermer",
    thanks: "Merci\u00a0! Ton message a été envoyé.",
    failed: "Impossible d'envoyer le message. Réessaie dans un instant.",
  },
});

/** Opens the feedback form (mounted once, in the providers). */
export function FeedbackButton({ className }: { className?: string }) {
  const t = useT(M);
  return (
    <button
      type="button"
      onClick={openFeedback}
      className={cn(
        "inline-flex h-11 items-center gap-2 rounded-full border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      <MessageSquarePlus className="h-4 w-4 text-primary" aria-hidden />
      {t.open}
    </button>
  );
}

export function FeedbackHost() {
  const [open, setOpen] = useState(false);
  useEffect(() => onOpenFeedback(() => setOpen(true)), []);
  return open ? <FeedbackDialog onClose={() => setOpen(false)} /> : null;
}

function FeedbackDialog({ onClose }: { onClose: () => void }) {
  const t = useT(M);
  const titleId = useId();
  const messageId = useId();
  const emailId = useId();
  const page = usePathname() ?? "";
  const field = useRef<HTMLTextAreaElement>(null);
  const [kind, setKind] = useState<FeedbackKind>("problem");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    retry: false,
    mutationFn: () =>
      postFeedback({ kind, message: message.trim(), email: email.trim() || undefined, page: page.slice(0, 96), website }),
    onSuccess: () => {
      toast.success(t.thanks);
      onClose();
    },
    onError: (err) =>
      // 422 carries technical details; the others (too many messages…) are written for people.
      setError(err instanceof ApiError && err.detail && err.status !== 422 && err.status < 500 ? err.detail : t.failed),
  });

  // Focus goes to the form, and back to the button that opened it.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    field.current?.focus();
    return () => opener?.focus?.();
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // The exercises listen to the keyboard too: nothing typed here may reach them.
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-card p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-card-foreground shadow-2xl sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.key !== "Escape" && event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="h-5 w-5" />
        </button>
        <h2 id={titleId} className="pr-10 text-xl font-bold tracking-tight">
          {t.title}
        </h2>
        <p className="mt-1.5 text-sm text-muted-foreground">{t.intro}</p>
        <form
          noValidate
          className="mt-5 flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) return setError(t.badEmail);
            setError(null);
            mutation.mutate();
          }}
        >
          <div role="radiogroup" aria-label={t.kind} className="flex flex-wrap gap-2">
            {FEEDBACK_KINDS.map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={kind === value}
                onClick={() => setKind(value)}
                className={cn(
                  "h-11 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  kind === value ? "border-primary bg-primary text-primary-foreground" : "border-input hover:bg-accent"
                )}
              >
                {t.kinds[value]}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={messageId}>{t.message}</Label>
            <textarea
              id={messageId}
              ref={field}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={5}
              maxLength={2000}
              placeholder={t.placeholders[kind]}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={emailId}>{t.email}</Label>
            <Input id={emailId} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          {/* Robots fill every field; people never see this one. */}
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            className="absolute -left-[9999px] h-px w-px opacity-0"
          />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" disabled={mutation.isPending || message.trim().length < 3}>
            {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {t.send}
          </Button>
        </form>
      </div>
    </div>
  );
}
