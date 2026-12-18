"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";

import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api/client";
import { postResetPassword } from "@/lib/api/endpoints";
import { useAuth } from "@/lib/auth/auth-context";
import { useT } from "@/lib/i18n";
import { EMAIL_M } from "@/lib/i18n/email-flow-messages";

function ResetForm() {
  const t = useT(EMAIL_M);
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const { setSession } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: () => postResetPassword(token, password),
    onSuccess: (payload) => {
      setSession(payload);
      toast.success(t.resetDone);
      router.replace("/comprehension");
    },
  });

  if (!token) {
    return <p className="text-sm text-muted-foreground">{t.noToken}</p>;
  }
  const expired = mutation.error instanceof ApiError && mutation.error.status === 400;

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (password.length < 6) return setProblem(t.shortPassword);
        if (password !== confirm) return setProblem(t.mismatch);
        setProblem(null);
        mutation.mutate();
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">{t.newPassword}</Label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="confirm">{t.confirmPassword}</Label>
        <Input
          id="confirm"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      </div>
      {(problem || mutation.isError) && (
        <p role="alert" className="text-sm text-destructive">
          {problem ?? (mutation.error instanceof ApiError ? mutation.error.detail : String(mutation.error))}
        </p>
      )}
      {expired ? (
        <Button asChild variant="outline">
          <Link href="/forgot-password">{t.askNewReset}</Link>
        </Button>
      ) : (
        <Button type="submit" size="lg" disabled={mutation.isPending}>
          {mutation.isPending ? t.saving : t.save}
        </Button>
      )}
    </form>
  );
}

export default function ResetPasswordPage() {
  const t = useT(EMAIL_M);
  return (
    <AuthShell title={t.resetTitle}>
      <Suspense fallback={null}>
        <ResetForm />
      </Suspense>
    </AuthShell>
  );
}
