"use client";

import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

import { cardArt, CardBack, CardFace, CARD_TEXT } from "@/components/game/card-face";
import { Chest, CHEST_GLOW, CHEST_TEXT, Coin } from "@/components/game/chest";
import { Particles } from "@/components/game/particles";
import type { CardFamily, ChestKind, DrawnCard, OpenedChest, Rarity } from "@/lib/api/game";
import { sounds } from "@/lib/game/sounds";
import { messages, useLanguage, useT } from "@/lib/i18n";
import { haptic } from "@/lib/native";
import { hanCharacters, loadStrokes } from "@/lib/strokes";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    tap: "Tap the chest",
    tapAgain: (n: number) => (n === 1 ? "Again!" : "One more!"),
    opening: "Opening…",
    next: "Tap for the next card",
    last: "Tap to see everything",
    left: (n: number) => `${n} card${n === 1 ? "" : "s"} left`,
    all: "Show everything",
    isNew: "New!",
    copy: (have: number, need: number) => `Copies: ${have} of ${need}`,
    ready: "Ready to level up",
    maxed: "Top level reached",
    refund: (n: number) => `+${n} coins`,
    summary: (n: number) => (n === 0 ? "Copies for your cards" : `${n} new card${n === 1 ? "" : "s"}`),
    again: "One more",
    done: "Continue",
  },
  fr: {
    tap: "Touche le coffre",
    tapAgain: (n: number) => (n === 1 ? "Encore !" : "Une dernière fois !"),
    opening: "Ouverture…",
    next: "Touche pour la carte suivante",
    last: "Touche pour tout voir",
    left: (n: number) => `${n} carte${n > 1 ? "s" : ""} restante${n > 1 ? "s" : ""}`,
    all: "Tout afficher",
    isNew: "Nouvelle !",
    copy: (have: number, need: number) => `Exemplaires : ${have} sur ${need}`,
    ready: "Prête à monter de niveau",
    maxed: "Niveau maximum atteint",
    refund: (n: number) => `+${n} pièces`,
    summary: (n: number) => (n === 0 ? "Des exemplaires pour tes cartes" : `${n} nouvelle${n > 1 ? "s" : ""} carte${n > 1 ? "s" : ""}`),
    again: "Encore un",
    done: "Continuer",
  },
});

const RARITY_GLOW: Record<Rarity, string> = { common: "#e9dcc3", rare: "#6aa8ff", epic: "#ff5fa8", legendary: "#ffcb3d" };
const CONFETTI: Record<Rarity, string[]> = {
  common: ["#e9dcc3"],
  rare: ["#6aa8ff", "#dcecff", "#2f63bd"],
  epic: ["#ff5fa8", "#ffdca6", "#a02a55"],
  legendary: ["#ffcb3d", "#fff3c4", "#e2461f", "#ffffff"],
};
const KNOCKS = 3;

type Props = {
  kind: ChestKind;
  /** The server's answer, asked as soon as the chest is on stage. */
  opening: Promise<OpenedChest>;
  families: CardFamily[];
  /** Null when no other chest of this kind can be opened. */
  onAgain: (() => void) | null;
  onClose: () => void;
};

type Stage = "chest" | "cards" | "summary";

