"use client";

import { Download, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, apiRequest } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import { messages, useT } from "@/lib/i18n";

const M = messages({
  en: {
    title: "Your data",
    how: "Download a copy of everything stored about your account, or delete the account for good.",
    download: "Download my data",
    downloading: "Preparing…",
    downloadFailed: "Could not prepare your data. Please try again.",
    deleteTitle: "Delete my account",
    deleteHow:
      "Your account, your progress, your saved words, your writing and everything linked to it are erased right away. This cannot be undone.",
    deleteOpen: "Delete my account…",
    passwordLabel: "Type your password to confirm",
    emailLabel: (email: string) => `Type your e-mail address (${email}) to confirm`,
    confirm: "Delete for good",
    cancel: "Cancel",
    deleting: "Deleting…",
    deleted: "Your account and all its data have been deleted.",
    failed: "The account could not be deleted. Please try again.",
  },
  fr: {
    title: "Tes données",
    how: "Télécharge une copie de tout ce qui est enregistré sur ton compte, ou supprime le compte définitivement.",
    download: "Télécharger mes données",
    downloading: "Préparation…",
    downloadFailed: "Impossible de préparer tes données. Réessaie.",
    deleteTitle: "Supprimer mon compte",
    deleteHow:
      "Ton compte, ta progression, tes mots sauvegardés, tes rédactions et tout ce qui y est lié sont effacés immédiatement. C'est irréversible.",
    deleteOpen: "Supprimer mon compte…",
    passwordLabel: "Saisis ton mot de passe pour confirmer",
    emailLabel: (email: string) => `Saisis ton adresse e-mail (${email}) pour confirmer`,
    confirm: "Supprimer définitivement",
    cancel: "Annuler",
    deleting: "Suppression…",
    deleted: "Ton compte et toutes ses données ont été supprimés.",
    failed: "Le compte n'a pas pu être supprimé. Réessaie.",
  },
});

function saveJson(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** Account section (GDPR): export the data, delete the account. */
export function AccountDataSection() {
  const t = useT(M);
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [exporting, setExporting] = useState(false);
  const [open, setOpen] = useState(false);
  const [secret, setSecret] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Accounts created with Google have no password: they confirm with their e-mail address.
  const withPassword = user?.has_password !== false;

  async function download() {
    setExporting(true);
    try {
      const data = await apiRequest<unknown>("/v1/account/export");
      saveJson(data, `hsktrainer-data-${new Date().toISOString().slice(0, 10)}.json`);
    } catch {
      toast.error(t.downloadFailed);
    } finally {
      setExporting(false);
    }
  }

  async function remove(event: React.FormEvent) {
    event.preventDefault();
    setDeleting(true);
    setError(null);
    try {
      await apiRequest<void>("/v1/account", {
        method: "DELETE",
        body: withPassword ? { password: secret } : { email: secret },
      });
      // To the sign-in page (the app layout sends signed-out visitors there anyway).
      signOut();
      toast.success(t.deleted);
      router.replace("/signin");
    } catch (err) {
      setError(err instanceof ApiError && err.status !== 500 ? err.detail : t.failed);
      setDeleting(false);
    }
  }

  return (
    <Card id="data" className="scroll-mt-24">
      <CardHeader>
        <CardTitle>{t.title}</CardTitle>
        <CardDescription>{t.how}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <Button variant="outline" onClick={download} disabled={exporting}>
          <Download className="h-4 w-4" aria-hidden />
          {exporting ? t.downloading : t.download}
        </Button>

        <div className="space-y-3 rounded-lg border border-destructive/30 p-4">
          <div>
            <h3 className="font-medium text-destructive">{t.deleteTitle}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t.deleteHow}</p>
          </div>
          {!open ? (
            <Button variant="outline" className="border-destructive/40 text-destructive hover:bg-destructive/10" onClick={() => setOpen(true)}>
              <Trash2 className="h-4 w-4" aria-hidden />
              {t.deleteOpen}
            </Button>
          ) : (
            <form onSubmit={remove} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="delete-confirm">{withPassword ? t.passwordLabel : t.emailLabel(user?.email ?? "")}</Label>
                <Input
                  id="delete-confirm"
                  type={withPassword ? "password" : "email"}
                  autoComplete={withPassword ? "current-password" : "off"}
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  autoFocus
                />
              </div>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button type="submit" variant="destructive" disabled={!secret || deleting}>
                  {deleting ? t.deleting : t.confirm}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setOpen(false);
                    setSecret("");
                    setError(null);
                  }}
                >
                  {t.cancel}
                </Button>
              </div>
            </form>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
