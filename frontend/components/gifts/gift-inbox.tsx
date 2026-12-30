"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Flag } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Coin } from "@/components/game/chest";
import { Envelope } from "@/components/gifts/envelope";
import { GiftDialog, type GiftTarget } from "@/components/gifts/gift-dialog";
import { useProgress } from "@/components/progress/progress-chips";
import { ProfileAvatar } from "@/components/progress/rank";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { GIFTS_KEY, openGift, reportGift, useGifts, type Gift } from "@/lib/api/gifts";
import { PROGRESS_KEY } from "@/lib/api/progress";
import { sounds } from "@/lib/game/sounds";
import { messages, useLocale, useT } from "@/lib/i18n";
import { haptic } from "@/lib/native";
import { whenQuietEnds } from "@/lib/quiet";

const M = messages({
  en: {
    title: "You have a gift",
    from: (name: string) => `${name} sends you an envelope`,
    site: "HSK Trainer",
    gone: "A learner",
    open: "Open it",
    coins: (n: string) => `+${n} coins`,
    thanks: "Thank you",
    next: (n: number) => `Next one (${n})`,
    back: "Give something back",
    report: "Report this message",
    reported: "Reported. This learner cannot send you gifts any more.",
    failed: "The envelope did not open. Please try again.",
  },
  fr: {
    title: "Tu as un cadeau",
    from: (name: string) => `${name} t'envoie une enveloppe`,
    site: "HSK Trainer",
    gone: "Un joueur",
    open: "L'ouvrir",
    coins: (n: string) => `+${n} pièces`,
    thanks: "Merci",
    next: (n: number) => `La suivante (${n})`,
    back: "Offrir en retour",
    report: "Signaler ce message",
    reported: "C'est signalé. Ce joueur ne peut plus t'envoyer de cadeaux.",
    failed: "L'enveloppe ne s'est pas ouverte. Réessaie.",
  },
});

/** Mounted in the app layout: shows the envelopes received, between two sessions. */
export function GiftInbox() {
  const { data: progress } = useProgress();
  const count = progress?.game?.gifts ?? 0;
  const { data: box } = useGifts(count > 0);
  // The ones of this moment: opening one does not make the list move under the finger.
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [seen, setSeen] = useState<ReadonlySet<number>>(new Set());
  const [backTo, setBackTo] = useState<GiftTarget | null>(null);
  const fresh = count > 0 ? (box?.inbox.filter((g) => !seen.has(g.id)) ?? []) : [];
  const ready = gifts.length === 0 && fresh.length > 0;

  useEffect(() => {
    if (!ready) return;
    whenQuietEnds(() => {
      setSeen((s) => new Set([...s, ...fresh.map((g) => g.id)]));
      setGifts(fresh);
    });
    // Once for each arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  if (backTo) return <GiftDialog to={backTo} onClose={() => setBackTo(null)} />;
  if (gifts.length === 0) return null;
  return (
    <Received
      key={gifts[0].id}
      gift={gifts[0]}
      left={gifts.length - 1}
      // Closed before it was opened: it comes back at the next visit.
      onClose={() => setGifts([])}
      onNext={() => setGifts((g) => g.slice(1))}
      onGiveBack={(target) => {
        setGifts([]);
        setBackTo(target);
      }}
    />
  );
}

function Received({ gift, left, onClose, onNext, onGiveBack }: { gift: Gift; left: number; onClose: () => void; onNext: () => void; onGiveBack: (to: GiftTarget) => void }) {
  const t = useT(M);
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [reported, setReported] = useState(false);
  const { sender } = gift;
  const name = gift.from_site ? t.site : (sender?.nickname ?? t.gone);
  const open = useMutation({
    mutationFn: () => openGift(gift.id),
    onSuccess: () => {
      sounds.coin();
      haptic("success", [20, 50, 30]);
      void queryClient.invalidateQueries({ queryKey: PROGRESS_KEY });
      void queryClient.invalidateQueries({ queryKey: GIFTS_KEY });
    },
    onError: () => toast.error(t.failed),
  });
  const opened = open.isSuccess;
  return (
    <Modal label={t.title} onClose={onClose} className="items-center gap-3 text-center [&>div:first-child]:w-full">
      <div className="-mt-8 flex flex-col items-center gap-2">
        {gift.from_site ? (
          <span className="hanzi flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-3xl text-primary-foreground" aria-hidden>
            学
          </span>
        ) : (
          sender && <ProfileAvatar avatarUrl={sender.avatar_url} rankIndex={sender.rank.index} rankKey={sender.rank.key} size={56} />
        )}
        <h2 className="text-balance text-lg font-semibold">{t.from(name)}</h2>
      </div>
      <button
        type="button"
        disabled={opened || open.isPending}
        onClick={() => open.mutate()}
        aria-label={t.open}
        className={`mb-1 rounded-2xl transition-[margin] duration-500 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring ${opened ? "mt-24" : "gift-waiting mt-6"}`}
      >
        <Envelope open={opened} />
      </button>
      <div aria-live="polite" className="flex w-full flex-col items-center gap-2">
        {opened && (
          <>
            <p className="flex items-center gap-2 text-3xl font-bold tabular-nums">
              <Coin className="h-8 w-8" />
              {t.coins(gift.coins.toLocaleString(locale))}
            </p>
            {gift.message && <p className="max-w-sm break-words rounded-2xl bg-muted/60 px-5 py-3 text-lg">{gift.message}</p>}
          </>
        )}
      </div>
      {opened ? (
        <div className="flex w-full flex-col items-center gap-2 pt-1">
          <Button size="lg" className="w-full" onClick={onNext}>
            {left > 0 ? t.next(left) : t.thanks}
          </Button>
          {sender && (
            <Button size="lg" variant="outline" className="w-full" onClick={() => onGiveBack(sender)}>
              {t.back}
            </Button>
          )}
          {gift.message && !gift.from_site && (
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              disabled={reported}
              onClick={() => {
                setReported(true);
                reportGift(gift.id)
                  .then(() => toast.success(t.reported))
                  .catch(() => setReported(false));
              }}
            >
              <Flag className="h-3.5 w-3.5" aria-hidden />
              {t.report}
            </Button>
          )}
        </div>
      ) : (
        <Button size="lg" className="w-full" disabled={open.isPending} onClick={() => open.mutate()}>
          {t.open}
        </Button>
      )}
    </Modal>
  );
}
