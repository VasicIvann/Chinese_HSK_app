"use client";

import { useEffect, useRef } from "react";

import { onXp } from "@/lib/api/progress";

/**
 * Lantern festival over the water, behind the page: lanterns rise, lean away from the pointer,
 * light the cards near it, scatter embers where one clicks, and each XP earned sets one free.
 *
 * Decorative only (aria-hidden, no pointer events). 30 images a second at most, none while the tab
 * is hidden; half the lanterns on a device that cannot keep up. Without motion: one still picture.
 */

type Lantern = {
  x: number;
  y: number;
  /** 0 far … 1 near: size, speed, light. */
  depth: number;
  sprite: number;
  phase: number;
  vx: number;
  vy: number;
  born: number;
};
type Ember = { x: number; y: number; vx: number; vy: number; life: number };

const FRAME = 1000 / 30;
const SIZES = [16, 26, 40, 58];
/** Wishes written on the near lanterns: study, good, fortune, spring, dream, "keep going". */
const WISHES = ["学", "好", "福", "春", "梦", "加油"];
const KAI = '"Kaiti SC", "STKaiti", "KaiTi", "Noto Serif SC", "Songti SC", serif';

const random = (min: number, max: number) => min + Math.random() * (max - min);

/** A paper lantern (孔明灯) with its glow, drawn once for each size and wish. */
export function drawLantern(width: number, wish: string | null, night: boolean, ratio: number): HTMLCanvasElement {
  const height = width * 1.32;
  const pad = width * 1.25;
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((width + pad * 2) * ratio);
  canvas.height = Math.ceil((height + pad * 2) * ratio);
  const c = canvas.getContext("2d");
  if (!c) return canvas;
  c.scale(ratio, ratio);
  const cx = pad + width / 2;
  const top = pad;
  const bottom = pad + height;

  const glow = c.createRadialGradient(cx, bottom - height * 0.3, 0, cx, bottom - height * 0.3, width * 1.6);
  glow.addColorStop(0, night ? "rgba(255,168,76,.62)" : "rgba(255,150,80,.42)");
  glow.addColorStop(0.4, night ? "rgba(255,120,60,.2)" : "rgba(255,150,90,.14)");
  glow.addColorStop(1, "rgba(255,120,60,0)");
  c.fillStyle = glow;
  c.fillRect(0, 0, width + pad * 2, height + pad * 2);

  // Wide rounded top, narrow open mouth.
  const w = width / 2;
  const mouth = w * 0.62;
  c.beginPath();
  c.moveTo(cx - mouth, bottom);
  c.bezierCurveTo(cx - w * 0.98, bottom - height * 0.35, cx - w * 1.04, top + height * 0.3, cx - w * 0.78, top + height * 0.1);
  c.quadraticCurveTo(cx, top - height * 0.09, cx + w * 0.78, top + height * 0.1);
  c.bezierCurveTo(cx + w * 1.04, top + height * 0.3, cx + w * 0.98, bottom - height * 0.35, cx + mouth, bottom);
  c.closePath();
  const paper = c.createLinearGradient(0, bottom, 0, top);
  paper.addColorStop(0, "#fff1b8");
  paper.addColorStop(0.24, "#ffc65c");
  paper.addColorStop(0.62, "#f0733a");
  paper.addColorStop(1, night ? "#a92a2c" : "#cf4138");
  c.fillStyle = paper;
  c.fill();

  // The folds of the paper, then the ring and its flame.
  c.save();
  c.clip();
  c.strokeStyle = "rgba(120,20,20,.2)";
  c.lineWidth = Math.max(0.5, width * 0.018);
  for (const side of [-0.42, 0.42]) {
    c.beginPath();
    c.moveTo(cx + side * mouth * 1.3, bottom);
    c.quadraticCurveTo(cx + side * w * 1.7, top + height * 0.45, cx + side * w * 0.8, top);
    c.stroke();
  }
  c.restore();
  c.strokeStyle = "rgba(112,34,18,.75)";
  c.lineWidth = Math.max(0.8, width * 0.035);
  c.beginPath();
  c.ellipse(cx, bottom, mouth, width * 0.06, 0, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = "#fffbe6";
  c.beginPath();
  c.ellipse(cx, bottom - width * 0.05, width * 0.07, width * 0.13, 0, 0, Math.PI * 2);
  c.fill();

  if (wish) {
    c.fillStyle = "rgba(110,16,14,.82)";
    c.textAlign = "center";
    c.textBaseline = "middle";
    if (wish.startsWith("+")) {
      c.font = `700 ${width * 0.4}px Philosopher, serif`;
      c.fillText(wish, cx, top + height * 0.47);
      return canvas;
    }
    const size = wish.length > 1 ? width * 0.34 : width * 0.48;
    c.font = `${size}px ${KAI}`;
    [...wish].forEach((char, i) => c.fillText(char, cx, top + height * 0.46 + (i - (wish.length - 1) / 2) * size * 1.05));
  }
  return canvas;
}

/** Moon or sun, ranges of mountains in the mist, and the water: they never move. */
export function drawLandscape(width: number, height: number, night: boolean, ratio: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width * ratio);
  canvas.height = Math.ceil(height * ratio);
  const c = canvas.getContext("2d");
  if (!c) return canvas;
  c.scale(ratio, ratio);
  const shore = shoreOf(height);
  const { x, y, r } = moonOf(width, height);

  const halo = c.createRadialGradient(x, y, r * 0.6, x, y, r * 5);
  halo.addColorStop(0, night ? "rgba(255,226,178,.3)" : "rgba(255,246,222,.85)");
  halo.addColorStop(1, "rgba(255,226,178,0)");
  c.fillStyle = halo;
  c.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
  c.globalAlpha = moonLight(width);
  c.fillStyle = night ? "#ffeecb" : "#fff8e8";
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  if (night) {
    c.fillStyle = "rgba(214,176,132,.28)";
    for (const [dx, dy, s] of [[-0.3, -0.2, 0.24], [0.25, 0.12, 0.32], [-0.12, 0.42, 0.16], [0.34, -0.42, 0.13]]) {
      c.beginPath();
      c.arc(x + dx * r, y + dy * r, s * r, 0, Math.PI * 2);
      c.fill();
    }
  }

  c.globalAlpha = 1;

  const ranges = night ? ["#3b2059", "#2a1748", "#1a0f36"] : ["#e2b9c9", "#cf98b4", "#a9739b"];
  const scale = Math.min(1, height / 760);
  ranges.forEach((color, i) => {
    const base = shore - (2 - i) * 6;
    const rise = (190 - i * 58) * scale;
    const seed = 1.7 + i * 2.3;
    c.beginPath();
    c.moveTo(0, base);
    for (let px = 0; px <= width; px += 4) {
      const t = px / 118 + seed * 4;
      // Guilin's hills: narrow, steep, rounded.
      const peak = Math.pow(Math.abs(Math.sin(t * (0.62 + i * 0.2))), 1.35) * (0.42 + 0.38 * Math.sin(t * 0.31 + seed) ** 2) + Math.abs(Math.sin(t * 1.43 + seed)) * 0.2;
      c.lineTo(px, base - peak * rise - 6);
    }
    c.lineTo(width, base);
    c.closePath();
    const mist = c.createLinearGradient(0, base - rise, 0, base);
    mist.addColorStop(0, color);
    mist.addColorStop(1, night ? "rgba(92,40,86,.25)" : "rgba(255,214,196,.35)");
    c.fillStyle = mist;
    c.fill();
  });

  const water = c.createLinearGradient(0, shore, 0, height);
  water.addColorStop(0, night ? "#4c2350" : "#f7c2ac");
  water.addColorStop(1, night ? "#150d30" : "#dba4b3");
  c.fillStyle = water;
  c.fillRect(0, shore, width, height - shore);
  return canvas;
}

