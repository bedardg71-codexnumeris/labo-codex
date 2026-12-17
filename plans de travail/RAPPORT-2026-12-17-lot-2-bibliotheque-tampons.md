# Rapport du lot 2 de la 1.280 : la bibliothèque de tampons montre tout

17 décembre 2026, session Fable dans le nuage. Branche `lot/bibliotheque-tampons-montre-tout-1.280`, partie de `main` `51a4fe6` (1.279.0). PR en brouillon vers `main`, ni fusion ni release.
Cadrage : `plans de travail/CADRAGE-2026-12-17-lot-2-bibliotheque-tampons.md` (copie de celui du projet). Décisions de Grégoire du 17 déc. (15 h 27 à 15 h 29, Toronto) : « Retrouvés » oui ; copies exportées avant la 1.279 figées au premier chargement ; #1183 hors du lot.

## 1. Ce qui est fait

**2a. La colonne de droite lit le catalogue** (`js/tampons-bibliotheque.js`). « Dans ta bibliothèque » montre les tampons fournis, tous les tampons à soi (retirés de la palette compris) et les imports pas encore utilisés. Un tampon retiré porte « Retiré de ta palette » et « ← Utiliser dans ma palette », qui le remet sans entrée gardée. « Garder dans ma bibliothèque », « Tout garder dans ma bibliothèque » et « ✓ Aussi dans ta bibliothèque » sont retirés, avec leur code (`partagerTampon`, `partagerCategorie`, `ajouterALaBibliotheque`). « Supprimer de ma bibliothèque » ne reste que sur un import pas encore utilisé ; un tampon du catalogue y a « Exporter ». Rien n'est écrit pour montrer le catalogue ; une entrée gardée avant ce lot reste en base, non lue quand son tampon est au catalogue.

**2b. #1166** (`js/travaux-outils.js`, `declarerDessinTampon`). « Utiliser » range le dessin dans `personnalisationObservations[id].imageBase64`, là où la palette le lit. Seule une donnée d'image est acceptée ; un dessin déjà rangé n'est pas remplacé. Les dessins restés dans `tamponsImages` sont lus en repli pour un tampon à soi sans dessin (palette, copie, figé), sans réécriture.

**2c. « Retrouvés »** (`reprendreStockDesTampons`, au premier chargement). Un tampon posé sur une copie, sans définition, dont il reste un nom (repris, ou gardé au registre `tamponsRetires`) ou un dessin, reçoit une définition `{ categorie: 'retrouves', nomCategorie: 'Retrouvés', retire: true }`. Sans nom ni dessin, rien n'est créé. Il est de nouveau peint sur les copies, et la bibliothèque le montre sous « Retrouvés ». Une notification le dit, une fois.

**2d. Copies exportées avant la 1.279.** Une copie marquée exportée (`dateExport`, ou `blobStatut: 'exporte'`), sans `tamponsFiges`, reçoit son figé calculé avec les réglages de ce jour-là. Une copie déjà figée (1.279) ou jamais exportée n'est pas touchée.

