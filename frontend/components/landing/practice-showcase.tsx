"use client";

import { useEffect, useRef, useState } from "react";

import { CardFace } from "@/components/game/card-face";
import { Chest } from "@/components/game/chest";
import { WrittenGlyph } from "@/components/game/glyph";
import { MelodyChart } from "@/components/speaking/melody-chart";
import type { GameCard } from "@/lib/api/game";
import { GRID_COLOR } from "@/lib/handwriting";
import { messages, useT } from "@/lib/i18n";

const M = messages({
  en: {
    title: "Say it, write it, collect it",
    speak: "Speak and see your tones",
    speakText: "Say a word: the melody of your voice is drawn over a native speaker’s, and each tone is graded. Your voice stays on your device.",
    write: "Write by hand",
    writeText: "Draw the characters with your finger. Every stroke is checked, in the right order, with the model or from memory.",
    collect: "Open chests, collect cards",
    collectText: "Your practice earns coins. They open chests holding 174 cards on Chinese culture, from noodles to the phoenix.",
    chart: "The voice of a learner drawn over the model, for the word 学习",
    phoenix: "phoenix",
    dumplings: "dumplings",
    panda: "giant panda",
  },
  fr: {
    title: "Dis-le, écris-le, collectionne-le",
    speak: "Parle et vois tes tons",
    speakText: "Dis un mot : la mélodie de ta voix se dessine sur celle d’une voix native, et chaque ton est noté. Ta voix reste sur ton appareil.",
    write: "Écris à la main",
    writeText: "Trace les caractères au doigt. Chaque trait est vérifié, dans le bon ordre, avec le modèle ou de mémoire.",
    collect: "Ouvre des coffres, collectionne des cartes",
    collectText: "Tes entraînements rapportent des pièces. Elles ouvrent des coffres qui cachent 174 cartes sur la culture chinoise, des nouilles au phénix.",
    chart: "La voix d’un élève dessinée sur le modèle, pour le mot 学习",
    phoenix: "phénix",
    dumplings: "raviolis",
    panda: "panda géant",
  },
});

const NATIVE = [
  [-2.4, -3.1, -3.4, -3, -1.2, 1.6, 3.6, 4.2],
  [-3, -3.6, -3.2, -2.4, -1.6, -0.9, -0.3, 0.3],
];
const LEARNER = [
  { contour: [-1.2, -2, -2.4, -2.3, -1.4, 0.4, 2.6, 3.9], verdict: "good" as const },
  { contour: [-1.6, -2.4, -2.7, -2.1, -1.2, -0.8, -0.1, 0.8], verdict: "good" as const },
];

type Shown = Pick<GameCard, "key" | "family" | "hanzi" | "pinyin" | "rarity" | "meaning" | "level">;

/** Home page: speaking, handwriting and the cards, each shown with the real component. */
export function PracticeShowcase() {
  const t = useT(M);
  const section = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  // Nothing is downloaded or animated before the section is on screen.
  useEffect(() => {
    const element = section.current;
    if (!element || typeof IntersectionObserver !== "function") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        observer.disconnect();
      },
      { rootMargin: "0px 0px -15% 0px" }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const cards: Shown[] = [
    { key: "food.dumpling", family: "food", hanzi: "饺子", pinyin: "jiǎozi", rarity: "rare", meaning: t.dumplings, level: 3 },
    { key: "myths.phoenix", family: "myths", hanzi: "凤凰", pinyin: "fènghuáng", rarity: "legendary", meaning: t.phoenix, level: 5 },
    { key: "nature.panda", family: "nature", hanzi: "熊猫", pinyin: "xióngmāo", rarity: "epic", meaning: t.panda, level: 1 },
  ];

  return (
    <section ref={section} className="border-t border-border">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <h2 className="max-w-2xl text-3xl font-semibold tracking-[-0.02em] sm:text-[2.25rem]">{t.title}</h2>
        <div className="mt-12 grid gap-x-10 gap-y-14 lg:grid-cols-3">
          <div>
            <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-border bg-card px-5">
              <p className="hanzi mb-3 text-4xl">学习</p>
              <MelodyChart model={NATIVE} mine={seen ? LEARNER : null} label={t.chart} />
            </div>
            <h3 className="mt-6 text-lg font-semibold">{t.speak}</h3>
            <p className="mt-2 leading-relaxed text-muted-foreground">{t.speakText}</p>
          </div>
          <div>
            <div className="relative flex h-64 items-center justify-center overflow-hidden rounded-2xl border border-border bg-card">
              <svg aria-hidden viewBox="0 0 100 100" className="absolute aspect-square h-[88%]">
                <g stroke={GRID_COLOR} strokeWidth="0.6" strokeDasharray="2.5 2" fill="none">
                  <rect x="1" y="1" width="98" height="98" strokeDasharray="none" />
                  <path d="M50 1v98M1 50h98M1 1l98 98M99 1L1 99" />
                </g>
              </svg>
              {seen && <WrittenGlyph hanzi="永" speed={0.35} className="relative h-[80%]" />}
            </div>
            <h3 className="mt-6 text-lg font-semibold">{t.write}</h3>
            <p className="mt-2 leading-relaxed text-muted-foreground">{t.writeText}</p>
          </div>
          <div>
            <div className="relative flex h-64 items-center justify-center overflow-hidden rounded-2xl border border-border bg-card">
              {seen && (
                <div className="flex items-end -space-x-6 pb-12">
                  {cards.map((card, i) => (
                    <CardFace
                      key={card.hanzi}
                      card={card}
                      className="w-[6.6rem]"
                      style={{ transform: `rotate(${(i - 1) * 9}deg) translateY(${i === 1 ? -10 : 6}px)`, zIndex: i === 1 ? 2 : 1 }}
                    />
                  ))}
                </div>
              )}
              <Chest kind="dragon" className="absolute -bottom-3 z-10 w-28" />
            </div>
            <h3 className="mt-6 text-lg font-semibold">{t.collect}</h3>
            <p className="mt-2 leading-relaxed text-muted-foreground">{t.collectText}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
