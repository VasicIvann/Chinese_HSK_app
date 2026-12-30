"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { useProgress } from "@/components/progress/progress-chips";
import { formatXp } from "@/components/progress/rank";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type Achievement,
  type AchievementKey,
  type Achievements,
  ACHIEVEMENTS_KEY,
  getAchievements,
  postAchievementsSeen,
} from "@/lib/api/progress";
import { messages, useLanguage, useT } from "@/lib/i18n";
import { whenQuietEnds } from "@/lib/quiet";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    title: "Achievements",
    intro: "Fifteen seals to earn, each in three steps: clay, jade, then gold.",
    count: (n: number, total: number) => `${n} of ${total}`,
    tier1: "clay seal",
    tier2: "jade seal",
    tier3: "gold seal",
    locked: "not earned yet",
    complete: "Complete",
    unlockedOne: (name: string) => `Achievement: ${name}`,
    unlockedHow: (tier: string) => `You earned the ${tier}. See it on your Account page.`,
    unlockedMany: (n: number) => `${n} achievements unlocked`,
    unlockedManyHow: "Your past practice counts. See them on your Account page.",
    failed: "Could not load your achievements.",
    names: {
      explorer: "Explorer",
      streak: "Perseverance",
      words: "Vocabulary",
      mastered: "Mastery",
      sets: "Practice",
      perfect: "Full marks",
      listening: "Good ear",
      reading: "Reader",
      grammar: "Grammarian",
      tones: "Perfect pitch",
      expression: "Writer",
      drawings: "Calligrapher",
      speaking: "Speaker",
      handwriting: "Steady hand",
      cards: "Collector",
    } as Record<AchievementKey, string>,
    units: {
      explorer: "kinds of practice tried",
      streak: "days in a row",
      words: "words seen",
      mastered: "words mastered",
      sets: "sets finished",
      perfect: "sets without a mistake",
      listening: "listening sets",
      reading: "reading sets",
      grammar: "grammar sets",
      tones: "tone sets",
      expression: "texts corrected",
      drawings: "words written during a quiz",
      speaking: "speaking sets",
      handwriting: "handwriting sets",
      cards: "cards found",
    } as Record<AchievementKey, string>,
  },
  fr: {
    title: "Succès",
    intro: "Quinze sceaux à gagner, chacun en trois étapes\u00a0: argile, jade, puis or.",
    count: (n: number, total: number) => `${n} sur ${total}`,
    tier1: "sceau d'argile",
    tier2: "sceau de jade",
    tier3: "sceau d'or",
    locked: "pas encore gagné",
    complete: "Complet",
    unlockedOne: (name: string) => `Succès : ${name}`,
    unlockedHow: (tier: string) => `Tu gagnes le ${tier}. Retrouve-le sur ta page Compte.`,
    unlockedMany: (n: number) => `${n} succès débloqués`,
    unlockedManyHow: "Tes entraînements passés comptent. Retrouve-les sur ta page Compte.",
    failed: "Impossible de charger tes succès.",
    names: {
      explorer: "Touche-à-tout",
      streak: "Persévérance",
      words: "Vocabulaire",
      mastered: "Maîtrise",
      sets: "Entraînement",
      perfect: "Sans faute",
      listening: "Bonne oreille",
      reading: "Lecture",
      grammar: "Grammaire",
      tones: "Oreille absolue",
      expression: "Rédaction",
      drawings: "Calligraphie",
      speaking: "Beau parleur",
      handwriting: "Main sûre",
      cards: "Collection",
    } as Record<AchievementKey, string>,
    units: {
      explorer: "types d'entraînement essayés",
      streak: "jours d'affilée",
      words: "mots vus",
      mastered: "mots maîtrisés",
      sets: "séries terminées",
      perfect: "séries sans erreur",
      listening: "séries d'écoute",
      reading: "séries de lecture",
      grammar: "séries de grammaire",
      tones: "séries de tons",
      expression: "textes corrigés",
      drawings: "mots écrits pendant un quiz",
      speaking: "séries à l'oral",
      handwriting: "séries à la main",
      cards: "cartes trouvées",
    } as Record<AchievementKey, string>,
  },
});

/** The character carved in each seal. */
const SEAL: Record<AchievementKey, { hanzi: string; pinyin: string }> = {
  explorer: { hanzi: "探", pinyin: "tàn" },
  streak: { hanzi: "恒", pinyin: "héng" },
  words: { hanzi: "词", pinyin: "cí" },
  mastered: { hanzi: "熟", pinyin: "shú" },
  sets: { hanzi: "练", pinyin: "liàn" },
  perfect: { hanzi: "满", pinyin: "mǎn" },
  listening: { hanzi: "听", pinyin: "tīng" },
  reading: { hanzi: "读", pinyin: "dú" },
  grammar: { hanzi: "语", pinyin: "yǔ" },
  tones: { hanzi: "声", pinyin: "shēng" },
  expression: { hanzi: "文", pinyin: "wén" },
  drawings: { hanzi: "书", pinyin: "shū" },
  speaking: { hanzi: "说", pinyin: "shuō" },
  handwriting: { hanzi: "写", pinyin: "xiě" },
  cards: { hanzi: "藏", pinyin: "cáng" },
};

