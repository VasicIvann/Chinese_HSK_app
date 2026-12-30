"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { ApiError } from "@/lib/api/client";
import { postGoogleSignIn } from "@/lib/api/endpoints";
import { useAuth } from "@/lib/auth/auth-context";
import { messages, useLanguage, useT } from "@/lib/i18n";
import { inIosApp } from "@/lib/native";

/** OAuth client ID of "Sign in with Google" (public). Empty = no Google button. */
export const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "829708139855-sbiqnerk0ielcsh3r3a2lorrs6m1dchs.apps.googleusercontent.com";

const SCRIPT_URL = "https://accounts.google.com/gsi/client";

type GoogleId = {
  initialize: (options: Record<string, unknown>) => void;
  renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
};

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

let scriptPromise: Promise<GoogleId> | null = null;

function loadGoogle(): Promise<GoogleId> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error("gsi")));
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("gsi"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

const M = messages({
  en: { or: "or", welcome: "Signed in with Google.", failed: "Google sign-in failed. Please try again.", ios: "Account made with Google? Touch “Forgot your password?” once to add a password, then sign in here with your e-mail." },
  fr: { or: "ou", welcome: "Connecté avec Google.", failed: "La connexion avec Google a échoué. Réessaie.", ios: "Compte créé avec Google ? Touche une fois « Mot de passe oublié » pour ajouter un mot de passe, puis connecte-toi ici avec ton e-mail." },
});

/** Google refuses to sign in inside the browsers of these apps ("disallowed_useragent"), ours on iPhone included. */
export function inAppBrowser(userAgent: string): boolean {
  return /HSKTrainerApp|LinkedInApp|FBAN|FBAV|Instagram|MicroMessenger|; wv\)/i.test(userAgent);
}

/** "Continue with Google", above the e-mail form of the sign-in and sign-up pages. */
export function GoogleSignIn() {
  const t = useT(M);
  const { language } = useLanguage();
  const router = useRouter();
  const { setSession } = useAuth();
  const container = useRef<HTMLDivElement | null>(null);
  // Blocked by the network (China), an extension or an app's browser: only the e-mail form is left.
  const [unavailable, setUnavailable] = useState(false);

  const mutation = useMutation({
    mutationFn: (credential: string) => postGoogleSignIn(credential, language),
    onSuccess: (payload) => {
      setSession(payload);
      toast.success(t.welcome);
      router.replace("/comprehension");
    },
    onError: (error) => toast.error(error instanceof ApiError && error.detail ? error.detail : t.failed),
  });
  const signIn = mutation.mutate;

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !container.current) return;
    let cancelled = false;
    (inAppBrowser(navigator.userAgent) ? Promise.reject(new Error("in-app browser")) : loadGoogle())
      .then((google) => {
        if (cancelled || !container.current) return;
        google.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response: { credential?: string }) => response.credential && signIn(response.credential),
          ux_mode: "popup",
        });
        container.current.replaceChildren();
        google.renderButton(container.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          width: Math.min(container.current.offsetWidth || 360, 400),
          locale: language,
        });
      })
      .catch(() => !cancelled && setUnavailable(true));
    return () => {
      cancelled = true;
    };
  }, [language, signIn]);

  if (GOOGLE_CLIENT_ID && unavailable && inIosApp()) {
    return <p className="mb-6 rounded-xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground">{t.ios}</p>;
  }
  if (!GOOGLE_CLIENT_ID || unavailable) return null;
  return (
    <div className="mb-6 space-y-6">
      <div ref={container} className="flex min-h-[44px] justify-center" aria-busy={mutation.isPending} />
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        {t.or}
        <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}
