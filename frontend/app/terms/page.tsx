"use client";

import Link from "next/link";

import { ContactEmail, LegalPage, type LegalSection } from "@/components/legal/legal-page";
import { useLanguage } from "@/lib/i18n";
import { LEGAL } from "@/lib/legal";

function english(): { title: string; intro: React.ReactNode; sections: LegalSection[] } {
  return {
    title: "Terms of use",
    intro: (
      <p>
        These terms apply to everyone who uses HSK Trainer ({LEGAL.siteUrl}). By creating an account, you accept them.
        How your data is handled is explained in the <Link href="/privacy">privacy policy</Link>.
      </p>
    ),
    sections: [
      {
        title: "The service",
        body: (
          <p>
            HSK Trainer is a free tool to prepare the HSK exams: vocabulary reviews, practice in the exam formats,
            grammar, and corrections of your writing by an AI model. It is an independent project, not affiliated
            with Chinese Testing International or any official HSK body. Using it does not guarantee any exam result.
          </p>
        ),
      },
      {
        title: "Your account",
        body: (
          <ul>
            <li>You must be at least 15 years old, or have the agreement of a parent.</li>
            <li>
              Give a valid e-mail address and keep your password to yourself. You are responsible for what is done
              with your account.
            </li>
            <li>One account per person. Accounts created by scripts or in bulk may be deleted.</li>
            <li>
              You can delete your account at any time from your <Link href="/settings">Settings</Link> page.
            </li>
          </ul>
        ),
      },
      {
        title: "Fair use",
        body: (
          <>
            <p>When using HSK Trainer, you agree not to:</p>
            <ul>
              <li>get around the daily limits, the request limits or the anti-bot check;</li>
              <li>use the service to generate content for other purposes than learning Chinese;</li>
              <li>submit illegal, hateful or harmful content, or other people’s personal data;</li>
              <li>copy the exercise bank or the site’s content in bulk, or attack the service.</li>
            </ul>
            <p>Accounts that break these rules may be suspended or deleted.</p>
          </>
        ),
      },
      {
        title: "AI-generated content",
        body: (
          <p>
            Corrections, explanations, example sentences and some exercises are produced by an AI model (Claude, by
            Anthropic). They are usually right but can contain mistakes: check them against your textbook or a
            teacher when in doubt. The texts you submit are sent to this model to be corrected.
          </p>
        ),
      },
      {
        title: "Content",
        body: (
          <p>
            The exercises, explanations and design of HSK Trainer belong to their author; you may use them for your
            own learning. The official HSK word lists and grammar syllabus belong to their respective owners. The
            texts you write remain yours.
          </p>
        ),
      },
      {
        title: "Availability and liability",
        body: (
          <p>
            HSK Trainer is provided free of charge and as it is. It may be interrupted, changed or stopped at any
            time, for example for maintenance. Its author cannot be held liable for interruptions, loss of data or
            the consequences of mistakes in the content, within the limits allowed by law.
          </p>
        ),
      },
      {
        title: "Changes to these terms",
        body: (
          <p>
            These terms may change as the service evolves. The date at the top shows the current version; for
            important changes, account holders are told by e-mail. Using the service after a change means you accept
            the new version.
          </p>
        ),
      },
      {
        title: "Law and contact",
        body: (
          <p>
            These terms are governed by French law. If you live in the EU, you keep the protection of the mandatory
            rules of your country. For any question or dispute, first write to <ContactEmail />; we will look for an
            amicable solution.
          </p>
        ),
      },
    ],
  };
}

