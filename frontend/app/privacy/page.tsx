"use client";

import Link from "next/link";

import { ContactEmail, LegalPage, type LegalSection } from "@/components/legal/legal-page";
import { useLanguage } from "@/lib/i18n";
import { LEGAL } from "@/lib/legal";

function english(): { title: string; intro: React.ReactNode; sections: LegalSection[] } {
  return {
    title: "Privacy policy",
    intro: (
      <p>
        This page explains what HSK Trainer (the site and the mobile app) stores about you, why, who else handles it, and how to get a copy or have it
        deleted. In short: only what the service needs to work, no advertising, no tracking, and nothing is sold.
      </p>
    ),
    sections: [
      {
        title: "Who is responsible",
        body: (
          <p>
            HSK Trainer is published as a personal, non-commercial project by {LEGAL.controller}, who is the data
            controller. For any question or request about your data, write to <ContactEmail />.
          </p>
        ),
      },
      {
        title: "What is stored",
        body: (
          <ul>
            <li>
              <strong>Your account:</strong> e-mail address, password (stored only as a salted hash, never in clear),
              interface language, creation date. With “Sign in with Google”: your e-mail address and Google account
              identifier, and no password.
            </li>
            <li>
              <strong>Your learning activity:</strong> settings (HSK version and level), reviews and their results,
              exercise results, saved words, the texts you write in free writing and their corrections, the
              characters you draw, the example sentences and exercises generated for you, the problems you report, and
              your coins, chests and cards, and the gifts of coins with their messages (read only by the person who receives
              them, and by us when they are reported), and who invited you with a referral code.
            </li>
            <li>
              <strong>Your voice:</strong> nothing. In the Speaking section, the recording is analysed on your device and
              forgotten when you move on; it is neither sent nor saved. Only the average pitch of your voice is kept in
              your browser, to grade you better. If you turn on “Also check the word”, your browser’s own speech
              recognition sends the recording to its maker (Google for Chrome, Apple for Safari), under their terms.
            </li>
            <li>
              <strong>The daily reminder, if you turn it on:</strong> its time, your time zone, and the address your
              browser or phone gives us to deliver notifications. Turning it off or signing out on that device erases
              them.
            </li>
            <li>
              <strong>Technical data:</strong> your IP address is used, in memory only, to limit the number of
              requests and block abuse; it is not stored in the database. The hosting providers keep short-lived
              access logs. If an error happens, a technical report (page, browser, error message) may be sent to our
              error-tracking service.
            </li>
            <li>
              <strong>Visit counts:</strong> how many times each page was opened, which site visits come from
              (LinkedIn, Google…), phone or computer, and language. These are totals per day: no identifier, no IP
              address and nothing that links a count to you or to your account.
            </li>
            <li>
              <strong>Your feedback:</strong> the message you send with “Give feedback”, the page it was sent from,
              your account if you are signed in, and your e-mail address if you type it to get an answer.
            </li>
          </ul>
        ),
      },
      {
        title: "Why, and on what legal basis",
        body: (
          <ul>
            <li>
              To provide the service you sign up for: your account, your progress, corrections of your texts
              (performance of the contract, GDPR art. 6(1)(b)).
            </li>
            <li>
              To keep the service secure and working: request limits, anti-bot check, error reports, backups
              (legitimate interest, art. 6(1)(f)).
            </li>
            <li>
              To read your feedback, answer it and improve the site (legitimate interest, art. 6(1)(f)).
            </li>
            <li>
              To send you the e-mails the service needs: confirming your address, resetting your password. No
              newsletter and no marketing e-mail without your explicit consent.
            </li>
          </ul>
        ),
      },
      {
        title: "Who else handles your data",
        body: (
          <>
            <p>Only the providers the service runs on, each for its own task:</p>
            <ul>
              <li>Vercel Inc. (United States): hosts the website.</li>
              <li>Render Services, Inc. (United States): runs the API, on servers in Frankfurt, Germany.</li>
              <li>Neon (Databricks, United States): hosts the database, {LEGAL.databaseRegion.en}.</li>
              <li>
                Anthropic PBC (United States): the AI model Claude, which corrects your texts and generates examples
                and exercises. It receives the text concerned, never your e-mail address. Under its commercial terms,
                Anthropic does not use this data to train its models.
              </li>
              <li>Resend (United States): sends the service e-mails.</li>
              <li>Cloudflare, Inc. (United States): network in front of the API, and the anti-bot check on sign-up and sign-in.</li>
              <li>Google LLC (United States): only if you choose “Sign in with Google”.</li>
              <li>
                The maker of your browser (Google, Apple, Mozilla or Microsoft): delivers the daily reminder, only if you
                turn it on. The message is encrypted: they cannot read it.
              </li>
              <li>Functional Software, Inc. “Sentry” (United States, data stored in Germany): error reports, without your e-mail or IP address.</li>
            </ul>
            <p>
              Some of these providers are in the United States. Transfers rely on the EU–U.S. Data Privacy Framework
              or on the European Commission’s standard contractual clauses.
            </p>
          </>
        ),
      },
      {
        title: "How long it is kept",
        body: (
          <p>
            Your data is kept as long as your account exists. When you delete your account, everything is erased
            from the database immediately; it disappears from the backups when they expire, within 30 days.
            Request-limit counters are kept in memory for one hour at most. Feedback sent without an account is
            kept for one year at most; you can ask for it to be deleted earlier.
          </p>
        ),
      },
      {
        title: "Your rights",
        body: (
          <>
            <p>
              You can access, correct, export and delete your data, object to its processing or ask to restrict it.
              Two of these are one click away on your <Link href="/settings">Settings</Link> page: “Download my data”
              (a complete copy, in JSON) and “Delete my account”. For anything else, write to <ContactEmail />; you
              will get an answer within one month.
            </p>
            <p>
              If you think your rights are not respected, you can lodge a complaint with the CNIL (cnil.fr), the
              French data protection authority, or the authority of your country.
            </p>
          </>
        ),
      },
      {
        title: "Cookies and browser storage",
        body: (
          <p>
            HSK Trainer sets no advertising or analytics cookies; visits are counted without storing anything on
            your device. Your browser’s local storage keeps what the site
            needs to work: your session, your language, theme and level choices, and a few drafts. The anti-bot
            check may use Cloudflare’s own technical storage. As this is strictly necessary, no consent banner is
            needed.
          </p>
        ),
      },
      {
        title: "Age",
        body: <p>You must be at least 15 years old to create an account, or have the agreement of a parent.</p>,
      },
      {
        title: "Changes",
        body: (
          <p>
            If this policy changes in a way that matters, the date at the top of this page is updated and, for
            important changes, account holders are told by e-mail.
          </p>
        ),
      },
    ],
  };
}

