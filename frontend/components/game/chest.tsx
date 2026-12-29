"use client";

import { useId, type CSSProperties } from "react";

import type { ChestKind } from "@/lib/api/game";
import { messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const CHEST_TEXT = messages({
  en: {
    name: {
      bamboo: "Bamboo basket",
      lacquer: "Lacquer chest",
      jade: "Jade casket",
      dragon: "Dragon chest",
    } as Record<ChestKind, string>,
  },
  fr: {
    name: {
      bamboo: "Panier de bambou",
      lacquer: "Coffre laqué",
      jade: "Coffret de jade",
      dragon: "Coffre du dragon",
    } as Record<ChestKind, string>,
  },
});

/** Light coming out of each chest. */
export const CHEST_GLOW: Record<ChestKind, string> = {
  bamboo: "#e9f3a6",
  lacquer: "#ffb38a",
  jade: "#9ff5d2",
  dragon: "#ffd257",
};

type Props = { kind: ChestKind; open?: boolean; className?: string; style?: CSSProperties };

/** Four chests drawn in two pieces, so that the lid can swing back. */
export function Chest({ kind, open, className, style }: Props) {
  const Art = ART[kind];
  const id = useId().replace(/:/g, "");
  return (
    <div
      className={cn("game-chest", className)}
      data-open={open ? "" : undefined}
      style={{ "--glow": CHEST_GLOW[kind], ...style } as CSSProperties}
      aria-hidden
    >
      <Art id={id} />
    </div>
  );
}

type ArtProps = { id: string };
const VIEW = "0 0 240 200";

/** The dark inside, seen once the lid is up. */
function Inside({ fill }: { fill: string }) {
  return (
    <>
      <path d="M34 96L52 76H188L206 96Z" fill={fill} />
      <path d="M46 96L60 80H180L194 96Z" fill="var(--glow)" opacity=".55" />
    </>
  );
}

function Bamboo({ id }: ArtProps) {
  return (
    <>
      <svg viewBox={VIEW}>
        <defs>
          <pattern id={`${id}w`} width="16" height="16" patternUnits="userSpaceOnUse">
            <rect width="16" height="16" fill="#c99a4b" />
            <path d="M0 0h8v8H0zM8 8h8v8H8z" fill="#e2bd72" />
            <path d="M0 2.500h8M0 5.500h8M8 10.500h8M8 13.500h8M10.500 0v8M13.500 0v8M2.500 8v8M5.500 8v8" stroke="#9c6f2c" strokeWidth=".9" opacity=".55" />
          </pattern>
          <linearGradient id={`${id}s`} x1="0" x2="1">
            <stop offset="0" stopColor="#5a3a10" stopOpacity=".5" />
            <stop offset=".25" stopColor="#fff" stopOpacity=".12" />
            <stop offset="1" stopColor="#5a3a10" stopOpacity=".55" />
          </linearGradient>
        </defs>
        <ellipse cx="120" cy="184" rx="92" ry="9" fill="#000" opacity=".18" />
        <Inside fill="#4a3110" />
        <path d="M34 94H206L194 176Q193 184 184 184H56Q47 184 46 176Z" fill={`url(#${id}w)`} />
        <path d="M34 94H206L194 176Q193 184 184 184H56Q47 184 46 176Z" fill={`url(#${id}s)`} />
        <rect x="30" y="90" width="180" height="13" rx="6.500" fill="#6f9438" />
        <path d="M58 90v13M96 90v13M144 90v13M182 90v13" stroke="#4c6a22" strokeWidth="2.500" />
        <path d="M34 93.500H206" stroke="#a9cc6b" strokeWidth="2.500" strokeLinecap="round" opacity=".8" />
        <rect x="44" y="172" width="152" height="12" rx="6" fill="#6f9438" />
        <path d="M80 172v12M120 172v12M160 172v12" stroke="#4c6a22" strokeWidth="2.500" />
      </svg>
      <div className="game-chest-glow" />
      <svg viewBox={VIEW} className="game-chest-lid">
        <path d="M30 92Q34 46 74 38H166Q206 46 210 92Z" fill={`url(#${id}w)`} />
        <path d="M30 92Q34 46 74 38H166Q206 46 210 92Z" fill={`url(#${id}s)`} />
        <path d="M74 38H166" stroke="#6f9438" strokeWidth="9" strokeLinecap="round" />
        <rect x="26" y="83" width="188" height="13" rx="6.500" fill="#7fa744" />
        <path d="M54 83v13M100 83v13M140 83v13M186 83v13" stroke="#4c6a22" strokeWidth="2.500" />
        {/* handle and red cord */}
        <path d="M98 38Q98 16 120 16T142 38" fill="none" stroke="#5f822d" strokeWidth="9" strokeLinecap="round" />
        <path d="M98 36Q98 18 120 18" fill="none" stroke="#a9cc6b" strokeWidth="2.500" strokeLinecap="round" />
        <path d="M120 40V92" stroke="#c22f20" strokeWidth="7" />
        <circle cx="120" cy="92" r="12" fill="#c22f20" />
        <circle cx="120" cy="92" r="5" fill="#f3c451" />
        <path d="M114 102l-5 24M126 102l5 24" stroke="#c22f20" strokeWidth="5" strokeLinecap="round" />
      </svg>
    </>
  );
}

/** Ruyi cloud used on the lacquer chest. */
const CLOUD = "M-26 8c-9 0-9-13 0-13 2-12 18-12 20-2 4-7 16-7 18 2 10-2 14 13 4 13M-8 3c0-6 8-6 8 0";

function Lacquer({ id }: ArtProps) {
  return (
    <>
      <svg viewBox={VIEW}>
        <defs>
          <linearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d3341f" />
            <stop offset=".55" stopColor="#a81a12" />
            <stop offset="1" stopColor="#6d0b0b" />
          </linearGradient>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff0b0" />
            <stop offset=".5" stopColor="#e7ab35" />
            <stop offset="1" stopColor="#a86a12" />
          </linearGradient>
        </defs>
        <ellipse cx="120" cy="185" rx="96" ry="9" fill="#000" opacity=".2" />
        <Inside fill="#2b0505" />
        <path d="M32 94H208V174Q208 182 200 182H40Q32 182 32 174Z" fill={`url(#${id}r)`} />
        <path d="M40 102H200V172H40Z" fill="none" stroke={`url(#${id}g)`} strokeWidth="3" />
        <g fill="none" stroke={`url(#${id}g)`} strokeWidth="3.400" strokeLinecap="round">
          <path d={CLOUD} transform="translate(76 146)" />
          <path d={CLOUD} transform="matrix(-1 0 0 1 164 146)" />
        </g>
        <path d="M32 100V94H60L32 122ZM208 100V94H180L208 122ZM32 154V174Q32 182 40 182H60ZM208 154V174Q208 182 200 182H180Z" fill={`url(#${id}g)`} />
        <path d="M46 182l-4 10h22l3-10M194 182l4 10h-22l-3-10" fill="#4a0707" />
        <path d="M34 97H206" stroke="#ff9d7c" strokeWidth="2" opacity=".6" />
      </svg>
      <div className="game-chest-glow" />
      <svg viewBox={VIEW} className="game-chest-lid">
        <path d="M28 94L40 50Q43 40 54 40H186Q197 40 200 50L212 94Z" fill={`url(#${id}r)`} />
        <path d="M42 86L51 54Q52 50 57 50H183Q188 50 189 54L198 86Z" fill="none" stroke={`url(#${id}g)`} strokeWidth="3" />
        <path d="M58 45H182" stroke="#ffb59c" strokeWidth="3" strokeLinecap="round" opacity=".7" />
        <g fill="none" stroke={`url(#${id}g)`} strokeWidth="3" strokeLinecap="round">
          <path d={CLOUD} transform="translate(82 71) scale(.8)" />
          <path d={CLOUD} transform="matrix(-.8 0 0 .8 158 71)" />
        </g>
        <path d="M28 94L34 72L62 94ZM212 94L206 72L178 94Z" fill={`url(#${id}g)`} />
        {/* round brass lock */}
        <circle cx="120" cy="96" r="25" fill={`url(#${id}g)`} />
        <circle cx="120" cy="96" r="19.500" fill="none" stroke="#8a5510" strokeWidth="2" />
        <path d="M101 96h38" stroke="#8a5510" strokeWidth="2" />
        <rect x="112" y="88" width="16" height="24" rx="4" fill="#a86a12" />
        <circle cx="120" cy="97" r="3.400" fill="#3d2203" />
        <path d="M120 98v7" stroke="#3d2203" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </>
  );
}

function Jade({ id }: ArtProps) {
  return (
    <>
      <svg viewBox={VIEW}>
        <defs>
          <linearGradient id={`${id}j`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#dff8ea" />
            <stop offset=".35" stopColor="#8fd9b6" />
            <stop offset=".7" stopColor="#3f9f7d" />
            <stop offset="1" stopColor="#1f6b57" />
          </linearGradient>
          <radialGradient id={`${id}v`} cx=".3" cy=".25" r=".8">
            <stop offset="0" stopColor="#fff" stopOpacity=".75" />
            <stop offset=".5" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffeeb0" />
            <stop offset="1" stopColor="#c48a24" />
          </linearGradient>
        </defs>
        <ellipse cx="120" cy="187" rx="90" ry="8" fill="#000" opacity=".18" />
        <Inside fill="#0d3a30" />
        <path d="M36 94H204V160Q204 180 184 180H56Q36 180 36 160Z" fill={`url(#${id}j)`} />
        <path d="M36 94H204V160Q204 180 184 180H56Q36 180 36 160Z" fill={`url(#${id}v)`} />
        {/* carved meander */}
        <g fill="none" stroke="#1d6a55" strokeWidth="3" strokeLinejoin="round" opacity=".75">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={i} d={`M${50 + i * 24} 150v-22h18v16h-11v-8h5M${68 + i * 24} 150h-18`} />
          ))}
        </g>
        <g fill="none" stroke="#f2fff8" strokeWidth="1.200" opacity=".7">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={i} d={`M${51.500 + i * 24} 151.500v-22h18`} />
          ))}
        </g>
        <path d="M36 118c30 8 46-10 74 0s60 12 94-4" fill="none" stroke="#fff" strokeWidth="2" opacity=".35" />
        <path d="M36 94h22v6a16 16 0 0 1-16 16h-6zM204 94h-22v6a16 16 0 0 0 16 16h6z" fill={`url(#${id}g)`} />
        <path d="M58 180l-6 12h28l-3-12M182 180l6 12h-28l3-12" fill={`url(#${id}g)`} />
      </svg>
      <div className="game-chest-glow" />
      <svg viewBox={VIEW} className="game-chest-lid">
        <path d="M32 94V78Q36 44 78 42H162Q204 44 208 78V94Z" fill={`url(#${id}j)`} />
        <path d="M32 94V78Q36 44 78 42H162Q204 44 208 78V94Z" fill={`url(#${id}v)`} />
        <rect x="32" y="84" width="176" height="11" rx="3" fill={`url(#${id}g)`} />
        <path d="M58 76c14-14 26 4 40-6s20-12 34-2 28-6 48 6" fill="none" stroke="#1d6a55" strokeWidth="3" strokeLinecap="round" opacity=".6" />
        {/* a peach of immortality for a handle */}
        <path d="M120 42c-20-2-22-26-6-28 4 0 6 2 6 4 0-2 3-4 7-4 15 3 13 26-7 28z" fill="#ffb8a6" />
        <path d="M120 42c-20-2-22-26-6-28 4 0 6 2 6 4 0-2 3-4 7-4 15 3 13 26-7 28z" fill={`url(#${id}v)`} />
        <path d="M120 18c1 9 0 16-3 22" fill="none" stroke="#d9705f" strokeWidth="2" strokeLinecap="round" />
        <path d="M112 43c-10-2-16-8-18-12 10-2 18 4 22 11M128 43c10-2 16-8 18-12-10-2-18 4-22 11" fill="#2f8d6c" />
        <circle cx="120" cy="97" r="15" fill={`url(#${id}g)`} />
        <circle cx="120" cy="97" r="9" fill="#e8fff4" />
        <circle cx="120" cy="97" r="4" fill="#2f8d6c" />
      </svg>
    </>
  );
}

