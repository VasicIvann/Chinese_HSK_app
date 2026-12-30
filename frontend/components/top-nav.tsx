"use client";

import { ChevronDown, LogOut, Menu, MessageSquarePlus, Settings, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { LanguageToggle } from "@/components/language-toggle";
import { ProgressChips } from "@/components/progress/progress-chips";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { useIsAdmin } from "@/lib/api/admin";
import { openFeedback } from "@/lib/api/site";
import { useAuth } from "@/lib/auth/auth-context";
import { messages, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    comprehension: "Vocabulary",
    listening: "Listening",
    reading: "Reading",
    writing: "HSK Writing",
    grammar: "Grammar",
    classifiers: "Measure words",
    tones: "Tones",
    weak: "Weak points",
    expression: "Free writing",
    speaking: "Speaking",
    handwriting: "Handwriting",
    cards: "Chests",
    papers: "HSK papers",
    basics: "Language",
    produce: "Speak and write",
    account: "Account",
    leaderboard: "Leaderboard",
    settings: "Settings",
    admin: "Admin",
    feedback: "Give feedback",
    signOut: "Sign out",
    signIn: "Sign in",
    signUp: "Create an account",
    menu: "Menu",
  },
  fr: {
    comprehension: "Compréhension",
    listening: "Écoute",
    reading: "Lecture",
    writing: "Écriture HSK",
    grammar: "Grammaire",
    classifiers: "Classificateurs",
    tones: "Tons",
    weak: "Points faibles",
    expression: "Expression",
    speaking: "Parler",
    handwriting: "Écrire à la main",
    cards: "Coffres",
    papers: "Épreuves HSK",
    basics: "Langue",
    produce: "Parler et écrire",
    account: "Compte",
    leaderboard: "Classement",
    settings: "Réglages",
    admin: "Admin",
    feedback: "Donner mon avis",
    signOut: "Se déconnecter",
    signIn: "Se connecter",
    signUp: "Créer un compte",
    menu: "Menu",
  },
});

type NavKey = "comprehension" | "listening" | "reading" | "writing" | "grammar" | "classifiers" | "tones" | "weak" | "speaking" | "handwriting" | "expression" | "cards" | "account" | "admin";
type NavItem = { key: NavKey } | { group: "papers" | "basics" | "produce"; keys: NavKey[] };

/** Every section lives at /<key>. Related ones share a menu: a flat list no longer fits the bar. */
const NAV: NavItem[] = [
  { key: "comprehension" },
  { group: "papers", keys: ["listening", "reading", "writing"] },
  { group: "basics", keys: ["grammar", "classifiers", "tones", "weak"] },
  { group: "produce", keys: ["speaking", "handwriting", "expression"] },
  { key: "cards" },
  { key: "account" },
];

const linkClass = (active: boolean) =>
  cn(
    "whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors",
    active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
  );

/** One menu of the bar: opens on click, closes on Escape, outside, or once a page is chosen. */
function NavMenu({ label, links, pathname }: { label: string; links: { href: string; label: string }[]; pathname: string | null }) {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const active = links.some((l) => pathname?.startsWith(l.href));
  return (
    <div ref={wrapper} className="relative" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && e.relatedTarget && setOpen(false)}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className={cn(linkClass(active), "flex items-center gap-1")}
      >
        {label}
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <ul id={id} className="absolute left-0 top-full z-50 mt-1.5 min-w-48 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-xl shadow-black/10">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={() => setOpen(false)}
                aria-current={pathname?.startsWith(link.href) ? "page" : undefined}
                className={cn(linkClass(Boolean(pathname?.startsWith(link.href))), "block")}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function MobileLink({ href, label, pathname, onNavigate }: { href: string; label: string; pathname: string | null; onNavigate: () => void }) {
  const active = Boolean(pathname?.startsWith(href));
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "block rounded-md px-3 py-3 text-base font-medium",
        active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
      )}
    >
      {label}
    </Link>
  );
}