// Clay, jade, gold: the same materials as the rank badges.
const TIER_INK = ["", "#a34a2a", "#26795d", "#94690a"];

/** A square name seal (印章): the character reversed out of the ink; an empty frame until earned. */
export function Seal({ achievement, tier, size = 56 }: { achievement: AchievementKey; tier: number; size?: number }) {
  const earned = tier > 0;
  return (
    <span
      aria-hidden
      className={cn(
        "hanzi-song relative inline-flex shrink-0 select-none items-center justify-center font-bold leading-none",
        earned ? "text-[#fffaf2]" : "border-[1.5px] border-dashed border-muted-foreground/40 text-muted-foreground/50"
      )}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.6,
        // Hand-cut stone: no two corners alike.
        borderRadius: `${size * 0.14}px ${size * 0.09}px ${size * 0.16}px ${size * 0.11}px`,
        background: earned ? TIER_INK[tier] : undefined,
        boxShadow: earned ? `inset 0 0 0 ${size * 0.045}px ${TIER_INK[tier]}, inset 0 0 0 ${size * 0.075}px #fffaf2` : undefined,
      }}
    >
      {SEAL[achievement].hanzi}
    </span>
  );
}

/** Fetched again whenever the XP total changes, i.e. after each piece of practice. */
export function useAchievements() {
  const { data: progress } = useProgress();
  const xp = progress?.xp;
  return useQuery({
    queryKey: [...ACHIEVEMENTS_KEY, xp],
    queryFn: getAchievements,
    enabled: xp !== undefined,
    placeholderData: (previous?: Achievements) => previous,
  });
}

/** Mounted once in the app layout: announces the seals just earned. */
export function AchievementsListener() {
  const t = useT(M);
  const queryClient = useQueryClient();
  const { data } = useAchievements();
  const announced = useRef(new Set<string>());

  useEffect(() => {
    const fresh = data?.fresh.filter((f) => !announced.current.has(`${f.key}-${f.tier}`)) ?? [];
    if (fresh.length === 0) return;
    for (const f of fresh) announced.current.add(`${f.key}-${f.tier}`);
    whenQuietEnds(() => {
      if (fresh.length <= 2) {
        for (const { key, tier } of fresh) {
          toast.success(t.unlockedOne(t.names[key]), {
            description: t.unlockedHow([t.tier1, t.tier2, t.tier3][tier - 1]),
            icon: <Seal achievement={key} tier={tier} size={24} />,
            duration: 6000,
          });
        }
      } else {
        toast.success(t.unlockedMany(fresh.length), { description: t.unlockedManyHow, duration: 6000 });
      }
      postAchievementsSeen()
        .then(() =>
          queryClient.setQueriesData<Achievements>({ queryKey: ACHIEVEMENTS_KEY }, (old) => old && { ...old, fresh: [] })
        )
        .catch(() => undefined); // announced again at the next visit
    });
  }, [data, queryClient, t]);

  return null;
}

/** Account page: the 15 seals with the way left to the next step of each. */
export function AchievementsSection() {
  const t = useT(M);
  const { data, isError } = useAchievements();
  if (isError) return <p className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">{t.failed}</p>;
  if (!data) return <Skeleton className="h-80 w-full rounded-2xl" />;
  return (
    <section id="achievements" className="scroll-mt-24 rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-lg font-semibold tracking-tight">{t.title}</h2>
        <p className="text-sm font-semibold tabular-nums">{t.count(data.unlocked, data.total)}</p>
      </div>
      <p className="mt-0.5 text-sm text-muted-foreground">{t.intro}</p>
      <ul className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.items.map((item) => (
          <AchievementRow key={item.key} item={item} />
        ))}
      </ul>
    </section>
  );
}

function AchievementRow({ item }: { item: Achievement }) {
  const t = useT(M);
  const { language } = useLanguage();
  const pct = item.next === null ? 100 : Math.min(100, (item.value / item.next) * 100);
  const state = [t.locked, t.tier1, t.tier2, t.tier3][item.tier];
  return (
    <li className="flex items-center gap-4">
      <Seal achievement={item.key} tier={item.tier} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-tight">
          {t.names[item.key]}{" "}
          <span className="text-xs font-normal text-muted-foreground" aria-hidden>
            {SEAL[item.key].pinyin}
          </span>
          <span className="sr-only">({state})</span>
        </p>
        <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
          {item.next === null
            ? `${formatXp(item.value, language)} ${t.units[item.key]}`
            : `${formatXp(item.value, language)} / ${formatXp(item.next, language)} ${t.units[item.key]}`}
        </p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div
            className="h-1.5 rounded-full"
            style={{ width: `${pct}%`, background: TIER_INK[Math.min(3, item.next === null ? 3 : item.tier + 1)] }}
          />
        </div>
      </div>
    </li>
  );
}