/** The whole screen for one chest: three knocks, the lid, then the cards one by one. */
export function ChestOpening({ kind, opening, families, onAgain, onClose }: Props) {
  const t = useT(M);
  const names = useT(CHEST_TEXT);
  const { language } = useLanguage();
  const still = useReducedMotion();
  const [stage, setStage] = useState<Stage>("chest");
  const [knocks, setKnocks] = useState(0);
  const [result, setResult] = useState<OpenedChest | null>(null);
  const [index, setIndex] = useState(0);
  const [turned, setTurned] = useState(false);
  const [burst, setBurst] = useState(0);
  const chest = useAnimationControls();
  const dialog = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    document.body.style.overflow = "hidden";
    const waiting = timers.current;
    return () => {
      waiting.forEach(window.clearTimeout);
      document.body.style.overflow = "";
      previous?.focus?.();
    };
  }, []);

  useEffect(() => {
    let alive = true;
    opening
      .then((opened) => {
        if (!alive) return;
        setResult(opened);
        // Ready to be written when their turn comes.
        opened.cards.forEach((c) => {
          new Image().src = cardArt(c.key);
        });
        opened.cards.forEach((c) => hanCharacters(c.hanzi).forEach((char) => void loadStrokes(char).catch(() => undefined)));
      })
      .catch(() => alive && onClose()); // the page shows why
    return () => {
      alive = false;
    };
  }, [opening, onClose]);

  useEffect(() => {
    void chest.start({ y: [-520, 0], scaleY: [1, 1, 0.9, 1], transition: { duration: still ? 0 : 0.55, ease: "easeIn" } });
    const id = window.setTimeout(() => sounds.land(), still ? 0 : 430);
    return () => window.clearTimeout(id);
  }, [chest, still]);

  const cards = useMemo(() => result?.cards ?? [], [result]);
  const card = cards[index] as DrawnCard | undefined;
  const best = cards[cards.length - 1]?.rarity ?? "common";
  const glow =
    stage === "chest"
      ? // The light gives a hint of what is inside.
        knocks >= KNOCKS
        ? RARITY_GLOW[best]
        : CHEST_GLOW[kind]
      : card && stage === "cards" && turned
        ? RARITY_GLOW[card.rarity]
        : CHEST_GLOW[kind];

  const show = useCallback(
    (at: number) => {
      const next = cards[at];
      setIndex(at);
      setTurned(false);
      // The rarer the card, the longer it stays face down.
      const wait = still ? 0 : { common: 260, rare: 380, epic: 850, legendary: 1300 }[next.rarity];
      timers.current.push(
        window.setTimeout(() => {
          setTurned(true);
          sounds.reveal(next.rarity);
          if (next.rarity !== "common") setBurst((b) => b + 1);
          if (next.rarity === "legendary") haptic("success", [40, 60, 120]);
          else haptic(next.rarity === "epic" ? "heavy" : "light", next.rarity === "epic" ? 40 : 0);
        }, wait)
      );
    },
    [cards, still]
  );

  const knock = () => {
    if (knocks >= KNOCKS) return;
    const n = knocks + 1;
    setKnocks(n);
    sounds.knock(n);
    haptic(n >= KNOCKS ? "heavy" : "light", 12 * n);
    void chest.start({
      rotate: [0, -3 * n, 3 * n, -2 * n, 0],
      scale: [1, 1 + 0.03 * n, 1],
      transition: { duration: 0.32 },
    });
  };

  // Lid up once the knocks are done and the cards are known.
  const opened = knocks >= KNOCKS && result !== null;
  useEffect(() => {
    if (!opened) return;
    sounds.burst();
    const burstTimer = window.setTimeout(() => setBurst((b) => b + 1), 60);
    const cardTimer = window.setTimeout(
      () => {
        setStage("cards");
        show(0);
      },
      still ? 0 : 850
    );
    return () => {
      window.clearTimeout(burstTimer);
      window.clearTimeout(cardTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the lid opens
  }, [opened]);

  const advance = () => {
    if (stage !== "cards") return;
    if (!turned) return;
    if (index + 1 < cards.length) show(index + 1);
    else setStage("summary");
  };

  const skip = () => {
    timers.current.forEach(window.clearTimeout);
    setStage("summary");
    sounds.reveal(best);
    if (best !== "common") setBurst((b) => b + 1);
  };

  const onKey = (event: React.KeyboardEvent) => {
    event.stopPropagation();
    if (event.key === "Escape" && result) onClose();
    if (event.target !== dialog.current || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    if (stage === "chest") knock();
    else advance();
  };

  const seal = (family: string) => families.find((f) => f.key === family)?.hanzi;

  return createPortal(
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={names.name[kind]}
      tabIndex={-1}
      onKeyDown={onKey}
      className="game-stage fixed inset-0 z-[80] flex select-none flex-col items-center overflow-hidden outline-none"
      style={{ "--glow": glow } as CSSProperties}
    >
      {(opened || stage !== "chest") && <div className="game-rays" aria-hidden />}

      {stage === "chest" && (
        <button type="button" onClick={knock} className="relative flex w-full flex-1 flex-col items-center justify-center gap-8 outline-none" aria-label={t.tap}>
          <motion.div animate={chest} initial={{ y: still ? 0 : -520 }} className="w-[min(78vw,24rem)]" style={{ originY: 1 }}>
            <Chest kind={kind} open={opened} />
          </motion.div>
          <span aria-live="polite" className="h-8 text-xl font-semibold">
            {knocks === 0 ? t.tap : knocks < KNOCKS ? t.tapAgain(knocks) : result ? "" : t.opening}
          </span>
        </button>
      )}

      {stage === "cards" && card && (
        <button type="button" onClick={advance} className="relative flex w-full flex-1 flex-col items-center justify-center gap-5 px-6 outline-none" aria-label={turned ? (index + 1 < cards.length ? t.next : t.last) : t.opening}>
          <AnimatePresence mode="popLayout">
            <motion.div
              key={index}
              initial={still ? false : { y: 380, scale: 0.35, opacity: 0.4, rotate: -8 }}
              animate={{ y: 0, scale: 1, opacity: 1, rotate: 0 }}
              exit={still ? undefined : { x: -420, rotate: -18, opacity: 0, transition: { duration: 0.22 } }}
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
              className="w-[min(62vw,17rem,42vh)]"
              style={{ perspective: 1100 }}
            >
              <motion.div
                className="game-flip"
                initial={{ rotateY: 180 }}
                animate={
                  turned
                    ? { rotateY: 0, x: 0 }
                    : card.rarity === "epic" || card.rarity === "legendary"
                      ? { rotateY: 180, x: still ? 0 : [0, -5, 5, -7, 7, -9, 9, 0] }
                      : { rotateY: 180 }
                }
                transition={turned ? { type: "spring", stiffness: 170, damping: 16 } : { duration: 0.8, delay: 0.25 }}
              >
                {turned ? <CardFace card={card} seal={seal(card.family)} written lively /> : <CardBack />}
                <CardBack />
              </motion.div>
            </motion.div>
          </AnimatePresence>
          <motion.div key={`text-${index}-${turned}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: turned ? 1 : 0, y: 0 }} transition={{ delay: still ? 0 : 0.35 }} className="flex h-28 flex-col items-center gap-1.5 text-center">
            {turned && <CardOutcome card={card} />}
          </motion.div>
          <p className="text-sm opacity-75">{index + 1 < cards.length ? t.left(cards.length - index - 1) : t.last}</p>
        </button>
      )}

      {stage === "summary" && result && (
        <div className="relative flex min-h-0 w-full max-w-3xl flex-1 flex-col items-center gap-6 overflow-y-auto px-5 pb-6 pt-12">
          <h2 className="text-center text-2xl font-bold">{t.summary(cards.filter((c) => c.new).length)}</h2>
          <ul className="my-auto flex w-full flex-wrap justify-center gap-3 sm:gap-4">
            {[...cards].reverse().map((c, i) => (
              <motion.li
                key={i}
                initial={still ? false : { opacity: 0, scale: 0.7, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ delay: still ? 0 : i * 0.05, type: "spring", stiffness: 300, damping: 22 }}
                className="w-[calc((100%-1.5rem)/3)] sm:w-32"
              >
                <CardFace card={c} seal={seal(c.family)} />
                <p className={cn("mt-1.5 text-center text-xs font-semibold", c.new ? "text-[#ffd76a]" : "opacity-80")}>
                  {c.new ? t.isNew : c.refund ? t.refund(c.refund) : c.need === null ? "+1" : `${c.copies} / ${c.need}`}
                </p>
              </motion.li>
            ))}
          </ul>
        </div>
      )}

      <Particles burst={burst} colors={CONFETTI[stage === "cards" && card ? card.rarity : best]} count={stage === "cards" && card?.rarity === "legendary" ? 150 : 70} />

      <div className="relative z-10 flex min-h-20 w-full max-w-3xl flex-wrap items-center justify-center gap-3 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {stage === "cards" && (
          <button type="button" onClick={skip} className="min-h-11 rounded-full px-5 text-sm font-medium underline-offset-4 opacity-80 hover:underline hover:opacity-100">
            {t.all}
          </button>
        )}
        {stage === "summary" && result && (
          <>
            {onAgain && (
              <button type="button" onClick={onAgain} className="min-h-12 flex-1 rounded-full border-2 border-[#ffd76a]/70 px-6 font-semibold text-[#ffe6a8] transition-colors hover:bg-[#ffd76a]/15 sm:flex-none">
                {t.again}
              </button>
            )}
            <button type="button" onClick={onClose} className="min-h-12 flex-1 rounded-full bg-[#ffd76a] px-8 font-semibold text-[#3b1408] transition-colors hover:bg-[#ffe08c] sm:flex-none">
              {t.done}
            </button>
            <p className="flex w-full items-center justify-center gap-1.5 text-sm tabular-nums opacity-85">
              <Coin /> {new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-US").format(result.coins)}
            </p>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}

/** Under the card: its rarity, and what this copy brings. */
function CardOutcome({ card }: { card: DrawnCard }) {
  const t = useT(M);
  const names = useT(CARD_TEXT);
  return (
    <>
      <p className="text-lg font-bold" style={{ color: RARITY_GLOW[card.rarity] }}>
        {names.rarity[card.rarity]}
      </p>
      {card.new ? (
        <p className="rounded-full bg-[#ffd76a] px-4 py-1 text-sm font-bold text-[#3b1408]">{t.isNew}</p>
      ) : card.refund > 0 ? (
        <p className="flex items-center gap-1.5 text-sm font-semibold">
          <Coin /> {t.refund(card.refund)}
        </p>
      ) : card.need === null ? (
        <p className="text-sm">{t.maxed}</p>
      ) : (
        <div className="w-44">
          <div className="h-2.5 overflow-hidden rounded-full bg-white/15">
            <motion.div
              className={cn("h-full rounded-full", card.copies >= card.need ? "bg-emerald-400" : "bg-[#6aa8ff]")}
              initial={{ width: `${Math.min(100, ((card.copies - 1) / card.need) * 100)}%` }}
              animate={{ width: `${Math.min(100, (card.copies / card.need) * 100)}%` }}
              transition={{ delay: 0.5, duration: 0.5 }}
            />
          </div>
          <p className="mt-1.5 text-sm tabular-nums">{card.copies >= card.need ? t.ready : t.copy(card.copies, card.need)}</p>
        </div>
      )}
    </>
  );
}
