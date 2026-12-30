"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Gift as GiftIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Coin } from "@/components/game/chest";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import type { AdminUser } from "@/lib/api/admin";
import { ApiError } from "@/lib/api/client";
import { ADMIN_GIFTS_KEY, getSiteGifts, GIFT_MESSAGE_MAX, sendSiteGift, type SiteGiftRow } from "@/lib/api/gifts";
import { messages, useLocale, useT } from "@/lib/i18n";
import { cn, serverDate } from "@/lib/utils";

const M = messages({
  en: {
    give: "Give coins",
    title: (who: string) => `A gift for ${who}`,
    how: "From the site's bank, which never runs out: your own coins do not move. The envelope is signed HSK Trainer.",
    coins: "Coins",
    message: "Message",
    placeholder: "Thank you for finding that bug!",
    send: (n: string) => `Send ${n} coins`,
    sent: (who: string) => `Envelope sent to ${who}`,
    failed: "The gift was not sent. Please try again.",
    has: (n: string) => `Has ${n} coins now.`,
    section: "Gifts",
    sectionHow: "The last ones sent from the site's bank. To give, open an account in the list below.",
    none: "No gift sent yet.",
    opened: "opened",
    waiting: "not opened yet",
    reported: "Reported messages",
    reportedHow: "The sender can no longer write to the one who reported.",
    fromTo: (from: string, to: string) => `${from} to ${to}`,
    gone: "deleted account",
  },
  fr: {
    give: "Offrir des pièces",
    title: (who: string) => `Un cadeau pour ${who}`,
    how: "Depuis la banque du site, qui ne se vide jamais : tes propres pièces ne bougent pas. L'enveloppe est signée HSK Trainer.",
    coins: "Pièces",
    message: "Message",
    placeholder: "Merci d'avoir trouvé ce bug !",
    send: (n: string) => `Envoyer ${n} pièces`,
    sent: (who: string) => `Enveloppe envoyée à ${who}`,
    failed: "Le cadeau n'est pas parti. Réessaie.",
    has: (n: string) => `A ${n} pièces pour l'instant.`,
    section: "Cadeaux",
    sectionHow: "Les derniers envoyés depuis la banque du site. Pour en offrir un, ouvre un compte dans la liste plus bas.",
    none: "Aucun cadeau envoyé pour l'instant.",
    opened: "ouvert",
    waiting: "pas encore ouvert",
    reported: "Messages signalés",
    reportedHow: "L'expéditeur ne peut plus écrire à celui qui l'a signalé.",
    fromTo: (from: string, to: string) => `${from} à ${to}`,
    gone: "compte supprimé",
  },
});

const AMOUNTS = [50, 100, 500, 1000, 5000];
const MOST = 100_000;

/** On the page of an account: coins from the site's endless bank. */
export function GiveFromSite({ user }: { user: AdminUser }) {
  const t = useT(M);
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("100");
  const [message, setMessage] = useState("");
  const who = user.nickname ?? user.email;
  const coins = /^\d+$/.test(amount) ? Number(amount) : 0;
  const mutation = useMutation({
    mutationFn: () => sendSiteGift({ user_id: user.id, coins, message: message.trim() }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_GIFTS_KEY });
      toast.success(t.sent(who));
      setOpen(false);
      setMessage("");
    },
    onError: (error) => toast.error(error instanceof ApiError && error.detail ? error.detail : t.failed),
  });
  return (
    <>
      <Button onClick={() => setOpen(true)} className="self-start">
        <GiftIcon className="h-4 w-4" aria-hidden />
        {t.give}
      </Button>
      {open && (
        <Modal label={t.title(who)} title={t.title(who)} onClose={() => setOpen(false)}>
          <p className="text-sm text-muted-foreground">
            {t.how} {t.has(user.coins.toLocaleString(locale))}
          </p>
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              mutation.mutate();
            }}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="site-gift-coins">{t.coins}</Label>
              <div className="flex flex-wrap gap-2">
                {AMOUNTS.map((n) => (
                  <Button key={n} type="button" size="sm" variant={coins === n ? "default" : "outline"} aria-pressed={coins === n} onClick={() => setAmount(String(n))}>
                    {n.toLocaleString(locale)}
                  </Button>
                ))}
              </div>
              <Input id="site-gift-coins" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 6))} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="site-gift-message">{t.message}</Label>
              <textarea
                id="site-gift-message"
                rows={3}
                maxLength={GIFT_MESSAGE_MAX}
                value={message}
                placeholder={t.placeholder}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <Button type="submit" size="lg" disabled={mutation.isPending || coins < 1 || coins > MOST}>
              {t.send(coins.toLocaleString(locale))}
            </Button>
          </form>
        </Modal>
      )}
    </>
  );
}

export function GiftsSection() {
  const t = useT(M);
  const { data } = useQuery({ queryKey: ADMIN_GIFTS_KEY, queryFn: getSiteGifts, retry: false });
  if (!data) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.section}</CardTitle>
        <CardDescription>{t.sectionHow}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {data.site.length === 0 ? <p className="text-sm text-muted-foreground">{t.none}</p> : <Rows rows={data.site} />}
        {data.reported.length > 0 && (
          <div>
            <h3 className="font-semibold">{t.reported}</h3>
            <p className="mb-1 text-sm text-muted-foreground">{t.reportedHow}</p>
            <Rows rows={data.reported} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Rows({ rows }: { rows: SiteGiftRow[] }) {
  const t = useT(M);
  const locale = useLocale();
  return (
    <ul className="flex flex-col">
      {rows.map((g) => (
        <li key={g.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border py-2.5 text-sm last:border-0">
          <span className="min-w-0 flex-1 basis-64">
            <span className="break-words font-medium">{g.reported_at ? t.fromTo(g.from ?? t.gone, g.to) : g.to}</span>
            {g.message && <span className="block break-words text-muted-foreground">{g.message}</span>}
          </span>
          <span className="flex items-center gap-1.5 font-semibold tabular-nums">
            <Coin className="h-4 w-4" />
            {g.coins.toLocaleString(locale)}
          </span>
          <span className={cn("text-xs", g.opened_at ? "text-emerald-700 dark:text-emerald-300" : "text-muted-foreground")}>
            {serverDate(g.created_at).toLocaleDateString(locale, { day: "numeric", month: "short" })}, {g.opened_at ? t.opened : t.waiting}
          </span>
        </li>
      ))}
    </ul>
  );
}
