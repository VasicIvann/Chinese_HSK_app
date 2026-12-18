"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { MailWarning } from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { getMe, postResendVerification } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import { useT } from "@/lib/i18n";
import { EMAIL_M } from "@/lib/i18n/email-flow-messages";

/** Shown on the app pages until the e-mail address is confirmed. */
export function VerifyEmailBanner() {
  const t = useT(EMAIL_M);
  const { user, updateUser } = useAuth();
  // Fresh from the server: the address may have been confirmed on another device.
  const me = useQuery({ queryKey: ["me"], queryFn: () => getMe(), staleTime: 60_000, enabled: !!user });
  const current = me.data ?? user;

  useEffect(() => {
    if (me.data && user && me.data.email_verified !== user.email_verified) updateUser(me.data);
  }, [me.data, user, updateUser]);

  const resend = useMutation({
    mutationFn: postResendVerification,
    onSuccess: () => toast.success(t.bannerResent),
    onError: (error) => toast.error(error instanceof ApiError && error.status === 429 ? error.detail : t.bannerFailed),
  });

  if (!current || current.email_verified !== false || current.email_verification_required === false) return null;
  return (
    <div role="status" className="border-b border-amber-500/30 bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="flex items-start gap-2">
          <MailWarning className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>{t.bannerText(current.email)}</span>
        </p>
        <Button
          size="sm"
          variant="outline"
          className="shrink-0 self-start bg-transparent sm:self-auto"
          disabled={resend.isPending}
          onClick={() => resend.mutate()}
        >
          {t.bannerResend}
        </Button>
      </div>
    </div>
  );
}
