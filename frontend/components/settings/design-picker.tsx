"use client";

import { Check } from "lucide-react";

import { SwitchTrack } from "@/components/quiz/quiz-setup";
import { type Design, DESIGNS, MOVING, setDesign, setDesignMotion, useDesign, useDesignMotion } from "@/lib/design";
import { messages, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    aria: "Design",
    names: { simple: "Simple", porcelain: "Porcelain", pixel: "8-bit", lanterns: "Lanterns" },
    texts: {
      simple: "Rice paper, ink and seal red.",
      porcelain: "The blue and white of Chinese vases.",
      pixel: "An old game console, along the Great Wall.",
      lanterns: "A lantern festival on the water. Moves and answers your pointer.",
    },
    motion: "Moving scenery",
    motionHow: "Turn it off to save battery or to focus.",
  },
  fr: {
    aria: "Design",
    names: { simple: "Simple", porcelain: "Porcelaine", pixel: "8 bits", lanterns: "Lanternes" },
    texts: {
      simple: "Papier de riz, encre et rouge des sceaux.",
      porcelain: "Le bleu et blanc des vases chinois.",
      pixel: "Une vieille console, le long de la Grande Muraille.",
      lanterns: "Une fête des lanternes sur l'eau. Le décor bouge et suit ta souris.",
    },
    motion: "Décor animé",
    motionHow: "Désactive-le pour économiser la batterie ou te concentrer.",
  },
});

/** The designs of the site, each tile drawn with its own colours. Changes at once, on this device. */
export function DesignPicker() {
  const t = useT(M);
  const design = useDesign();
  return (
    <div role="radiogroup" aria-label={t.aria} className="grid gap-3 sm:grid-cols-2">
      {DESIGNS.map((value) => {
        const active = value === design;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setDesign(value)}
            className={cn(
              "overflow-hidden rounded-xl border-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active ? "border-primary" : "border-border hover:border-primary/50"
            )}
          >
            <Preview design={value} />
            <span className="flex items-start justify-between gap-3 px-4 py-3">
              <span>
                <span className="block font-semibold">{t.names[value]}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">{t.texts[value]}</span>
              </span>
              <Check className={cn("mt-1 h-5 w-5 shrink-0 text-primary", !active && "invisible")} aria-hidden />
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** A tiny page in the design: its scenery, a card with a character, a button. */
function Preview({ design }: { design: Design }) {
  return (
    <span aria-hidden data-design={design} className={`design-preview design-preview-${design}`}>
      <span className="design-preview-card">
        <span className="hanzi text-3xl leading-none text-primary">学</span>
        <span className="flex flex-1 flex-col gap-1.5">
          <span className="h-2 w-4/5 bg-foreground" />
          <span className="h-1.5 w-3/5 bg-muted-foreground" />
          <span className="design-preview-button mt-1.5" />
        </span>
      </span>
    </span>
  );
}

/** Only for the designs that move. */
export function DesignMotionSwitch() {
  const t = useT(M);
  const design = useDesign();
  const motion = useDesignMotion();
  if (!design || !MOVING.includes(design)) return null;
  return (
    <div className="flex items-center justify-between gap-6">
      <span>
        <span className="block text-sm font-medium">{t.motion}</span>
        <span className="block text-sm text-muted-foreground">{t.motionHow}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={motion}
        aria-label={t.motion}
        onClick={() => setDesignMotion(!motion)}
        className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <SwitchTrack on={motion} />
      </button>
    </div>
  );
}
