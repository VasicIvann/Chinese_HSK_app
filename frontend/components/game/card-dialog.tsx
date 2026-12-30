"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowUp, Check, ImageIcon, PenLine, Star, Type, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";

import { CardFace, CardFrames, CARD_TEXT } from "@/components/game/card-face";
import { Coin } from "@/components/game/chest";
import { Particles } from "@/components/game/particles";
import { HanziBoard, type BoardHandle } from "@/components/handwriting/hanzi-board";
import { ListenButton } from "@/components/listen-button";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { GAME_KEY, putShowcase, upgradeCard, type GameCard, type GameState } from "@/lib/api/game";
import { PROGRESS_KEY } from "@/lib/api/progress";
import { sounds } from "@/lib/game/sounds";
import { messages, useT } from "@/lib/i18n";
import { hanCharacters } from "@/lib/strokes";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    close: "Close",
    level: (n: number, max: number) => `Level ${n} of ${max}`,
    copies: (have: number, need: number) => `${have} of ${need} copies`,
    max: "This card is at the top level: it wears the imperial frame.",
    upgrade: (n: number) => `Go to level ${n}`,
    needCopies: (n: number) => `${n} more ${n === 1 ? "copy" : "copies"} to find in the chests.`,
    needCoins: (n: string) => `${n} coins missing. Each XP earns you one.`,
    how: "To raise it, write its character by hand.",
    trace: (c: string) => `Trace ${c} to reach the next level`,
    memory: "Write it from memory to reach the next level",
    hint: "Next stroke",
    cancel: "Not now",
    done: (n: number) => `Level ${n}!`,
    show: "Show on the leaderboard",
    shown: "Shown on the leaderboard",
    failed: "That did not work. Check your connection.",
    picture: "See the picture",
    word: "Show the word",
  },
  fr: {
    close: "Fermer",
    level: (n: number, max: number) => `Niveau ${n} sur ${max}`,
    copies: (have: number, need: number) => `${have} exemplaire${have > 1 ? "s" : ""} sur ${need}`,
    max: "Cette carte est au niveau maximum : elle porte le cadre impérial.",
    upgrade: (n: number) => `Passer au niveau ${n}`,
    needCopies: (n: number) => `Encore ${n} exemplaire${n > 1 ? "s" : ""} à trouver dans les coffres.`,
    needCoins: (n: string) => `Il te manque ${n} pièces. Chaque XP t'en rapporte une.`,
    how: "Pour l'améliorer, écris son caractère à la main.",
    trace: (c: string) => `Repasse ${c} pour atteindre le niveau suivant`,
    memory: "Écris-le de mémoire pour atteindre le niveau suivant",
    hint: "Trait suivant",
    cancel: "Pas maintenant",
    done: (n: number) => `Niveau ${n} !`,
    show: "Afficher au classement",
    shown: "Affichée au classement",
    failed: "Ça n'a pas marché. Vérifie ta connexion.",
    picture: "Voir l'illustration",
    word: "Afficher le mot",
  },
});

type Props = { card: GameCard; game: GameState; onClose: () => void };

