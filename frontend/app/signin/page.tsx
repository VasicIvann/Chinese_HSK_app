"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { FeedbackButton } from "@/components/feedback/feedback";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleSignIn } from "@/components/auth/google-button";
import { useTurnstile } from "@/components/auth/turnstile";
import { ApiError } from "@/lib/api/client";
import { postLogin } from "@/lib/api/endpoints";
import { useAuth } from "@/lib/auth/auth-context";
import { useT } from "@/lib/i18n";
import { AUTH_M } from "@/lib/i18n/auth-messages";
import { EMAIL_M } from "@/lib/i18n/email-flow-messages";

type Texts = typeof AUTH_M.en;

const makeSchema = (t: Texts) =>
  z.object({
    email: z.string().email(t.invalidEmail),
    password: z.string().min(6, t.shortPassword),
  });

type FormData = z.infer<ReturnType<typeof makeSchema>>;

export default function SignInPage() {
  const router = useRouter();
  const { isAuthenticated, isHydrating, setSession } = useAuth();
  const t = useT(AUTH_M);
  const tEmail = useT(EMAIL_M);
  const schema = useMemo(() => makeSchema(t), [t]);

  useEffect(() => {
    if (!isHydrating && isAuthenticated) {
      router.replace("/comprehension");
    }
  }, [isAuthenticated, isHydrating, router]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const captcha = useTurnstile();
  const mutation = useMutation({
    mutationFn: (data: FormData) => postLogin({ ...data, captcha_token: captcha.token }),
    onSuccess: (payload) => {
      setSession(payload);
      toast.success(t.signedIn);
      router.replace("/comprehension");
    },
    onError: (error: unknown) => {
      captcha.reset(); // a token works once
      const message = error instanceof ApiError ? error.detail : t.unknownError;
      toast.error(message || t.badCredentials);
    },
  });

  return (
    <div className="flex min-h-full flex-1 flex-col items-center justify-center gap-6 px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{t.signInTitle}</CardTitle>
          <CardDescription>{t.signInIntro}</CardDescription>
        </CardHeader>
        <CardContent>
          <GoogleSignIn />
          <form
            onSubmit={handleSubmit((data) => {
              if (captcha.required && !captcha.token) return toast.info(tEmail.captchaWait);
              mutation.mutate(data);
            })}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email">{t.email}</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email.message}</p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <Label htmlFor="password">{t.password}</Label>
                <Link href="/forgot-password" className="text-xs text-muted-foreground hover:text-foreground hover:underline">
                  {tEmail.forgotLink}
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                {...register("password")}
              />
              {errors.password && (
                <p className="text-sm text-destructive">{errors.password.message}</p>
              )}
            </div>
            {captcha.element}
            <Button type="submit" disabled={mutation.isPending} size="lg">
              {mutation.isPending ? t.signingIn : t.signInTitle}
            </Button>
          </form>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            {t.noAccount}{" "}
            <Link href="/signup" className="font-medium text-primary hover:underline">
              {t.createAccount}
            </Link>
          </p>
        </CardContent>
      </Card>
      <FeedbackButton />
    </div>
  );
}
