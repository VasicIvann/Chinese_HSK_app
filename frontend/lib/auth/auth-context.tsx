"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { toast } from "sonner";

import type { TokenResponse, UserPublic } from "@/lib/api/types";
import { onUnauthorized } from "@/lib/auth/session-events";
import {
  clearSession,
  getStoredToken,
  getStoredUser,
  setStoredToken,
  setStoredUser,
} from "@/lib/auth/storage";
import { tr } from "@/lib/i18n/language";
import { forgetDevice } from "@/lib/reminders";

type AuthState = {
  user: UserPublic | null;
  token: string | null;
  isAuthenticated: boolean;
  isHydrating: boolean;
  setSession: (payload: TokenResponse) => void;
  /** Replaces the signed-in user's details (e.g. once the e-mail address is confirmed). */
  updateUser: (user: UserPublic) => void;
  signOut: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

type Session = { user: UserPublic | null; token: string | null };

export function AuthProvider({ children }: { children: ReactNode }) {
  // The stored session lives in localStorage (an external system): it is read
  // once hydration is done, without an effect copying it into state.
  const hydrated = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false
  );
  const stored = useMemo<Session | null>(
    () => (hydrated ? { user: getStoredUser(), token: getStoredToken() } : null),
    [hydrated]
  );
  // Sign-in / sign-out during this page's life override the stored session.
  const [override, setOverride] = useState<Session | null | undefined>(undefined);
  const session = override !== undefined ? override : stored;
  const user = session?.user ?? null;
  const token = session?.token ?? null;
  const isHydrating = !hydrated;

  const setSession = useCallback((payload: TokenResponse) => {
    setStoredToken(payload.access_token);
    setStoredUser(payload.user);
    setOverride({ user: payload.user, token: payload.access_token });
  }, []);

  const updateUser = useCallback(
    (next: UserPublic) => {
      if (!token || next.id !== user?.id) return;
      setStoredUser(next);
      setOverride({ user: next, token });
    },
    [token, user?.id]
  );

  const signOut = useCallback(() => {
    void forgetDevice(getStoredToken());
    clearSession();
    setOverride(null);
  }, []);

  // Expired/invalid token on any API call: drop the session. The protected
  // layout then redirects to /signin instead of showing empty pages.
  useEffect(
    () =>
      onUnauthorized(() => {
        if (!getStoredToken()) return; // already signed out (several calls may 401 at once)
        signOut();
        toast.info(tr("Your session has expired, please sign in again.", "Ta session a expiré, reconnecte-toi."));
      }),
    [signOut]
  );

  const value = useMemo<AuthState>(
    () => ({
      user,
      token,
      isAuthenticated: !!user && !!token,
      isHydrating,
      setSession,
      updateUser,
      signOut,
    }),
    [user, token, isHydrating, setSession, updateUser, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within <AuthProvider>");
  }
  return ctx;
}
