"use client";

import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import { useEffect } from "react";

import { useDesign, useDesignMotion } from "@/lib/design";

// Downloaded only by those who chose it.
const LanternScene = dynamic(() => import("@/components/design/lantern-scene").then((m) => m.LanternScene), { ssr: false });

/** Browsers answer in lab() or oklch(); the phone's bar wants a plain colour. */
function hexOf(color: string): string {
  const c = document.createElement("canvas").getContext("2d");
  if (!c) return color;
  c.fillStyle = color;
  c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

/** What a design draws behind the page. The porcelain and 8-bit ones are plain CSS (app/designs.css). */
export function DesignScenery() {
  const design = useDesign();
  const motion = useDesignMotion();
  const { resolvedTheme } = useTheme();

  // The phone's browser bar takes the colour of the page.
  useEffect(() => {
    // Nothing to do for those who never changed the design.
    if (!design || (design === "simple" && !document.querySelector("meta[data-simple]"))) return;
    const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
    const background = hexOf(getComputedStyle(document.body).backgroundColor);
    for (const meta of metas) {
      meta.dataset.simple ??= meta.content;
      meta.content = design === "simple" ? meta.dataset.simple : background;
    }
  }, [design, resolvedTheme]);

  if (design !== "lanterns") return null;
  const night = resolvedTheme === "dark";
  return <LanternScene key={`${night}-${motion}`} night={night} motion={motion} />;
}
