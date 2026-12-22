# Rapport – Luciole sur une machine modeste (22 décembre 2026)

> Écrit par Claude (Fable), fil « Alléger Luciole pour les machines modestes ».
> Consigne : `CONSIGNE-2026-12-20-machines-modestes.md` (fichiers du projet, dossier `appareils/`).
> Branche `lot/machines-modestes`, partie de `lot/copie-devient-production` (PR 194, b07f904). PR n° 198 en brouillon. Ni fusion ni mise en ligne.
> Une seule PR, un commit par morceau (demande du coordinateur ; la consigne prévoyait une PR par piste).

## En bref

| Morceau | État | Mesure |
|---|---|---|
| A. `defer` sur les scripts | **Codé, mesuré, puis RETIRÉ du lot** : il n'est pas sûr tel quel | prêt à ×4 : 4,1 s → 2,5 s, mais 266 appels à la base avant qu'elle soit lisible |
| B. Calme au repos | Codé | sans ciel à l'écran : 600 images calculées en 10 s → 0 |
| C. Couleurs de repli | Codé | 352 replis ; écran d'un navigateur à jour identique au pixel |
| « Préparer », champ Étudiant·e (#1358) | Codé | banc vert, rouge sur l'arbre d'avant |
| À propos, ligne sur l'IA | Codé | texte validé le 21 déc., mot pour mot |

## A. Démarrage : pourquoi `defer` est retiré

**Ce qui a été codé (commit 4a0b880).** `defer` sur les 284 `<script>` d'`index.html`, plus un témoin `window.scriptsEnChargement` pour 26 modules qui lisent `document.readyState` (sous `defer`, il vaut déjà « interactive » pendant l'exécution des scripts).

**Fait mesuré, le gain** (Chromium du nuage, processeur ×4, cinq ouvertures, `tests/mesures/demarrage-machine-lente.mjs`) : prêt en 4,1 s avant, 2,5 s après ; recalculs de styles 186 → 56. La mesure du 20 déc. donnait 8,4 → 4,3 s sur une autre machine du nuage : même rapport, autre machine.

**Fait mesuré, le défaut.** Aujourd'hui, `db-ready` part environ 90 ms après le chargement de `js/db.js`, bien avant la fin des 280 scripts (DOMContentLoaded à ~750 ms). Sous `defer`, les scripts différés s'enchaînent sans laisser la base répondre : `db-ready` arrive après DOMContentLoaded, parfois après `load` (douze ouvertures sur douze).

| | Appels à `db` avant `db-ready` |
|---|---|
| aujourd'hui (espace vide, puis rechargé) | 0 |
| avec `defer` (rechargé) | 266 |

Parmi ces 266 : des lectures pendant le chargement des modules (`modes.js`, `trimestres.js`, `codes-annotation.js`, `travaux-outils.js`, `portfolio.js`…) et, à DOMContentLoaded, des lectures suivies d'écritures (`gabarits-utils.js`, `grilles.js` et `echelles.js` par `db.modifier`, les migrations lancées par `main.js`).

**Reproduit.** `dupliquer-copie-profonde-1298-cache.spec.js`, au rechargement : `gabarits-utils.js` lit une bibliothèque de grilles vide (la base n'a pas encore répondu) et écrit ses trois gabarits à la place des 32 grilles présentes. Rouge une fois sur deux sous `defer`, vert sur la base.

**Ce que cela dit de la mesure du 20 déc.** « Aucune erreur au démarrage » était exact : rien ne jette. Les lectures rendent du vide, sans bruit. C'est le verdict complet qui l'a vu.

**Inférence (non mesurée).** L'invariant « la base répond avant les modules » n'est écrit nulle part : il tient à 650 ms de marge. Sur un très gros codex et une machine rapide, la marge peut fondre même sans `defer`. Je ne l'ai pas mesuré avec de vraies données.

**Décision prise seul (réversible) : `defer` sort du lot** (commit 2b2771b). Une perte de données possible chez les utilisateurs pèse plus que 1,6 s à l'ouverture. Ce qui reste dans le dépôt :
- `tests/integration/base-lisible-avant-les-modules-2026-12-22.spec.js` : tient l'invariant « aucun appel à `db` avant `db-ready` » (vert aujourd'hui, rouge sur 4a0b880) ;
- `tests/mesures/appels-avant-base-lisible.mjs` : nomme les appels, clé et fichier ;
- `tests/mesures/demarrage-machine-lente.mjs` : le temps « prêt ».

