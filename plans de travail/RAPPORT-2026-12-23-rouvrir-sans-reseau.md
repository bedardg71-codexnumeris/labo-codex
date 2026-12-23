# Rapport : rouvrir Luciole sans réseau (1.292)

23 déc. 2026, codé par Fable dans le nuage. Consigne : `plans de travail/CONSIGNE-2026-12-23-rouvrir-sans-reseau.md`.
Trois PR en BROUILLON, ni fusionnées ni mises en ligne, sans release ni ligne aux Nouvelles.

| Lot | PR | Branche | Base |
|---|---|---|---|
| A, le service worker | n° 232 | `lot/reserve-sans-reseau-a` | `assemblage/1.287.0-2026-12-23` (31f59b7), sans rien y pousser |
| B, rester à jour | n° 239 | `lot/reserve-sans-reseau-b` | lot A |
| C, textes et documents | voir la PR | `lot/reserve-sans-reseau-c` | lot B |

A et B se publient ENSEMBLE. La base du lot A est à repointer vers `main` quand les versions précédentes sont en ligne.

## Ce qui est établi, ce qui ne l'est pas

**Établi (joué dans le nuage).** Vitest complet vert. Sous Chromium, sur `http://localhost`, avec la vraie publication et un serveur ARRÊTÉ plutôt qu'un réseau simulé : 17 essais verts (9 pour le lot A, 8 pour le lot B).

**Pas établi.**
- **Safari, sur Mac et sur iPad : rien n'a été joué.** WebKit ne s'installe pas dans le nuage. Les deux bancs sont écrits pour tourner au verdict du Mac. Si le WebKit de Playwright refuse les service workers, le dire et juger à la main.
- **Le vrai Cloudflare Access et le vrai Netlify** : imités par le serveur du banc. Le point le plus incertain est la session expirée (voir S4).
- **La durée d'installation réelle.** Mesuré : 629 fichiers rangés en 1,3 s environ, sous Chromium, sur localhost. Ce chiffre ne dit rien d'un vrai réseau ni d'un iPad. Le service worker enregistre sa durée ; elle se lit sur la version en ligne par `await reserveHorsLigne.etat()` (champ `dureeMs`).

## Lot A

- `sw.js` est écrit par `scripts/construire-publication.mjs` à partir de `scripts/sw-gabarit.js` : build, empreinte du contenu, liste tirée de `lister()`. Il n'existe pas au dépôt. Une sentinelle (`tests/unit/sentinelle-reserve-hors-ligne.test.js`) compare la liste à la publication.
- Une réserve par version, tout ou rien. `version.json` est relu avant et après l'installation.
- Adresses rangées telles qu'`index.html` les écrit (309 à jeton, reprises du cache HTTP) ; les autres sous leur chemin nu, revalidées. Les chargements tardifs se retrouvent sans tenir compte du jeton.
- Cache d'abord pour la liste seulement. Au réseau, toujours : `version.json`, `sw.js`, `effacer.html`, `departs.html`, `departs/`, `reconnexion.html`, `404.html`, `/lc/e`, toute requête autre que GET, toute autre origine, toute adresse inconnue.
- Refusé à l'installation : réponse redirigée, autre origine, autre que 200, type inattendu.
- Installation après le démarrage, au repos. Seulement à `app.luciole.education` (et `localhost` pour les bancs).
- `netlify.toml` : `/sw.js` en `no-cache`. Inscription avec `updateViaCache: 'none'`.
- « Effacer Luciole de cet appareil » : prouvé avec un vrai service worker (essai 7). Aucune réserve, aucune inscription ne revient pendant les 3 secondes observées.

### Arrêt d'urgence : mode d'emploi

Essayé (essai 6 du lot A, Chromium). Détail dans `DEPLOY.md` § 5.5.

1. Netlify, variables d'environnement : `LUCIOLE_SW` = `arret`.
2. Redéployer. Le journal dit « ARRÊT D'URGENCE du service worker ».
3. Chez les gens, à la prochaine ouverture ou au retour en ligne : les réserves sont vidées, le service worker se désinscrit, l'application repasse par le réseau. Aucune page n'est rechargée, aucune donnée touchée.
4. La cause corrigée : retirer la variable, redéployer.

⚠ Ne jamais remettre en ligne, par le rollback Netlify, un déploiement d'avant la 1.292 : sans `sw.js`, le navigateur garde le service worker en place et les gens restent figés sur leur réserve.

## Lot B

1. « Recharger » active la version en attente, puis recharge.
2. Le bandeau de version paraît quand la version neuve est entièrement en réserve, y compris quand elle attendait déjà à l'ouverture. Son texte ne change pas.
3. #1004 : revérification au retour de l'onglet, au plus une fois par 5 minutes, sans rechargement d'office.
4. Deux onglets : l'autre garde sa page, montre le bandeau, et trouve ses chargements tardifs dans l'ancienne réserve, effacée à l'activation suivante seulement.
5. Session expirée : bandeau M1. « Me reconnecter » passe par `reconnexion.html` (page neuve, sans script, jamais en réserve), puis revient à l'application.
6. `rechargerSiLeServeurRepond` : sans serveur, le rechargement part si la réserve est complète.
7. Ligne d'état M2 dans « Espace de stockage ».

**Défaut trouvé par les bancs, corrigé.** Chromium donne au rechargement l'identifiant de la page qu'il remplace : après l'activation, « Recharger » rendait l'ancien document. Une navigation se sert maintenant toujours dans la réserve courante.

