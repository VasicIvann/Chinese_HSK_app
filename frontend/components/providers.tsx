"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode, useEffect, useState } from "react";
import { ThemeProvider } from "next-themes";

import { DesignScenery } from "@/components/design/scenery";
import { FeedbackHost } from "@/components/feedback/feedback";
import { ServerStatusBanner } from "@/components/server-status-banner";
import { VisitCounter } from "@/components/visit-counter";
import { AuthProvider } from "@/lib/auth/auth-context";
import { LanguageProvider } from "@/lib/i18n";
import { initMonitoring } from "@/lib/monitoring";
import { startPwa } from "@/lib/pwa";

export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => initMonitoring(), []);
  useEffect(() => startPwa(), []);
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // The quiz session pre-fetches all questions; a generous staleTime
            // avoids unnecessary refetches between mounts in the same session.
            staleTime: 30_000,
            gcTime: 5 * 60_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
          mutations: {
            retry: 1,
          },
        },
      })
  );

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <QueryClientProvider client={queryClient}>
        <LanguageProvider>
          <ServerStatusBanner />
          <DesignScenery />
          <VisitCounter />
          <AuthProvider>{children}</AuthProvider>
          <FeedbackHost />
        </LanguageProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
