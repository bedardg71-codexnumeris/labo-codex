# Rapport : les vignettes d'un trimestre revenu (#1026, lot C de la 1.295)

23 déc. 2026, Fable, dans le nuage. Consigne : `CONSIGNE-2026-12-23-un-codex-qui-se-rouvre.md`, lot C seul.
Branche `lot/1.295-c-vignettes-trimestre-revenu-2026-12-23`, partie de l'assemblage 1.287.0 (31f59b7).
Ni release, ni ligne aux Nouvelles, ni `codex.js`. Le jeton `?v=` de `travaux-stockage.js` n'est pas changé (`release.mjs` le refait).

## Ce qui change (un seul fichier de l'app : `js/travaux-stockage.js`)

1. `genererMiniaturePDF` libère ce qu'elle ouvre, que le rendu réussisse ou non : la page (`cleanup`), le document
   PDF.js (`destroy`) et les deux canevas (ramenés à 0 × 0). `genererMiniatureImage` vide aussi son canevas.
   Tous les appelants en profitent (import, fusion, modélisation) : même résultat rendu, rien d'autre ne change pour eux.
2. `chargerThumbnailsConteneur` confie chaque emplacement resté sans vignette à une file :
   - seulement ce qui est à l'écran (IntersectionObserver), une vignette à la fois, la main rendue au navigateur entre deux ;
   - l'icône du type reste tant que la vignette n'est pas prête ;
   - un échec (fichier absent, PDF illisible) est retenu jusqu'au rechargement de la page : pas de boucle ;
   - jamais pour une production aux archives (`ReserveCopies.estAuxArchives`), exportée, manquante, sans fiche, ou d'un type sans aperçu ;
   - un emplacement qui quitte l'écran (défilement, section cachée, rendu refait) sort de la file.
   La vignette refaite est rangée comme à l'import (`thumbnail_<id>`) : elle ne se refait qu'une fois.

Aucun texte neuf à l'écran. Aucun écran modifié : les sept appelants de `chargerThumbnailsConteneur` en héritent.

## Source ou stock ?

Les deux, sans geste d'office : rien n'est refait au démarrage ni au retour du trimestre. Une production déjà revenue
sans vignette (le stock) reçoit la sienne la première fois qu'elle est affichée. Cela écrit des clés `thumbnail_<id>`
(globales, dérivées du fichier, les mêmes qu'à l'import) ; un trimestre clos ne les refuse donc pas.

## Suppositions (décidées seul, à corriger au besoin)

- S1. Une production « exportée » ou « manquante » n'est pas tentée, même si son fichier se trouvait là.
- S2. Les fiches de la corbeille ne sont pas refaites (`obtenirFichierParId` ne lit que les productions du trimestre affiché).
- S3. Un échec n'est retenu qu'en mémoire : après un rechargement, la production est tentée une fois de plus.
- S4. Sans IntersectionObserver, rien n'est refait (tous les navigateurs visés l'ont).
- S5. En démo, la file agit comme ailleurs ; les vignettes de la démo sont retirées avec elle (demo-activation.js).

## Vérifié

- Banc neuf `tests/integration/1026-vignettes-refaites-a-l-affichage.spec.js`, 4 essais verts sous Chromium :
  visible seulement et une à la fois (jamais deux documents PDF ouverts, chacun détruit) ; écartées sans lecture de
  fichier ; échec non retenté sur trois rendus ; file arrêtée quand l'écran est caché, reprise au retour.
  Épreuve inverse : sans le `destroy` et sans la mémoire des échecs, les 4 rougissent.
- Vitest : 15 393 verts (1 128 fichiers).
- Mémoire, 394 PDF fictifs de 1,9 Mo, Chromium sans écran (`tests/mesures/vignettes-394.mjs`) :
  à l'affichage, la mémoire résidente oscille entre 1 119 et 1 223 Mo du 66e au 394e, sans pente (départ 896,
  1 032 au repos) ; premier écran rempli en 1,9 s ; 25 s pour faire défiler les 394.
  D'affilée (mode « tout ») : 105 Mo retenus avant le lot, 61 Mo après.

## Non vérifié

- **Safari du Mac et iPad : rien n'a été vu.** Le défaut d'origine (1,36 Go retenus) était dans le processus graphique de
  WebKit ; Chromium ne le reproduit pas, même avant le lot. La mesure d'ici dit « stable », pas « réparé sous WebKit ».
  À mesurer sur le Mac : `node mesures/vignettes-394.mjs` ne lance que Chromium ; le geste réel (faire revenir un
  trimestre, ouvrir « Productions reçues », défiler) avec le Moniteur d'activité reste la preuve.
- `profil-travaux-761-vignette-mene-a-la-visionneuse` est rouge sous Chromium avant comme après (erreur de console
  propre à `file://`), donc non concluant ici.
- Le banc neuf remplace `db.getBlob` par un magasin en mémoire (WebKit éphémère de Playwright) : il devrait passer au
  verdict WebKit, non joué.
