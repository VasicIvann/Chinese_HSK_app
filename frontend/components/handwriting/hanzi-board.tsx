"use client";

import type HanziWriter from "hanzi-writer";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";

import { GRID_COLOR } from "@/lib/handwriting";
import { useTr } from "@/lib/i18n";
import { loadStrokes } from "@/lib/strokes";
import { cn } from "@/lib/utils";

export type BoardMode = "guided" | "memory";
export type BoardResult = { strokes: number; mistakes: number; hints: number };
export type BoardHandle = {
  /** Shows how the character is written, then starts it again. Counts as help. */
  demonstrate: () => void;
  /** Flashes the next stroke. Counts as help. */
  hint: () => void;
};

type Props = {
  char: string;
  mode: BoardMode;
  onProgress?: (done: number, total: number) => void;
  onDone: (result: BoardResult) => void;
  ref?: Ref<BoardHandle>;
  className?: string;
};

/** Any CSS colour as "rgb(r, g, b)": the stroke library reads neither oklch() nor variables. */
function plainColor(color: string, fallback: string): string {
  try {
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!ctx) return fallback;
    ctx.fillStyle = fallback;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return `rgb(${r}, ${g}, ${b})`;
  } catch {
    return fallback;
  }
}

/** `share` of the first colour in the second, both as "rgb(r, g, b)". */
function mix(color: string, base: string, share: number): string {
  const [a, b] = [color, base].map((c) => (c.match(/[\d.]+/g) ?? []).map(Number));
  return `rgb(${[0, 1, 2].map((i) => Math.round((a[i] ?? 0) * share + (b[i] ?? 255) * (1 - share))).join(", ")})`;
}

/**
 * One character to write by hand with a finger, a stylus or the mouse. Each stroke is checked
 * (shape, place and order) as soon as it is drawn; a right one snaps to its printed form.
 */
export function HanziBoard({ char, mode, onProgress, onDone, ref, className }: Props) {
  const tr = useTr();
  const host = useRef<HTMLDivElement>(null);
  const writer = useRef<HanziWriter | null>(null);
  const help = useRef(0);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [shake, setShake] = useState(0);
  const callbacks = useRef({ onProgress, onDone });
  useEffect(() => {
    callbacks.current = { onProgress, onDone };
  });
  const startQuiz = useRef<(from?: number) => void>(() => undefined);
  const position = useRef(0);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let cancelled = false;
    help.current = 0;
    position.current = 0;
    void (async () => {
      try {
        const [{ default: Writer }, data] = await Promise.all([import("hanzi-writer"), loadStrokes(char)]);
        if (cancelled) return;
        const style = getComputedStyle(element);
        const ink = plainColor(style.color, "rgb(30, 25, 20)");
        const paper = plainColor(getComputedStyle(element.parentElement!).backgroundColor, "rgb(255, 255, 255)");
        const accent = plainColor(style.getPropertyValue("--primary"), "rgb(185, 45, 35)");
        const size = Math.round(element.clientWidth) || 300;
        element.replaceChildren();
        const total = data.strokes.length;
        const instance = Writer.create(element, char, {
          width: size,
          height: size,
          padding: size * 0.07,
          charDataLoader: () => data as never,
          showCharacter: false,
          showOutline: mode === "guided",
          strokeColor: ink,
          outlineColor: mix(ink, paper, 0.17),
          highlightColor: accent,
          drawingColor: accent,
          drawingWidth: Math.max(10, size * 0.035),
          strokeAnimationSpeed: 1.6,
          delayBetweenStrokes: 90,
          strokeFadeDuration: 250,
        });
        writer.current = instance;
        let mistakes = 0;
        startQuiz.current = (from = 0) => {
          void instance.quiz({
            quizStartStrokeNum: from,
            leniency: 1.15,
            showHintAfterMisses: mode === "guided" ? 2 : 3,
            highlightOnComplete: true,
            onMistake: () => {
              mistakes += 1;
              setShake((n) => n + 1);
              if (typeof navigator !== "undefined") navigator.vibrate?.(25);
            },
            onCorrectStroke: (stroke) => {
              position.current = stroke.strokeNum + 1;
              callbacks.current.onProgress?.(stroke.strokeNum + 1, total);
            },
            onComplete: () => callbacks.current.onDone({ strokes: total, mistakes, hints: help.current }),
          });
        };
        callbacks.current.onProgress?.(0, total);
        startQuiz.current();
        setState("ready");
      } catch {
        if (!cancelled) setState("failed");
      }
    })();
    return () => {
      cancelled = true;
      try {
        writer.current?.cancelQuiz();
      } catch {
        // not started yet
      }
      writer.current = null;
      element.replaceChildren();
    };
  }, [char, mode]);

  useImperativeHandle(ref, () => ({
    demonstrate: () => {
      const instance = writer.current;
      if (!instance) return;
      help.current += 1;
      position.current = 0;
      instance.cancelQuiz();
      void Promise.resolve(instance.animateCharacter()).then(() => {
        if (writer.current !== instance) return;
        callbacks.current.onProgress?.(0, 0);
        startQuiz.current();
      });
    },
    hint: () => {
      const instance = writer.current;
      if (!instance) return;
      help.current += 1;
      void instance.highlightStroke(position.current);
    },
  }));

  return (
    <div
      className={cn("relative aspect-square w-full max-w-[21rem] overflow-hidden rounded-2xl border-2 border-border bg-card", className)}
      data-testid="hanzi-board"
    >
      <svg aria-hidden viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full">
        <g stroke={GRID_COLOR} strokeWidth="0.5" strokeDasharray="2.5 2">
          <line x1="50" y1="2" x2="50" y2="98" />
          <line x1="2" y1="50" x2="98" y2="50" />
          <line x1="2" y1="2" x2="98" y2="98" />
          <line x1="98" y1="2" x2="2" y2="98" />
        </g>
      </svg>
      <div
        key={`shake-${shake % 2}`}
        className={cn("absolute inset-0", shake > 0 && "board-shake")}
        // The writing surface itself is kept out of the keyed node's updates.
        aria-hidden
      />
      <div
        ref={host}
        role="application"
        aria-label={tr(`Write ${mode === "memory" ? "the character" : char} here, stroke by stroke`, `Écris ${mode === "memory" ? "le caractère" : char} ici, trait par trait`)}
        className="absolute inset-0 cursor-crosshair touch-none select-none"
      />
      {state !== "ready" && (
        <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-muted-foreground">
          {state === "loading"
            ? tr("Loading the strokes…", "Chargement des traits…")
            : tr("The strokes could not be loaded. Check your connection.", "Impossible de charger les traits. Vérifie ta connexion.")}
        </p>
      )}
    </div>
  );
}