**Pour reprendre la piste A (à cadrer, rien de codé).** Deux montages possibles, chacun avec son prix :
1. Un chargeur : `db.js` chargé d'abord, les autres scripts insérés dans l'ordre une fois `db-ready` reçu. Le gain de `defer` est gardé, l'invariant devient explicite. Prix : la liste des scripts quitte les balises d'`index.html`, donc `release.mjs`, les jetons `?v=` et une vingtaine de sentinelles sont à revoir.
2. Garder les balises et faire attendre `db-ready` aux modules qui lisent la base trop tôt (une douzaine pendant le chargement, une quarantaine d'écouteurs de DOMContentLoaded). Prix : un audit module par module ; le banc ci-dessus dit quand c'est fini.
Le fichier unique (montage 2 de la consigne) aurait le même défaut que `defer`.

## B. Calme au repos (commit f93a8c1)

**Codé.**
- `js/main.js` : `animerLucioles` ne se relance plus quand l'onglet est caché ou qu'aucun ciel n'est à l'écran. `visibilitychange`, le redimensionnement et un `IntersectionObserver` sur les deux ciels la réveillent. Après une pause de plus d'une seconde, les départs sont étalés de nouveau.
- `styles.css` : `float-vertical` n'anime plus `filter: blur()` ni `z-index` ; l'éclat de la luciole prioritaire est un halo posé sur `::before`, dont seule l'opacité varie.

**Mesures** (`tests/mesures/repos.mjs`, Chromium sans écran, 10 s sans toucher ; le temps de calcul est celui du processus de rendu, mesuré pendant qu'une autre suite tournait sur la machine : à lire comme un ordre de grandeur).

| Scène | Appels rAF avant → après | Calcul avant → après |
|---|---|---|
| accueil, en-tête visible | 600 → 600 | 0,4 s → 0,5 s |
| accueil, ciels retirés de l'affichage | 601 → 0 | 0,17 s → 0,003 s |
| démo, suivi du groupe (50 lucioles) | 598 → 600 | 4,1 s → 2,7 s |
| démo, suivi du groupe, ciels retirés | 599 → 0 | 3,3 s → 0,3 s |

Images clés : `float-vertical : filter, opacity, transform, zIndex` avant ; `opacity, transform` après.

**Trouvaille (inscrire et continuer ; question QB2 ci-dessous).** Tant que le ciel de l'en-tête est à l'écran, sa boucle demande une image à chaque rafraîchissement, et le navigateur recalcule alors les 50 lucioles du suivi à chaque image, même si elles ne bougent plus que par `transform`. C'est la ligne « démo, suivi du groupe » : 2,7 s de calcul sur 10 s, contre 0,3 s quand le ciel est retiré. Or l'en-tête colle en haut de presque toutes les pages. Le calme complet demande donc de régler aussi le ciel de l'en-tête.

**Capture.** `lucioles-suivi-avant-apres.png` (dossier `appareils/` des fichiers du projet). Limite : c'est une image fixe, et la démo place ses lucioles au hasard d'une ouverture à l'autre. La différence (plus de flou de 0,3 à 0,5 px au passage « derrière ») se juge en mouvement, sur l'iPad ou le Mac.

**Supposition nommée.** Le passage « derrière » reste dit par la taille (0,9 à 1,1) et l'opacité (0,9), sans rien ajouter pour compenser le flou retiré. La consigne demandait de proposer sans trancher : c'est la proposition minimale, les valeurs d'avant sont gardées.

## C. Couleurs de repli (commit e9335d5)

**Fait mesuré.** 356 déclarations `color-mix()` dans 7 des feuilles chargées (la consigne en comptait 315 sur la 1.280.1) ; 4 avaient déjà un repli. 345 ont la forme `color-mix(in srgb, var(--x) N%, transparent)`, dont 291 sur `--accent-primaire` ou `--bleu-principal`.

**Codé.** 352 déclarations de repli, chacune juste devant la déclaration `color-mix()`, même propriété. Familles retenues :

| Famille | Repli | Nombre |
|---|---|---|
| fond teinté à 50 % ou moins | `transparent` (le fond voisin) | 141 |
| bordure d'accent à 20 % ou moins | `var(--bordure-claire)` | 101 |
| bordure d'accent de 21 à 50 % | `var(--bordure-moyenne)` | 61 |
| mélange de deux couleurs opaques | la couleur dominante (ou la variable, si l'autre est du blanc ou du noir) | 13 |
| ombre ou lueur à 50 % ou moins | aucune ombre | 9 |
| anneau (ombre sans flou, focus, surlignement) | la couleur pleine | 9 |
| fond, ombre ou bordure au-dessus de 50 % | la couleur pleine | 13 |
| contour de focus, barre de défilement | la couleur pleine | 5 |
| bordure d'une couleur qui porte un sens | la couleur pleine | 3 |

**Vérifié.**
- Navigateur à jour : captures identiques au pixel avant et après sur l'accueil, Évaluation › Liste, Conception et Réglages (démo, 1180 × 820). Le suivi du groupe diffère d'une ouverture à l'autre même sans rien changer (lucioles placées au hasard) : il ne peut pas servir de preuve.
- Navigateur ancien, simulé : feuilles servies sans aucune déclaration `color-mix()`, dans Chromium. Captures `replis-accueil.png`, `replis-evaluer.png`, `replis-suivi.png` (trois colonnes : à jour, ancien sans repli, ancien avec replis). Sans repli, les lucioles du suivi disparaissent et le bouton « Codex » de l'en-tête devient blanc sur blanc ; avec les replis, les deux reviennent.
- Limite : la simulation ne retire que `color-mix()`. Un vrai navigateur ancien échoue aussi sur `:has()` et d'autres règles (non touchées, décision du 20 déc.). Aucun vrai vieux navigateur n'a été essayé.

**Sentinelle.** `tests/unit/sentinelle-couleurs-de-repli-2026-12-22.test.js` : toute déclaration `color-mix()` d'une feuille chargée par `index.html` doit être précédée, dans le même bloc, de la même propriété sans `color-mix()`.

**Non codé, à proposer avec le cadre de résilience : le message « dit avec calme ».** Proposition à valider (texte et moment) :
- Détection : `CSS.supports('color', 'color-mix(in srgb, red, blue)')` et `CSS.supports('selector(:has(*))')`.
- Moment : une fois par ouverture, en bandeau discret sur l'accueil, refermable.
- Texte proposé : « Ton navigateur ne reçoit plus de mises à jour. Luciole s'affiche, mais certaines parties peuvent mal paraître, et tes données y sont moins bien protégées. Passe à un navigateur à jour quand tu le peux. »

## « Préparer » : la saisie du champ Étudiant·e (#1358, commit bf4034d)

**Codé.** `rafraichirPipelineUI` relève, avant de redessiner, les champs « Étudiant·e » où quelque chose est tapé et pas encore choisi, et repose la saisie après (valeur, curseur, liste ouverte). Elle n'est reposée que si le champ parle du même fichier et que rien n'a changé dessous : un élève choisi entre-temps l'emporte.

**Banc.** Second essai de `etats-vides-preparer-copies.spec.js` : il force le redessin par le même appel que la vignette. Vert sur le lot, rouge sur l'arbre d'avant (champ vide).

**Source ou stock ?** Source seulement : rien n'est écrit en base, aucun stock à réparer.

**Reste, hors de ce lot.** Retirer #1358 de `echecsIntermittents` demande de rejouer le banc sur le Mac sans reprise (mémoire du 21 déc.).

## À propos : la ligne sur l'IA (commit f102837)

`js/accueil.js`, texte validé le 21 déc. à 22 h 08, mot pour mot. Deux textes de référence des bancs suivent.

## Essais

- **Vitest** : 15 003 essais, 1 111 fichiers, verts sur le sommet 2b2771b.
- **Sentinelles neuves** : calme au repos (5 essais) et couleurs de repli (3), chacune éprouvée par une contre-épreuve. Deux sentinelles existantes lisaient une règle CSS au mot près : elles admettent maintenant la déclaration de repli devant.
- **Chromium (nuage, 3 fichiers en parallèle)** :
  - Sur le commit A seul (4a0b880) : 2 375 essais, 2 231 verts, 78 rouges, 66 sautés. 62 rouges sont dans la liste connue du 19 déc. (`verdict-chromium/rouges-stables-2026-12-19.json`, fichiers du projet). Parmi les 16 autres, rejoués un fichier à la fois sur la base et sur le lot : cinq n'étaient rouges que sous `defer` (`demo-deja-ouverte-troisieme-groupe`, deux formats ; `dupliquer-copie-profonde-1298-cache` ; `je-regarde-recevoir`, deux formats). C'est ce tri qui a mené à la mesure des appels avant `db-ready`.
  - Sur le sommet du lot, sans A (2b2771b) : 2 377 essais, 2 231 verts, 80 rouges, 66 sautés. 61 rouges sont dans la liste connue. Les 19 autres (17 fichiers) ont été rejoués un fichier à la fois sur la base (b07f904) et sur le lot : 14 rouges sur la base, 9 sur le lot, 7 en commun. Deux essais étaient rouges sur le lot seul (`bulle-fixe`, format 1180 × 656 ; `copie-demo-bibliotheque`, « le parcours ») : rejoués trois fois de chaque côté, ils sont intermittents des deux côtés (4 rouges sur 24 sur la base, 4 sur 24 sur le lot). **Aucun rouge propre au lot.**
  - Fait à retenir pour l'assemblage : la base (PR 194) porte des rouges Chromium qui ne sont pas dans la liste du 19 déc. (`976-corriger-le-da`, `critere-algorithmique-dit-vrai`, `pratique-std-voyage`, `tampons-observation-lot-1-regler`, des « Je regarde » mot pour mot). Je ne les ai pas diagnostiqués : ils ne viennent pas de ce lot. Inférence : une partie tient aux textes changés par « copie » → « production » (le message de `976` attend « 1 copie » et lit « 1 production »).
  - Bancs du lot, joués seuls : `etats-vides-preparer-copies` (2 verts), `base-lisible-avant-les-modules` (1 vert).
- **WebKit, Safari, iPad : non joués.** Le verdict du Mac reste à faire à l'assemblage.

## Ce que Grégoire doit trancher

1. **Piste A** : la reprendre (chargeur ou audit des modules, à cadrer), ou la laisser. Recommandation : la cadrer à part, hors de la 1.284.
2. **QB2 (neuve)** : calmer aussi le ciel de l'en-tête. Options : le dessiner à 30 images par seconde ; le mettre en pause après un temps sans geste ; le laisser tel quel.
   **Tranché par Grégoire le 22 déc. (6 h 56, Toronto) : « On le met en pause après un certain temps ».** Codé à part (branche `lot/ciel-en-pause`, partie de la branche d'assemblage de la 1.284). Durée retenue par Claude, à confirmer : **une minute** sans geste (`REPOS_LUCIOLES`, `js/main.js`). Gestes écoutés : pointeur (appui et déplacement), clavier, molette, toucher, défilement. La dernière image reste affichée, figée ; le premier geste fait repartir le ciel d'où il était (le temps figé est retranché de son horloge, rien ne s'efface d'un coup). Mesure (`tests/mesures/ciel-en-pause.mjs`, démo, suivi du groupe, 50 lucioles, 10 s, Chromium sans écran) : avant, 600 images demandées et 1,9 s de calcul après une minute sans geste ; après, 0 image demandée et 0,1 s de calcul, canevas inchangé ; au mouvement de souris, la boucle repart et le canevas n'est pas vidé. Non vu : Safari, iPad (le toucher et le défilement y sont les seuls gestes).
   **Trouvaille (inscrire et continuer, non corrigée, pas au BACKLOG : symptôme non vécu).** Une cible d'aide survolée pulse sans fin (`tooltip-pulse`, `css/accompagnement.css`, couleur du contour). Tant que la souris repose dessus, le navigateur produit une image à chaque rafraîchissement : 1,4 s de calcul sur 10 s dans la même scène, ciel figé ou non.
3. **QB1** (de la consigne) : figer les lucioles du suivi au-delà de N élèves. Selon la mesure, elles ne coûtent presque plus rien une fois le ciel réglé (0,3 s sur 10 s pour 50). Recommandation : ne pas figer, répondre d'abord à QB2.
4. **Lucioles du suivi** : le passage « derrière » sans flou convient-il à l'œil ? Et le clignotement de la luciole prioritaire par halo ?
5. **Replis** : les familles du tableau conviennent-elles (un fond teinté retombe sur le fond voisin, une bordure d'accent sur les bordures neutres) ?
6. **Message « navigateur trop ancien »** : texte et moment proposés plus haut.

## À l'assemblage

- Toute déclaration `color-mix()` qu'un autre lot ajoute doit avoir son repli : la sentinelle nomme le fichier et la ligne.
- Jetons `?v=` : ceux de ce lot portent le jour du build (20261221) et une lettre neuve ; `release.mjs` les remplacera.
- Rien de coché au BACKLOG.
