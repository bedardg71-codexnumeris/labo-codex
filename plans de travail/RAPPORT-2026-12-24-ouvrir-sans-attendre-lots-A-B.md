# Rapport : ouvrir sans attendre, lots A et B de la 1.294

24 décembre 2026. Codé dans le nuage, sur la base d'essai `essai/reunion-provisoire-1.290-1.293-2026-12-24` (1a88c8677), pas sur `main`. Deux branches, deux PR en brouillon : `lot/ouvrir-sans-attendre-a` puis `lot/ouvrir-sans-attendre-b`, la seconde empilée sur la première. Rien n'est fusionné, rien n'est en ligne, aucune ligne de Nouvelles n'est écrite.

Consignes suivies : `plan-1.294/CONSIGNE-2026-12-23-ouvrir-sans-attendre.md` et `appareils/demarrage-accelere/CONSIGNE-2026-12-23-chargeur-apres-la-base.md` (dossier partagé du projet).

## 1. Ce qui est vu, ce qui ne l'est pas

| | Vu | Pas vu |
|---|---|---|
| Vitest | au complet sur chaque branche, par le crochet de poussée | |
| Chromium (Linux, nuage) | la suite au complet sur le lot B, qui contient le lot A ; les bancs neufs | la suite au complet sur le lot A seul (arrêtée à 1 382 essais sur 2 573 pour ne pas la jouer deux fois) |
| WebKit (Linux, nuage) | les bancs neufs des deux lots, `base-lisible-avant-les-modules`, `demarrage-attend-la-base-1363` | la suite au complet |
| Safari du Mac | | tout |
| iPad | | tout |

WebKit sous Linux n'est pas Safari : il partage le moteur, pas le stockage ni le comportement de mise en arrière-plan. Le verdict du Mac et l'essai sur l'iPad restent dus avant toute mise en ligne (consigne, « Vérification »).

## 2. Lot A : le chargeur (#1363, #1078 point 1.91)

### Ce qui est fait

- `index.html` : 295 balises de script portent `type="text/luciole"`. Le navigateur ne les exécute pas. Trois balises restent actives : `version.js`, `js/db.js` et le chargeur, placé en dernier.
- `js/demarrage-apres-la-base.js` (neuf) : quand la base est lisible (`window.auDbPret`), il crée une balise active par balise inerte, dans l'ordre du document. Pendant ce temps `document.readyState` dit « loading » et `DOMContentLoaded` est retenu ; à la fin, l'état est rendu et `DOMContentLoaded` est émis une fois. Un script qui ne se charge pas est noté par `console.error` et le démarrage continue.
- Base muette : après 10 s sans réponse, ou tout de suite si l'ouverture de la base rejette (`db-echec`, émis par `js/db.js`), le message validé le 23 décembre paraît avec son bouton « Recharger la page ». Si la base répond ensuite, le message se retire et l'application démarre.
- `scripts/rendre-les-balises-inertes.mjs` (neuf) : remet toutes les balises à la forme inerte. Il sert aux assemblages (voir § 5).
- BACKLOG : note à #1363 (non cochée) et point 1.91 de #1078 marqué fait.

### Écart voulu avec la consigne

La consigne demandait de faire passer l'écouteur `load` de `js/reserve.js` par `auDbPret`. Mesuré : un second module écoute `load`, `js/reserve-hors-ligne.js`, pour inscrire le service worker de la 1.292. Plutôt que de retoucher deux modules et de laisser le piège au prochain, le chargeur réémet `load` aux modules quand la base a répondu après lui. Aucun module n'est touché. Contre-épreuve : sans cette réémission, l'essai « la base répond après load » rougit.

### #1078, point 1.91

Banc écrit (état du codex gardé en IndexedDB seulement) : le menu Codex ne dit plus « Aucun codex actif » un instant. Rien d'autre n'a été codé. `relireEtatTardif` (codex.js) est laissé : il ne coûte rien et reste utile après un import.

### Service worker de la 1.292

