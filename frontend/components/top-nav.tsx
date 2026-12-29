"use client";

import { LogOut, Menu, MessageSquarePlus, Settings, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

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
    expression: "Free writing",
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
    expression: "Expression",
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

const NAV_LINKS = [
  { href: "/comprehension", key: "comprehension" },
  { href: "/listening", key: "listening" },
  { href: "/reading", key: "reading" },
  { href: "/writing", key: "writing" },
  { href: "/grammar", key: "grammar" },
  { href: "/classifiers", key: "classifiers" },
  { href: "/tones", key: "tones" },
  { href: "/expression", key: "expression" },
  { href: "/account", key: "account" },
] as const;

export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  // The Admin link only for accounts the server lists as admins (the API checks it again).
  const isAdmin = useIsAdmin();
  const t = useT(M);
  const links = [...NAV_LINKS, ...(isAdmin ? [{ href: "/admin", key: "admin" } as const] : [])].map((l) => ({
    href: l.href,
    label: t[l.key],
  }));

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
            {links.map((link) => {
              const active = pathname?.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "whitespace-nowrap rounded-md px-2.5 py-2 text-sm font-medium transition-colors 2xl:px-3",
                    active
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-1">
          {isAuthenticated && <ProgressChips />}
          <LanguageToggle />
          <ThemeToggle />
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
        <nav className="border-t border-border bg-background xl:hidden">
          <ul className="flex flex-col p-2">
            {[...links, { href: "/leaderboard", label: t.leaderboard }, { href: "/settings", label: t.settings }].map((link) => {
              const active = pathname?.startsWith(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "block rounded-md px-4 py-3 text-base font-medium",
                      active
                        ? "bg-accent text-accent-foreground"
                        : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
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
