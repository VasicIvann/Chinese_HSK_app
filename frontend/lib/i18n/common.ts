import { messages } from "@/lib/i18n";

/** Texts used on several screens. */
export const COMMON = messages({
  en: {
    ratings: { again: "Wrong", hard: "Hard", good: "Right", easy: "I know it" },
    network: "Network error",
    listen: "Listen",
    check: "Check",
    mastery: { mastered: "Mastered", learning: "Learning", new: "New" },
  },
  fr: {
    ratings: { again: "Faux", hard: "Difficile", good: "Juste", easy: "Je connais" },
    network: "Erreur réseau",
    listen: "Écouter",
    check: "Vérifier",
    mastery: { mastered: "Maîtrisés", learning: "En cours", new: "Nouveaux" },
  },
});
