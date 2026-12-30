"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUp, Check, ChevronDown, RefreshCw, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { CardDialog } from "@/components/game/card-dialog";
import { CardFace, CardMissing, CARD_TEXT } from "@/components/game/card-face";
import { Chest, CHEST_TEXT, Coin } from "@/components/game/chest";
import { ChestOpening } from "@/components/game/chest-opening";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import {
  buyCard,
  claimFamily,
  claimQuest,
  GAME_KEY,
  getGame,
  openChest,
  RARITIES,
  swapQuest,
  type ChestInfo,
  type ChestKind,
  type GameState,
  type OpenedChest,
  type QuestKey,
  type Reward,
} from "@/lib/api/game";
import { PROGRESS_KEY } from "@/lib/api/progress";
import { setSoundOn, soundOn, sounds } from "@/lib/game/sounds";
import { messages, useLanguage, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    title: "Chests and cards",
    intro: "Every XP you earn is worth one coin. Coins open chests, and chests hold cards to collect.",
    coins: "coins",
    free: "Coins are only earned by practising: there is nothing to pay with real money.",
    soundOn: "Sounds on",
    soundOff: "Sounds off",
    failed: "Could not load your chests.",
    retry: "Try again",
    action: "That did not work. Check your connection.",
    quests: "Today's quests",
    newIn: (h: number, m: number) => `New ones in ${h > 0 ? `${h} h ` : ""}${m} min`,
    quest: {
      goal: "Reach your daily goal",
      words: "Answer 20 vocabulary cards",
      handwriting: "Write a set by hand",
      speaking: "Finish a speaking set",
      tones: "Finish a tone set",
      listening: "Finish a listening set",
      reading: "Finish a reading set",
      grammar: "Finish a grammar set",
      classifiers: "Finish a measure-word set",
      perfect: "Finish a set without a mistake (5 questions or more)",
      variety: "Practise in 3 different ways",
    } as Record<QuestKey, string>,
    collect: "Collect",
    collected: "Collected",
    go: "Go",
    swap: "Another quest",
    allThree: (chest: string) => `All three collected: ${chest}`,
    chests: "Chests",
    open: "Open",
    toOpen: (n: number) => `${n} to open`,
    cards: (n: number) => `${n} cards`,
    promise: { common: "", rare: "a rare one at least", epic: "an epic one at least", legendary: "a legendary one for sure" },
    missing: (n: string) => `${n} coins to go`,
    oddsTitle: "What are the odds?",
    oddsHow: "Chance of each rarity, for one card:",
    guarantee: (epic: number, legendary: number) =>
      `Whatever happens: an epic card within your next ${epic} cards, a legendary one within the next ${legendary}. Cards you don't have yet are three times as likely.`,
    chest: "Chest",
    shop: "Cards of the day",
    shopHow: "Three cards to buy directly, new ones every day.",
    buy: "Buy",
    bought: "Bought",
    collection: "Your collection",
    found: (n: number, total: number) => `${n} of ${total} cards`,
    family: (n: number, total: number) => `${n} of ${total}`,
    familyReward: (coins: string, chest: string) => `Complete the family: ${coins} coins and a chest (${chest})`,
    familyDone: "Family complete!",
    canRaise: "Can go up a level",
    reward: (r: string) => `You receive ${r}.`,
    coinsWord: (n: number) => `${n} coins`,
    andChest: (coins: string, chest: string) => `${coins} and a chest (${chest})`,
    gifts: (n: number) => `${n} chest${n === 1 ? "" : "s"} for the ranks you have reached!`,
  },
  fr: {
    title: "Coffres et cartes",
    intro: "Chaque XP gagné vaut une pièce. Les pièces ouvrent des coffres, et les coffres cachent des cartes à collectionner.",
    coins: "pièces",
    free: "Les pièces se gagnent seulement en t'entraînant : il n'y a rien à payer en argent réel.",
    soundOn: "Sons activés",
    soundOff: "Sons coupés",
    failed: "Impossible de charger tes coffres.",
    retry: "Réessayer",
    action: "Ça n'a pas marché. Vérifie ta connexion.",
    quests: "Quêtes du jour",
    newIn: (h: number, m: number) => `Nouvelles dans ${h > 0 ? `${h} h ` : ""}${m} min`,
    quest: {
      goal: "Atteins ton objectif du jour",
      words: "Réponds à 20 cartes de vocabulaire",
      handwriting: "Écris une série à la main",
      speaking: "Termine une série à l'oral",
      tones: "Termine une série de tons",
      listening: "Termine une série d'écoute",
      reading: "Termine une série de lecture",
      grammar: "Termine une série de grammaire",
      classifiers: "Termine une série de classificateurs",
      perfect: "Termine une série sans faute (5 questions ou plus)",
      variety: "Entraîne-toi de 3 façons différentes",
    } as Record<QuestKey, string>,
    collect: "Récupérer",
    collected: "Récupéré",
    go: "Y aller",
    swap: "Une autre quête",
    allThree: (chest: string) => `Les trois récupérées : ${chest}`,
    chests: "Coffres",
    open: "Ouvrir",
    toOpen: (n: number) => `${n} à ouvrir`,
    cards: (n: number) => `${n} cartes`,
    promise: { common: "", rare: "dont une rare au moins", epic: "dont une épique au moins", legendary: "dont une légendaire, c'est sûr" },
    missing: (n: string) => `Encore ${n} pièces`,
    oddsTitle: "Quelles sont les chances ?",
    oddsHow: "Chance de chaque rareté, pour une carte :",
    guarantee: (epic: number, legendary: number) =>
      `Quoi qu'il arrive : une carte épique dans tes ${epic} prochaines cartes, une légendaire dans les ${legendary} prochaines. Les cartes que tu n'as pas encore ont trois fois plus de chances de sortir.`,
    chest: "Coffre",
    shop: "Cartes du jour",
    shopHow: "Trois cartes à acheter directement, nouvelles chaque jour.",
    buy: "Acheter",
    bought: "Achetée",
    collection: "Ta collection",
    found: (n: number, total: number) => `${n} cartes sur ${total}`,
    family: (n: number, total: number) => `${n} sur ${total}`,
    familyReward: (coins: string, chest: string) => `Termine la famille : ${coins} pièces et un coffre (${chest})`,
    familyDone: "Famille complète !",
    canRaise: "Peut monter de niveau",
    reward: (r: string) => `Tu reçois ${r}.`,
    coinsWord: (n: number) => `${n} pièces`,
    andChest: (coins: string, chest: string) => `${coins} et un coffre (${chest})`,
    gifts: (n: number) => `${n} coffre${n > 1 ? "s" : ""} pour les rangs que tu as atteints !`,
  },
});

