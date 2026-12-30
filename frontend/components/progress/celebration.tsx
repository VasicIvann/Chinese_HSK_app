"use client";

import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";

import { useDesign, useDesignMotion, type Design } from "@/lib/design";

/**
 * The words just answered right take off, in the manner of the design: red papers falling (simple),
 * painted plates and petals (porcelain), blocks and coins jumping (8-bit), lanterns rising
 * (lanterns). One canvas over the page, about four seconds, then nothing is left of it.
 */

const LASTS = 4600;
const MOST = 9;
const random = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

type Piece = {
  image: HTMLCanvasElement;
  /** Size on the page. */
  w: number;
  h: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  sway: number;
  phase: number;
  turn: number;
  spin: number;
  /** Before it starts, in milliseconds. */
  wait: number;
};

function sheet(width: number, height: number, ratio: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width * ratio);
  canvas.height = Math.ceil(height * ratio);
  const c = canvas.getContext("2d");
  if (c) {
    c.scale(ratio, ratio);
    draw(c);
  }
  return canvas;
}

function writeWord(c: CanvasRenderingContext2D, word: string, x: number, y: number, room: number, font: string) {
  const chars = [...word];
  const size = Math.min(room / Math.max(1.3, chars.length * 1.04), room * 0.62);
  c.font = `${size}px ${font}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(word, x, y + size * 0.04);
}

const KAI = '"Kaiti SC", "STKaiti", "KaiTi", "Noto Serif SC", "Noto Sans CJK SC", "Songti SC", serif';

/** 斗方: the square of red paper hung on one corner at the new year. */
function redPaper(word: string, side: number, ratio: number) {
  const box = side * 1.45;
  return sheet(box, box, ratio, (c) => {
    c.translate(box / 2, box / 2);
    c.save();
    c.rotate(Math.PI / 4);
    c.fillStyle = "#c22b1d";
    c.fillRect(-side / 2, -side / 2, side, side);
    c.strokeStyle = "#f2c65a";
    c.lineWidth = side * 0.025;
    c.strokeRect(-side * 0.43, -side * 0.43, side * 0.86, side * 0.86);
    c.restore();
    c.fillStyle = "#ffe3a1";
    writeWord(c, word, 0, 0, side * 0.98, KAI);
  });
}

function goldLeaf(size: number, ratio: number) {
  const color = pick(["#e3a92c", "#f2c65a", "#c22b1d", "#231b16"]);
  return sheet(size, size, ratio, (c) => {
    c.fillStyle = color;
    c.beginPath();
    if (color === "#231b16") c.arc(size / 2, size / 2, size * 0.28, 0, 7);
    else c.rect(size * 0.1, size * 0.28, size * 0.8, size * 0.44);
    c.fill();
  });
}

/** 青花: a plate, white with a double blue line. */
function plate(word: string, side: number, ratio: number) {
  return sheet(side, side, ratio, (c) => {
    const r = side / 2;
    c.fillStyle = "#fbfdff";
    c.beginPath();
    c.arc(r, r, r * 0.97, 0, 7);
    c.fill();
    c.strokeStyle = "#1f47a8";
    for (const [radius, width] of [[0.94, 0.05], [0.8, 0.02]]) {
      c.lineWidth = side * width;
      c.beginPath();
      c.arc(r, r, r * radius, 0, 7);
      c.stroke();
    }
    c.fillStyle = "#1f47a8";
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      c.beginPath();
      c.arc(r + Math.cos(a) * r * 0.87, r + Math.sin(a) * r * 0.87, side * 0.012, 0, 7);
      c.fill();
    }
    writeWord(c, word, r, r, side * 0.72, KAI);
  });
}

function petal(size: number, ratio: number) {
  const color = pick(["#2f5fc4", "#6f97e0", "#a9c3f0", "#ffffff"]);
  return sheet(size, size, ratio, (c) => {
    c.fillStyle = color;
    c.strokeStyle = "rgba(31,71,168,.55)";
    c.lineWidth = size * 0.05;
    c.beginPath();
    c.moveTo(size / 2, size * 0.95);
    c.bezierCurveTo(-size * 0.12, size * 0.5, size * 0.2, -size * 0.05, size / 2, size * 0.2);
    c.bezierCurveTo(size * 0.8, -size * 0.05, size * 1.12, size * 0.5, size / 2, size * 0.95);
    c.fill();
    c.stroke();
  });
}

function block(word: string, side: number, ratio: number) {
  const u = side / 16;
  return sheet(side, side, ratio, (c) => {
    c.fillStyle = "#1b1838";
    c.fillRect(u, 0, side - 2 * u, side);
    c.fillRect(0, u, side, side - 2 * u);
    c.fillStyle = "#ffd23f";
    c.fillRect(u, u, side - 2 * u, side - 2 * u);
    c.fillStyle = "#fff0a8";
    c.fillRect(u, u, side - 2 * u, u);
    c.fillRect(u, u, u, side - 2 * u);
    c.fillStyle = "#c98a12";
    c.fillRect(u, side - 2 * u, side - 2 * u, u);
    c.fillRect(side - 2 * u, u, u, side - 2 * u);
    c.fillStyle = "#1b1838";
    writeWord(c, word, side / 2, side / 2, side * 0.84, '"Noto Sans SC", "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif');
  });
}

/** An old coin with its square hole, on a grid of 10. */
function pixelCoin(size: number, ratio: number) {
  const u = size / 10;
  return sheet(size, size, ratio, (c) => {
    const rows = [3, 1, 1, 0, 0, 0, 0, 1, 1, 3];
    rows.forEach((inset, y) => {
      c.fillStyle = "#1b1838";
      c.fillRect(inset * u, y * u, (10 - 2 * inset) * u, u);
      if (y === 0 || y === 9) return;
      c.fillStyle = "#ffc933";
      c.fillRect((inset + 1) * u, y * u, (8 - 2 * inset) * u, u);
    });
    c.fillStyle = "#1b1838";
    c.fillRect(3.5 * u, 3.5 * u, 3 * u, 3 * u);
  });
}

async function piecesOf(design: Design, words: string[], width: number, height: number, ratio: number, night: boolean): Promise<Piece[]> {
  const small = width < 700;
  const base = small ? 74 : 98;
  const still = { gravity: 0, sway: 0, phase: random(0, 6), turn: 0, spin: 0, vx: 0, vy: 0, wait: 0 };
  const across = (i: number, n: number) => ((i + 0.5) / n) * width + random(-0.3, 0.3) * (width / n);
  // Not in the order of the screen, or they would come as a wave.
  const mixed = words.map((_, i) => i).sort(() => Math.random() - 0.5);

  if (design === "lanterns") {
    const { drawLantern } = await import("@/components/design/lantern-scene");
    return words.map((word, i) => {
      const size = base * random(0.8, 1);
      const image = drawLantern(size, word, night, ratio);
      const w = image.width / ratio;
      const h = image.height / ratio;
      return { ...still, image, w, h, x: across(mixed[i], words.length), y: height + h * 0.4, vy: -random(0.21, 0.29) * (height / 800), sway: 16, wait: i * 170 };
    });
  }
  if (design === "pixel") {
    const jump = (reach: number) => -Math.sqrt(2 * 0.0011 * height * reach);
    return [
      ...Array.from({ length: small ? 14 : 24 }, () => {
        const size = pick([20, 30, 30, 40]);
        return { ...still, image: pixelCoin(size, 1), w: size, h: size, x: random(0, width), y: height + size, vx: random(-0.07, 0.07), vy: jump(random(0.4, 0.95)), gravity: 0.0011, wait: random(0, 1500) };
      }),
      ...words.map((word, i) => {
        const side = base * 0.9;
        return { ...still, image: block(word, side, ratio), w: side, h: side, x: across(mixed[i], words.length), y: height + side, vy: jump(random(0.55, 0.85)), gravity: 0.0011, wait: 120 + i * 210 };
      }),
    ];
  }
  const porcelain = design === "porcelain";
  return [
    ...Array.from({ length: small ? 26 : 48 }, () => {
      const size = porcelain ? random(12, 24) : random(8, 17);
      return {
        ...still, image: porcelain ? petal(size, ratio) : goldLeaf(size, ratio), w: size, h: size, x: random(0, width), y: -size - random(0, 60),
        vy: random(0.12, 0.26), sway: random(14, 40), phase: random(0, 6), turn: random(0, 6), spin: random(-0.003, 0.003), wait: random(0, 1600),
      };
    }),
    ...words.map((word, i) => {
      const side = base * random(0.86, 1);
      const image = porcelain ? plate(word, side, ratio) : redPaper(word, side * 0.86, ratio);
      const box = image.width / ratio;
      return { ...still, image, w: box, h: box, x: across(mixed[i], words.length), y: -box, vy: random(0.2, 0.27) * (height / 800), sway: 22, phase: random(0, 6), wait: i * 190 };
    }),
  ];
}

export function Celebration({ words }: { words: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const design = useDesign();
  const moving = useDesignMotion();
  const night = useTheme().resolvedTheme === "dark";
  const thrown = useRef(false);

  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c || !design || !moving || thrown.current) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let gone = false;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = window.innerWidth;
    const height = window.innerHeight;
    const flying = [...new Set(words)].filter((w) => [...w].length <= 4).slice(0, MOST);
    void piecesOf(design, flying, width, height, ratio, night).then((pieces) => {
      if (gone) return;
      thrown.current = true;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      const start = performance.now();
      let last = start;
      const draw = (now: number) => {
        const age = now - start;
        const dt = Math.min(48, now - last);
        last = now;
        c.setTransform(ratio, 0, 0, ratio, 0, 0);
        c.clearRect(0, 0, width, height);
        if (age > LASTS) return;
        c.globalAlpha = Math.min(1, (LASTS - age) / 700);
        for (const p of pieces) {
          if (age < p.wait) continue;
          p.vy += p.gravity * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const t = (age - p.wait) / 1000;
          let x = p.x + Math.sin(t * 1.7 + p.phase) * p.sway;
          let y = p.y;
          if (y < -p.h || y > height + p.h * 1.5) continue;
          if (design === "pixel") {
            x = Math.round(x / 4) * 4;
            y = Math.round(y / 4) * 4;
          }
          const angle = p.turn + p.spin * (age - p.wait) + (p.sway ? Math.sin(t * 1.7 + p.phase + 1) * 0.12 : 0);
          c.setTransform(ratio, 0, 0, ratio, x * ratio, y * ratio);
          c.rotate(angle);
          c.drawImage(p.image, -p.w / 2, -p.h / 2, p.w, p.h);
        }
        c.globalAlpha = 1;
        frame = requestAnimationFrame(draw);
      };
      frame = requestAnimationFrame(draw);
    });
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
    };
  }, [design, moving, night, words]);

  return <canvas ref={ref} aria-hidden data-testid="celebration" className="pointer-events-none fixed inset-0 z-[44] h-full w-full" />;
}
