import type { SyllableScore, SpokenTone } from "@/lib/pronunciation/score";
import { messages } from "@/lib/i18n";
import { toneLabel } from "@/lib/tones";

/** How to say each tone. */
export const TONE_HOW = messages({
  en: {
    1: "Keep your voice high and flat, as if singing one long note.",
    2: "Start in the middle and let your voice rise, as when you ask “what?”.",
    3: "Go down low and stay there: the rise at the end is small.",
    4: "Start high and drop sharply, like a firm “no!”.",
    5: "Light and short: hardly touch it.",
  } as Record<number, string>,
  fr: {
    1: "Garde ta voix haute et plate, comme une seule note tenue.",
    2: "Pars du milieu et laisse monter ta voix, comme quand tu demandes « quoi ? ».",
    3: "Descends bien bas et restes-y : la remontée à la fin est petite.",
    4: "Pars haut et tombe d'un coup, comme un « non ! » ferme.",
    5: "Léger et court : effleure-le.",
  } as Record<number, string>,
});

/** One sentence on what to change in a syllable, from what was heard. Null when it is right. */
export function adviceFor(s: SyllableScore, language: "en" | "fr"): string | null {
  if (s.verdict === "good") return null;
  const how = TONE_HOW[language][s.expected];
  if (s.expected === 5 || s.heard === null) return how;
  if (s.heard === s.expected) return how;
  const { contour } = s.trace;
  const rise = contour[contour.length - 1] - contour[0];
  const range = Math.max(...contour) - Math.min(...contour);
  const heard = toneLabel(s.heard as SpokenTone);
  const flat = range < 2.5 && s.expected !== 1;
  if (language === "fr") {
    const start = flat ? "Ta voix est restée plate." : s.expected === 1 && Math.abs(rise) > 2.5 ? `Ta voix ${rise > 0 ? "monte" : "descend"}.` : `On entend un ${heard}.`;
    return `${start} ${how}`;
  }
  const start = flat ? "Your voice stayed flat." : s.expected === 1 && Math.abs(rise) > 2.5 ? `Your voice ${rise > 0 ? "rises" : "falls"}.` : `It sounds like a ${heard}.`;
  return `${start} ${how}`;
}
