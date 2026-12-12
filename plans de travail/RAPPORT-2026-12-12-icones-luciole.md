# Rapport du 12 déc. 2026 : les icônes de Luciole

> Branche `claude/sharp-bell-1y73ss`, partie de `main` à `e505416` (1.273.0). Elle porte le paquet déposé par
> Cowork (`9eb9da3`) et le rangement de `claude/nifty-lamport-sivsi4` (`873091466`, 63 icônes sans citation
> dans `icons/inutilisees/`), fusionné ici à la demande de Grégoire. **Fusion dans `main` demandée par Grégoire le
> 11 déc. au soir**, après le verdict WebKit de GitHub sur la branche (sa consigne : pas de fusion sans verdict).
> Numéro de version inchangé (1.273.0), rien au changelog ; build refait par `release.mjs --build-only` :
> `1211-2112`, pour que le bas de page dise si ce lot est en ligne.
> **Fait** : les 61 dessins du paquet rangés dans `icons/luciole/`, plus `processus` et `echelle` pour l'accueil de
> l'orthopédagogie (décision 3.1, tranchée par Grégoire) : 63 fichiers. Tous les usages remplacés selon « Icônes de Luciole -
> dessins arrêtés » (copies base64 comprises), menu du codex sans icônes et resserré, titre « Comparaison de codex »
> sans icône, compensations de taille retirées, 63 anciens fichiers rangés dans `icons/inutilisees/`, dossier de
> dépôt `plans de travail/icones-luciole-2026-12-11/` retiré, sentinelle neuve.
> **Portes terrain closes le 12 déc.** (relevé de Grégoire : 10 réussies, 0 échec). Décisions 3.2 (sans icône) et
> 3.3 (les six fichiers gardés rangés dans `icons/inutilisees/`) appliquées. **Reste** : rien pour ce lot.
> Portes : `PORTES-TERRAIN-2026-12-12-icones-luciole.md`.

## 1. Emplacement et nommage

