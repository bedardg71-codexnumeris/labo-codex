# Rapport : lot A de la 1.288, SOLO et RàI éteints au départ (#1118)

23 déc. 2026, codage Fable dans le nuage. Branche `lot/1.288-a-solo-rai-eteints-2026-12-23`, partie de `lot/1.288-d-depistage-dans-suivi-2026-12-23` à `59336a8` (lot D, PR n° 226). PR n° 238 en brouillon, empilée sur la PR 226. Rien n'est poussé sur la branche d'assemblage de la 1.287. Ni fusion, ni release, ni ligne dans les Nouvelles.

Consigne : `plans de travail/CONSIGNE-2026-12-22-premiers-pas.md`, lot A. Décisions de Grégoire : 19 oct. (la fiche, dont l'écriture de la valeur d'aujourd'hui chez qui a déjà des données), 22 déc. 21 h 46 (QF1 : l'onglet Accompagnement reste), 22 déc. 21 h 47 (mots des deux invitations, « Ne plus proposer », titre et aide de la barre sans SOLO).

## Fait

**Les défauts (`js/preferences.js`).** `activerRai` et `afficherDescriptionsSOLO` valent `false` dans `DEFAUTS`. Deux préférences neuves, `invitationRaiMasquee` et `invitationSoloMasquee`, retiennent « Ne plus proposer ».

**Qui a déjà des données garde les deux allumées.** `migrerDefautsEteints1118()` tourne une fois au démarrage, la dernière des migrations, sous le drapeau `migrationPrefs_1118_defauts_eteints`. S'il existe au moins un trimestre réel (ni la démo), elle écrit `true` pour les seules clés ABSENTES. Un choix déjà enregistré, allumé ou éteint, n'est jamais touché. Une écriture refusée ne pose pas le drapeau : elle sera retentée.

**La démo.** Une clé absente s'y lit allumée (`valeurSansChoix`), sans rien écrire : les préférences sont globales, la démo ne doit pas décider pour le vrai trimestre.

**Les codex (`js/codex.js`).**
- À l'ouverture d'un codex d'avant la 1.288 (version absente ou illisible comptée comme ancienne) qui porte un trimestre réel, les deux clés absentes de ses préférences sont posées à `true` avant l'écriture. Si le fichier n'a aucune préférence, celles d'ici sont complétées.
- À la fusion, RàI et SOLO restent ceux d'ici, même quand on choisit les préférences de l'autre codex.

**Le panneau des réglages (`js/preferences-v2.js`, `index.html`).** Les deux cases ne sont plus cochées dans le HTML. `sauvegarderPreferencesV2` n'écrit RàI que par la case RàI et SOLO que par la case SOLO : avant, toucher n'importe quel réglage du panneau réécrivait les deux.

**Les invitations (`js/profil-etudiant-helpers.js`, `styles.css`).** Mots validés le 22 déc., inchangés.
- RàI, dans Suivi du groupe, à la place des barres du dépistage : bouton « Voir le réglage », puis « Ne plus proposer ».
- SOLO, dans le profil › Accompagnement, à la place de la carte SOLO : « Voir le réglage », « Voir mes grilles », « Ne plus proposer ».
- « Voir le réglage » ouvre Suivi › Dépistage sur la case concernée (le chemin `ouvrirOutilsObservation` du lot D).

**L'onglet Accompagnement du profil (QF1).** Il reste quand le RàI est éteint ; seule la carte RàI disparaît. La grille de cartes s'ajuste au nombre de cartes.

**La barre des patterns quand SOLO est éteint (A5).** Titre « Structure des apprentissages fondamentaux », aide « Progression sur tous les critères de ta grille de dépistage. » (validés le 22 déc.).

**L'Aide (`index.html`).** Deux phrases disaient « cochée au départ » : voir Textes, points 1 et 2.

**BACKLOG.** Fiche #1118 cochée « codé », pas en ligne.

## Source et stock