const shoreOf = (height: number) => height - Math.min(130, height * 0.15);
const moonOf = (width: number, height: number) => ({
  // In the margin of the page where there is one; else only its light (see moonLight).
  x: width >= 1200 ? width - Math.max(66, (width - 1024) / 4) : width * 0.86,
  y: Math.max(130, height * 0.2),
  r: width < 700 ? 28 : width >= 1200 ? 46 : 36,
});
const moonLight = (width: number) => (width >= 1200 ? 1 : 0);

/** The lantern of the XP just earned: it alone flies in front of the page, along its edge. */
function setFree(gained: string, night: boolean, ratio: number) {
  if (document.querySelectorAll("[data-xp-lantern]").length >= 3) return;
  const size = 62;
  const image = drawLantern(size, gained, night, ratio);
  image.dataset.xpLantern = "";
  image.setAttribute("aria-hidden", "true");
  const box = image.width / ratio;
  const margin = (window.innerWidth - 1024) / 2;
  const x = margin > 80 ? window.innerWidth - margin / 2 : window.innerWidth - 52;
  image.style.cssText = `position:fixed;z-index:45;pointer-events:none;top:0;left:${x - box / 2}px;width:${box}px;height:${image.height / ratio}px`;
  document.body.append(image);
  const bottom = window.innerHeight;
  const flight = image.animate(
    [
      { transform: `translate(0, ${bottom}px) rotate(-3deg)`, opacity: 0 },
      { transform: `translate(-10px, ${bottom * 0.7}px) rotate(4deg)`, opacity: 1, offset: 0.2 },
      { transform: `translate(8px, ${bottom * 0.35}px) rotate(-3deg)`, opacity: 1, offset: 0.65 },
      { transform: `translate(-4px, ${-box}px) rotate(3deg)`, opacity: 0 },
    ],
    { duration: 4200, easing: "cubic-bezier(0.3, 0.1, 0.5, 1)" }
  );
  flight.onfinish = flight.oncancel = () => image.remove();
}