function french(): { title: string; intro: React.ReactNode; sections: LegalSection[] } {
  return {
    title: "Politique de confidentialité",
    intro: (
      <p>
        Cette page explique ce que HSK Trainer (le site et l’application mobile) enregistre à ton sujet, pourquoi, qui d’autre y a accès, et comment en
        obtenir une copie ou le faire supprimer. En bref : seulement ce dont le service a besoin pour fonctionner, pas
        de publicité, pas de pistage, et rien n’est vendu.
      </p>
    ),
    sections: [
      {
        title: "Qui est responsable",
        body: (
          <p>
            HSK Trainer est publié à titre personnel et non commercial par {LEGAL.controller}, responsable du
            traitement des données. Pour toute question ou demande sur tes données, écris à <ContactEmail />.
          </p>
        ),
      },
      {
        title: "Ce qui est enregistré",
        body: (
          <ul>
            <li>
              <strong>Ton compte :</strong> adresse e-mail, mot de passe (conservé uniquement sous forme d’empreinte
              salée, jamais en clair), langue de l’interface, date de création. Avec « Se connecter avec Google » : ton
              adresse e-mail et l’identifiant de ton compte Google, sans mot de passe.
            </li>
            <li>
              <strong>Ton apprentissage :</strong> réglages (version et niveau HSK), révisions et leurs résultats,
              résultats d’exercices, mots sauvegardés, textes écrits en expression libre et leurs corrections,
              caractères dessinés, phrases d’exemple et exercices générés pour toi, les erreurs que tu signales, et tes
              pièces, coffres et cartes, et les cadeaux de pièces avec leurs messages (lus seulement par la personne qui les
              reçoit, et par nous s’ils sont signalés), et qui t’a parrainé.
            </li>
            <li>
              <strong>Ta voix :</strong> rien. Dans la partie Parler, l’enregistrement est analysé sur ton appareil et
              oublié dès que tu passes à la suite ; il n’est ni envoyé, ni enregistré. Seule la hauteur moyenne de ta
              voix est gardée dans ton navigateur, pour mieux te noter. Si tu actives « Vérifier aussi le mot », la
              reconnaissance vocale de ton navigateur envoie l’enregistrement à son éditeur (Google pour Chrome, Apple
              pour Safari), selon ses propres conditions.
            </li>
            <li>
              <strong>Le rappel quotidien, si tu l’actives :</strong> son heure, ton fuseau horaire, et l’adresse que ton
              navigateur ou ton téléphone nous donne pour livrer les notifications. Désactiver le rappel ou te
              déconnecter sur cet appareil les efface.
            </li>
            <li>
              <strong>Données techniques :</strong> ton adresse IP sert, en mémoire uniquement, à limiter le nombre de
              requêtes et à bloquer les abus ; elle n’est pas enregistrée dans la base de données. Les hébergeurs
              conservent des journaux d’accès de courte durée. En cas d’erreur, un rapport technique (page,
              navigateur, message d’erreur) peut être envoyé à notre service de suivi des erreurs.
            </li>
            <li>
              <strong>Le nombre de visites :</strong> combien de fois chaque page est ouverte, de quel site viennent les
              visites (LinkedIn, Google…), téléphone ou ordinateur, et la langue. Ce sont des totaux par jour : ni
              identifiant, ni adresse IP, et rien qui relie un chiffre à toi ou à ton compte.
            </li>
            <li>
              <strong>Tes avis :</strong> le message envoyé avec « Donner mon avis », la page d’où il part, ton compte si
              tu es connecté, et ton adresse e-mail si tu l’écris pour recevoir une réponse.
            </li>
          </ul>
        ),
      },
      {
        title: "Pourquoi, et sur quelle base légale",
        body: (
          <ul>
            <li>
              Pour fournir le service auquel tu t’inscris : ton compte, ta progression, la correction de tes textes
              (exécution du contrat, art. 6.1.b du RGPD).
            </li>
            <li>
              Pour que le service reste sûr et fonctionne : limites de requêtes, vérification anti-robot, rapports
              d’erreurs, sauvegardes (intérêt légitime, art. 6.1.f).
            </li>
            <li>
              Pour lire tes avis, y répondre et améliorer le site (intérêt légitime, art. 6.1.f).
            </li>
            <li>
              Pour t’envoyer les e-mails nécessaires au service : confirmer ton adresse, réinitialiser ton mot de
              passe. Pas de newsletter ni d’e-mail commercial sans ton accord explicite.
            </li>
          </ul>
        ),
      },
      {
        title: "Qui d’autre traite tes données",
        body: (
          <>
            <p>Uniquement les prestataires sur lesquels le service fonctionne, chacun pour sa tâche :</p>
            <ul>
              <li>Vercel Inc. (États-Unis) : héberge le site.</li>
              <li>Render Services, Inc. (États-Unis) : fait tourner l’API, sur des serveurs à Francfort (Allemagne).</li>
              <li>Neon (Databricks, États-Unis) : héberge la base de données, {LEGAL.databaseRegion.fr}.</li>
              <li>
                Anthropic PBC (États-Unis) : le modèle d’IA Claude, qui corrige tes textes et génère exemples et
                exercices. Il reçoit le texte concerné, jamais ton adresse e-mail. Selon ses conditions commerciales,
                Anthropic n’utilise pas ces données pour entraîner ses modèles.
              </li>
              <li>Resend (États-Unis) : envoie les e-mails du service.</li>
              <li>Cloudflare, Inc. (États-Unis) : réseau devant l’API, et vérification anti-robot à l’inscription et à la connexion.</li>
              <li>Google LLC (États-Unis) : seulement si tu choisis « Se connecter avec Google ».</li>
              <li>
                L’éditeur de ton navigateur (Google, Apple, Mozilla ou Microsoft) : livre le rappel quotidien, seulement
                si tu l’actives. Le message est chiffré : il ne peut pas le lire.
              </li>
              <li>Functional Software, Inc. « Sentry » (États-Unis, données stockées en Allemagne) : rapports d’erreurs, sans ton e-mail ni ton adresse IP.</li>
            </ul>
            <p>
              Certains de ces prestataires sont aux États-Unis. Les transferts reposent sur le cadre de protection des
              données UE–États-Unis (Data Privacy Framework) ou sur les clauses contractuelles types de la Commission
              européenne.
            </p>
          </>
        ),
      },
      {
        title: "Durée de conservation",
        body: (
          <p>
            Tes données sont conservées tant que ton compte existe. Quand tu supprimes ton compte, tout est effacé de
            la base de données immédiatement ; les données disparaissent des sauvegardes à leur expiration, sous 30
            jours. Les compteurs de limites de requêtes restent en mémoire une heure au plus. Les avis envoyés
            sans compte sont gardés un an au plus ; tu peux demander leur suppression avant.
          </p>
        ),
      },
      {
        title: "Tes droits",
        body: (
          <>
            <p>
              Tu peux accéder à tes données, les rectifier, les exporter, les supprimer, t’opposer à leur traitement ou
              en demander la limitation. Deux de ces droits sont à un clic sur ta page <Link href="/settings">Réglages</Link>{" "}
              : « Télécharger mes données » (une copie complète, en JSON) et « Supprimer mon compte ». Pour le reste,
              écris à <ContactEmail /> ; tu recevras une réponse sous un mois.
            </p>
            <p>
              Si tu estimes que tes droits ne sont pas respectés, tu peux adresser une réclamation à la CNIL (cnil.fr)
              ou à l’autorité de protection des données de ton pays.
            </p>
          </>
        ),
      },
      {
        title: "Cookies et stockage du navigateur",
        body: (
          <p>
            HSK Trainer ne dépose aucun cookie publicitaire ni de mesure d’audience ; les visites sont comptées sans rien
            enregistrer sur ton appareil. Le stockage local de ton
            navigateur garde ce dont le site a besoin pour fonctionner : ta session, ta langue, ton thème, tes choix de
            niveau et quelques brouillons. La vérification anti-robot peut utiliser un stockage technique propre à
            Cloudflare. Comme tout cela est strictement nécessaire, aucun bandeau de consentement n’est requis.
          </p>
        ),
      },
      {
        title: "Âge",
        body: <p>Il faut avoir au moins 15 ans pour créer un compte, ou l’accord d’un parent.</p>,
      },
      {
        title: "Modifications",
        body: (
          <p>
            Si cette politique change de façon importante, la date en haut de cette page est mise à jour et, pour les
            changements importants, les titulaires d’un compte sont prévenus par e-mail.
          </p>
        ),
      },
    ],
  };
}

export default function PrivacyPage() {
  const { language } = useLanguage();
  const page = language === "fr" ? french() : english();
  return <LegalPage {...page} />;
}
