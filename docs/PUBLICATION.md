# Publier l'application sur Google Play

Tout le code est prêt. Il reste ce que seul le propriétaire du compte peut faire : payer, prouver son identité, garder la clé.
Compte environ deux heures de ton temps, puis deux à trois semaines d'attente (surtout les 14 jours de test imposés par Google).

## 1. Essayer l'application tout de suite (5 min)

1. Sur GitHub : onglet **Actions** → **Android app** → la dernière exécution verte → **Artifacts** → `hsk-trainer-test`.
2. Décompresse le fichier et envoie `app-debug.apk` sur un téléphone Android (câble, Drive, WeChat…).
3. Ouvre-le et accepte l'installation depuis une source inconnue.

La barre d'adresse est visible sur cette version : c'est normal, elle disparaît avec la vraie clé (étape 3).

## 2. Créer le compte développeur (20 min, 25 $ une seule fois)

1. https://play.google.com/console/signup → compte **personnel**.
2. Paie les 25 $, puis fais vérifier ton identité (pièce d'identité) et ton téléphone. Google répond en quelques jours.
3. Nom de développeur affiché : le tien ou « HSK Trainer ».

## 3. Créer la clé de signature (5 min)

Sur ton ordinateur, dans le dossier du projet :

```
pip install cryptography
python android/tools/make_key.py
```

1. Le script crée le dossier `hsk-android-key` avec deux fichiers.
2. Ouvre https://github.com/VasicIvann/Chinese_HSK_app/settings/secrets/actions → **New repository secret**, deux fois :
   - `ANDROID_KEYSTORE_BASE64` : le contenu du premier fichier ;
   - `ANDROID_KEYSTORE_PASSWORD` : le contenu du second.
3. Range le dossier en lieu sûr, hors du projet. **Ne l'envoie à personne, pas même à Claude.**
4. Copie l'**empreinte** affichée à la fin : elle est publique, c'est elle qu'il faut donner à Claude.

Puis, sur GitHub : **Actions** → **Android app** → **Run workflow**. Le fichier `hsk-trainer-release` (un `.aab`) apparaît dans les Artifacts.

## 4. Créer l'application dans la Play Console (45 min)

**Créer une application** : nom `HSK Trainer: Learn Chinese`, langue par défaut anglais (États-Unis), application, gratuite.

Textes et images : `android/store/en` et `android/store/fr` (ajoute la traduction française), icône `android/store/icon-512.png`.

Réponses aux formulaires (**Contenu de l'application**) :

| Question | Réponse |
| --- | --- |
| Règles de confidentialité | `https://hsktrainer.com/privacy` |
| Accès à l'application | Restreint : donne l'adresse et le mot de passe d'un compte de test (crée-le sur le site, avec l'e-mail confirmé) |
| Annonces | Non |
| Classification du contenu | Catégorie « Référence, actualités ou éducation » ; non à toutes les questions (violence, jeux d'argent, achats…). Les utilisateurs n'échangent pas de messages entre eux ; un pseudo et une photo sont visibles au classement |
| Public cible | 16-17 ans et 18 ans et plus (les conditions du site demandent 15 ans) |
| Application d'actualités, santé, finance, administration | Non |
| Contenu créé par IA | Oui, l'IA corrige des textes et crée des exemples ; les utilisateurs peuvent signaler un contenu avec « Signaler une erreur » ou « Donner mon avis » |
| Suppression du compte | `https://hsktrainer.com/delete-account` |
| Identifiant publicitaire | Non utilisé |

**Sécurité des données** :

- Collecte des données : oui. Chiffrées en transit : oui. Suppression possible : oui.
- *Informations personnelles* : adresse e-mail, nom (pseudo), identifiants utilisateur. But : fonctionnement de l'application, gestion du compte.
- *Photos* : photo de profil, facultative. But : fonctionnement.
- *Activité dans l'application* : actions, contenus créés par l'utilisateur (textes, exercices). But : fonctionnement.
- *Infos et performances* : journaux de plantage, diagnostics. But : analyse des erreurs.
- *Identifiants de l'appareil* : l'adresse de notification, si le rappel est activé. But : fonctionnement.
- *Audio* : non collecté (analysé sur le téléphone).
- Partage avec des tiers : non (ce sont des prestataires qui travaillent pour le site).

## 5. Le test obligatoire : 12 personnes pendant 14 jours

Google l'impose aux comptes personnels créés depuis novembre 2023.

1. **Tests → Test fermé** → nouvelle version → envoie le fichier `.aab`.
2. Crée une liste avec les adresses Gmail d'au moins 12 personnes (vise 15 à 20 : si quelqu'un part, le compteur s'arrête).
3. Envoie-leur le lien d'inscription. Elles l'acceptent, installent l'application, et la gardent 14 jours.
4. Demande-leur un ou deux retours : Google pose des questions dessus à la fin.

**À faire dès que l'application est envoyée** : Play Console → **Tester et publier → Intégrité de l'application → Signature** → copie
l'empreinte SHA-256 du **certificat de la clé de signature d'application** et donne-la à Claude avec celle de l'étape 3. Sans elle, la
barre d'adresse reste visible.

## 6. Publier

Après les 14 jours : **Tableau de bord → Demander l'accès à la production**, réponds aux questions, attends (jusqu'à une semaine),
puis crée la version de production avec le même fichier. Donne alors le lien de la fiche à Claude : le site proposera
l'application aux visiteurs Android.

## Bon à savoir

- **Mettre à jour le site met à jour l'application.** Une nouvelle version sur le Play Store n'est utile que pour changer l'icône, le
  widget, ou une fois par an quand Google augmente la version d'Android exigée.
- **En Chine continentale**, Google Play et les notifications de Google sont bloqués. Le site reste installable depuis le navigateur
  (Réglages → Installer l'application), et le rappel peut s'ajouter à l'agenda du téléphone.