function french(): { title: string; intro: React.ReactNode; sections: LegalSection[] } {
  return {
    title: "Conditions d’utilisation",
    intro: (
      <p>
        Ces conditions s’appliquent à toute personne qui utilise HSK Trainer ({LEGAL.siteUrl}). En créant un compte, tu
        les acceptes. Le traitement de tes données est expliqué dans la{" "}
        <Link href="/privacy">politique de confidentialité</Link>.
      </p>
    ),
    sections: [
      {
        title: "Le service",
        body: (
          <p>
            HSK Trainer est un outil gratuit de préparation aux examens HSK : révision du vocabulaire, exercices au
            format de l’examen, grammaire et correction de tes textes par un modèle d’IA. C’est un projet indépendant,
            sans lien avec Chinese Testing International ni aucun organisme officiel du HSK. Son utilisation ne
            garantit aucun résultat à l’examen.
          </p>
        ),
      },
      {
        title: "Ton compte",
        body: (
          <ul>
            <li>Il faut avoir au moins 15 ans, ou l’accord d’un parent.</li>
            <li>
              Indique une adresse e-mail valide et garde ton mot de passe pour toi. Tu es responsable de ce qui est
              fait avec ton compte.
            </li>
            <li>Un compte par personne. Les comptes créés par des scripts ou en masse peuvent être supprimés.</li>
            <li>
              Tu peux supprimer ton compte à tout moment depuis ta page <Link href="/settings">Réglages</Link>.
            </li>
          </ul>
        ),
      },
      {
        title: "Utilisation loyale",
        body: (
          <>
            <p>En utilisant HSK Trainer, tu t’engages à ne pas :</p>
            <ul>
              <li>contourner les limites quotidiennes, les limites de requêtes ou la vérification anti-robot ;</li>
              <li>utiliser le service pour générer du contenu à d’autres fins que l’apprentissage du chinois ;</li>
              <li>envoyer de contenu illégal, haineux ou nuisible, ni les données personnelles d’autres personnes ;</li>
              <li>copier en masse la banque d’exercices ou le contenu du site, ni attaquer le service.</li>
            </ul>
            <p>Les comptes qui enfreignent ces règles peuvent être suspendus ou supprimés.</p>
          </>
        ),
      },
      {
        title: "Contenu généré par l’IA",
        body: (
          <p>
            Les corrections, explications, phrases d’exemple et certains exercices sont produits par un modèle d’IA
            (Claude, d’Anthropic). Ils sont généralement justes mais peuvent contenir des erreurs : vérifie avec ton
            manuel ou un professeur en cas de doute. Les textes que tu soumets sont envoyés à ce modèle pour être
            corrigés.
          </p>
        ),
      },
      {
        title: "Contenus",
        body: (
          <p>
            Les exercices, explications et le design de HSK Trainer appartiennent à leur auteur ; tu peux les utiliser
            pour ton propre apprentissage. Les listes de vocabulaire et le programme de grammaire officiels du HSK
            appartiennent à leurs propriétaires respectifs. Les textes que tu écris restent les tiens.
          </p>
        ),
      },
      {
        title: "Disponibilité et responsabilité",
        body: (
          <p>
            HSK Trainer est fourni gratuitement et en l’état. Il peut être interrompu, modifié ou arrêté à tout
            moment, par exemple pour maintenance. Son auteur ne peut être tenu responsable des interruptions, pertes
            de données ou conséquences d’erreurs dans le contenu, dans les limites permises par la loi.
          </p>
        ),
      },
      {
        title: "Modification des conditions",
        body: (
          <p>
            Ces conditions peuvent évoluer avec le service. La date en haut indique la version en vigueur ; pour les
            changements importants, les titulaires d’un compte sont prévenus par e-mail. Continuer à utiliser le
            service après un changement vaut acceptation de la nouvelle version.
          </p>
        ),
      },
      {
        title: "Droit applicable et contact",
        body: (
          <p>
            Ces conditions sont soumises au droit français. Si tu vis dans l’UE, tu gardes la protection des règles
            impératives de ton pays. Pour toute question ou litige, écris d’abord à <ContactEmail /> : nous
            chercherons une solution amiable.
          </p>
        ),
      },
    ],
  };
}

export default function TermsPage() {
  const { language } = useLanguage();
  const page = language === "fr" ? french() : english();
  return <LegalPage {...page} />;
}