export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  // The Admin link only for accounts the server lists as admins (the API checks it again).
  const isAdmin = useIsAdmin();
  const t = useT(M);
  const link = (key: NavKey) => ({ href: `/${key}`, label: t[key] });
  const items: NavItem[] = isAdmin ? [...NAV, { key: "admin" }] : NAV;

  const handleSignOut = () => {
    signOut();
    setMobileOpen(false);
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 xl:max-w-7xl">
        <Link
          href={isAuthenticated ? "/comprehension" : "/"}
          className="flex shrink-0 items-center gap-2 whitespace-nowrap font-semibold tracking-tight"
        >
          <span className="hanzi text-2xl text-primary">学</span>
          {/* With the full menu shown, the links need the room: logo character only. */}
          <span className={cn(isAuthenticated && "hidden sm:inline xl:hidden")}>HSK Trainer</span>
        </Link>

        {isAuthenticated && (
          <nav className="hidden items-center gap-0.5 xl:flex">
            {items.map((item) =>
              "key" in item ? (
                <Link
                  key={item.key}
                  href={`/${item.key}`}
                  aria-current={pathname?.startsWith(`/${item.key}`) ? "page" : undefined}
                  className={linkClass(Boolean(pathname?.startsWith(`/${item.key}`)))}
                >
                  {t[item.key]}
                </Link>
              ) : (
                <NavMenu key={item.group} label={t[item.group]} links={item.keys.map(link)} pathname={pathname} />
              )
            )}
          </nav>
        )}

        <div className="flex items-center gap-1">
          {isAuthenticated && <ProgressChips />}
          <div className={cn("items-center gap-1", isAuthenticated ? "hidden sm:flex" : "flex")}>
            <LanguageToggle />
            <ThemeToggle />
          </div>
          {isAuthenticated ? (
            <>
              <Button asChild variant="ghost" size="icon" className="hidden xl:inline-flex">
                <Link href="/settings" aria-label={t.settings} title={t.settings}>
                  <Settings className="h-5 w-5" />
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t.signOut}
                onClick={handleSignOut}
                className="hidden xl:inline-flex"
              >
                <LogOut className="h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t.menu}
                onClick={() => setMobileOpen((v) => !v)}
                className="xl:hidden"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </Button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Button asChild variant="ghost" size="sm">
                <Link href="/signin">{t.signIn}</Link>
              </Button>
              {/* On phones the page itself carries the sign-up button. */}
              <Button asChild size="sm" className="hidden sm:inline-flex">
                <Link href="/signup">{t.signUp}</Link>
              </Button>
            </div>
          )}
        </div>
      </div>

      {isAuthenticated && mobileOpen && (
        <nav className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-border bg-background xl:hidden">
          <ul className="flex flex-col p-2">
            {[...items, { key: "leaderboard" as const }, { key: "settings" as const }].map((item) =>
              "key" in item ? (
                <li key={item.key}>
                  <MobileLink href={`/${item.key}`} label={t[item.key]} pathname={pathname} onNavigate={() => setMobileOpen(false)} />
                </li>
              ) : (
                <li key={item.group} className="my-1 rounded-xl bg-muted/50 px-1 pb-1 pt-2.5">
                  <p className="px-3 text-xs font-semibold text-muted-foreground">{t[item.group]}</p>
                  <ul>
                    {item.keys.map((key) => (
                      <li key={key}>
                        <MobileLink href={`/${key}`} label={t[key]} pathname={pathname} onNavigate={() => setMobileOpen(false)} />
                      </li>
                    ))}
                  </ul>
                </li>
              )
            )}
            {/* On phones these two leave the bar to the streak, the coins and the profile. */}
            <li className="flex items-center gap-2 px-2 py-1 sm:hidden">
              <LanguageToggle />
              <ThemeToggle />
            </li>
            <li>
              <button
                onClick={() => {
                  setMobileOpen(false);
                  openFeedback();
                }}
                className="flex w-full items-center gap-2 rounded-md px-4 py-3 text-left text-base font-medium text-muted-foreground hover:bg-accent/60 hover:text-foreground"
              >
                <MessageSquarePlus className="h-5 w-5" />
                {t.feedback}
              </button>
            </li>
            <li>
              <button
                onClick={handleSignOut}
                className="flex w-full items-center gap-2 rounded-md px-4 py-3 text-left text-base font-medium text-destructive hover:bg-destructive/10"
              >
                <LogOut className="h-5 w-5" />
                {t.signOut}
              </button>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
