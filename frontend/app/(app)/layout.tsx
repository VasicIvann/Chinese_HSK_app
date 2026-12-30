"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { VerifyEmailBanner } from "@/components/auth/verify-email-banner";
import { GiftInbox } from "@/components/gifts/gift-inbox";
import { AppFooterLinks } from "@/components/legal/site-footer";
import { AchievementsListener } from "@/components/progress/achievements";
import { useProgress } from "@/components/progress/progress-chips";
import { ProgressListener } from "@/components/progress/progress-listener";
import { ReturningPrompts } from "@/components/returning-prompts";
import { TopNav } from "@/components/top-nav";
import { useAuth } from "@/lib/auth/auth-context";
import { practisedToday } from "@/lib/native";
import { syncReminder } from "@/lib/reminders";
import { useStudySettings } from "@/lib/study-settings";

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { isAuthenticated, isHydrating } = useAuth();

  useEffect(() => {
    if (!isHydrating && !isAuthenticated) {
      router.replace("/signin");
    }
  }, [isAuthenticated, isHydrating, router]);

  if (isHydrating || !isAuthenticated) {
    return (
      <div className="flex flex-1 items-center justify-center text-muted-foreground">
        Chargement…
      </div>
    );
  }

  return <SignedIn>{children}</SignedIn>;
}

function SignedIn({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const welcome = usePathname() === "/welcome";
  // New accounts (sign-up form or Google) go through the welcome steps once.
  const { onboarding } = useStudySettings();
  useEffect(() => void syncReminder(), []);
  const done = useProgress().data?.streak.today_done;
  useEffect(() => {
    if (done) practisedToday();
  }, [done]);
  useEffect(() => {
    if (onboarding && !welcome) router.replace("/welcome");
  }, [onboarding, welcome, router]);

  if (welcome) {
    return <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:py-12">{children}</main>;
  }

  return (
    <div className="flex min-h-full flex-col">
      <TopNav />
      <VerifyEmailBanner />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:py-10">
        {children}
      </main>
      <AppFooterLinks />
      <ProgressListener />
      <AchievementsListener />
      <GiftInbox />
      {/* New accounts choose their design and nickname in the welcome steps. */}
      {onboarding === false && <ReturningPrompts />}
    </div>
  );
}
