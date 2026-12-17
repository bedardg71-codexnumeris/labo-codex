# Cadrage du lot 2 de la 1.280 : la bibliothèque de tampons qui montre tout

17 déc. 2026, fil « Proposer le contenu de la 1.280 » (Opus). Lecture du code sur main `51a4fe6f3` (1.279.0), pas à l'écran. Rien n'est codé. LES TROIS QUESTIONS SONT TRANCHÉES : le lot est prêt à coder (Fable), morceaux 2a à 2d.
Source : plan du 2 nov. (`plans de travail/PLAN-2026-11-02-tampons-tous-dans-la-bibliotheque.md`), remis à jour après le lot T de la 1.279.

## Ce que la 1.279 a déjà fait (lot T, PR 163)
- Aucun tampon n'est plus effacé : Supprimer, supprimer la catégorie, Réinitialiser et l'import d'un jeu gardent la définition, le dessin et la phrase. Un tampon à soi retiré porte `retire: true` sur sa définition (`tamponsPersonnalises`) et cette marque voyage par le codex.
- À l'export du PDF, la copie fige nom, dessin et phrase de ses tampons (`fichiersTravaux[].tamponsFiges`) ; ré-export : le figé reste, les neufs se figent.
- Donc, du plan du 2 nov. : le lot 1 « tarir » est fait ; le lot 3 « le verrouillage fige » est remplacé par « l'export fige » ; les questions 2 (re-verrouillage) et 4 (Réinitialiser) sont réglées.

## Faits mesurés sur main (lecture du code)
1. La colonne de droite de la bibliothèque (`preparerDonneesBibliothequeTampons`, `js/tampons-bibliotheque.js` ~461) ne montre que `bibliothequeTampons` : les tampons « gardés » ou importés. Elle ne lit pas le catalogue.
2. La colonne « Dans ta palette » montre la palette seule (`_tamponsPalette`, ~377) : un fourni retiré ou un tampon à soi retiré n'y est plus.
3. Conséquence : un tampon à soi retiré n'est visible nulle part sauf sur les copies, à moins d'avoir été « gardé » avant. C'est la limite 2 du rapport du lot T.
4. #1166 tient encore : « Utiliser dans ma palette » écrit l'image dans `tamponsImages` (~219-222), que rien ne lit ; la palette lit `personnalisationObservations[id].imageBase64`. Le tampon arrive avec « ? ».
5. #1183 tient encore : couleurs, ordre et catégories masquées de la palette, et le retrait d'un tampon fourni, restent propres à l'appareil (`REGLAGES_DE_L_APPAREIL`, `js/codex.js`).
6. Stock : les copies exportées avant la 1.279 n'ont pas de figé ; elles suivent les réglages du moment. Les tampons à soi effacés avant la 1.279 restent posés sur des copies sans définition ; il en reste parfois le nom et le dessin dans `personnalisationObservations`, jamais la catégorie ni la phrase, et rien quand un « Réinitialiser » d'avant la 1.279 a vidé cette clé.

## Proposition, en quatre morceaux
- **2a. La bibliothèque lit le catalogue.** Colonne de droite = fournis + tous tes tampons à soi (retirés compris, marqués « Retiré de ta palette ») + imports pas encore utilisés. « Utiliser dans ma palette » remet un tampon retiré. « Supprimer de ma bibliothèque » ne reste que pour un import jamais utilisé. « Garder dans ma bibliothèque » disparaît (tout y est). Aucune écriture dans les données : une entrée gardée d'avant n'est plus lue, pas effacée.
- **2b. #1166.** « Utiliser » écrit l'image là où la palette la lit. Supposition : les images déjà perdues dans `tamponsImages` sont lues en repli, sans réécriture.
- **2c. Retrouvés (stock, question A).** Au premier chargement, chaque tampon posé sur une copie sans définition et dont il reste un nom ou un dessin reçoit une définition dans une catégorie « Retrouvés », retirée de la palette. Sans nom ni dessin, rien n'est créé.
- **2d. Copies exportées avant la 1.279 (stock, question B).** Les figer au premier chargement avec ce qu'elles montrent ce jour-là, ou les laisser suivre tes réglages.

Hors du lot, proposé à part : #1183 (la palette comme un tout à la fusion) touche le codex et ses règles de fusion ; je le sortirais du lot 2 (question C).

## Questions à Grégoire (une à la fois)
- **A. Retrouvés** : TRANCHÉ 17 déc. 15 h 27 (Toronto) : oui, dans « Retrouvés ».
- **B. Copies exportées avant la 1.279** : TRANCHÉ 17 déc. 15 h 28 (Toronto) : oui, figées au premier chargement avec ce qu'elles montrent ce jour-là.
- **C. #1183** : TRANCHÉ 17 déc. 15 h 29 (Toronto) : sorti du lot 2, reste une fiche ouverte à cadrer à part.

## Mots neufs à prévoir (à proposer au codage, pas figés)
Phrase de la colonne de droite (« Tous tes tampons : ceux fournis, ceux que tu as créés, ceux que tu as importés. ») ; « Retiré de ta palette » ; nom de la catégorie « Retrouvés » ; une notification au premier chargement si des tampons sont retrouvés.

## Ampleur (inférence)
2a et 2b : un module (`tampons-bibliotheque.js`), un banc Playwright, une sentinelle. 2c et 2d écrivent dans les données au chargement : bancs avant/après sur la forme de l'export modèle, second chargement qui n'écrit rien. Moyenne en tout.