`icons/luciole/<nom>.svg`, les noms du document tels quels (français, sans accent). Le sous-dossier sépare le jeu
de Luciole des fichiers hérités ; le script de publication copie `icons/` en entier, sous-dossiers compris
(`scripts/construire-publication.mjs`). Les 61 fichiers sont identiques, à l'octet, aux blocs de code du document
(mesuré avant le rangement). `processus.svg` et `echelle.svg` ont été ajoutés ensuite, au contenu exact transmis
avec la décision 3.1 (section « Accueil de l'orthopédagogie » du document).

## 2. Les remplacements faits

| Groupe | Ancien → nouveau | Où |
|---|---|---|
| Accueil | les neuf masques `ico-acc-*` deviennent onze classes nommées par fonction (`ico-acc-planifier`, `-groupe`, `-presences`, `-pratique`, `-resultats`, `-importer`, `-annoter`, `-observer`, `-profil`, `-interventions`, `-rencontres`) | base64 dans `index.html` ; `js/accueil.js`, `js/accueil-aujourdhui.js` |
| En-tête | signaler, soutenir, confidentialite, theme, reglages, assistance, aide, demo, menu | base64 dans `styles.css` (classes inchangées) |
| Partout | trash → supprimer (31 citations) ; icon-copy → copier (« Copier ») et cloner (« Cloner (lié) ») ; icon-pdf → exporter ; icon-book → guide ; icon-combo-chart → panneaux ; « Mode Annoter » : l'émoji crayon devient annoter.svg | `index.html`, 14 modules de `js/`, `styles.css`, `design-system.html` |
| Messages | check → succes ; cancel → erreur ; warning et high-priority → avertissement ; bulb → conseil ; info → information ; process (avatar de l'assistant) → pratique ; unavailable → vide | `js/utils-notifications.js`, masques `.icone-inline--*` de `styles.css`, `index.html`, `js/travaux-ui.js`, `js/profil-etudiant-sections-affichage.js` |
| Annotation 1 | les dix outils, Dupliquer → copier, annuler, retablir (palette et carte d'alignement) | `js/travaux-outils.js`, `index.html`, `design-system.html` |
| Annotation 2 | gear (« Personnaliser ») → reglages ; palettes Codes et Tampons ; library-2 → bibliotheque ; lock → verrouille (verrou) ou confidentiel (confidentialité) ; open-lock → deverrouille ; stopwatch, fit-to-width, collapse, drag, quatre chevrons, rotate, pipette | `js/travaux-outils.js`, `js/travaux-ui.js`, `js/evaluation.js`, `js/saisie-presences.js`, `js/import-export.js`, `js/profil-etudiant-sections-affichage.js`, `index.html` |
| Derniers usages | filing-cabinet → archiver (titre « Archiver », bandeau « Trimestre clos », `js/reserve-ouvrir.js`) ; export → exporter (« Extraire un codex data ») et importer (bandeau « Codex data chargé ») ; import → importer (« Choisir un fichier .zip ») ; plus → importer (zone de dépôt) ; downloading → exporter (« Télécharger .txt ») | `index.html`, `js/reserve-ouvrir.js`, `js/travaux-ui.js` |
| Retraits | les 14 icônes du menu du codex ; l'icône du titre « Comparaison de codex » | `index.html`, `styles.css` |

**Fermer** garde `icon-close-window.svg`, comme le document le dit.

**Le contournement CORS `file://` est gardé** : les masques de l'accueil, de l'en-tête et de l'icône d'aide
(`.icone-info-aide`, `css/accompagnement.css`) restent des copies base64. Les masques `.icone-inline--*` de
`styles.css` étaient des `url('icons/…')` : ils le restent, seul le chemin change.

**Compensations retirées** : le `mask-size: 82 %` du casse-tête et du téléchargement (accueil) et le cœur dessiné
à 19 px dans la case de 22 (menu de l'en-tête). Vu sous Chromium : les six icônes du menu ont la même taille.

**Menu du codex resserré** : plus de colonne d'icône, plus d'écart, rembourrage vertical de 10 à 6 px. La hauteur
de 44 px par ligne reste (cible tactile de l'iPad). Mesuré à 1280 × 900, sans codex ouvert : 220 × 423 px avant,
220 × 395 après. Seul « Mettre à jour dans un autre fichier… », sur deux lignes, gagne en hauteur.

**Jetons `?v=`** : les 27 fichiers JS et CSS modifiés passent à `20261211l`. Le jour est celui du build de `version.json` (`1211-1228`), que la sentinelle `sentinelle-anticache-fichiers-modifies` exige ; un premier jeton daté du 12 a été refusé par elle au pré-push. L'assemblage les rebumpera avec le build. Au build refait avant la fusion (`1211-2112`), `release.mjs` les a rebumpés : `20261211m` (`20261211n` pour `accueil-ortho.js`, déjà rebumpé par la décision 3.1), plus `main.js`, `init-inline.js` et `changelog-data.js`, qu'il reprend à chaque build.

## 3. Ce que la correspondance ne permettait pas de trancher

Posé pour finir le lot, et nommé. Le premier est tranché ; les deux suivants attendent Grégoire (portes 3.2 et 3.3).

1. **Accueil de la vue d'orthopédagogie** (`js/orthopedagogie/accueil-ortho.js`), absent du paquet. **Tranché par
   Grégoire le 11 déc.** : Dossiers → profil, Interventions → interventions, Processus (et Besoins, au centre
   d'aide) → `processus` (neuf), Échelle → `echelle` (neuf). Motif : chaque image provisoire (groupe, annoter,
   observer, resultats) avait déjà une autre fonction ailleurs. Les deux masques neufs sont copiés en base64 dans
   `index.html`, comme les autres `ico-acc-*` ; le commentaire du code porte la correspondance arrêtée.
2. **Titre « Plusieurs fichiers par étudiant »** (fenêtre des doublons) : il portait le classeur. Une boîte
   d'archives y aurait menti ; l'icône est retirée. **Confirmé par Grégoire le 12 déc. : sans icône.**
3. **Six anciens fichiers** (`icon-bug`, `icon-black-and-white`, `icon-tune`, `icon-pencil`, `icon-profile`,
   `icon-combo-chart`), d'abord gardés dans `icons/` parce que les deux référentiels de couleurs les affichent.
   **Grégoire a tranché le 12 déc. : rangés dans `icons/inutilisees/`.** Les deux référentiels de couleurs
   (`plans de travail/REFERENTIEL-COULEURS-*.html`) montrent désormais des cases vides à leur place, ce qu'il a
   accepté en choisissant ; leurs chemins n'ont pas été réécrits.
4. *Tranché par inférence, même image et même fonction* : le titre « Ouvrir une archive » → archiver ; le bouton
   « Voir le profil » de l'annotation → profil ; l'icône du système d'aide (`.icone-info-aide`) → information ;
   « Réglages spécifiques » de la préparation des copies → reglages.
5. *Hors de l'inventaire, non touchés* : les dessins écrits dans le code (Effacer la page, loupe de la carte, boutons
   de version des palettes, flèche des catégories de tampons, illustrations du matériel, chevron des menus de
   l'en-tête, engrenages de la boîte à outils) et les tampons d'`autocollants/`.
   **Trouvaille, inscrite (issue 2)** : la loupe de la carte d'alignement fait maintenant double emploi avec
   `processus.svg`. Elle sera revue avec les autres dessins écrits dans le code, pas dans ce lot.

## 4. Icons8

**Plus aucun fichier d'Icons8 de `icons/` ne sert à l'application.** Deux y restent (`icons8-anonymous-mask`,
`icons8-mind-map`), affichés seulement par les référentiels de couleurs. **En revanche, 19 tampons d'`autocollants/`
sont des fichiers d'Icons8 en usage** (palette Tampons) : la mention des crédits reste donc due. L'origine
d'`icon-close-window.svg`, gardée, n'est pas établie dans le dépôt (historique tronqué ; son format n'est pas celui
des exports d'Icons8).

## 5. Tests

- **Sentinelle neuve** `tests/unit/sentinelle-icones-luciole-copies.test.js` : les 63 fichiers suivent les normes
  (24 × 24, trait de 2, arrondi, `currentColor` seulement, un titre) ; chaque copie base64 est le fichier source à
  l'octet près (13 + 9 + 1) ; toute classe `ico-acc-*` citée dans `js/` a sa copie vérifiée dans `index.html` (garde
  ajoutée avec la décision 3.1 : aucun test ne couvre l'accueil de l'orthopédagogie, et une classe sans masque y
  rendrait une case vide) ; aucun chemin `icons/…` cité par l'application ne mène à un fichier absent ; aucun
  fichier de `icons/inutilisees/` n'est cité. **Éprouvée** : rouge sur une copie base64 altérée, un trait de 1,5,
  un chemin vers un fichier absent et un ancien fichier recité ; verte une fois les fichiers restaurés. Rééprouvée
  après l'ajout des deux fichiers : `echelle.svg` absent, copie de `processus` altérée, classe `ico-acc-echele` mal
  écrite, trait de 1,5 dans `processus.svg` ; chacune rougit, verte une fois restaurée. Les quatre outils de
  l'accueil ortho vus sous Chromium (cases insérées dans la vraie page, pas la vue montée).
- **Sentinelle des icônes suivies par git** : verte.
- **Tests mis à jour** (chemins des anciennes icônes) : 6 unitaires, 10 d'intégration (`import-cartouche-renommee-654` touché deux fois). `verrou-palette-annotation-1024`
  cherchait `img[src*="lock"]` : le motif devient `verrouille`, sinon le test serait passé à vide. Cinq autres
  specs, trouvées par la série Chromium puis par un balayage des anciens noms, visaient un dessin remplacé :
  `evaluation-926` (`icon-open-lock` → `deverrouille`), `barre-outils-carrousel-palettes` (`icon-profile` →
  `profil`), `palettes-entetes-meme-ordre` et `palettes-une-famille` (`icon-gear` → `reglages`), et
  `import-cartouche-renommee-654`, dont le filtre des icônes refusées par Chromium n'admettait que `icons/x.svg` :
  il admet maintenant `icons/luciole/x.svg`, ce sous-dossier seul. Vertes sous Chromium (25 + 4) ; `evaluation-926`
  rougit avec l'ancien motif. `palette-annotation-disposition` cherche encore `icon-line-width` : c'est une
  absence vérifiée (l'icône a quitté la palette avant ce lot), laissée telle quelle.
- **Vitest** : 1 072 fichiers, 14 341 tests verts, au pré-push de `3360a0b`.
- **Playwright, verdict WebKit de GitHub** (run à la demande 48918231825, sur `ccf77021d`, avant la fusion) : **rouge, sans rouge propre au lot**. 2 164 essais ; les 27 specs « nouvellement rouges » contre la baseline Linux l'étaient toutes déjà au dernier push de `main` (`360c4ae3b`, run 48885233885, 38 rouges). Le verdict WebKit du Mac n'a pas été pris (WebKit absent du conteneur).
- **Playwright sous Chromium, avant** : WebKit absent du conteneur, verdict non pris ici. À titre indicatif, sous Chromium, les 61 specs
  qui touchent les icônes, le menu du codex, l'en-tête ou les palettes (375 essais) : 326 passés, 26 sautés,
  23 échoués. Chaque échec a été rejoué sur `main` (`e505416`) sous Chromium :
  - 19 échouent aussi sur `main` : ils tiennent à Chromium (sélecteur de fichiers, barre de défilement), pas à ce
    lot (`bulle-et-bandeau` ×4, `bulle-sur-telephone`, `codex-1012` ×2, `codex-1182`, `codex-1186` ×2,
    `en-tete-epure` ×3, `lot-i-bis` ×2, `lot-j0-bis`, `nous-faisons-recevoir`, `parcours-2-ma-classe`,
    `parcours-fleches` :425) ;
  - 2 étaient du lot : `import-cartouche-renommee-654`, corrigé (ci-dessus) ;
  - 2 passent seuls sur la branche (`je-regarde-recevoir` :99, `parcours-fleches` :315) : ils ont échoué pendant
    que `main` tournait à côté, sous la charge.