/** One card up close: its story, its level, and the character to write to raise it. */
export function CardDialog({ card, game, onClose }: Props) {
  const t = useT(M);
  const names = useT(CARD_TEXT);
  const queryClient = useQueryClient();
  const dialog = useRef<HTMLDivElement>(null);
  const board = useRef<BoardHandle>(null);
  const [writing, setWriting] = useState(false);
  const [raised, setRaised] = useState(0);
  const [bare, setBare] = useState(false);
  const family = game.families.find((f) => f.key === card.family);
  const chars = hanCharacters(card.hanzi);
  // A different character at each level, for the words of several characters.
  const char = chars[(card.level - 1) % chars.length];
  const byHeart = card.level >= 3;
  const enough = card.need !== null && card.copies >= card.need;
  const rich = card.cost !== null && game.coins >= card.cost;
  const shown = game.showcase === card.key;
  const failed = useCallback((error: unknown) => {
    toast.error(error instanceof ApiError && error.detail ? error.detail : t.failed);
  }, [t]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      previous?.focus?.();
    };
  }, []);

  const upgrade = useMutation({
    mutationFn: () => upgradeCard(card.key),
    onSuccess: (updated) => {
      queryClient.setQueryData<GameState>(GAME_KEY, (old) =>
        old && {
          ...old,
          coins: old.coins - (card.cost ?? 0),
          cards: old.cards.map((c) => (c.key === updated.key ? updated : c)),
        }
      );
      void queryClient.invalidateQueries({ queryKey: PROGRESS_KEY });
      setWriting(false);
      setRaised((n) => n + 1);
      sounds.upgrade();
    },
    onError: (error) => {
      setWriting(false);
      failed(error);
    },
  });

  const showcase = useMutation({
    mutationFn: () => putShowcase(shown ? null : card.key),
    onSuccess: () => queryClient.setQueryData<GameState>(GAME_KEY, (old) => old && { ...old, showcase: shown ? null : card.key }),
    onError: failed,
  });

  const { mutate } = upgrade;
  const written = useCallback(
    () => {
      window.setTimeout(() => mutate(), 500);
    },
    [mutate]
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center overflow-y-auto bg-black/60 sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-label={`${card.hanzi} ${card.pinyin}`}
        tabIndex={-1}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Escape") onClose();
        }}
        className="relative max-h-[96dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-popover p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-popover-foreground shadow-2xl outline-none sm:rounded-3xl sm:p-7"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <X className="h-5 w-5" />
        </button>
        {writing ? (
          <div className="flex flex-col items-center gap-4 pt-8 text-center">
            <p className="text-lg font-semibold">{byHeart ? t.memory : t.trace(char)}</p>
            <p className="text-muted-foreground">
              {card.pinyin} · {card.meaning}
            </p>
            <HanziBoard ref={board} char={char} mode={byHeart ? "memory" : "guided"} onDone={written} />
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => board.current?.hint()}>
                {t.hint}
              </Button>
              <Button variant="ghost" onClick={() => setWriting(false)} disabled={upgrade.isPending}>
                {t.cancel}
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-[15rem_1fr] sm:gap-7">
            <div className="mx-auto flex w-56 flex-col gap-4 pt-2 sm:w-full sm:pt-1">
              <CardFace key={raised} card={card} seal={family?.hanzi} written lively bare={bare} fresh={raised > 0} />
              <Button variant="ghost" size="sm" onClick={() => setBare((b) => !b)} aria-pressed={bare}>
                {bare ? <Type className="h-4 w-4" /> : <ImageIcon className="h-4 w-4" />}
                {bare ? t.word : t.picture}
              </Button>
            </div>
            <div className="flex min-w-0 flex-col gap-4">
              <div className="sm:pr-10">
                <p className="flex items-center gap-2 text-sm font-semibold" style={{ color: `var(--rarity-${card.rarity})` }}>
                  {names.rarity[card.rarity]}
                  <span className="font-normal text-muted-foreground">{family?.name}</span>
                </p>
                <h2 className="flex items-center gap-1 text-2xl font-bold">
                  <span className="hanzi">{card.hanzi}</span>
                  <ListenButton text={card.hanzi} />
                </h2>
                <p className="text-muted-foreground">
                  {card.pinyin} · {card.meaning}
                </p>
              </div>
              <p>{card.note}</p>
              <div className="flex flex-col gap-2 rounded-2xl bg-muted/60 p-4">
                {raised > 0 && (
                  <p role="status" className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                    <ArrowUp className="h-4 w-4" aria-hidden /> {t.done(card.level)}
                  </p>
                )}
                <div className="flex justify-between gap-3 text-sm">
                  <span className="font-semibold">{t.level(card.level, game.max_level)}</span>
                  {card.need !== null && <span className="tabular-nums text-muted-foreground">{t.copies(card.copies, card.need)}</span>}
                </div>
                <CardFrames card={card} max={game.max_level} />
                {card.need === null || card.cost === null ? (
                  <p className="text-sm text-muted-foreground">{t.max}</p>
                ) : (
                  <>
                    <div className="h-2.5 overflow-hidden rounded-full bg-foreground/10" aria-hidden>
                      <div
                        className={cn("h-full rounded-full", enough ? "bg-emerald-600" : "bg-primary")}
                        style={{ width: `${Math.min(100, (card.copies / card.need) * 100)}%` }}
                      />
                    </div>
                    <Button size="lg" className="mt-1" disabled={!enough || !rich} onClick={() => setWriting(true)}>
                      <PenLine className="h-4 w-4" />
                      {t.upgrade(card.level + 1)}
                      <span className="ml-1 flex items-center gap-1 tabular-nums">
                        <Coin /> {card.cost}
                      </span>
                    </Button>
                    <p className="text-xs text-muted-foreground">
                      {!enough ? t.needCopies(card.need - card.copies) : !rich ? t.needCoins(String(card.cost - game.coins)) : t.how}
                    </p>
                  </>
                )}
              </div>
              <Button variant={shown ? "secondary" : "outline"} onClick={() => showcase.mutate()} disabled={showcase.isPending} aria-pressed={shown}>
                {shown ? <Check className="h-4 w-4" /> : <Star className="h-4 w-4" />}
                {shown ? t.shown : t.show}
              </Button>
            </div>
          </div>
        )}
        <Particles burst={raised} colors={["#ffcb3d", "#fff3c4", "#e2461f"]} origin={[0.3, 0.35]} />
      </div>
    </div>,
    document.body
  );
}