`scripts/construire-publication.mjs` liste les fichiers par `lister()` : le chargeur entre dans la réserve sans retouche. Les deux bancs de réouverture hors ligne (`reserve-hors-ligne-lot-a` et `-lot-b`, 17 essais) sont verts sous Chromium sur le lot A.

### Essais du lot A

| Banc ou sentinelle | Chromium | WebKit (Linux) |
|---|---|---|
| `chargeur-apres-la-base-1-294` (8 essais, neuf) | 8 sur 8 | 8 sur 8 |
| `demarrage-attend-la-base-1363` (adapté) | 2 sur 2 | 2 sur 2 |
| `base-lisible-avant-les-modules-2026-12-22` | 1 sur 1 | 1 sur 1 |
| `sentinelle-chargeur-apres-la-base` (10 essais, neuve) | Vitest | |

Contre-épreuve : sans l'attente de la base, 7 essais rougissent. Cinq sentinelles ont été adaptées à la forme de la balise (une ligne chacune), comme prévu par la consigne.

`base-lisible-avant-les-modules` était un échec connu sous WebKit. Il est vert sous WebKit Linux. #1363 se ferme s'il est vert trois fois de suite sous Safari sur le Mac.

## 3. Lot B : dessiner un onglet à son ouverture (#470)

### La mesure d'abord

Outil : `tests/mesures/initialisations-au-demarrage.mjs` (neuf), processeur ralenti quatre fois, cinq rechargements, après le lot A.

| État | Du réveil des modules à la fin du démarrage | Ce qui pèse |
|---|---|---|
| Espace vide | 3,8 s | rien : aucune initialisation ne dépasse 80 ms |
| Démo | 7,9 s | la liste des élèves (439 ms propres, 9 Ko de HTML) et la saisie des présences (394 ms) ; hors des `initialiser…`, le Suivi du groupe, dessiné caché |

Le profil du rechargement en démo a montré le reste : `chargerTableauBordApercu` dessinait le Suivi du groupe alors que l'Accueil est à l'écran, et la liste des élèves se dessinait trois fois. À vide, le lot ne change rien de mesurable.

### Ce qui est fait

`js/navigation.js` dessine déjà le Suivi du groupe et la liste des élèves à chaque ouverture de leur onglet. Il suffisait donc de ne plus les dessiner quand ils sont cachés :

- `js/tableau-bord-apercu.js` : ce que le Suivi du groupe prépare (séances, indices A, C et P, patterns) est sorti dans `preparerDonneesSuiviGroupe()`. Trois aides : `sousSectionALEcran`, `dessinerSiALEcran`, `actualiserSuiviGroupe`.
- `js/main.js`, `js/trimestre-v2-orchestre.js`, `js/contexte.js` : au démarrage, à chaque `db-ready` et aux bascules de groupe ou de trimestre, un onglet du Suivi se dessine seulement s'il est à l'écran ; caché, ses données sont préparées quand même.

Conséquences sur la consigne :

- **Point 4, « un seul registre déjà dessiné »** : aucun registre n'a été écrit. La navigation redessine à chaque ouverture, donc un onglet caché n'a pas d'état à retenir. `js/navigation.js` et `js/config.js`, zones protégées, ne sont pas touchés.
- **Point 5, CO-26** : la réécriture des cartouches à chaque visite de Rétroactions n'existe plus depuis #1040. Mesuré : `db.modifier` est appelé, aucune écriture ne part.
- **Point 6, CT-18** : hors du lot. #470 reste ouverte pour cela, note au BACKLOG.

### Ce qui prépare, ce qui dessine

