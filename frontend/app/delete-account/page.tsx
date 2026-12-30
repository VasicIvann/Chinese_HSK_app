"use client";

import Link from "next/link";

import { ContactEmail, LegalPage, type LegalSection } from "@/components/legal/legal-page";
import { useLanguage } from "@/lib/i18n";

/** Address asked by Google Play and the App Store: how to delete an account, with or without the app. */

const EN: { title: string; intro: React.ReactNode; sections: LegalSection[] } = {
  title: "Delete your account",
  intro: <p>You can delete your HSK Trainer account at any time, from the app or from this site. It takes effect at once.</p>,
  sections: [
    {
      title: "By yourself",
      body: (
        <ol>
          <li>
            Open <Link href="/settings#data">Settings</Link> and sign in if needed.
          </li>
          <li>At the bottom of the page, under “Your data”, choose “Delete my account”.</li>
          <li>Confirm. If you want to keep a copy, download your data first, just above.</li>
        </ol>
      ),
    },
    {
      title: "By e-mail",
      body: (
        <p>
          If you cannot sign in any more, write to <ContactEmail /> from the address of the account. It is deleted within a
          few days, one month at most.
        </p>
      ),
    },
    {
      title: "What is deleted",
      body: (
        <p>
          Everything: your account, progress, texts, saved words, cards, profile picture and place on the leaderboard. The
          backups keep a copy for 30 days, then nothing is left. More in the <Link href="/privacy">privacy policy</Link>.
        </p>
      ),
    },
  ],
};

const FR: typeof EN = {
  title: "Supprimer ton compte",
  intro: (
    <p>Tu peux supprimer ton compte HSK Trainer à tout moment, depuis l’application ou depuis ce site. C’est immédiat.</p>
  ),
  sections: [
    {
      title: "Toi-même",
      body: (
        <ol>
          <li>
            Ouvre les <Link href="/settings#data">Réglages</Link> et connecte-toi si besoin.
          </li>
          <li>En bas de la page, dans « Tes données », choisis « Supprimer mon compte ».</li>
          <li>Confirme. Si tu veux garder une copie, télécharge d’abord tes données, juste au-dessus.</li>
        </ol>
      ),
    },
    {
      title: "Par e-mail",
      body: (
        <p>
          Si tu n’arrives plus à te connecter, écris à <ContactEmail /> depuis l’adresse du compte. Il est supprimé en
          quelques jours, un mois au plus.
        </p>
      ),
    },
    {
      title: "Ce qui est supprimé",
      body: (
        <p>
          Tout : ton compte, ta progression, tes textes, tes mots sauvegardés, tes cartes, ta photo de profil et ta place au
          classement. Les sauvegardes gardent une copie 30 jours, puis il ne reste rien. Plus de détails dans la{" "}
          <Link href="/privacy">politique de confidentialité</Link>.
        </p>
      ),
    },
  ],
};

export default function DeleteAccountPage() {
  const { language } = useLanguage();
  return <LegalPage {...(language === "fr" ? FR : EN)} />;
}