## Lot C

- `CONFIDENTIALITE.md` et `CONFIDENTIALITE-POUR-LE-BLOG.md` : la phrase sur le hors ligne (texte T1 ci-dessous).
- `docs/adr/003-mode-hors-ligne.md` : une révision datée, la décision d'origine intacte.
- Aide › Codex et archives : la carte « Travailler sans réseau » (textes T2 à T6).
- `BACKLOG.md` : fiche #1390 inscrite ; #1004 cochée (réglée par le lot B, Safari à juger).

## À valider par Grégoire, en un seul lot

### Textes neufs

**T1. CONFIDENTIALITE.md, à la place de « Elle peut être ouverte hors ligne, et même servie depuis un serveur interne à l'établissement. »**
> Après une première ouverture en ligne, le navigateur garde l'application : elle peut alors être rouverte hors ligne, sur le même appareil et dans le même navigateur, sans repasser par la connexion. Elle peut aussi être servie depuis un serveur interne à l'établissement.

La même phrase est posée dans `CONFIDENTIALITE-POUR-LE-BLOG.md`. La page publiée du blogue reste à mettre à jour à la main.

**Carte d'Aide, dans Aide › Codex et archives, après « Qui est responsable des données de mes étudiant·es ? »**

**T2. Titre**
> Travailler sans réseau

**T3.**
> Une fois ouverte en ligne, Luciole se garde elle-même dans ton navigateur. Tu peux ensuite la rouvrir sans réseau, sur le même appareil, dans le même navigateur et à la même adresse. Elle s'ouvre alors sans repasser par la connexion.

**T4.**
> Pour savoir si c'est prêt : Évaluation › Exporter et archiver, encadré « Espace de stockage », ligne « S'ouvre sans réseau ». Si elle dit « pas encore », garde Luciole ouverte en ligne un moment.

**T5.**
> Quand une nouvelle version est prête, un bandeau te propose de recharger. Rien ne se recharge tout seul. Si ta connexion à Luciole a expiré, un bandeau te le dit : reconnecte-toi pour recevoir les mises à jour.

**T6.**
> Garde un codex à jour. Effacer les données de navigation de ton navigateur efface aussi Luciole et tout ce qu'elle garde : tes données, les productions reçues et tes réglages. Sans réseau, tu ne peux ni rouvrir Luciole après un tel effacement, ni l'ouvrir sur un autre appareil.

### Suppositions

- **S1** (consigne). Pas de service worker sur les aperçus Netlify : l'essai sur appareil se fait sur la version en ligne.
- **S2** (consigne). Ni manifeste ni application installée dans cette version.
- **S3.** Le contenu des fichiers n'est pas comparé à une empreinte à l'installation. Si Cloudflare transformait un fichier en route, une telle comparaison aurait empêché toute installation, sans moyen de l'essayer d'ici. Les contrôles gardés : 200, même origine, pas de redirection, type attendu, build de `version.json` avant et après.
- **S4.** Une session Cloudflare Access expirée répond à `version.json` par une redirection (ou un 401, un 403). C'est une inférence : si Access répond autrement, le bandeau M1 ne paraîtra pas. À regarder sur la version en ligne avant de s'y fier.
- **S5.** « Me reconnecter » sans réseau ne fait rien, et ne dit rien. Un message demanderait un texte neuf.
- **S6.** Le bandeau M1 porte l'habit du bandeau de version, se ferme par sa croix et ne revient pas avant la prochaine ouverture de la page.
- **S7.** La ligne M2 ne paraît pas là où la réserve n'a pas sa place : aperçu Netlify, `file://`, navigateur sans service worker.
- **S8.** Une version redéployée sans changer de build s'installe sans bandeau ; elle prend la main quand tous les onglets sont fermés.
- **S9.** `reconnexion.html` montre un seul lien, « Luciole », pour le cas où le navigateur ne suivrait pas le renvoi.
- **S10.** L'arrêt d'urgence ne recharge aucun onglet ouvert.
- **S11.** Fiche #1390 : les numéros #1381 à #1389 sont laissés aux lots codés en parallèle. À vérifier à l'assemblage.

### Limites connues, non corrigées

- Si la réserve d'une version neuve n'arrive jamais à se remplir, l'application reste sur l'ancienne version sans bandeau. Elle réessaie toutes les 5 minutes.
- `effacer.html` reste au réseau : sans réseau, on ne peut pas effacer Luciole de l'appareil (le geste le dit déjà).
- Un appareil resté hors ligne ne reçoit ni mise à jour ni arrêt d'urgence avant son retour en ligne.
- `bulle-et-bandeau-2026-11-23.spec.js` : 4 rouges sous Chromium, déjà rouges sans ces lots.

## À faire à l'assemblage et après

- Croisement avec la PR 227 (page 404, 1.294 lot D) : même ligne `FICHIERS_RACINE` de `construire-publication.mjs`, garder les deux ajouts. `404.html` est déjà dans la liste « au réseau ».
- Ajouter `reserve-hors-ligne-lot-a.spec.js` et `reserve-hors-ligne-lot-b.spec.js` au verdict Safari.
- Après la mise en ligne, sur la version en ligne seulement : ligne « S'ouvre sans réseau : oui » ; réseau coupé sur le Mac, puis sur l'iPad (mode avion, onglet fermé puis rouvert) ; une mise à jour suivante, bandeau puis « Recharger » ; session expirée avec le vrai Access. Jamais son codex dans un aperçu Netlify sur l'iPad.