function Dragon({ id }: ArtProps) {
  return (
    <>
      <svg viewBox={VIEW}>
        <defs>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff2b0" />
            <stop offset=".45" stopColor="#f0b32f" />
            <stop offset="1" stopColor="#a35c0c" />
          </linearGradient>
          <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2c4fb0" />
            <stop offset="1" stopColor="#121c55" />
          </linearGradient>
          <pattern id={`${id}s`} width="20" height="14" patternUnits="userSpaceOnUse">
            <path d="M-10-7a10 8 0 0 0 20 0 10 8 0 0 0 20 0M0 0a10 8 0 0 0 20 0M-10 7a10 8 0 0 0 20 0 10 8 0 0 0 20 0" fill="none" stroke="#f0b32f" strokeWidth="1.400" opacity=".42" />
          </pattern>
          <radialGradient id={`${id}e`}>
            <stop offset="0" stopColor="#fffbe0" />
            <stop offset=".45" stopColor="#ffd23d" />
            <stop offset="1" stopColor="#ff6a1f" />
          </radialGradient>
        </defs>
        <ellipse cx="120" cy="187" rx="98" ry="9" fill="#000" opacity=".25" />
        <Inside fill="#0a0f33" />
        <path d="M30 94H210L204 170Q203 182 190 182H50Q37 182 36 170Z" fill={`url(#${id}b)`} />
        <path d="M30 94H210L204 170Q203 182 190 182H50Q37 182 36 170Z" fill={`url(#${id}s)`} />
        {/* jaw and teeth */}
        <path d="M30 94H210L208 112Q164 128 120 128T32 112Z" fill={`url(#${id}g)`} />
        <path d="M44 100l9 18 9-15 10 19 9-17 11 19 9-18 11 20 9-20 10 18 10-19 10 17 9-19 9 15 9-17z" fill="#fffdf2" />
        {/* claws holding the box */}
        {[56, 160].map((x) => (
          <g key={x} fill={`url(#${id}g)`}>
            <path d={`M${x} 160c0-12 24-12 24 0v14h-24z`} />
            <path d={`M${x} 172q-3 15 4 18 5-7 4-18zM${x + 8} 172q0 17 4 20 5-6 4-20zM${x + 16} 172q-1 14 5 18 6-6 3-18z`} fill="#fffdf2" />
          </g>
        ))}
        <path d={CLOUD} transform="translate(120 158) scale(.95)" fill="none" stroke={`url(#${id}g)`} strokeWidth="4" strokeLinecap="round" />
      </svg>
      <div className="game-chest-glow" />
      <svg viewBox={VIEW} className="game-chest-lid">
        {/* antlers */}
        <g fill="none" stroke={`url(#${id}g)`} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M72 50C58 40 50 26 54 8M58 32C46 30 40 24 36 14" />
          <path d="M168 50c14-10 22-24 18-42M182 32c12-2 18-8 22-18" />
        </g>
        <path d="M24 94Q22 52 70 44H170Q218 52 216 94Z" fill={`url(#${id}b)`} />
        <path d="M24 94Q22 52 70 44H170Q218 52 216 94Z" fill={`url(#${id}s)`} />
        {/* mane */}
        <path d="M24 90q-16-6-18-22 12 6 22 4-10-8-8-20 12 10 24 8M216 90q16-6 18-22-12 6-22 4 10-8 8-20-12 10-24 8" fill="#d8402a" />
        {/* brows, eyes, nose */}
        <path d="M58 60q20-16 44 2l-6 8q-20-10-36 0zM182 60q-20-16-44 2l6 8q20-10 36 0z" fill={`url(#${id}g)`} />
        <ellipse cx="80" cy="73" rx="12" ry="9" fill={`url(#${id}e)`} />
        <ellipse cx="160" cy="73" rx="12" ry="9" fill={`url(#${id}e)`} />
        <ellipse cx="82" cy="73" rx="3" ry="8" fill="#1a0b05" />
        <ellipse cx="158" cy="73" rx="3" ry="8" fill="#1a0b05" />
        <path d="M98 84q0-20 22-20t22 20q4 10-22 10t-22-10z" fill={`url(#${id}g)`} />
        <path d="M108 82q4-5 7 0M125 82q4-5 7 0" stroke="#6b3a06" strokeWidth="3.500" fill="none" strokeLinecap="round" />
        <rect x="22" y="86" width="196" height="11" rx="5.500" fill={`url(#${id}g)`} />
        {/* whiskers and pearl */}
        <path d="M98 88C70 96 60 116 40 112M142 88c28 8 38 28 58 24" fill="none" stroke={`url(#${id}g)`} strokeWidth="4" strokeLinecap="round" />
        <circle cx="120" cy="46" r="11" fill="#fff" />
        <circle cx="120" cy="46" r="11" fill={`url(#${id}e)`} opacity=".55" />
        <circle cx="116.500" cy="42" r="3.400" fill="#fff" />
      </svg>
    </>
  );
}

const ART: Record<ChestKind, (props: ArtProps) => React.JSX.Element> = { bamboo: Bamboo, lacquer: Lacquer, jade: Jade, dragon: Dragon };

/** A coin with its square hole. */
export function Coin({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("inline-block h-5 w-5 shrink-0", className)} aria-hidden>
      <circle cx="12" cy="12" r="11" fill="#b97812" />
      <circle cx="12" cy="11.500" r="10" fill="#f3bf45" />
      <circle cx="12" cy="11.500" r="7.800" fill="none" stroke="#b97812" strokeWidth="1.200" />
      <path d="M9 8.500h6v6H9z" fill="#8a5510" />
      <path d="M5 8a8 8 0 0 1 6-4.300" stroke="#fff3c4" strokeWidth="1.400" fill="none" strokeLinecap="round" />
    </svg>
  );
}
