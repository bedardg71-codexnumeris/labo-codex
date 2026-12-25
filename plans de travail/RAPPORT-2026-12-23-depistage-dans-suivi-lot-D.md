# Rapport : lot D de la 1.288, Labo › Observation passe à la fin de Suivi (#1381)

23 déc. 2026, codage Fable dans le nuage. Branche `lot/1.288-d-depistage-dans-suivi-2026-12-23`, partie de `assemblage/1.287.0-2026-12-23` à `31f59b7` (la 1.287.0 n'est pas encore en ligne ; Grégoire a accepté de coder avant, 23 déc., 16 h 20, Toronto). Rien n'est poussé sur la branche d'assemblage. PR en brouillon ; ni fusion, ni release, ni ligne au changelog. Le Mac n'a pas été sollicité.

Consigne : `plans de travail/CONSIGNE-2026-12-22-premiers-pas.md`, lot D (copiée dans le dépôt par ce lot). Décisions de Grégoire du 23 déc. : 8 h 36 (le déplacement), 8 h 37 (le nom « Dépistage », l'accord pour `js/config.js` et `js/navigation.js`, pour ce seul déplacement), 8 h 42 (l'infobulle de la page et le lien « Régler le dépistage »).

⚠ **Si la 1.287 reçoit un correctif avant sa mise en ligne**, il faudra le reprendre dans cette branche. Le lot A (#1118) s'empile sur celle-ci.

## Fait

**La navigation (zones protégées, pour ce déplacement seulement).**
- `js/config.js` : l'entrée `accompagnement` (« Observation ») quitte `labo` ; `depistage` (« Dépistage ») ferme `suivi`. Suivi : Groupe, Étudiant·es, Présences, Profils, Interventions, Services d’aide, Dépistage. Labo : Animation, Exploration, Études, Bilan, Suivi longitudinal.
- `js/navigation.js` : la table des infobulles (`suivi-depistage` → `nav-suivi-depistage`) et l'initialisation (`initialiserPreferencesV2`, la même qu'avant) suivent. Rien d'autre n'y change.
- Identifiant : `labo-accompagnement` devient `suivi-depistage`. Aucun alias gardé (zéro dette). C'est un identifiant d'écran : rien n'est rangé sous lui dans les données.

**La page (`index.html`).** Le bloc déménage tel quel à la fin de la section Suivi. Seuls changent son identifiant et son titre masqué (« Outils d'observation » → « Dépistage »). Les réglages, leurs identifiants (`v2-pref-…`, `v2-seuil-…`), leurs clés et le sommaire « Sur cette page » sont inchangés.

**Ce qui mène à la page.**
- `ouvrirOutilsObservation` (`js/tableau-bord-apercu.js`) : `naviguerVers('suivi', 'depistage')`. C'est le chemin commun des liens « Régler le dépistage » (Suivi du groupe, deux cartes du profil), du lien de la grille de dépistage, et des futures invitations du lot A.
- Accueil : le lien « Guides pédagogiques » (`js/accueil.js`) ouvre `suivi|suivi-depistage`.
- Parcours « Lire ta classe » : l'étape 5 reconnaît la page par son nouvel identifiant (deux endroits). La phrase du lieu, que le moteur lit dans le menu, dit maintenant « Tu es dans « Suivi », à l'onglet « Dépistage » ».
- Compteur de pages (`js/mesure-usage.js`) : `/etendue/labo/observation` devient `/etendue/suivi/depistage`. La série recommence à zéro sous ce nom.

**L'Aide (`index.html`).** Les cartes « Options configurables : RàI et SOLO » et « Configurer la grille de critères pour le dépistage » passent, mot pour mot, de l'Aide du Labo à la fin de l'Aide du Suivi (après « Les rencontres… », l'ordre des sous-onglets). Vue d'ensemble du Labo : voir « À valider ».

**BACKLOG.** Fiche #1381 inscrite (aucune n'existait), cochée « codé », pas en ligne.

## Effets à connaître

- **Labo s'ouvre maintenant sur « Animation »** : Observation était sa première page, celle qui s'ouvrait avec l'onglet.
- **Sur un service**, « Dépistage » reste visible dans Suivi, comme la page l'était dans Labo (supposition S4). Suivi y montre six onglets (sans « Interventions »), sept sur un cours.
- **Le bandeau « Codex data chargé »** est propre à la section Labo : il ne coiffe plus la page des réglages. Les réglages ne lisaient pas le codex data ; je n'y vois pas de perte, je le signale.
- **Stock** : rien n'est écrit chez personne, aucune clé ne change de nom. Source seulement.

## Mesures

- **Sept sous-onglets de Suivi à 820 px (iPad en portrait)** : une seule ligne, 699 px de boutons, du pixel 43 au pixel 767 sur 820 ; ni la barre ni la page ne défilent de côté. À 1180 px : même largeur, centrée (223 à 947). Mesuré sous Chromium ; Safari et l'iPad restent à voir à l'assemblage. Marge restante à 820 px : 53 px de chaque côté, donc peu de place pour un huitième onglet.
- **`guides-pedagogiques.js`, guide ACP** : la phrase « L'unité d'affichage peut être configurée dans … : périodes (par défaut), heures, ou les deux. » nomme la page. Vérifié, comme la consigne le demandait : **aucun contrôle de ce genre n'existe sur la page**, ni ailleurs dans `js/` (aucune préférence d'unité). La phrase était donc déjà fausse avant le lot. Je n'ai changé que le chemin ; voir « À valider », point 5.

