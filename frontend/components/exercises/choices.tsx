"use client";

import { Check, ImageIcon, X } from "lucide-react";
import { useEffect } from "react";

import { ZhText } from "@/components/exercises/zh-text";
import { useTr } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const LETTERS = "ABCDEF";


/** True when the keystroke goes to a text field, where shortcuts must not fire. */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

/** "1".."6" and "a".."f" pick an option; anything else (or out of range) gives null. */
export function choiceIndexForKey(key: string, count: number): number | null {
  if (/^[1-9]$/.test(key)) {
    const i = Number(key) - 1;
    return i < count ? i : null;
  }
  if (/^[a-z]$/i.test(key)) {
    const i = key.toLowerCase().charCodeAt(0) - "a".charCodeAt(0);
    return i < count ? i : null;
  }
  return null;
}

/**
 * Keyboard shortcuts for a choice question: 1-4 / A-D (up to the number of
 * options) choose an answer. Disabled while typing in a text field and once
 * the question is answered. Enter ("next") is handled by the runner.
 */
export function useChoiceShortcuts(
  count: number,
  enabled: boolean,
  onPick: (i: number) => void,
  disabledOptions: number[] = []
) {
  const disabled = disabledOptions.join(",");
  useEffect(() => {
    if (!enabled) return;
    const handler = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      if (isEditableTarget(event.target)) return;
      const i = choiceIndexForKey(event.key, count);
      if (i === null || disabled.split(",").includes(String(i))) return;
      event.preventDefault();
      onPick(i);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [count, enabled, disabled, onPick]);
}

/** Discreet desktop-only reminder of the shortcuts (no keyboard on phones). */
export function ShortcutHint({ count }: { count: number }) {
  const t = useTr();
  return (
    <p className="hidden text-center text-xs text-muted-foreground md:block">
      {t(
        `Keys 1–${count} or A–${LETTERS[count - 1]} to answer · Enter for the next question`,
        `Touches 1 à ${count} ou A à ${LETTERS[count - 1]} pour répondre · Entrée pour la question suivante`
      )}
    </p>
  );
}

type ChoiceState = { given: number | null; answer: number };

function stateClass(i: number, { given, answer }: ChoiceState) {
  if (given === null) return "border-input hover:border-primary/60 hover:bg-accent/50";
  if (i === answer) return "border-emerald-500 bg-emerald-500/10";
  if (i === given) return "border-destructive bg-destructive/10";
  return "border-input opacity-60";
}

function Mark({ i, state }: { i: number; state: ChoiceState }) {
  if (state.given === null) return null;
  if (i === state.answer) return <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />;
  if (i === state.given) return <X className="h-4 w-4 shrink-0 text-destructive" />;
  return null;
}

/** Options shown as "pictures": the real paper's image, described in French. */
export function PictureChoices({
  options,
  state,
  onPick,
  disabledOptions = [],
}: {
  options: string[];
  state: ChoiceState;
  onPick: (i: number) => void;
  disabledOptions?: number[];
}) {
  useChoiceShortcuts(options.length, state.given === null, onPick, disabledOptions);
  return (
    <>
    <div className={cn("grid gap-2", options.length > 3 ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-3")}>
      {options.map((text, i) => (
        <button
          key={i}
          type="button"
          disabled={state.given !== null || disabledOptions.includes(i)}
          onClick={() => onPick(i)}
          className={cn(
            "flex min-h-24 flex-col gap-2 rounded-lg border-2 p-3 text-left transition-colors disabled:cursor-default",
            stateClass(i, state),
            disabledOptions.includes(i) && state.given === null && "opacity-40"
          )}
        >
          <span className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-primary">{LETTERS[i]}</span>
            <Mark i={i} state={state} />
          </span>
          <span className="flex items-start gap-2 text-sm">
            <ImageIcon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            <span className="italic">{text}</span>
          </span>
        </button>
      ))}
    </div>
    {state.given === null && <ShortcutHint count={options.length} />}
    </>
  );
}

/** Options in Chinese (words or short answers), pinyin above when the paper prints it. */
export function TextChoices({
  options,
  translations,
  state,
  onPick,
  showPinyin,
  list = false,
}: {
  options: string[];
  translations?: string[];
  state: ChoiceState;
  onPick: (i: number) => void;
  showPinyin: boolean;
  /** One option per row (whole sentences). */
  list?: boolean;
}) {
  useChoiceShortcuts(options.length, state.given === null, onPick);
  return (
    <>
    <div
      className={cn(
        "grid gap-2",
        list ? "sm:grid-cols-2" : options.length > 3 ? "grid-cols-2 sm:grid-cols-3" : "sm:grid-cols-3"
      )}
    >
      {options.map((text, i) => (
        <button
          key={i}
          type="button"
          disabled={state.given !== null}
          onClick={() => onPick(i)}
          className={cn(
            "flex items-center gap-3 rounded-lg border-2 px-4 py-3 text-left transition-colors disabled:cursor-default",
            stateClass(i, state)
          )}
        >
          <span className="text-sm font-semibold text-primary">{LETTERS[i]}</span>
          <span className="flex min-w-0 flex-1 flex-col">
            <ZhText text={text} showPinyin={showPinyin} className="text-xl" />
            {state.given !== null && translations?.[i] && (
              <span className="text-xs text-muted-foreground">{translations[i]}</span>
            )}
          </span>
          <Mark i={i} state={state} />
        </button>
      ))}
    </div>
    {state.given === null && <ShortcutHint count={options.length} />}
    </>
  );
}

/** ✓ / ✗ buttons of the "true or false" parts. */
export function JudgeChoices({ state, onPick }: { state: { given: boolean | null; answer: boolean }; onPick: (v: boolean) => void }) {
  const t = useTr();
  useChoiceShortcuts(2, state.given === null, (i) => onPick(i === 0));
  const cls = (v: boolean) => {
    if (state.given === null) return "border-input hover:border-primary/60 hover:bg-accent/50";
    if (v === state.answer) return "border-emerald-500 bg-emerald-500/10";
    if (v === state.given) return "border-destructive bg-destructive/10";
    return "border-input opacity-60";
  };
  return (
    <>
    <div className="grid grid-cols-2 gap-3">
      {[true, false].map((v) => (
        <button
          key={String(v)}
          type="button"
          disabled={state.given !== null}
          onClick={() => onPick(v)}
          className={cn("flex items-center justify-center gap-2 rounded-lg border-2 py-4 text-lg font-semibold", cls(v))}
          aria-label={v ? t("True", "Vrai") : t("False", "Faux")}
        >
          {v ? <Check className="h-6 w-6" /> : <X className="h-6 w-6" />}
          {v ? t("True", "Vrai") : t("False", "Faux")}
        </button>
      ))}
    </div>
    {state.given === null && <ShortcutHint count={2} />}
    </>
  );
}
