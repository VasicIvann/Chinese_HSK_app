"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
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
import { postRegister } from "@/lib/api/endpoints";
import { cleanNickname, isValidNickname } from "@/lib/nickname";
import { useAuth } from "@/lib/auth/auth-context";
import { useLanguage, useT } from "@/lib/i18n";
import { forgetCode, rememberedCode } from "@/lib/referral";
import { AUTH_M } from "@/lib/i18n/auth-messages";
import { EMAIL_M } from "@/lib/i18n/email-flow-messages";

type Texts = typeof AUTH_M.en;

const makeSchema = (t: Texts) =>
  z
    .object({
      email: z.string().email(t.invalidEmail),
      nickname: z.string().refine(isValidNickname, t.badNickname),
      password: z.string().min(6, t.shortPassword),
      confirm: z.string(),
    })
    .refine((data) => data.password === data.confirm, {
      message: t.mismatch,
      path: ["confirm"],
    });

type FormData = z.infer<ReturnType<typeof makeSchema>>;

export default function SignUpPage() {
  const router = useRouter();
  const { isAuthenticated, isHydrating, setSession } = useAuth();
  const t = useT(AUTH_M);
  const tEmail = useT(EMAIL_M);
  const { language } = useLanguage();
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

  // Filled in by the link of an invitation, once the page is in the browser.
  const [typedCode, setTypedCode] = useState<string | null>(null);
  const linkCode = useSyncExternalStore(() => () => undefined, rememberedCode, () => "");
  const code = typedCode ?? linkCode;

  const captcha = useTurnstile();
  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      postRegister({
        email: data.email,
        nickname: cleanNickname(data.nickname),
        password: data.password,
        locale: language,
        referral_code: code.trim() || undefined,
        captcha_token: captcha.token,
      }),
    onSuccess: (payload) => {
      forgetCode();
      setSession(payload);
      toast.success(t.created);
      router.replace("/welcome");
    },
    onError: (error: unknown) => {
      captcha.reset(); // a token works once
      const message = error instanceof ApiError ? error.detail : t.unknownError;
      toast.error(message || t.signUpFailed);
    },
  });

  return (
    <div className="flex min-h-full flex-1 flex-col items-center justify-center gap-6 px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{t.signUpTitle}</CardTitle>
          <CardDescription>
            {t.signUpIntro}
          </CardDescription>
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
              <Label htmlFor="nickname">{t.nickname}</Label>
              <Input
                id="nickname"
                autoComplete="nickname"
                maxLength={20}
                aria-describedby="nickname-help"
                aria-invalid={!!errors.nickname}
                {...register("nickname")}
              />
              <p
                id="nickname-help"
                className={errors.nickname ? "text-sm text-destructive" : "text-xs text-muted-foreground"}
              >
                {errors.nickname?.message ?? t.nicknameHelp}
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password">{t.password}</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                {...register("password")}
              />
              {errors.password && (
                <p className="text-sm text-destructive">{errors.password.message}</p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="confirm">{t.confirm}</Label>
              <Input
                id="confirm"
                type="password"
                autoComplete="new-password"
                {...register("confirm")}
              />
              {errors.confirm && (
                <p className="text-sm text-destructive">{errors.confirm.message}</p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="referral">{t.referral}</Label>
              <Input
                id="referral"
                value={code}
                maxLength={40}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-describedby="referral-help"
                onChange={(e) => setTypedCode(e.target.value)}
              />
              <p id="referral-help" className="text-xs text-muted-foreground">
                {t.referralHelp}
              </p>
            </div>
            {captcha.element}
            <Button type="submit" disabled={mutation.isPending} size="lg">
              {mutation.isPending ? t.creating : t.createMine}
            </Button>
            <p className="text-center text-xs leading-relaxed text-muted-foreground">
              {t.acceptPrefix}
              <Link href="/terms" className="underline underline-offset-4 hover:text-foreground">
                {t.acceptTerms}
              </Link>
              {t.acceptMiddle}
              <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">
                {t.acceptPrivacy}
              </Link>
              .
            </p>
          </form>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            {t.already}{" "}
            <Link href="/signin" className="font-medium text-primary hover:underline">
              {t.signIn}
            </Link>
          </p>
        </CardContent>
      </Card>
      <FeedbackButton />
    </div>
  );
}
