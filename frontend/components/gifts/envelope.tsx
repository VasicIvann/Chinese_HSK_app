import { Coin } from "@/components/game/chest";
import { cn } from "@/lib/utils";

/** 红包: the red envelope money is given in. An object: the same in every design (app/session.css). */
export function Envelope({ open = false, className }: { open?: boolean; className?: string }) {
  return (
    <span className={cn("gift-envelope", className)} data-open={open ? "" : undefined} aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="gift-envelope-coin" style={{ "--i": i - 2 } as React.CSSProperties}>
          <Coin className="h-full w-full" />
        </span>
      ))}
      <svg viewBox="0 0 160 200" className="gift-envelope-body">
        <defs>
          <linearGradient id="hb-body" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#d8362a" />
            <stop offset="1" stopColor="#ab1d15" />
          </linearGradient>
        </defs>
        <rect width="160" height="200" rx="12" fill="url(#hb-body)" />
        <rect x="8" y="8" width="144" height="184" rx="7" fill="none" stroke="#f0c25a" strokeOpacity=".55" strokeWidth="1.5" />
        <g fill="none" stroke="#f0c25a" strokeOpacity=".5" strokeWidth="1.5">
          <path d="M80 122c14 0 22 9 22 19s-8 19-22 19-22-9-22-19 8-19 22-19Z" />
          <path d="M80 129c8 0 13 5 13 12s-5 12-13 12-13-5-13-12 5-12 13-12Z" />
          <path d="M20 176c10-10 20 0 30-6s18 4 30 0 20 6 30 0 20-2 30 6" />
        </g>
      </svg>
      <span className="gift-envelope-flap">
        <svg viewBox="0 0 160 96">
          <path d="M0 12Q0 0 12 0H148Q160 0 160 12V34Q124 84 80 84T0 34Z" fill="#c42a1f" />
          <path d="M0 34Q36 84 80 84T160 34" fill="none" stroke="#7d120c" strokeOpacity=".45" strokeWidth="2" />
        </svg>
      </span>
      <svg viewBox="0 0 48 48" className="gift-envelope-seal">
        <circle cx="24" cy="24" r="22" fill="#f3bf45" stroke="#b97812" strokeWidth="2.5" />
        <text x="24" y="33" textAnchor="middle" fontSize="25" fill="#8f1a12" fontFamily='"Kaiti SC","STKaiti","KaiTi","Noto Serif SC","Songti SC",serif'>
          福
        </text>
      </svg>
    </span>
  );
}