| Appelé au démarrage | Prépare (reste au démarrage) | Dessine | Décision |
|---|---|---|---|
| Suivi du groupe (`chargerTableauBordApercu`) | séances, indices A, C, P, patterns | le tableau, les points | dessin seulement à l'écran |
| Liste des élèves (`initialiserModuleListeEtudiants`, `chargerListeEtudiants`) | rien | la liste, trois fois | dessin seulement à l'écran |
| Saisie des présences (`initialiserModuleSaisiePresences`) | séance du jour, écouteurs, minuterie d'enregistrement | le tableau de saisie | laissé : préparation et dessin mêlés |
| Calendrier (`initialiserModuleVueCalendaire`) | peu | 36,6 Ko de HTML en 30 ms | laissé : ne pèse pas en temps |
| Trimestre (`initialiserTrimestreV2`, `initialiserModuleTrimestres`) | trimestre actif, calendrier | l'en-tête | laissé : l'en-tête est à l'écran |
| Productions, Cartouches, Échelles, Grilles, Pratiques | gabarits, migrations | rien de mesurable au démarrage | laissé |

Les 148 Ko d'Échelles et les 63 Ko de Pratiques de l'audit du 20 août ne se retrouvent plus au démarrage : ces écrans se dessinent déjà à leur ouverture.

### Essais du lot B

- `onglets-du-suivi-a-leur-ouverture-470` (3 essais, neuf) : vert sous Chromium et sous WebKit Linux. Contre-épreuve avec le `main.js` d'avant : 2 rouges.
- Contenu texte du Suivi du groupe et de la liste, onglet ouvert en premier puis en dernier, espace vide et démo : identique avant et après le lot.
- Écritures au démarrage : identiques avant et après le lot.
- `sentinelle-470-onglets-a-leur-ouverture` (4 essais, neuve). `sentinelle-contenir-complexite` : compte figé de 419 à 418.

## 4. Mesures du démarrage

Même machine, au repos, Chromium, fichiers locaux, processeur ralenti quatre fois, cinq passages, médiane. Outils : `tests/mesures/demarrage-machine-lente.mjs` (espace vide) et `tests/mesures/rechargement-en-demo.mjs` (neuf).

| | Base | Après A | Après B |
|---|---|---|---|
| Espace vide, jusqu'à « prêt » | 12,8 s | 6,1 s | 5,6 s |
| Recalculs de styles, espace vide | 354 | 54 | 56 |
| Démo rechargée, jusqu'à « prêt » | 17,7 s | 9,4 s | 9,1 s |
| Démo rechargée, tâches longues | 3,7 s | 4,1 s | 2,8 s |
| Démo, du réveil des modules à la fin | non mesuré | 7,9 s | 5,3 s |

Lecture. Le gain du lot A est plus grand que celui du cadrage (8,2 s à 3,2 s navigateur rouvert) : ici les fichiers sont locaux et les recalculs de styles tombent de 354 à 54, ce qui suggère que l'ancien démarrage faisait recalculer la page à chaque script. C'est une inférence, pas une mesure de cause. Le gain du lot B se voit dans les tâches longues (le calcul qui fige la page) plus que dans le temps total, où l'écart de 0,3 s est dans le bruit des passages. Ces chiffres ne disent rien de Safari ni de l'iPad.

## 5. Ce qui se croise avec les autres lots

1. **Toute PR qui ajoute une balise de script ou change un jeton `?v=` dans `index.html` entre en conflit d'une ligne avec le lot A.** Cela touche presque toutes les PR en cours (1.300, 1.301, 1.302, portrait). Remède à l'assemblage : garder la ligne de l'autre PR, puis `node scripts/rendre-les-balises-inertes.mjs`. `sentinelle-chargeur-apres-la-base` nomme toute balise restée active.
2. `scripts/release.mjs` a été lu, pas exécuté sur la forme inerte : à vérifier à la release (il réécrit les jetons).
3. PR 268 (1.300, lot D) touche `js/saisie-presences.js` et PR 271 touche `js/travaux-ui.js` : aucun fichier de code du lot B. `BACKLOG.md` croise comme toujours.
4. Si la vérification Safari de la 1.290 change la base, les deux branches sont à rebaser.

## 6. Suite Chromium au complet

Lot B, qui contient A : 2 576 essais en deux heures, trois exécutants. 2 393 verts, 100 rouges, 83 sautés.

