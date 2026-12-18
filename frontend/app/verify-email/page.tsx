"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { postVerifyEmail } from "@/lib/api/endpoints";
import { useAuth } from "@/lib/auth/auth-context";
import { useT } from "@/lib/i18n";
import { EMAIL_M } from "@/lib/i18n/email-flow-messages";

function VerifyEmail() {
  const t = useT(EMAIL_M);
  const token = useSearchParams().get("token") ?? "";
  const { isAuthenticated, updateUser } = useAuth();
  // A query (not a mutation): opening the page twice, or React re-running effects, is harmless.
  const result = useQuery({
    queryKey: ["verify-email", token],
    queryFn: () => postVerifyEmail(token),
    enabled: !!token,
    retry: false,
    staleTime: Infinity,
  });

  useEffect(() => {
    if (result.data) updateUser(result.data);
  }, [result.data, updateUser]);

  if (!token) {
    return <p className="text-sm text-muted-foreground">{t.noToken}</p>;
  }
  if (result.isPending) {
    return <p className="text-sm text-muted-foreground">{t.verifying}</p>;
  }
  if (result.isError) {
    return (
      <div className="space-y-4">
        <p role="alert" className="text-sm text-destructive">
          {result.error instanceof ApiError && result.error.status === 400 ? result.error.detail : t.invalidLink}
        </p>
        <p className="text-sm text-muted-foreground">{t.askNewVerification}</p>
        <Button asChild variant="outline">
          <Link href={isAuthenticated ? "/comprehension" : "/signin"}>{isAuthenticated ? t.continue : t.signIn}</Link>
        </Button>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <p role="status">{t.verified}</p>
      <Button asChild>
        <Link href={isAuthenticated ? "/comprehension" : "/signin"}>{isAuthenticated ? t.continue : t.signIn}</Link>
      </Button>
    </div>
  );
}

export default function VerifyEmailPage() {
  const t = useT(EMAIL_M);
  return (
    <AuthShell title={t.verifyTitle}>
      <Suspense fallback={<p className="text-sm text-muted-foreground">{t.verifying}</p>}>
        <VerifyEmail />
      </Suspense>
    </AuthShell>
  );
}