## Textes

### Validés par Grégoire (23 déc., 8 h 42), posés tels quels
- Infobulle de l'onglet : « Les réglages du dépistage : la grille suivie, les seuils, SOLO et RàI. »
- Lien : « Régler le dépistage » (Suivi du groupe, deux cartes du profil). La bulle 5 du parcours « Lire ta classe » dit « Touche « Régler le dépistage » ».
- Titre masqué de la page : « Dépistage ».

### Remplacement mécanique du chemin (consigne D3)
« Labo › Observation », « Labo → Observation », « Labo > Observation », « Labo › Outils d'observation », « Labo → Outils d'observation » deviennent « Suivi › Dépistage », avec « › ». Dans les textes lus à l'écran :
- `index.html` : 14 lignes (Aide : Commencer, Conception, Suivi, Référence ; FAQ ; l'infobulle du lien de Suivi du groupe) ;
- `js/accompagnement-contenu-terme.js` : 4 (dont « Suivi › Dépistage › Micro-données ACP › Seuils d’interprétation », où les deux « > » qui suivaient passent aussi à « › ») ;
- `js/guides-pedagogiques.js` : 2 ; `js/parcours-lire-ta-classe.js` : 2 refus et la bulle ; `js/profil-etudiant-helpers.js` : 3 (les messages d'une grille de dépistage absente et l'infobulle de leur bouton, dont les textes du lot B de la 1.286) ; `js/profil-etudiant-sections-affichage.js` : 2 infobulles ; `js/grilles.js`, `js/interventions.js`, `js/preferences.js`, `js/codex.js` : 1 chacun ; `js/rapprochement-criteres-mesure.js` : 1 (message de console).
- Les commentaires du code suivent aussi. Les Nouvelles publiées (`js/changelog-data.js`) ne sont pas touchées.

### Validé par Grégoire le 23 déc. 2026 à 17 h 06 (Toronto)
Les six points ci-dessous, d'un seul mot (« validé »). Les points 4 et 5 sont inscrits au code depuis : l'infobulle proposée remplace la forme mécanique, et la phrase du guide ACP est retirée.

1. **Infobulle de l'onglet Labo** (`nav-labo`), où « observation » est retirée de l'énumération :
   « Analyser ta démarche et animer ta classe : animation, exploration des pratiques, études, bilan réflexif et suivi longitudinal. »
2. **Infobulle de l'onglet Suivi** (`nav-suivi`). Elle disait : « L'onglet « Suivi » regroupe le portrait du groupe : liste des individus, profil étudiant·e, interventions RàI et laboratoire d'analyse. » Proposé, en ne changeant que la fin :
   « L'onglet « Suivi » regroupe le portrait du groupe : liste des individus, profil étudiant·e, interventions RàI et réglages du dépistage. »
3. **Aide › Labo, vue d'ensemble** : « Le Labo a cinq sous-onglets. » (au lieu de six), et la ligne « Observation » retirée de la liste. Aucun mot neuf.
4. **Infobulle des trois liens « Régler le dépistage »**. Le remplacement mécanique donne : « Ouvrir Suivi › Dépistage, où se règlent le dépistage et ses seuils ». « Dépistage » y revient deux fois. Proposé : « Ouvrir Suivi › Dépistage, où se règlent la grille suivie et les seuils ». Le code porte pour l'instant la forme mécanique.
5. **Guide ACP**, la phrase sur l'unité d'affichage (voir « Mesures ») : elle promet un réglage qui n'existe pas. Je propose de la retirer. Le code la garde, avec le nouveau chemin.
6. **Aide › Suivi** n'a pas de vue d'ensemble qui énumère ses sous-onglets : aucune ligne « Dépistage » à y ajouter. Les deux cartes déplacées y décrivent la page.

Non touché, parce que c'est le lot A : la carte « Options configurables » dit « Deux options, cochées au départ » et l'Aide dit de la case RàI qu'elle est « cochée au départ ».

## Suppositions
- **S4** (consigne) : sur un service, la page reste visible dans Suivi.
- Les deux cartes d'aide se rangent **à la fin** de l'Aide du Suivi, parce que « Dépistage » est le dernier sous-onglet (la règle d'ordre que tiennent les sentinelles de l'Aide).
- Le nom de la fonction `ouvrirOutilsObservation` et de l'action `data-action` du même nom reste : c'est un nom de code, que le lot A appelle (consigne A3). Le renommer toucherait trois fichiers et le lot A sans rien changer à l'écran.
- Numéro de fiche : **#1381**, le premier libre sur la base (#1380 est la dernière). Si un autre lot codé en parallèle a pris le même, l'assemblage renumérote.

## Essais

- **Vitest complet** : 15 417 essais verts sur 15 417 (1 129 fichiers), passe entière jouée sur le sommet de la branche. La passe d'avant avait 2 rouges, deux cliquets que mes deux fichiers neufs faisaient monter (découpes par `indexOf`, pauses fixes) ; corrigés dans ces fichiers (`tranche()`, attentes sur une condition). 29 essais de 21 sentinelles suivaient l'ancien chemin, l'ancien identifiant ou l'ordre des onglets : chemin, identifiant et listes mis à jour, chacun avec sa note « ↻ 1.288, lot D ». Trois cas ne sont pas de simples changements de chemin, je les nomme :
  - `sentinelle-aide-2026-10-28-lot-4` : « `rencontres` ferme l'Aide du Suivi » devient « `rai-solo` la suit » (les deux cartes déplacées viennent après elle) ;
  - `vue-simple.test.js` : réempreinte des deux fichiers protégés (config `19c07bd2…`, navigation `589b040a…`), avec la note d'autorisation ;
  - `_helpers/titres-longs.js` : « Outils d'observation » n'est plus un titre long de Labo ; les textes validés avant le lot se relisent avec « Labo › Observation » lu « Suivi › Dépistage ».
- **Banc neuf, Vitest** : `tests/unit/sentinelle-1381-depistage-dans-suivi.test.js`, 22 essais, 5 break-tests joués (journal en fin de fichier). Il tient entre autres : plus aucune mention de l'ancien chemin dans `js/` (286 fichiers, commentaires écartés par l'analyseur) ni dans `index.html`, hors Nouvelles.
- **Banc neuf, Chromium** : `tests/integration/depistage-dans-suivi-1381.spec.js`, 5 essais verts : la page s'ouvre depuis Suivi et a quitté Labo ; chaque lien y mène (Suivi du groupe, grille de dépistage, accueil) ; un réglage changé tient après un rechargement ; sept onglets sur une ligne à 820 et à 1180 px. Captures à 1180 et 820 px, clair et sombre : `/mnt/project-files/plan-1.288/lot-d/`.
- **Chromium, écrans touchés** (14 fichiers, 72 essais joués) : 67 verts, dont le parcours « Lire ta classe » en entier (9 essais), les 38 pages sans emboîtement, le lot E3, les seuils, la réponse du groupe, #1195, #1237.
  - 5 rouges, **tous rouges aussi sur la base, sans le lot** (rejoués sur un arbre de `31f59b7`) : `aide-lot-2c-bis-1152` (la recherche de l'Aide, mot « report »), trois essais de `en-tete-epure` (mesures de largeur propres à Chromium), `je-regarde-lire-ta-classe` à 1180 × 820 (le modèle d'« Évaluer », `#productionCartouche` ; rouge deux fois sur deux sur la base rejouée seule, vert une fois dans une passe groupée : intermittent).
- **Non fait** : WebKit et iPad (à l'assemblage). Les essais Playwright qui ne nomment pas la page n'ont pas été joués.

## Pour l'assemblage
- Deux fichiers protégés changent : relire le diff de `js/config.js` (deux blocs) et de `js/navigation.js` (trois blocs).
- `index.html` : le diff est gros parce qu'un bloc de 297 lignes change de place ; `git diff --color-moved` le montre déplacé sans retouche, sauf la ligne de l'identifiant et celle du titre.
- À l'iPad : la barre de Suivi à sept onglets en portrait, et le parcours « Lire ta classe », étape 5.
