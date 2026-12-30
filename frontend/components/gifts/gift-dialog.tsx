"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Gift as GiftIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Coin } from "@/components/game/chest";
import { Envelope } from "@/components/gifts/envelope";
import { useProgress } from "@/components/progress/progress-chips";
import { ProfileAvatar, useRankName } from "@/components/progress/rank";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { ApiError } from "@/lib/api/client";
import { GIFT_MESSAGE_MAX, GIFT_XP, GIFTS_KEY, MAX_GIFT, MIN_GIFT, sendGift, useGifts } from "@/lib/api/gifts";
import { PROGRESS_KEY, type RankInfo } from "@/lib/api/progress";
import { messages, useLocale, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    title: "Give coins",
    have: (n: string) => `You have ${n} coins`,
    how: "How many coins?",
    lucky: { "18": "will prosper", "66": "all goes well", "88": "double joy", "168": "fortune all the way" } as Record<string, string>,
    other: "Another amount",
    message: "A few words",
    placeholder: "Well done on your streak!",
    bravo: "Well done!",
    send: (n: number) => `Give ${n} coins`,
    sent: (name: string) => `Your envelope is on its way to ${name}`,
    failed: "The gift was not sent. Please try again.",
    tooFresh: `You can give coins from ${GIFT_XP} XP on: a few quizzes and you are there.`,
    range: (max: number) => `Between ${MIN_GIFT} and ${max} coins.`,
    left: (n: number) => `Up to ${n} more coins today.`,
    none: "You have given all you can for today. Come back tomorrow.",
  },
  fr: {
    title: "Offrir des pièces",
    have: (n: string) => `Tu as ${n} pièces`,
    how: "Combien de pièces ?",
    lucky: { "18": "prospérité", "66": "tout roule", "88": "double joie", "168": "la fortune en route" } as Record<string, string>,
    other: "Un autre montant",
    message: "Un petit mot",
    placeholder: "Bravo pour ta série !",
    bravo: "Bravo !",
    send: (n: number) => `Offrir ${n} pièces`,
    sent: (name: string) => `Ton enveloppe est partie chez ${name}`,
    failed: "Le cadeau n'est pas parti. Réessaie.",
    tooFresh: `Tu peux offrir des pièces à partir de ${GIFT_XP} XP : encore quelques quiz.`,
    range: (max: number) => `Entre ${MIN_GIFT} et ${max} pièces.`,
    left: (n: number) => `Encore ${n} pièces au maximum aujourd'hui.`,
    none: "Tu as offert tout ce que tu pouvais aujourd'hui. Reviens demain.",
  },
});

/** Amounts that wish something in Chinese: 8 sounds like getting rich, 6 like going smoothly. */
const LUCKY = [18, 66, 88, 168];

export type GiftTarget = { nickname: string; avatar_url: string | null; rank: RankInfo };

export function GiftDialog({ to, onClose }: { to: GiftTarget; onClose: () => void }) {
  const t = useT(M);
  const locale = useLocale();
  const rankName = useRankName();
  const queryClient = useQueryClient();
  const { data: progress } = useProgress();
  const { data: box } = useGifts();
  const [amount, setAmount] = useState(String(LUCKY[0]));
  const [message, setMessage] = useState("");

  const coins = /^\d+$/.test(amount) ? Number(amount) : 0;
  const have = progress?.game?.coins ?? 0;
  const most = Math.min(MAX_GIFT, progress ? have : MAX_GIFT, box?.left.coins ?? MAX_GIFT);
  const spent = box && (box.left.gifts === 0 || box.left.coins < MIN_GIFT);
  const mutation = useMutation({
    mutationFn: () => sendGift({ to: to.nickname, coins, message: message.trim() }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PROGRESS_KEY });
      void queryClient.invalidateQueries({ queryKey: GIFTS_KEY });
      toast.success(t.sent(to.nickname));
      onClose();
    },
  });
  const error = mutation.error instanceof ApiError && mutation.error.detail ? mutation.error.detail : mutation.error ? t.failed : null;

  return (
    <Modal label={`${t.title}, ${to.nickname}`} title={t.title} onClose={onClose}>
      <div className="flex items-center gap-4">
        <ProfileAvatar avatarUrl={to.avatar_url} rankIndex={to.rank.index} rankKey={to.rank.key} size={64} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold">{to.nickname}</p>
          <p className="text-sm text-muted-foreground">
            {rankName(to.rank.key)} <span className="hanzi">{to.rank.hanzi}</span>
          </p>
        </div>
        <Envelope className="!w-14 shrink-0" />
      </div>
      {box && !box.can_send ? (
        <p className="rounded-xl bg-muted/60 px-4 py-3 text-sm">{t.tooFresh}</p>
      ) : spent ? (
        <p className="rounded-xl bg-muted/60 px-4 py-3 text-sm">{t.none}</p>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            mutation.mutate();
          }}
        >
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 flex w-full items-center justify-between text-sm font-medium">
              <span>{t.how}</span>
              <span className="flex items-center gap-1.5 font-normal text-muted-foreground">
                <Coin className="h-4 w-4" />
                {t.have(have.toLocaleString(locale))}
              </span>
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {LUCKY.map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={coins === n}
                  disabled={n > most}
                  onClick={() => setAmount(String(n))}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl border-2 px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-45",
                    coins === n ? "border-primary bg-accent/50" : "border-border hover:border-primary/50"
                  )}
                >
                  <Coin className="h-6 w-6" />
                  <span>
                    <span className="block text-lg font-bold leading-tight tabular-nums">{n}</span>
                    <span className="block text-xs text-muted-foreground">{t.lucky[String(n)]}</span>
                  </span>
                </button>
              ))}
            </div>
            <Input
              inputMode="numeric"
              aria-label={t.other}
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 3))}
              aria-describedby="gift-range"
              aria-invalid={coins < MIN_GIFT || coins > most}
            />
            <p id="gift-range" className={cn("text-xs", coins < MIN_GIFT || coins > most ? "text-destructive" : "text-muted-foreground")}>
              {box && box.left.coins < MAX_GIFT && box.left.coins <= have ? t.left(box.left.coins) : t.range(Math.max(MIN_GIFT, most))}
            </p>
          </fieldset>
          <div className="flex flex-col gap-2">
            <Label htmlFor="gift-message">{t.message}</Label>
            <textarea
              id="gift-message"
              rows={2}
              maxLength={GIFT_MESSAGE_MAX}
              value={message}
              placeholder={t.placeholder}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <div className="flex flex-wrap items-center gap-2">
              {["加油！", "恭喜发财！", t.bravo].map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => setMessage(idea)}
                  className="rounded-full border border-border px-3 py-1 text-sm hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {idea}
                </button>
              ))}
              <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                {message.length} / {GIFT_MESSAGE_MAX}
              </span>
            </div>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" disabled={mutation.isPending || coins < MIN_GIFT || coins > most}>
            <GiftIcon className="h-4 w-4" aria-hidden />
            {t.send(coins)}
          </Button>
        </form>
      )}
    </Modal>
  );
}
