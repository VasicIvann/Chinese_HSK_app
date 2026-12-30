"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { messages, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const M = messages({ en: { close: "Close" }, fr: { close: "Fermer" } });

/** A window over the page (a sheet at the bottom on a phone): keeps the focus, closes on Escape or outside. */
export function Modal({ label, title, onClose, className, children }: { label: string; title?: ReactNode; onClose: () => void; className?: string; children: ReactNode }) {
  const t = useT(M);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    box.current?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      previous?.focus?.();
    };
  }, []);
  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center overflow-y-auto bg-black/60 sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Escape") onClose();
          if (e.key !== "Tab") return;
          const stops = [...(box.current?.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), input:not(:disabled), textarea, select") ?? [])];
          const edge = e.shiftKey ? stops[0] : stops.at(-1);
          if (stops.length > 0 && (document.activeElement === edge || document.activeElement === box.current)) {
            e.preventDefault();
            (e.shiftKey ? stops.at(-1) : stops[0])?.focus();
          }
        }}
        className={cn(
          "relative flex max-h-[96dvh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-t-3xl bg-popover p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-popover-foreground shadow-2xl outline-none sm:rounded-3xl",
          className
        )}
      >
        <div className="flex min-h-11 items-center justify-between gap-2">
          {title ? <h2 className="text-lg font-semibold">{title}</h2> : <span />}
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}
