"use client";

import { useQueryClient } from "@tanstack/react-query";
import { CloudOff, Loader2 } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api/client";
import { useTr } from "@/lib/i18n";
import { worksWithoutServer } from "@/lib/public/links";
import { getServerStatus, subscribeServerStatus, type ServerStatus } from "@/lib/api/server-status";

/** While the server is down, check again this often. */
const RETRY_MS = 15_000;

function ping() {
  return apiRequest<{ status: string }>("/healthz", { withAuth: false }).catch(() => undefined);
}

function useElapsedSeconds(since: number | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (since === null) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [since]);
  return since === null ? 0 : Math.max(0, Math.round((now - since) / 1000));
}

/**
 * Banner shown while the API is waking up or unreachable, so a sleeping server reads as
 * "wait a moment" rather than an endless spinner. Also wakes the server as soon as the
 * app opens, and reloads the data once it answers again.
 */
export function ServerStatusBanner() {
  const status: ServerStatus = useSyncExternalStore(subscribeServerStatus, getServerStatus, getServerStatus);
  const readable = worksWithoutServer(usePathname());
  const queryClient = useQueryClient();
  const tr = useTr();
  const previous = useRef(status.state);
  const [checking, setChecking] = useState(false);
  const since = status.state === "ok" ? null : status.since;
  const seconds = useElapsedSeconds(since);

  // Start waking the server right away, before the page asks for its data.
  useEffect(() => {
    void ping();
  }, []);

  // Back up after being down: fetch again whatever failed in the meantime.
  useEffect(() => {
    if (previous.current === "down" && status.state === "ok") {
      void queryClient.invalidateQueries();
    }
    previous.current = status.state;
  }, [status.state, queryClient]);

  // While down, keep checking in the background.
  useEffect(() => {
    if (status.state !== "down") return;
    const timer = setInterval(() => void ping(), RETRY_MS);
    return () => clearInterval(timer);
  }, [status.state]);

  if (status.state === "ok" || readable) return null;

  const retry = async () => {
    setChecking(true);
    await ping();
    setChecking(false);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-[max(0.5rem,env(safe-area-inset-top))]"
    >
      <div className="flex w-full max-w-md items-start gap-3 rounded-lg border bg-background/95 p-3 text-sm shadow-lg backdrop-blur">
        {status.state === "waking" ? (
          <>
            <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-primary" />
            <div>
              <p className="font-medium">{tr("The server is waking up…", "Le serveur se réveille…")} {seconds > 0 && <span className="tabular-nums">({seconds} s)</span>}</p>
              <p className="text-muted-foreground">
                {seconds < 70
                  ? tr(
                      "After a break, the first load can take up to a minute. The page updates by itself.",
                      "Après une pause, le premier chargement peut prendre jusqu'à une minute. La page se met à jour toute seule."
                    )
                  : tr(
                      "This is taking longer than usual. Keep the page open, or come back in a few minutes.",
                      "C'est plus long que d'habitude. Garde la page ouverte, ou reviens dans quelques minutes."
                    )}
              </p>
            </div>
          </>
        ) : (
          <>
            <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            <div className="flex-1">
              <p className="font-medium">{tr("The server is not responding right now", "Le serveur ne répond pas pour le moment")}</p>
              <p className="text-muted-foreground">
                {tr(
                  "Check your connection. If it works, the server is unavailable: it retries automatically every 15 s.",
                  "Vérifie ta connexion. Si elle marche, le serveur est indisponible : nouvel essai automatique toutes les 15 s."
                )}
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={retry} disabled={checking} className="shrink-0">
              {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : tr("Retry", "Réessayer")}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