- 63 rouges sont dans la liste connue (`verdict-chromium/rouges-stables-2026-12-19.json`) ou parmi les sept de la réunion.
- 37 n'y sont pas. Rejoués machine au repos sur le lot B, 22 essais restent rouges, les autres passent (la charge). Ces 22, rejoués sur la base : 19 y sont rouges aussi.
- Les 3 derniers, rejoués plusieurs fois sur la base, A et B : instables des trois côtés. `photographier-une-copie:192` et `texte-troue-badges-dans-la-phrase:60` rougissent sur la base. `presences-lot-d-enregistrement:164` : 4 rouges sur 8 sur la base, 0 sur 8 sur A, 2 sur 8 sur B.

**Aucun rouge n'est attribué aux lots.** Limite : la base n'a pas été jouée au complet dans cette session ; la comparaison repose sur la liste du 19 décembre et sur les rejeux.

## 7. Trouvailles en chemin

| Trouvaille | Issue |
|---|---|
| `presences-lot-d-enregistrement:164`, instable sur la base : une note de présence tapée, puis la page rechargée dans la seconde et demie, n'est pas toujours en base au retour. Le banc dit que oui. À confirmer hors banc avant de conclure à une perte réelle | Inscrire et continuer : à porter au BACKLOG par l'assemblage, avec les essais instables (#1365 et suivants) |
| `je-regarde-recevoir-2026-11-17` : voir § 8 | Inscrire et continuer |
| Le message de base muette ne paraît qu'en thème clair : le thème est posé par les modules, qui ne tournent pas encore | Commenter et oublier, sauf avis contraire (point 4 ci-dessous) |

## 8. Diagnostic de `je-regarde-recevoir-2026-11-17`

Question de la consigne : le chargeur est-il la cause, ou rend-il une course ancienne plus fréquente ?

Mesuré, fichier joué trois fois à deux exécutants : sur la base, 6 rouges sur 12 (les deux essais B, à 1180 × 820 et 820 × 1180, six fois sur six) ; sur le lot A, 11 sur 12. Joué seul sur le lot A, l'essai A passe. L'erreur est la même des deux côtés : `harness/deux-temps-de-banc.js`, `lireGeo`, lit `[data-banc="point-k"]` du Suivi du groupe au moment où ces points sont redessinés et n'existent pas (`getBoundingClientRect` de `null`). L'échec du cadrage (`#productionCartouche` vide) n'a pas été revu ici.

Réponse : **une course ancienne du banc, que le chargeur rend plus fréquente** quand la machine est chargée. Le banc lit sans attendre que les points existent. Non corrigé (banc étranger au lot). Tant qu'il n'est pas corrigé, ce fichier rougira au verdict avec ou sans la 1.294.

## 9. À valider par Grégoire

1. **Le délai de 10 s** avant le message « Luciole n'arrive pas à lire tes données » (S1). Captures : `plan-1.294/captures/base-muette-1180.png`, `-820`, `-390`.
2. **Aucun indicateur d'attente** avant ce message (S2) : pendant que la base s'ouvre, la page montre l'en-tête et l'Accueil vides, comme aujourd'hui pendant le chargement. Capture : `avant-les-modules-1180.png`.
3. **« Recharger la page » recharge sans rien effacer** (S3).
4. **Le message de base muette paraît toujours en thème clair**, même si le thème sombre est choisi. Le corriger demanderait de lire le thème avant la base.
5. **La réémission de `load`** par le chargeur, au lieu de retoucher `reserve.js` (§ 2, écart voulu).
6. **Présences et Calendrier restent dessinés au démarrage** (§ 3) : les différer demanderait de séparer leur préparation de leur dessin, pour 0,4 s en démo sur machine lente.
7. **#470 reste ouverte** pour les fenêtres de bibliothèque (CT-18) seulement.
8. **#1363** : fermée si `base-lisible-avant-les-modules` est vert trois fois sous Safari sur le Mac.
9. **La note de présence instable** (§ 7) : à inscrire au BACKLOG, ou à regarder tout de suite.