La reprise (2c puis 2d) court une fois par appareil, sous le témoin `_migration_tampons_stock_1280` (clé d'appareil), sur tous les trimestres présents dans la base, clos compris (écriture de la machine, comme `migrerIdsActionsRLO`), jamais dans la démo ni sur ses clés. Un second chargement n'écrit rien.

`docs/DATA-OWNERSHIP.md` porte les trois lignes (témoin, `tamponsImages`, `bibliothequeTampons`). L'Aide (`index.html`) est mise à jour.

## 2. Choix techniques, décidés seul

1. **Le figé du stock est daté de l'export de la copie**, pas du jour de la reprise (`date` et `figeLe` = `dateExport` ; à défaut `2026-12-17T00:00:00.000Z`). Motif : le Mac et l'iPad font chacun la reprise ; avec la date du jour, chaque copie figée aurait différé d'un appareil à l'autre et la fusion du codex aurait montré un conflit par copie. Aux mêmes réglages, les deux appareils écrivent maintenant la même chose (banc).
2. **Un tampon « retrouvé » reste sous « Autres tampons » dans ce que l'élève lit** (rétroaction, synthèse, figé), comme avant d'être retrouvé. « Retrouvés » est un mot de la bibliothèque seulement.
3. **« Exporter ta bibliothèque »** emporte tout ce que la bibliothèque montre : les tampons fournis (nom et dessin du moment), les tampons à soi (retirés compris) et les imports pas encore utilisés. REVU le 17 déc. 17 h 26 (Grégoire : « mes tampons personnels sont les tampons fournis ») : le premier jet laissait les fournis hors de l'export. L'import ne reprend plus un tampon que le catalogue connaît déjà.
4. **Correction dans le lot** : « Utiliser » sur un tampon à soi dont la catégorie a disparu changeait sa catégorie en base, mais pas en mémoire ; la palette ne l'offrait qu'après un rechargement (vu au banc du navigateur sur un « retrouvé »). `chargerTamponsPersonnalises` relit maintenant la catégorie.

## 3. Textes à l'écran neufs, à valider

- **L2-1** Phrase de la colonne de droite : « Tous tes tampons : ceux fournis, ceux que tu as créés, ceux que tu as importés. »
- **L2-2** Ligne d'un tampon retiré : « Retiré de ta palette » (« Intégré · Retiré de ta palette » pour un fourni).
- **L2-3** Nom de la catégorie, dans la bibliothèque : « Retrouvés ».
- **L2-4** Notification au premier chargement : « Un tampon retrouvé » / « N tampons retrouvés », puis « Il était posé sur des copies, sans être dans tes tampons. Tu le trouves dans ta bibliothèque de tampons, sous « Retrouvés ». » (au pluriel : « Ils étaient posés… Tu les trouves… »).
- **L2-5** Nom d'un tampon retrouvé dont il ne reste que le dessin : « Sans nom ».
- **L2-6** Aide, « La bibliothèque » : « La bibliothèque des tampons, dans la palette « Tampons », a aussi deux colonnes. « Dans ta palette » : les tampons que tu poses dans Annoter, pour tous tes trimestres. « Dans ta bibliothèque » : tous tes tampons, ceux fournis, ceux que tu as créés et ceux que tu as importés ; rien ne s'y garde à la main. Un tampon retiré de ta palette y reste, marqué « Retiré de ta palette », et « ← Utiliser dans ma palette » le ramène. »
- **L2-7** Erreur de « Exporter ta bibliothèque » sans tampon à soi : « Aucun tampon à toi à exporter » (titre inchangé : « Aucune donnée »).

Retirés : « Garder dans ma bibliothèque », « Tout garder dans ma bibliothèque », « ✓ Aussi dans ta bibliothèque », « Les tampons que tu gardes pour les retrouver ou les partager. », « Ta bibliothèque est vide. Garde-y un tampon… ».

## 4. Suppositions et limites, nommées

1. **Poids, non mesuré sur les données de Grégoire.** Le figé répète le dessin (image en base64) d'un tampon à soi dans chaque copie exportée qui le porte. Le lot T le faisait copie par copie, à l'export ; 2d le fait d'un coup pour tout le stock. `fichiersTravaux` pèse déjà environ 3,8 Mo chez lui. À mesurer avant la mise en ligne, en lecture seule, dans la console du Mac : `JSON.stringify(travauxOutils.copiesExporteesAFiger()).length` (octets ajoutés) et `travauxOutils.tamponsARetrouver()` (les tampons qui seraient retrouvés). Ces deux fonctions n'écrivent rien.
2. **Conflits possibles à la fusion.** Le figé garde la teinte de la catégorie, et les couleurs des catégories sont un réglage de l'appareil (#1183, hors du lot). Si elles diffèrent entre le Mac et l'iPad, les copies figées des deux côtés diffèrent et la fusion montre un conflit par copie touchée. Même chose si les deux appareils n'avaient pas les mêmes noms, dessins ou phrases au moment de leur reprise. Inférence : non mesuré sur ses appareils.
3. **« Exportée » se lit par la marque de la copie.** Les marques d'avant le 16 sept. 2026 ne sont pas fiables (#892) : une copie marquée à tort est figée quand même, et le resterait à son vrai export (S4 : un tampon figé garde son figé).
4. **Une fois par appareil.** Une copie ou un tampon qui arrive ensuite d'un appareil resté en 1.279 (codex), ou d'une archive de la Réserve, n'est pas repris. Les trimestres aux archives ne sont pas dans la base : non touchés.
5. **« Utiliser » sur un « retrouvé »** le met dans « Analyse » (règle du lot T pour une catégorie disparue). Ni sa catégorie d'origine ni sa phrase ne sont reconstituées ; une phrase restée dans `retroactionsObservations` continue d'être lue.
6. **Un tampon à soi effacé avant la 1.279 mais gardé dans la bibliothèque**, sans reste de nom ni de dessin dans les réglages, paraît comme un import pas encore utilisé (« Utiliser » le ramène avec son dessin ; « Supprimer » reste offert).
7. **À gauche, un tampon à soi ne se retire toujours pas depuis la bibliothèque** (seulement depuis la fenêtre des tampons). Inscrit, pas fait : hors du cadrage.
8. **#1183** : hors du lot (décision). **BACKLOG** : la case de #1166 n'est pas cochée ici ; à cocher à l'assemblage.

## 5. Vérifications

- **Vitest complet** (depuis `tests/`) : 1 096 fichiers, 14 748 essais verts.
- **Banc neuf Vitest** `tests/unit/sentinelle-bibliotheque-tampons-montre-tout-1-280.test.js` : 24 verts. Contre-épreuve sur le code de `main` : 24 rouges. Réserve : le harnais appelle la reprise à chaque chargement ; sur `main` cette fonction n'existe pas, donc plusieurs essais rougissent faute de la fonction et non par un comportement contraire.
- **Banc neuf Playwright** `tests/integration/bibliotheque-tampons-montre-tout-1-280.spec.js` (Chromium) : 3 verts (retrouvé et repeint après un vrai rechargement, copie figée qui ne suit plus les réglages, second chargement sans écriture, dessin d'un import dans la palette).
- **Essais existants mis à jour (↻ notés dans chaque fichier)** : `bibliotheque-deux-colonnes-1158` (les essais de « Garder » affirment son absence et ce qui le remplace), `tampons-bibliotheque-ordre-alphabetique`, `tampons-jamais-effaces-figes-1-279` (plus besoin de « garder d'abord »), `tampons-masques-bibliotheque-1216` et `tampons-observation-lot-1-regler` (l'entrée se lit dans le fichier exporté), `lot-f-gestes-hors-temoin`, `sentinelle-tampons-retirer-de-ma-palette-2026-12-14`.
- **Voisins Playwright sous Chromium** : 1158, ordre alphabétique, 1.279, lot F, carrousel des palettes, 1216, observation lot 1 : verts, sauf trois essais rouges aussi sur `main` sous Chromium (rejoués sur `main` : 1216 « a et b » et « b après un rechargement » ; lot 1 « cocher, écrire un critère, décocher »).
- **Complexité** : trois fonctions passaient au-dessus de 15 ; découpées, le compte reste à 420.

**Non vérifié** : WebKit et l'iPad (le nuage n'a que Chromium), donc le verdict du Mac reste à jouer ; les données réelles de Grégoire (poids, nombre de tampons retrouvés, conflits à la fusion).
