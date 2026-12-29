"use client";

import { useEffect, useRef } from "react";

type Props = {
  /** A new value throws a new handful. */
  burst: number;
  colors: string[];
  count?: number;
  /** Where they start, as fractions of the screen. */
  origin?: [number, number];
};

/** Gold leaf and ink drops thrown in the air (one canvas, stops by itself). */
export function Particles({ burst, colors, count = 70, origin = [0.5, 0.45] }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const settings = useRef({ colors, count, origin });
  useEffect(() => {
    settings.current = { colors, count, origin };
  });
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!burst || !canvas || !ctx || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const { colors: palette, count: n, origin: from } = settings.current;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.scale(ratio, ratio);
    const power = Math.min(width, height) / 46;
    const pieces = Array.from({ length: n }, (_, i) => {
      const angle = Math.random() * Math.PI * 2;
      const speed = power * (0.35 + Math.random());
      return {
        x: width * from[0],
        y: height * from[1],
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - power * 0.55,
        size: 3 + Math.random() * 7,
        spin: Math.random() * 6,
        turn: (Math.random() - 0.5) * 0.35,
        color: palette[i % palette.length],
        life: 0.75 + Math.random() * 0.6,
        round: i % 3 === 0,
      };
    });
    let frame = 0;
    let last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(2.5, (now - last) / 16.7);
      last = now;
      ctx.clearRect(0, 0, width, height);
      let alive = false;
      for (const p of pieces) {
        p.life -= 0.011 * dt;
        if (p.life <= 0) continue;
        alive = true;
        p.vx *= 0.975 ** dt;
        p.vy = p.vy * 0.975 ** dt + 0.17 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.spin += p.turn * dt;
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life * 2);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.spin);
        ctx.fillStyle = p.color;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, 7);
          ctx.fill();
        } else ctx.fillRect(-p.size / 2, (-p.size / 2) * Math.abs(Math.cos(p.spin)), p.size, p.size * Math.abs(Math.cos(p.spin)) + 0.6);
        ctx.restore();
      }
      if (alive) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [burst]);
  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}