- **Source** : les défauts changent pour toute nouvelle installation.
- **Stock** : protégé par la migration (installations qui ont un trimestre réel) et par la règle des codex d'avant. C'est une écriture dans les préférences des gens, approuvée par Grégoire le 19 oct. pour cette fiche : elle pose la valeur qu'ils voyaient déjà, rien d'autre.
- **Stock non couvert, assumé** : une installation qui n'a QUE la démo, ou aucun trimestre, passe aux nouveaux défauts à la mise à jour. C'est la lecture de « nouvelles installations seulement » retenue par la consigne.

## Effets à connaître

- **Qui avait éteint le RàI retrouve l'onglet « Accompagnement » dans le profil** (QF1) : il était caché, il montre maintenant la carte SOLO ou son invitation.
- **Dans l'état « aucune donnée » du profil**, la carte SOLO suit maintenant la préférence ; avant, elle s'affichait toujours.
- **`enrichirPrefsV3DepuisTrimestres` (#429)** comparait aux défauts courants pour savoir si une valeur avait été choisie. Elle est figée sur ses défauts d'origine (`DEFAUTS_AU_429`), sinon le changement de défaut lui aurait fait écraser des choix.
- **`VERSION_DES_DEFAUTS_ETEINTS = '1.288.0'`** (`js/codex.js`) : si le lot sort sous un autre numéro, cette constante doit le suivre.

## Textes et suppositions (un seul lot)

**VALIDÉS par Grégoire le 23 déc. 2026, 19 h 42 (Toronto), les neuf, tels quels.** Tous étaient déjà au code : aucun changement à faire.

1. **Aide, carte RàI.** « …(Suivi › Dépistage), éteinte au départ dans une nouvelle installation. » remplace « …cochée au départ. »
2. **Aide, carte des options.** « Deux options, éteintes au départ dans une nouvelle installation, que tu coches si ta pratique en a l'usage. » remplace « Deux options, cochées au départ, que tu décoches si ta pratique n'en a pas l'usage. »
3. **Démo (S1 de la consigne).** RàI et SOLO s'y lisent allumés tant qu'aucun choix n'est enregistré ; un choix fait dans un vrai trimestre vaut aussi dans la démo.
4. **Sur un service** (centre d'aide, ortho) : aucune des deux invitations ne s'affiche.
5. **Codex d'avant la 1.288** : la règle « reste allumé » ne s'applique que s'il porte un trimestre réel ; un codex de démo seule suit les nouveaux défauts.
6. **Fusion de deux codex** : RàI et SOLO restent ceux d'ici, même si tu choisis les préférences de l'autre.
7. **Carte d'invitation SOLO** : sans titre de carte, le texte validé seul avec ses boutons.
8. **« Ne plus proposer »** : vaut pour toute l'installation (tous les trimestres), et rien dans l'interface ne ramène l'invitation ensuite. Le réglage reste dans Suivi › Dépistage.
9. **Installation qui n'a que la démo** au moment de la mise à jour : comptée comme nouvelle, donc éteinte hors de la démo.

## Trouvailles (inscrire et continuer, non corrigées)

- Sous la barre des patterns, deux infobulles de boutons disent encore « niveaux SOLO » et « dépistage SOLO » quand SOLO est éteint (`js/tableau-bord-apercu.js`). Mots lus par l'enseignant : à valider avant de changer.
- Dans le profil, l'historique dit « Les interventions RàI apparaîtront ici. » même quand le RàI est éteint (`js/profil-etudiant-sections-affichage.js`).
- Dans Suivi du groupe, quand le RàI est éteint et l'invitation refusée (ou sur un service), la carte du dépistage reste, vide.
- Sous la barre de performance du Suivi, la ligne « Distribution » ne s'écrit qu'avec SOLO allumé et la phrase sur le seuil de maîtrise qu'avec le RàI (conditions d'avant ce lot, `js/tableau-bord-apercu.js`). Une nouvelle installation ne les voit donc plus au départ.
- La Pratique guidée de « Lire ta classe » refuse de se lancer quand le RàI est éteint, avec sa phrase du 9 nov. (inchangée, comme la consigne le demande). Une nouvelle installation rencontre donc ce refus tant que la case n'est pas cochée.
- `pratique-restee-en-denotation-2026-12-04:57` est rouge sous Chromium sur la base.

## Essais

- **Vitest complet, depuis `tests/`** : 15 449 verts sur 15 450, rejoué après les derniers changements. Seul rouge : `sentinelle-anticache-fichiers-modifies`, l'état d'avant release (`release.mjs --build-only` le règle à l'assemblage ; il liste aussi les fichiers du lot D).
- **Banc neuf `tests/unit/sentinelle-1118-solo-rai-eteints.test.js`** (33 essais). Douze break-tests joués, tous observés rouges : défaut remis à `true`, garde « clé présente » retirée, drapeau ignoré, enrichissement #429 remis sur les défauts courants (les deux comparaisons ensemble ; une seule ne suffit pas à rougir), lecture de la démo, version du codex, fusion, sauvegarde du panneau, « Ne plus proposer », texte validé modifié, règle « aucune invitation sur un service ».
- **Cliquets touchés** : #467 (interpolations nues de `profil-etudiant-sections-affichage.js`, 98 → 101, trois fragments HTML fabriqués par le code, aucune donnée) ; complexité et #642 respectés.
- **Chromium, banc neuf `tests/integration/solo-rai-eteints-1118.spec.js`** : 5 essais verts. Douze captures (1180 et 820 px, clair et sombre) dans `/mnt/project-files/plan-1.288/lot-a/`.
- **Chromium, balayage complet** (537 fichiers, un processus par fichier, trois à la fois, `LANG=C.UTF-8`) : 54 fichiers avec au moins un rouge, dont 37 dans la liste connue du 19 déc. (`verdict-chromium/rouges-stables-2026-12-19.json`). Les 17 autres, rejoués seuls et comparés à la base (`59336a8`) :
  - **Sept comptaient sur RàI ou SOLO allumés, réglés dans l'essai** (la case est cochée par le montage, aucune assertion affaiblie), tous verts ensuite : `depistage-542-3c3-carte-structure`, `depistage-542-niveau-global-selon-pratique`, `echelle-reperes-maitrise-rendu`, `liste-colonnes-rechargement`, `lot-n4-spe-note-absente-cause`, `niveau-sans-seuils`, `parcours-7-lire-ta-classe-2026-11-09`.
  - **Un rouge laissé par le lot D, corrigé ici** : `depistage-542-3c3-carte-structure`, l'essai du #550 attendait encore « Outils d » dans le chemin écrit sur la carte ; il attend maintenant « Suivi › Dépistage ».
  - **Verts seuls (rouges par la charge du balayage)** : `critere-algorithmique-calculs-4a`, `evaluation-882-choix-niveau-ecrit-en-base`, `texte-troue-badges-dans-la-phrase`, `tampons-observation-lot-3-production`, `je-regarde-evaluer-2026-11-18`, `je-regarde-lire-ta-classe-2026-11-22`, `je-regarde-commentaires-2026-11-22` (rouge une fois seul, vert ensuite ; vert sur la base).
  - **Rouge sur la base aussi** : `pratique-restee-en-denotation-2026-12-04:57` (l'avertissement reste caché). Étranger au lot, non lu.
  - **Intermittents sur la base aussi** : `critere-algorithmique-calculs-4c:159` (une fois sur deux, des deux côtés) ; `presences-lot-d-enregistrement:164`, joué huit fois de suite : 3 rouges sur la branche, 1 sur la base. L'écart est trop mince pour conclure dans un sens ou l'autre ; l'essai tape une note puis recharge dans la seconde et demie, et rien dans ce lot ne touche l'enregistrement des présences (inférence, pas une preuve). À rejouer au verdict.
- **Non fait** : WebKit, Safari, iPad. À voir au verdict de l'assemblage.

## Pour l'assemblage

- Base de la PR : la branche du lot D, pas `main`.
- `js/codex.js` est aussi touché par le lot B de la 1.290.
- `VERSION_DES_DEFAUTS_ETEINTS` suit le numéro réel de la version.
- Numéros de fiches en double possibles avec les lots parallèles.
