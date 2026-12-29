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
      lanterns: "A lantern festival on the water. It moves and answers your touch.",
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
      lanterns: "Une fête des lanternes sur l'eau. Le décor bouge et réagit à tes gestes.",
    },
    motion: "Décor animé",
    motionHow: "Désactive-le pour économiser la batterie ou te concentrer.",
  },
});

/**
 * The designs of the site, each tile drawn with its own colours. Changes at once, on this device.
 * `compact` (welcome steps, prompt): the four fit on a phone's screen, only the chosen one is described.
 */
export function DesignPicker({ compact = false }: { compact?: boolean }) {
  const t = useT(M);
  const design = useDesign();
  const tiles = (
    <div role="radiogroup" aria-label={t.aria} className={cn("grid gap-3", compact ? "grid-cols-2" : "sm:grid-cols-2")}>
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
            <Preview design={value} compact={compact} />
            <span className={cn("flex items-start justify-between gap-3", compact ? "px-3 py-2" : "px-4 py-3")}>
              <span>
                <span className="block font-semibold">{t.names[value]}</span>
                {!compact && <span className="mt-0.5 block text-sm text-muted-foreground">{t.texts[value]}</span>}
              </span>
              <Check className={cn(compact ? "mt-0.5" : "mt-1", "h-5 w-5 shrink-0 text-primary", !active && "invisible")} aria-hidden />
            </span>
          </button>
        );
      })}
    </div>
  );
  if (!compact) return tiles;
  return (
    <div className="space-y-3">
      {tiles}
      {/* Two lines kept free: the buttons below do not jump from one design to another. */}
      <p aria-live="polite" className="min-h-10 text-sm text-muted-foreground">
        {design && t.texts[design]}
      </p>
    </div>
  );
}

/** A tiny page in the design: its scenery, a card with a character, a button. */
function Preview({ design, compact }: { design: Design; compact: boolean }) {
  return (
    <span aria-hidden data-design={design} className={cn("design-preview", `design-preview-${design}`, compact && "design-preview-compact")}>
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
