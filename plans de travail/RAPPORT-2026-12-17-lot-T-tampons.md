# Rapport du lot T de la 1.279 : un tampon supprimé n'est plus effacé, la copie exportée fige ses tampons

17 décembre 2026, session Fable dans le nuage. Branche `lot/tampons-jamais-effaces-figes-export`, partie de `main` `a1e4b9de` (1.278.0). PR en brouillon vers `main`, ni fusion ni release.
Consigne : `plans de travail/CONSIGNE-2026-12-17-lots-1.279.md` (branche `plan/consigne-1.279`), section du lot T et règles communes.

## 1. Ce qui est fait

**T1 : tarir.** Aucun geste des réglages n'efface plus la définition d'un tampon à soi.

- « Supprimer » un tampon, supprimer sa catégorie, « Réinitialiser », importer un jeu qui ne le contient pas : la définition reste dans `tamponsPersonnalises` (avec le nom de sa catégorie d'alors, `nomCategorie`), son dessin et son nom repris restent dans `personnalisationObservations`, sa phrase dans `retroactionsObservations`. Sa définition porte la marque `retire: true` : il sort de la palette et de la fenêtre de réglage.
- La copie où il est posé continue de le peindre après rechargement, à l'écran comme dans le PDF, et la rétroaction garde sa phrase.
- Dans la bibliothèque, « Utiliser » sur une entrée dont le tampon est retiré le remet dans la palette (lève le masque) au lieu d'en créer un double. Si sa catégorie n'existe plus, il revient dans celle de l'entrée, sinon dans « Observations ».
- À l'enregistrement de la fenêtre, la phrase d'un tampon que la fenêtre ne montre pas est gardée (avant, l'objet était reconstruit à partir des seuls champs affichés).

**T2 : figer à l'export.** `travauxStockage.marquerExporte` écrit sur la ligne de la copie (`fichiersTravaux[].tamponsFiges`) le nom, la phrase, le dessin, la catégorie et son nom, pour chaque tampon posé sur la copie. Tous les lecteurs passent par un seul résolveur (`js/travaux-outils.js`) : tampon présent dans le figé, version figée ; sinon, réglages du moment.

- Lecteurs branchés : le rendu à l'écran (`travaux-annotation.js`), le PDF (`travaux-export-pdf.js`), l'archive (`travaux-archivage.js`), la copie de référence (`travaux-reference.js`), la rétroaction (`evaluation-retroaction.js`) et la synthèse (`synthese-retroaction-data.js`).
- Copie verrouillée non exportée : aucun figé, elle suit les réglages (règle du 17 déc.).
- Ré-export (S4) : un tampon déjà figé garde son figé ; un tampon posé depuis est figé aux valeurs du moment.
- Copies exportées avant la 1.279 : aucun figé, rien n'est écrit au chargement. Elles suivent les réglages comme aujourd'hui (stock, visé 1.280).
- Le figé voyage avec la ligne de la copie : vérifié par un aller-retour du codex (banc) et dans l'archive d'un groupe (garde).

`docs/DATA-OWNERSHIP.md` porte la ligne du nouveau champ.

## 2. Choix techniques, décidés seul

1. **Où vit le figé : sur la ligne de la copie**, pas dans l'annotation ni dans l'évaluation. L'éditeur ouvert réenregistre son annotation gardée en mémoire et aurait écrasé un figé posé là (vu dans un essai) ; une copie peut être exportée sans évaluation.
2. **Le retrait d'un tampon à soi est noté sur sa définition** (`tamponsPersonnalises[].retire`), pas dans `elementsMasques`. Première version du lot : `elementsMasques`, le mécanisme des intégrés retirés (PR 136). Changé le 17 déc. après la décision de Grégoire (voir § 4.1) : cette liste est un réglage de l'appareil, que le codex ne fait pas voyager. Aucune clé neuve ; aucun stock à reprendre (la première version n'a jamais été en ligne).
3. **Le figé garde aussi** le nom de la catégorie, sa teinte et le fait que le dessin garde ses couleurs. **L'ordre** des tampons dans la rétroaction suit les réglages du moment.
4. Un dessin figé est accepté s'il est une image `data:` ou un chemin relatif sous `autocollants/` ; tout autre chemin est ignoré (le tampon retombe sur les réglages).

## 3. Textes d'écran

**Validés par Grégoire le 17 déc. 2026, 8 h 41 (« Oui partout, mais précise T3 ») et appliqués :**

- **T-1** Menu ⋮ d'un tampon à soi (fenêtre de réglage) : « Retirer de ma palette », infobulle « Retirer ce tampon de ma palette ». Un tampon fourni garde « Supprimer ».
- **T-2** Au geste, en notification (lisible aussi sur iPad) : « Un tampon retiré reste sur les copies où tu l'as posé. »
- **T-3** Confirmation de « Réinitialiser », précisée d'après ce que le geste efface encore (mesuré dans `reinitialiserRetroObservations`) : « Réinitialiser tous les tampons, catégories, couleurs et rétroactions ? / Tes tampons sortent de ta palette ; ils restent sur les copies où tu les as posés. / Tes catégories, tes couleurs, l'ordre de ta palette et tes retouches aux tampons fournis (noms, dessins, phrases) sont effacés : cela est irréversible. Exporte tes tampons avant si tu veux les conserver. » Formulation validée par Grégoire le 17 déc., 8 h 50 (« Oui tel quel »).
- **T-4** Import d'un jeu : « Les tampons actuels sortent de ta palette ; ils restent sur les copies où tu les as posés. »
- **T-5** « Tampon « X » remis dans ta palette » (notification déjà en place pour un intégré) : affichée aussi quand « Utiliser » remet un tampon à soi retiré.

Supposition : l'emplacement de T-2 (une notification au geste) n'était pas précisé dans la proposition. Une sentinelle Vitest tient les quatre textes.

## 4. Suppositions et limites, nommées

1. **Le retrait voyage d'un appareil à l'autre** (Grégoire, 17 déc., 8 h 52 : « Ok, réglons ça pour tout le monde »). La marque vit sur la définition, que le codex fusionne tampon par tampon (#1182). Mesuré par le banc : retiré là-bas et inconnu ici, le tampon arrive retiré, sans question ; retiré d'un côté et encore dans la palette de l'autre, **la fusion montre le conflit de ce tampon** et l'utilisateur tranche (règle générale de la fusion, non changée). Limites : un tampon FOURNI retiré reste propre à l'appareil (`elementsMasques`, décision du 29 oct. sur la palette) ; la Réserve (`reserve-ouvrir.js`, autre écrivain de la liste) n'a pas été examinée pour le cas d'un tampon retiré qu'une archive rapporte.
2. **Un tampon retiré n'est visible nulle part sauf sur les copies** jusqu'à la 1.280 (bibliothèque qui montre tout, « Retrouvés »). Il se retrouve par son entrée de bibliothèque s'il en a une, ou par un import qui porte le même identifiant.
3. **Effet de bord voulu sur les intégrés retirés** : leur phrase personnalisée est maintenant gardée à l'enregistrement (avant, elle retombait sur la phrase fournie).
4. **Même tampon reposé sur une copie exportée** : il prend la version figée (le figé va par identifiant, pas par pose). Un tampon enlevé de la copie quitte le figé au prochain export.
5. **Poids** : le dessin d'un tampon à soi (image en base64) est répété dans chaque copie exportée qui le porte. `fichiersTravaux` pèse déjà environ 3,8 Mo chez Grégoire (mesure du 17 déc.) ; le surcoût réel n'est pas mesuré sur ses données.
6. **Stock non touché** (tarir n'est pas réparer) : copies exportées avant la 1.279, tampons déjà effacés avant la 1.279. Rien n'est écrit ni réparé ; visé 1.280.
7. **S5, traces** : `tamponSuivi` et le registre `tamponsRetires` sont inchangés ; le registre est toujours écrit au retrait. À « Réinitialiser » et à l'import, le critère déclaré d'un tampon gardé part des réglages, comme avant le lot (le registre le garde pour les traces).
8. **Codes d'erreur** : non figés (hors lot).

## 5. Vérifications

- **Vitest complet** (depuis `tests/`) : 1 092 fichiers, 14 682 essais verts (dernier passage complet : 14 681 verts et 1 rouge, la sentinelle du lot F sur une annonce en double que j'avais ajoutée ; corrigé, la sentinelle rejouée seule est verte).
- **Banc neuf Vitest** `tests/unit/sentinelle-tampons-jamais-effaces-figes-1-279.test.js` : 23 verts (15 du lot, 4 des textes, 4 du voyage du retrait). Contre-épreuve des 15 premiers sur le code de `main` : 13 rouges, 2 verts (« un import qui le rapporte » et « traces S5 », deux comportements qui tenaient déjà : ce sont des gardes).
- **Banc neuf Playwright** `tests/integration/tampons-jamais-effaces-figes-1-279.spec.js` (Chromium) : 7 verts. Contre-épreuve sur `main` : 7 rouges. Réserve : certains (dont « verrouillée non exportée ») rougissent sur `main` faute de la nouvelle fonction, pas par un comportement contraire.
- **Garde ajoutée** à `sentinelle-1021` (le figé part avec l'archive de son groupe) : verte, et verte aussi sur `main` par construction. Ce n'est pas une contre-épreuve.
- **Essais existants mis à jour (↻ notés dans le fichier)** : `sentinelle-traces-apprentissage-lot-a-1-275` et `sentinelle-1244` (texte du code changé) ; `tampons-observation-lot-1-regler` (« Réinitialiser ») et `tampons-masques-bibliotheque-1216` (« ne sort pas à l'enregistrement ») : ils affirmaient l'effacement que T1 retire.
- **Voisins Playwright sous Chromium** (1216, observation lots 1 et 3, bibliothèque 1158, palette, ordre alphabétique, tampon au doigt) : restent rouges cinq essais déjà rouges sur `main` sous Chromium (1216 : les essais des lignes 262 et 305 de `main` ; lot 1 : trois chargements, catégorie décochée, le critère voyage). Non examinés plus loin.

**Non vérifié** : WebKit et l'iPad (le nuage n'a que Chromium), donc le verdict du Mac reste à jouer ; le clic réel sur le bouton d'export (les bancs appellent `marquerExporte` et `genererDocPDF`).

## 6. Trouvaille, inscrite et non corrigée

Dans `tampons-masques-bibliotheque-1216.spec.js`, `db.setSync('categoriesMasquees', null)` ne lève pas le masque sous Chromium (la catégorie reste masquée) : la seconde moitié de l'essai n'éprouvait donc pas ce qu'elle annonce, et rougissait déjà sur `main`. Issue 2 (inscrire et continuer) : à vérifier sous WebKit au verdict.
