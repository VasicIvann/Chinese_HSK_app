"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { AuthShell } from "@/components/auth/auth-shell";
import { useTurnstile } from "@/components/auth/turnstile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api/client";
import { postForgotPassword } from "@/lib/api/endpoints";
import { useT } from "@/lib/i18n";
import { EMAIL_M } from "@/lib/i18n/email-flow-messages";

export default function ForgotPasswordPage() {
  const t = useT(EMAIL_M);
  const [email, setEmail] = useState("");
  const captcha = useTurnstile();
  const mutation = useMutation({
    mutationFn: (address: string) => postForgotPassword(address, captcha.token),
    onError: () => captcha.reset(), // a token works once
  });

  if (mutation.isSuccess) {
    return (
      <AuthShell title={t.sentTitle}>
        <p role="status" className="text-sm leading-relaxed">
          {t.sent(email.trim())}
        </p>
        <Button asChild variant="outline" className="mt-6">
          <Link href="/signin">{t.backToSignIn}</Link>
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t.forgotTitle} intro={t.forgotIntro}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!email.trim()) return;
          if (captcha.required && !captcha.token) return toast.info(t.captchaWait);
          mutation.mutate(email.trim());
        }}
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">{t.email}</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        {mutation.isError && (
          <p role="alert" className="text-sm text-destructive">
            {mutation.error instanceof ApiError ? mutation.error.detail : String(mutation.error)}
          </p>
        )}
        {captcha.element}
        <Button type="submit" size="lg" disabled={mutation.isPending}>
          {mutation.isPending ? t.sending : t.send}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm">
        <Link href="/signin" className="font-medium text-primary hover:underline">
          {t.backToSignIn}
        </Link>
      </p>
    </AuthShell>
  );
}