export function LanternScene({ night, motion }: { night: boolean; motion: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    const still = !motion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;

    let width = 0;
    let height = 0;
    let landscape: HTMLCanvasElement | null = null;
    let stars: { x: number; y: number; r: number; phase: number }[] = [];
    let lanterns: Lantern[] = [];
    let embers: Ember[] = [];
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    // Sprites: the four sizes without a wish, then the two near sizes with each wish.
    const sprites = [
      ...SIZES.map((s) => ({ width: s, image: drawLantern(s, null, night, ratio) })),
      ...WISHES.flatMap((wish) => [2, 3].map((i) => ({ width: SIZES[i], image: drawLantern(SIZES[i], wish, night, ratio) }))),
    ];
    const pointer = { x: -1000, y: -1000, moved: 0 };
    let budget = 1;

    const wanted = () => Math.round(Math.max(9, Math.min(30, (width * height) / 46000)) * budget);

    const release = (anywhere: boolean): Lantern => {
      const depth = Math.pow(Math.random(), 1.4);
      const near = depth > 0.45;
      const sprite = near ? 4 + Math.floor(Math.random() * WISHES.length) * 2 + (depth > 0.78 ? 1 : 0) : depth > 0.18 ? 1 : 0;
      return {
        x: random(-20, width + 20),
        y: anywhere ? random(height * 0.05, shoreOf(height) + 10) : shoreOf(height) + random(10, 60),
        depth,
        sprite,
        phase: random(0, 6.28),
        vx: 0,
        vy: 0,
        born: anywhere ? -1e6 : performance.now(),
      };
    };

    const resize = () => {
      const newWidth = window.innerWidth;
      // On phones the address bar comes and goes: do not redraw everything for it.
      if (landscape && newWidth === width && Math.abs(window.innerHeight - height) < 120) return;
      width = newWidth;
      height = window.innerHeight;
      canvas.width = Math.ceil(width * ratio);
      canvas.height = Math.ceil(height * ratio);
      canvas.style.height = `${height}px`;
      landscape = drawLandscape(width, height, night, ratio);
      stars = night
        ? Array.from({ length: Math.round((width * height) / 9000) }, () => ({
            x: random(0, width),
            y: random(0, shoreOf(height) * 0.72),
            r: random(0.5, 1.5),
            phase: random(0, 6.28),
          }))
        : [];
      lanterns = Array.from({ length: wanted() }, () => release(true)).sort((a, b) => a.depth - b.depth);
      if (still) paint(0);
    };

    /** Quieter behind the text column than in the margins; everywhere quiet on a phone. */
    const presence = (x: number) => {
      const half = Math.min(560, width / 2);
      const distance = Math.abs(x - width / 2);
      if (width < 900) return 0.4;
      return distance > half ? 1 : 0.26 + 0.74 * Math.pow(distance / half, 4);
    };

    const paint = (now: number) => {
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.clearRect(0, 0, width, height);
      if (stars.length) {
        c.fillStyle = "#fff3da";
        for (const star of stars) {
          c.globalAlpha = 0.35 + 0.45 * Math.sin(now / 900 + star.phase) ** 2;
          c.fillRect(star.x, star.y, star.r, star.r);
        }
        c.globalAlpha = 1;
      }
      if (landscape) c.drawImage(landscape, 0, 0, width, height);

      const shore = shoreOf(height);
      const drift = window.scrollY;
      for (const l of lanterns) {
        const { width: w, image } = sprites[l.sprite];
        const imageWidth = image.width / ratio;
        const imageHeight = image.height / ratio;
        const x = l.x + Math.sin(now / 2600 + l.phase) * 9 * (0.4 + l.depth);
        // Near lanterns follow the scroll a little more than far ones.
        const y = l.y - ((drift * (0.02 + l.depth * 0.07)) % 60);
        const age = Math.min(1, (now - l.born) / 1400);
        const alpha = presence(x) * (0.55 + 0.45 * l.depth) * Math.max(0, age);
        c.globalAlpha = alpha;
        c.save();
        c.translate(x, y);
        c.rotate(Math.sin(now / 2100 + l.phase) * 0.05 + l.vx * 0.012);
        c.drawImage(image, -imageWidth / 2, -imageHeight / 2, imageWidth, imageHeight);
        c.restore();
        // Its light on the water: broken lines that shiver.
        if (y > shore - 420) {
          const strength = (1 - (shore - y) / 420) * alpha * (night ? 0.5 : 0.34);
          c.fillStyle = night ? "#ffb35e" : "#fff0c9";
          for (let i = 0; i < 6; i++) {
            const lineY = shore + 8 + i * i * 2.6;
            if (lineY > height) break;
            const half = w * (0.55 - i * 0.05) * (0.7 + 0.3 * Math.sin(now / 340 + i * 1.7 + l.phase));
            c.globalAlpha = Math.max(0, strength * (1 - i / 7));
            c.fillRect(x - half + Math.sin(now / 500 + i) * 3, lineY, half * 2, 1.6);
          }
        }
      }

      // The moon (or the sun) on the water.
      const moon = moonOf(width, height);
      c.fillStyle = night ? "#ffe9c2" : "#fff8e6";
      for (let i = 0; i < 9; i++) {
        const lineY = shore + 6 + i * 11;
        if (lineY > height) break;
        const half = moon.r * (0.9 - i * 0.05) * (0.6 + 0.4 * Math.sin(now / 620 + i * 2.1));
        c.globalAlpha = 0.36 * (1 - i / 10);
        c.fillRect(moon.x - half + Math.sin(now / 800 + i * 1.3) * 5, lineY, half * 2, 2);
      }

      for (const e of embers) {
        c.globalAlpha = Math.max(0, e.life);
        c.fillStyle = e.life > 0.6 ? "#fff0b8" : night ? "#ffa348" : "#e8562a";
        c.beginPath();
        c.arc(e.x, e.y, 0.8 + e.life * 2, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
    };

    const step = (seconds: number) => {
      for (const l of lanterns) {
        const dx = l.x - pointer.x;
        const dy = l.y - pointer.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 190 && distance > 1) {
          const push = ((190 - distance) / 190) * 90 * seconds * (0.5 + l.depth);
          l.vx += (dx / distance) * push;
          l.vy += (dy / distance) * push;
        }
        l.vx *= 0.97;
        l.vy *= 0.97;
        const rise = 7 + l.depth * 17;
        l.x += (l.vx + 2.5 * l.depth) * seconds * 6;
        l.y += (l.vy * 6 - rise) * seconds;
      }
      const before = lanterns.length;
      lanterns = lanterns.filter((l) => l.y > -130 && l.x > -140 && l.x < width + 140);
      if (lanterns.length < before || lanterns.length < wanted()) {
        while (lanterns.length < wanted()) lanterns.push(release(false));
        lanterns.sort((a, b) => a.depth - b.depth);
      }
      for (const e of embers) {
        e.x += e.vx * seconds;
        e.y += e.vy * seconds;
        e.vx *= 0.98;
        e.vy -= 34 * seconds; // hot air
        e.life -= seconds * 0.9;
      }
      embers = embers.filter((e) => e.life > 0);
    };

    resize();
    window.addEventListener("resize", resize);
    if (still) {
      return () => window.removeEventListener("resize", resize);
    }

    let frame = 0;
    let last = performance.now();
    let slow = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const elapsed = now - last;
      if (elapsed < FRAME - 2) return;
      last = now;
      const start = performance.now();
      step(Math.min(elapsed, 100) / 1000);
      paint(now);
      // Three seconds of images that take too long: half the lanterns.
      slow = performance.now() - start > 14 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 90 && budget === 1) {
        budget = 0.5;
        lanterns = lanterns.slice(-wanted());
      }
    };
    const play = () => {
      cancelAnimationFrame(frame);
      if (document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };
    play();

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      root.style.setProperty("--lx", `${event.clientX}px`);
      root.style.setProperty("--ly", `${event.clientY}px`);
    };
    const onLeave = () => {
      pointer.x = pointer.y = -1000;
      root.style.removeProperty("--lx");
      root.style.removeProperty("--ly");
    };
    const onDown = (event: PointerEvent) => {
      if (embers.length > 80) return;
      for (let i = 0; i < 14; i++) {
        const angle = random(0, Math.PI * 2);
        const speed = random(30, 120);
        embers.push({ x: event.clientX, y: event.clientY, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: random(0.6, 1) });
      }
    };
    const offXp = onXp((award) => {
      if (award.gained > 0) setFree(`+${award.gained}`, night, ratio);
    });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", play);
    return () => {
      cancelAnimationFrame(frame);
      offXp();
      onLeave();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", play);
    };
  }, [night, motion]);

  return <canvas ref={ref} aria-hidden data-scene="lanterns" className="pointer-events-none fixed inset-x-0 top-0 -z-10 w-full" />;
}
