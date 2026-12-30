"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Share2, Ticket } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Coin } from "@/components/game/chest";
import { Envelope } from "@/components/gifts/envelope";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { createReferralCode, getReferral, REFERRAL_KEY } from "@/lib/api/referral";
import { messages, useLocale, useT } from "@/lib/i18n";

const M = messages({
  en: {
    title: "Bring a friend",
    text: (n: string) => `${n} coins for them, ${n} for you.`,
    how: (xp: number) => `They enter your code when they sign up. Their envelope is there at once; yours comes when they have earned ${xp} XP, about ten words.`,
    create: "Create my code",
    code: "Your code",
    copy: "Copy the link",
    copied: "Link copied",
    share: "Send the invitation",
    invitation: (code: string) => `Learn Chinese with me on HSK Trainer. With my code ${code}, we each get 1,000 coins:`,
    started: (n: number) => `${n} friend${n === 1 ? "" : "s"} learning thanks to you`,
    waiting: (n: number) => `${n} signed up, about to start`,
    failed: "Could not create the code. Please try again.",
  },
  fr: {
    title: "Parraine un ami",
    text: (n: string) => `${n} pièces pour lui, ${n} pour toi.`,
    how: (xp: number) => `Il entre ton code en créant son compte. Son enveloppe arrive tout de suite ; la tienne, quand il a gagné ${xp} XP, soit une dizaine de mots.`,
    create: "Créer mon code",
    code: "Ton code",
    copy: "Copier le lien",
    copied: "Lien copié",
    share: "Envoyer l'invitation",
    invitation: (code: string) => `Apprends le chinois avec moi sur HSK Trainer. Avec mon code ${code}, on gagne 1 000 pièces chacun :`,
    started: (n: number) => `${n} ami${n > 1 ? "s" : ""} ${n > 1 ? "apprennent" : "apprend"} grâce à toi`,
    waiting: (n: number) => `${n} inscrit${n > 1 ? "s" : ""}, pas encore lancé${n > 1 ? "s" : ""}`,
    failed: "Impossible de créer le code. Réessaie.",
  },
});

/** Account page: the learner's referral code, on a ticket to hand over. */
export function ReferralCard() {
  const t = useT(M);
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: REFERRAL_KEY, queryFn: getReferral, staleTime: 60_000 });
  const [copied, setCopied] = useState(false);
  const create = useMutation({
    mutationFn: createReferralCode,
    onSuccess: (state) => queryClient.setQueryData(REFERRAL_KEY, state),
    onError: () => toast.error(t.failed),
  });
  if (!data?.coins) return null;
  const { code } = data;
  const link = `https://www.hsktrainer.com/signup?code=${code}`;
  const copy = () =>
    navigator.clipboard
      ?.writeText(link)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      })
      .catch(() => undefined);

  return (
    <Card>
      <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:gap-8 sm:p-6">
        <div className="flex shrink-0 justify-center sm:w-36" aria-hidden>
          <Envelope className="!w-20 -rotate-[9deg]" />
          <Envelope className="-ml-5 mt-4 !w-20 rotate-[8deg]" />
        </div>
        <section aria-label={t.title} className="flex min-w-0 flex-1 flex-col gap-3">
          <div>
            <h2 className="text-xl font-semibold">{t.title}</h2>
            <p className="flex items-center gap-1.5 font-medium">
              <Coin />
              {t.text(data.coins.toLocaleString(locale))}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{t.how(data.start_xp)}</p>
          </div>
          {code ? (
            <>
              <div className="referral-ticket flex items-center justify-between gap-3">
                <span className="min-w-0">
                  <span className="block text-xs">{t.code}</span>
                  <span className="block select-all break-all text-2xl font-bold tracking-[0.12em]">{code}</span>
                </span>
                <span className="hanzi shrink-0 text-3xl" lang="zh-CN" aria-hidden>
                  友
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => {
                    if (!navigator.share) return void copy();
                    // Closed without sending: nothing to say.
                    navigator.share({ text: t.invitation(code), url: link }).catch(() => undefined);
                  }}
                >
                  <Share2 className="h-4 w-4" aria-hidden />
                  {t.share}
                </Button>
                <Button variant="outline" onClick={copy}>
                  {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                  <span aria-live="polite">{copied ? t.copied : t.copy}</span>
                </Button>
              </div>
              {data.started + data.waiting > 0 && (
                <p className="text-sm">
                  {[data.started > 0 && t.started(data.started), data.waiting > 0 && t.waiting(data.waiting)].filter(Boolean).join(", ")}
                </p>
              )}
            </>
          ) : (
            <Button size="lg" className="self-start" disabled={create.isPending} onClick={() => create.mutate()}>
              <Ticket className="h-4 w-4" aria-hidden />
              {t.create}
            </Button>
          )}
        </section>
      </CardContent>
    </Card>
  );
}
