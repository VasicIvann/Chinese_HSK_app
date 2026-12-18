"use client";

import { ContactEmail, LegalPage, type LegalSection } from "@/components/legal/legal-page";
import { useLanguage } from "@/lib/i18n";
import { LEGAL } from "@/lib/legal";

// Non-professional publisher (free, personal project): under the LCEN (law no. 2004-575, art. 1-1),
// the public page may give only the host’s details, the publisher’s identity having been given
// to the host. To revisit when the site starts selling subscriptions (phase 6).

const HOSTS = [
  { name: "Vercel Inc.", role: { en: "website", fr: "site" }, address: "440 N Barranca Ave #4133, Covina, CA 91723, USA", url: "vercel.com" },
  { name: "Render Services, Inc.", role: { en: "API", fr: "API" }, address: "525 Brannan Street, Suite 300, San Francisco, CA 94107, USA", url: "render.com" },
];

function english(): { title: string; sections: LegalSection[] } {
  return {
    title: "Legal notice",
    sections: [
      {
        title: "Publisher",
        body: (
          <p>
            {LEGAL.siteUrl} is published on a non-professional basis by a private individual, as allowed by French
            law no. 2004-575 of 21 June 2004 (LCEN): the publisher’s identity has been given to the host. Contact:{" "}
            <ContactEmail />.
          </p>
        ),
      },
      {
        title: "Hosting",
        body: (
          <ul>
            {HOSTS.map((host) => (
              <li key={host.name}>
                <strong>{host.name}</strong> ({host.role.en}) — {host.address} — {host.url}
              </li>
            ))}
          </ul>
        ),
      },
      {
        title: "Trademarks",
        body: (
          <p>
            HSK Trainer is not affiliated with Chinese Testing International (CTI) or the Center for Language
            Education and Cooperation. “HSK” is a trademark of its owner, used here only to describe the exam the
            tool prepares for.
          </p>
        ),
      },
      {
        title: "Personal data",
        body: <p>See the privacy policy, linked at the bottom of every page.</p>,
      },
    ],
  };
}

function french(): { title: string; sections: LegalSection[] } {
  return {
    title: "Mentions légales",
    sections: [
      {
        title: "Éditeur",
        body: (
          <p>
            {LEGAL.siteUrl} est édité à titre non professionnel par une personne physique, comme le permet la loi
            n° 2004-575 du 21 juin 2004 pour la confiance dans l’économie numérique (LCEN) : les éléments
            d’identification de l’éditeur ont été communiqués à l’hébergeur. Contact : <ContactEmail />.
          </p>
        ),
      },
      {
        title: "Hébergement",
        body: (
          <ul>
            {HOSTS.map((host) => (
              <li key={host.name}>
                <strong>{host.name}</strong> ({host.role.fr}) — {host.address} — {host.url}
              </li>
            ))}
          </ul>
        ),
      },
      {
        title: "Marques",
        body: (
          <p>
            HSK Trainer n’est pas affilié à Chinese Testing International (CTI) ni au Center for Language Education and
            Cooperation. « HSK » est une marque de son propriétaire, citée ici uniquement pour désigner l’examen
            préparé.
          </p>
        ),
      },
      {
        title: "Données personnelles",
        body: <p>Voir la politique de confidentialité, accessible en bas de chaque page.</p>,
      },
    ],
  };
}

export default function LegalNoticePage() {
  const { language } = useLanguage();
  const page = language === "fr" ? french() : english();
  return <LegalPage {...page} />;
}