const QUEST_LINK: Record<QuestKey, string> = {
  goal: "/comprehension",
  words: "/comprehension",
  handwriting: "/handwriting",
  speaking: "/speaking",
  tones: "/tones",
  listening: "/listening",
  reading: "/reading",
  grammar: "/grammar",
  classifiers: "/classifiers",
  perfect: "/tones",
  variety: "/speaking",
};

export function CardsPage() {
  const t = useT(M);
  const chestNames = useT(CHEST_TEXT);
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: GAME_KEY, queryFn: getGame, staleTime: 0 });
  const game = query.data;
  const { language } = useLanguage();
  const fmt = (n: number) => new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-US").format(n);
  const [sound, setSound] = useState(soundOn);
  const [opening, setOpening] = useState<{ kind: ChestKind; result: Promise<OpenedChest>; n: number } | null>(null);
  const [cardKey, setCardKey] = useState<string | null>(null);

  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: GAME_KEY });
    void queryClient.invalidateQueries({ queryKey: PROGRESS_KEY });
  }, [queryClient]);

  const explain = useCallback(
    (error: unknown) => {
      toast.error(error instanceof ApiError && error.detail ? error.detail : t.action);
      refresh();
    },
    [refresh, t],
  );

  // Chests given for the ranks: announced once, by the answer that gives them.
  const announced = useRef(false);
  useEffect(() => {
    if (!game?.gifts.length || announced.current) return;
    announced.current = true;
    toast.success(t.gifts(game.gifts.length));
    void queryClient.invalidateQueries({ queryKey: PROGRESS_KEY });
  }, [game, t, queryClient]);

  const received = (reward: Reward) => {
    sounds.coin();
    const coins = t.coinsWord(reward.coins);
    toast.success(t.reward(reward.chest ? t.andChest(coins, chestNames.name[reward.chest]) : coins));
    refresh();
  };
  const claim = useMutation({ mutationFn: claimQuest, onSuccess: received, onError: explain });
  const swap = useMutation({ mutationFn: swapQuest, onSuccess: refresh, onError: explain });
  const family = useMutation({ mutationFn: claimFamily, onSuccess: received, onError: explain });
  const buy = useMutation({
    mutationFn: buyCard,
    onSuccess: (card) => {
      sounds.reveal(card.rarity);
      refresh();
      setCardKey(card.key);
    },
    onError: explain,
  });

  const start = (chest: ChestInfo) => {
    const result = openChest(chest.kind, chest.owned === 0);
    result.then(refresh, explain);
    setOpening((o) => ({ kind: chest.kind, result, n: (o?.n ?? 0) + 1 }));
  };
  const close = useCallback(() => setOpening(null), []);

  const toggleSound = () => {
    setSoundOn(!sound);
    setSound(!sound);
    if (!sound) sounds.coin();
  };

  const openable = (kind: ChestKind) => {
    const chest = game?.chests.find((c) => c.kind === kind);
    return chest && (chest.owned > 0 || (game?.coins ?? 0) >= chest.price) ? chest : null;
  };
  const again = opening && openable(opening.kind);
  // A card just bought is opened once the collection is up to date.
  const shownCard = game?.cards.find((c) => c.key === cardKey && c.level > 0);

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-xl">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t.title}</h1>
          <p className="mt-1 text-muted-foreground">{t.intro}</p>
        </div>
        <div className="flex items-center gap-2">
          {game && (
            <p className="flex items-center gap-2 rounded-full border border-border bg-card py-2 pl-2.5 pr-4 text-lg font-bold tabular-nums">
              <Coin className="h-7 w-7" />
              {fmt(game.coins)} <span className="sr-only">{t.coins}</span>
            </p>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSound}
            aria-pressed={sound}
            aria-label={sound ? t.soundOn : t.soundOff}
            title={sound ? t.soundOn : t.soundOff}
          >
            {sound ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </Button>
        </div>
      </header>

      {query.isLoading ? (
        <>
          <Skeleton className="h-52 w-full" />
          <Skeleton className="h-72 w-full" />
        </>
      ) : !game ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center text-muted-foreground">
            {t.failed}
            <Button variant="outline" onClick={() => void query.refetch()}>
              {t.retry}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <Chests game={game} onOpen={start} fmt={fmt} />
          <Quests
            game={game}
            busy={claim.isPending || swap.isPending}
            onClaim={(key) => claim.mutate(key)}
            onSwap={(key) => swap.mutate(key)}
            fmt={fmt}
          />
          <Shop game={game} busy={buy.isPending} onBuy={(key) => buy.mutate(key)} fmt={fmt} />
          <Collection game={game} busy={family.isPending} onOpenCard={setCardKey} onClaim={(key) => family.mutate(key)} />
          <p className="text-sm text-muted-foreground">{t.free}</p>
          {shownCard && <CardDialog card={shownCard} game={game} onClose={() => setCardKey(null)} />}
          {opening && (
            <ChestOpening
              key={opening.n}
              kind={opening.kind}
              opening={opening.result}
              families={game.families}
              onAgain={again ? () => start(again) : null}
              onClose={close}
            />
          )}
        </>
      )}
    </div>
  );
}

