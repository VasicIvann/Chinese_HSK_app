"use client";

import { useEffect } from "react";

import { reportError } from "@/lib/monitoring";

import { StatusPage } from "@/components/status-page";

export default function AppError({
  error,
  unstable_retry,
  reset,
}: {
  error: Error & { digest?: string };
  unstable_retry?: () => void;
  reset?: () => void;
}) {
  useEffect(() => {
    console.error(error);
    reportError(error);
  }, [error]);

  return <StatusPage kind="error" onRetry={() => (unstable_retry ?? reset)?.()} />;
}
