# ADR-003 : Mode 100 % hors-ligne

**Statut** : Acté rétroactivement
**Date de décision originale** : octobre 2025 (formalisation : 14 mai 2026)
**Auteur** : Grégoire Bédard

---

## Contexte

Labo Codex est utilisé par un enseignant en salle de classe et au cégep, sur des postes hétérogènes : MacBook personnel, iPad Air, parfois ordinateurs prêtés. L'usage typique comprend :
- Consultation de profils étudiants pendant les cours, parfois sans accès Wi-Fi fiable.
- Saisie d'évaluations le soir à la maison.
- Démonstrations en classe avec projection.
- Partage du dossier de l'application par USB ou clé Codex.

Les données manipulées sont **sensibles** (noms, présences, performances d'étudiants identifiés), ce qui exige une attention particulière à la Loi 25 québécoise (cf. sous-audit 5.4). Tout transit serveur — même pour une simple télémétrie — élargit la surface de risque réglementaire.

Plusieurs options d'hébergement ont été envisagées : SaaS classique avec backend, application desktop Electron, PWA avec sync, ou pur client-side hors-ligne.

---

## Décision

**Labo Codex fonctionne entièrement côté client, sans serveur d'application et sans connexion réseau.** Toutes les données sont stockées localement (cf. ADR-002). Aucune requête réseau n'est émise par l'application au runtime, à l'exception des chargements initiaux des assets statiques quand l'app est hébergée sur Netlify (cf. ADR-008 pour la couche d'accès).

Conséquence directe :
- **Aucune télémétrie**, aucun analytics, aucun appel à des services tiers (Google Fonts, fonts CDN, analytics CDN).
- **CSP `script-src 'self'`** dans `index.html` — toute tentative d'exécuter un script externe est bloquée.
- **Librairies tierces vendored** dans `libs/` plutôt que chargées via CDN.

---

## Conséquences

### Positives

- **Souveraineté des données** : aucune information étudiante ne quitte le poste local sans action explicite (export). Conformité Loi 25 simplifiée (cf. sous-audit 5.4).
- **Résilience** : l'app fonctionne en cas de coupure réseau, dans une école avec Wi-Fi instable, en classe avec projection sans connexion.
- **Performance** : pas de latence réseau, pas de blocage UI sur un appel API.
- **Pas de coût d'hébergement variable** : Netlify gratuit suffit pour servir les assets statiques.
- **Portabilité maximale** : on peut ouvrir `index.html` directement en `file://` ou depuis une clé USB.

### Négatives

- **Pas de partage temps réel** entre appareils ou enseignants. Le mécanisme « Codex » (export/import ZIP, cf. ADR-011) compense partiellement.
- **Pas de backup serveur** : si l'enseignant perd son disque dur sans backup local, les données sont perdues. Mitigation : backups Codex réguliers + iCloud + USB.
- **Pas de monitoring** : aucune télémétrie ne signale les bugs en production. Le mainteneur dépend des retours testeurs (`Retours des testeurs/SUIVI-BUGS.md`).
- **Pas de mises à jour automatiques** : l'utilisateur doit télécharger la nouvelle version. Mitigation : bandeau « Scripts périmés » au démarrage si le BUILD_ID change.

### Neutres

- **Quota stockage navigateur** s'applique fortement, en particulier en Safari `file://` (cf. ADR-002).
- **Authentification** : impossible côté client (aucun secret ne peut être stocké en sécurité). Déléguée à la couche d'accès (cf. ADR-008).

---

## Alternatives considérées

### Option A : SaaS classique avec backend

Aurait permis le sync multi-appareil, le partage entre enseignants, le backup centralisé. **Écartée** parce que (a) coût d'hébergement et de maintenance d'un backend incompatible avec un mainteneur unique non-pro, (b) responsabilité Loi 25 et données nominatives transite par un service tiers, ce qui sort du périmètre de confort.

### Option B : Application desktop Electron

Aurait offert une expérience desktop native. **Écartée** parce que (a) Electron impose une chaîne de build par plateforme (Mac, Windows, Linux) et des signatures de code coûteuses, (b) pas d'usage iPad possible — or l'iPad est un cas d'usage primaire.

### Option C : Progressive Web App (PWA) avec sync optionnel

Aurait été un compromis. **Écartée** au démarrage pour rester simple, mais la possibilité de réactiver le `manifest.webmanifest` reste ouverte (`docs/operations/` pour la procédure éventuelle).

---

## Références

- `CLAUDE.md` §"Contraintes techniques" — déclaration officielle.
- `index.html` (en-tête CSP) — `script-src 'self'`.
- Audit annuel 2026, sous-audit 5.4 Loi 25 — analyse de conformité.
- ADR-008 Cloudflare Access — couche d'accès complémentaire.

---

## Notes de révision

À réviser si :
- Un partage temps réel entre enseignants devient un besoin opérationnel critique (peu probable dans le périmètre actuel).
- Un backend minimaliste devient nécessaire pour la télémétrie de bugs (poussé par les testeurs).

### Révision du 23 décembre 2026 (1.292) : un service worker garde l'application

La décision d'origine tient : aucune donnée ne quitte le poste, aucun serveur d'application. Ce qui change est la façon dont le code de l'application arrive à l'écran.

**Constat (20 déc. 2026).** « 100 % hors ligne » n'était vrai que tant que l'onglet restait en mémoire. `index.html` est servi `max-age=0, must-revalidate` : tout rechargement (onglet évincé par iPadOS, Économiseur de mémoire de Chrome) demandait le réseau. Sans réseau, l'application ne rouvrait pas, alors que les données étaient intactes sur l'appareil. Besoin réel : continuer à travailler pendant une panne de réseau ou une cyberattaque dans l'établissement (`plans de travail/CADRAGE-2026-12-19-luciole-en-cas-de-cyberattaque.md`, forme A).

**Révision.** Un service worker (`sw.js`, écrit à la publication par `scripts/construire-publication.mjs`) garde tous les fichiers de l'application dans le navigateur, une réserve par version, tout ou rien, et les sert avant le réseau. Après une ouverture en ligne complète, le même navigateur rouvre l'application sans réseau. L'option C (PWA) reste écartée pour le reste : ni manifeste, ni application installée, ni synchronisation.

**Ce que la révision change aux conséquences d'origine.**
- « Pas de mises à jour automatiques » : la version neuve se télécharge en arrière-plan et attend. Un bandeau propose de recharger ; rien ne se recharge d'office.
- « Authentification déléguée à la couche d'accès » (ADR-008) : l'application rouvre désormais sans repasser par Cloudflare Access. Une session expirée n'empêche plus de travailler ; elle empêche de recevoir les mises à jour, et un bandeau le dit.
- Nouveau risque : un service worker défectueux reste chez les gens. Un arrêt d'urgence est prêt et essayé (`DEPLOY.md` § 5.5).
- « Effacer Luciole de cet appareil » supprime aussi la réserve et le service worker.

**Ce qui ne change pas.** Le service worker ne garde que le code : il ne lit ni n'écrit aucune donnée (IndexedDB, localStorage). Aucune requête neuve vers un tiers. Il ne s'installe qu'à l'adresse de l'application, jamais en `file://` ni sur un aperçu.

Consigne et rapport : `plans de travail/CONSIGNE-2026-12-23-rouvrir-sans-reseau.md`, `plans de travail/RAPPORT-2026-12-23-rouvrir-sans-reseau.md`.

---

**Source du format** : Michael Nygard, *Documenting Architecture Decisions* (2011).