function Chests({ game, onOpen, fmt }: { game: GameState; onOpen: (chest: ChestInfo) => void; fmt: (n: number) => string }) {
  const t = useT(M);
  const names = useT(CHEST_TEXT);
  const rarity = useT(CARD_TEXT).rarity;
  return (
    <section aria-labelledby="chests-title" className="flex flex-col gap-4">
      <h2 id="chests-title" className="text-xl font-semibold">
        {t.chests}
      </h2>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {game.chests.map((chest) => {
          const won = chest.owned > 0;
          const enough = game.coins >= chest.price;
          return (
            <li
              key={chest.kind}
              className={cn(
                "relative flex flex-col items-center gap-2 rounded-2xl border bg-card p-3 text-center sm:p-4",
                won ? "border-primary shadow-lg shadow-primary/10" : "border-border",
              )}
            >
              {won && (
                <span className="absolute -top-2.5 right-3 z-10 rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-primary-foreground">
                  {t.toOpen(chest.owned)}
                </span>
              )}
              <Chest kind={chest.kind} className={cn("max-w-40", won && "chest-waiting", !won && !enough && "opacity-70 saturate-50")} />
              <div className="flex flex-1 flex-col">
                <h3 className="font-semibold leading-tight">{names.name[chest.kind]}</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t.cards(chest.cards)}
                  {chest.promise !== "common" && <span className="block">{t.promise[chest.promise]}</span>}
                </p>
              </div>
              <Button
                className="w-full"
                disabled={!won && !enough}
                onClick={() => onOpen(chest)}
                aria-label={`${t.open} ${names.name[chest.kind]}`}
              >
                {won ? (
                  t.open
                ) : enough ? (
                  <>
                    <Coin /> <span className="tabular-nums">{fmt(chest.price)}</span>
                  </>
                ) : (
                  <span className="text-xs tabular-nums">{t.missing(fmt(chest.price - game.coins))}</span>
                )}
              </Button>
            </li>
          );
        })}
      </ul>
      <details className="group rounded-2xl border border-border bg-card px-4 text-sm">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-medium">
          {t.oddsTitle}
          <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="flex flex-col gap-3 pb-4">
          <p className="text-muted-foreground">{t.oddsHow}</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[26rem] text-left tabular-nums">
              <thead>
                <tr className="text-muted-foreground">
                  <th className="py-1.5 pr-3 font-medium">{t.chest}</th>
                  {RARITIES.map((r) => (
                    <th key={r} className="py-1.5 pr-3 font-semibold" style={{ color: `var(--rarity-${r})` }}>
                      {rarity[r]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {game.chests.map((chest) => (
                  <tr key={chest.kind} className="border-t border-border">
                    <th className="py-1.5 pr-3 font-medium">{names.name[chest.kind]}</th>
                    {RARITIES.map((r) => (
                      <td key={r} className="py-1.5 pr-3">
                        {fmt(chest.odds[r])} %
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-muted-foreground">{t.guarantee(game.guarantees.epic, game.guarantees.legendary)}</p>
        </div>
      </details>
    </section>
  );
}

function Quests({
  game,
  busy,
  onClaim,
  onSwap,
  fmt,
}: {
  game: GameState;
  busy: boolean;
  onClaim: (key: QuestKey) => void;
  onSwap: (key: QuestKey) => void;
  fmt: (n: number) => string;
}) {
  const t = useT(M);
  const names = useT(CHEST_TEXT);
  const { quests } = game;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  const minutes = Math.max(0, Math.ceil((Date.parse(quests.next_at) - now) / 60_000));
  const claimed = quests.items.filter((q) => q.claimed).length;
  return (
    <section aria-labelledby="quests-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="quests-title" className="text-xl font-semibold">
          {t.quests}
        </h2>
        <p className="text-sm text-muted-foreground">{t.newIn(Math.floor(minutes / 60), minutes % 60)}</p>
      </div>
      <div className="rounded-2xl border border-border bg-card">
        <ul className="divide-y divide-border">
          {quests.items.map((q) => (
            <li key={q.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5">
              <div className="min-w-0 flex-1 basis-56">
                <p className={cn("font-medium", q.claimed && "text-muted-foreground")}>{t.quest[q.key]}</p>
                <div className="mt-1.5 flex items-center gap-3">
                  <div className="h-2 max-w-60 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                    <div
                      className={cn("h-full rounded-full", q.done ? "bg-emerald-600" : "bg-primary")}
                      style={{ width: `${Math.min(100, (q.value / q.target) * 100)}%` }}
                    />
                  </div>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {fmt(q.value)} / {fmt(q.target)}
                    {q.key === "goal" && " XP"}
                  </span>
                </div>
              </div>
              <div className="ml-auto flex items-center gap-3">
                <span className="flex items-center gap-1.5 text-sm font-semibold tabular-nums">
                  <Coin /> {q.coins}
                </span>
                <div className="flex w-36 justify-end gap-1">
                  {q.claimed ? (
                    <span className="flex h-10 items-center gap-1.5 text-sm text-emerald-700 dark:text-emerald-300">
                      <Check className="h-4 w-4" aria-hidden /> {t.collected}
                    </span>
                  ) : q.done ? (
                    <Button onClick={() => onClaim(q.key)} disabled={busy} className="w-full">
                      {t.collect}
                    </Button>
                  ) : (
                    <>
                      {quests.can_swap && q.key !== "goal" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onSwap(q.key)}
                          disabled={busy}
                          aria-label={`${t.swap} (${t.quest[q.key]})`}
                          title={t.swap}
                        >
                          <RefreshCw className="h-4 w-4" />
                        </Button>
                      )}
                      <Button asChild variant="outline">
                        <Link href={QUEST_LINK[q.key]}>{t.go}</Link>
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-3 rounded-b-2xl border-t border-border bg-muted/40 px-4 py-3">
          <Chest kind={quests.chest.kind} className={cn("w-14 shrink-0", !quests.chest.claimed && "opacity-80")} />
          <p className="flex-1 text-sm font-medium">{t.allThree(names.name[quests.chest.kind])}</p>
          <p className="flex gap-1.5" aria-label={`${claimed} / 3`}>
            {quests.items.map((q) => (
              <span key={q.key} className={cn("h-3 w-3 rounded-full", q.claimed ? "bg-emerald-600" : "bg-foreground/15")} />
            ))}
          </p>
        </div>
      </div>
    </section>
  );
}

function Shop({ game, busy, onBuy, fmt }: { game: GameState; busy: boolean; onBuy: (key: string) => void; fmt: (n: number) => string }) {
  const t = useT(M);
  const seal = (family: string) => game.families.find((f) => f.key === family)?.hanzi;
  return (
    <section aria-labelledby="shop-title" className="flex flex-col gap-4">
      <div>
        <h2 id="shop-title" className="text-xl font-semibold">
          {t.shop}
        </h2>
        <p className="text-sm text-muted-foreground">{t.shopHow}</p>
      </div>
      <ul className="grid max-w-xl grid-cols-3 gap-3 sm:gap-5">
        {game.shop.map((offer) => {
          const card = game.cards.find((c) => c.key === offer.key);
          if (!card) return null;
          return (
            <li key={offer.key} className="flex flex-col gap-2.5">
              <CardFace card={card} seal={seal(card.family)} className={cn(offer.bought && "opacity-50")} />
              <Button
                variant={offer.bought ? "ghost" : "default"}
                disabled={offer.bought || busy || game.coins < offer.price}
                onClick={() => onBuy(offer.key)}
                aria-label={offer.bought ? `${card.hanzi}: ${t.bought}` : `${t.buy} ${card.hanzi} (${fmt(offer.price)} ${t.coins})`}
                className="px-2"
              >
                {offer.bought ? (
                  <>
                    <Check className="h-4 w-4" /> {t.bought}
                  </>
                ) : (
                  <>
                    <Coin /> <span className="tabular-nums">{fmt(offer.price)}</span>
                  </>
                )}
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Collection({
  game,
  busy,
  onOpenCard,
  onClaim,
}: {
  game: GameState;
  busy: boolean;
  onOpenCard: (key: string) => void;
  onClaim: (key: string) => void;
}) {
  const t = useT(M);
  const names = useT(CHEST_TEXT);
  const { language } = useLanguage();
  // The family closest to being complete, else the first one.
  const [picked, setPicked] = useState<string>(
    () => [...game.families].sort((a, b) => Number(b.found < b.total) - Number(a.found < a.total) || b.found - a.found)[0].key,
  );
  const family = game.families.find((f) => f.key === picked) ?? game.families[0];
  const cards = game.cards.filter((c) => c.family === family.key);
  const found = game.cards.filter((c) => c.level > 0).length;
  const raisable = (key: string) => game.cards.some((c) => c.family === key && c.need !== null && c.copies >= c.need && c.level > 0);
  return (
    <section aria-labelledby="collection-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="collection-title" className="text-xl font-semibold">
          {t.collection}
        </h2>
        <p className="text-sm tabular-nums text-muted-foreground">{t.found(found, game.cards.length)}</p>
      </div>
      <div role="tablist" aria-label={t.collection} className="grid grid-cols-5 gap-1.5 sm:gap-2 lg:grid-cols-10">
        {game.families.map((f) => (
          <button
            key={f.key}
            type="button"
            role="tab"
            aria-selected={f.key === family.key}
            onClick={() => setPicked(f.key)}
            className={cn(
              "relative flex min-w-0 flex-col items-center rounded-xl border px-1 py-2 text-center transition-colors",
              f.key === family.key ? "border-primary bg-accent text-accent-foreground" : "border-border bg-card hover:bg-accent/50",
            )}
          >
            {(raisable(f.key) || (f.found === f.total && !f.claimed)) && (
              <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-emerald-600" aria-hidden />
            )}
            <span className="hanzi text-lg leading-tight" aria-hidden>
              {f.hanzi}
            </span>
            <span className="w-full truncate text-[11px] font-medium sm:text-xs">{f.name}</span>
            <span className="text-xs tabular-nums text-muted-foreground">
              {f.found}/{f.total}
            </span>
          </button>
        ))}
      </div>
      {!family.claimed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/60 px-4 py-3 text-sm">
          <p className="flex items-center gap-2">
            <Coin />{" "}
            {t.familyReward(
              new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-US").format(game.family_reward.coins),
              names.name[game.family_reward.chest],
            )}
          </p>
          {family.found === family.total && (
            <Button onClick={() => onClaim(family.key)} disabled={busy}>
              {t.collect}
            </Button>
          )}
        </div>
      )}
      {family.claimed && family.found === family.total && <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">{t.familyDone}</p>}
      <ul role="tabpanel" className="grid grid-cols-3 gap-x-4 gap-y-5 sm:grid-cols-6">
        {cards.map((card) => {
          const ready = card.need !== null && card.copies >= card.need;
          return (
            <li key={card.key}>
              {card.level === 0 ? (
                <CardMissing family={card.family} rarity={card.rarity} />
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenCard(card.key)}
                  className="group relative block w-full rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
                  aria-label={`${card.hanzi} ${card.pinyin}, ${card.meaning}${ready ? `. ${t.canRaise}` : ""}`}
                >
                  <CardFace card={card} seal={family.hanzi} className="transition-transform duration-200 group-hover:-translate-y-1" />
                  {ready && (
                    <span
                      className="absolute -bottom-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-white shadow"
                      title={t.canRaise}
                    >
                      <ArrowUp className="h-4 w-4" aria-hidden />
                    </span>
                  )}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
