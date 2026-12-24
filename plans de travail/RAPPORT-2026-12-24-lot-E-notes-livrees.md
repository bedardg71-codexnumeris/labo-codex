# 1.293 lot E : les notes livrées dans Léa, inscrites à « Clore »

24 décembre 2026. Demande de fusion n° 263 (brouillon). Données fictives seulement.

## Ce que Grégoire a décidé

- 9 h 45 : « Clore » inscrit la note finale de chaque élève (exception à SD2 du 23 déc. : rien n'est recalculé).
- 9 h 47 : « Je voudrais que l'enseignant puisse inscrire la note finale livrée dans Léa. »
- 9 h 54 : la note livrée EST la « note retenue » : une seule note officielle.

## Ce qui est codé

La fenêtre « Clore » commence par une étape neuve, « 1. Les notes finales » : la liste des élèves par groupe, un champ par élève.

- Le champ part de la note retenue si elle existe, sinon de la dernière note calculée que Luciole a ENREGISTRÉE (`indicesCP`). Rien n'est recalculé : « Clore » porte sur un trimestre qu'on a quitté, et Luciole ne calcule une note que pour le trimestre ouvert.
- « Confirmer les notes » : une note différente de la calculée devient la note retenue de l'élève (`<trimestre>_notesRetenues`, écrite par son propriétaire `note-retenue.js`). Une note égale à la calculée ne laisse aucune note retenue. Un champ vide : aucune note livrée.
- « Clore » range la liste dans `<trimestre>_notesLivrees` : `{ [da]: { note, retenue } }`. `note` nulle : aucune note livrée. `retenue` vraie : fixée par l'enseignant·e.
- Le fichier sans nom porte la même liste, par élève, sans DA.
- Tant que les notes ne sont pas confirmées, ni le fichier ni « Clore » ne s'offrent.

**VALIDÉ par Grégoire le 24 déc. 2026, 10 h 21 (« Validé ») : les mots N1 à N12 et les suppositions N-S1 à N-S7.**

## Suppositions (N-S), validées

- N-S1. La liste est obligatoire : on ne clôt pas sans l'avoir confirmée (même si tous les champs sont vides).
- N-S2. Une note livrée égale à la note calculée RETIRE une note retenue qui existait (règle du 8 déc. : « un champ vidé rend sa place à la note calculée », étendue au champ ramené à la calculée).
- N-S3. Les notes corrigées s'écrivent à « Confirmer les notes », avant « Clore » : si la fenêtre est annulée ensuite, les notes retenues restent. La liste `notesLivrees`, elle, ne s'écrit qu'à « Clore ».
- N-S4. Un élève sans note calculée (aucune copie, note non constructible) a un champ vide au départ.
- N-S5. La règle d'affichage « — sous le minimum de copies » n'est pas rejouée : le champ part de la note enregistrée, que l'enseignant·e confirme ou corrige.
- N-S6. « Revoir les notes » remet le fichier à refaire, puisqu'il porte les notes.
- N-S7. Rouvrir un trimestre ne retire pas `notesLivrees` ; la prochaine clôture la réécrit.

## Mots (N), validés

- N1. « 1. Les notes finales »
- N2. « Inscris pour chaque élève la note que tu as livrée dans Léa. Chaque champ part de la note que tu as déjà fixée ou, sinon, de la dernière note que Luciole a calculée. Une note que tu corriges ici devient la note retenue de l'élève. Laisse le champ vide si aucune note n'a été livrée. »
- N3. « Calculée : 71 » / « Aucune note calculée »
- N4. « Confirmer les notes »
- N5. « Rose Latulipe : écris une note de 0 à 100, au dixième au plus (par exemple 59,5), ou vide le champ. » (la phrase du 8 déc., le nom devant)
- N6. « Notes confirmées : 3 élèves, dont 1 note fixée par toi et 1 sans note. »
- N7. « Revoir les notes »
- N8. « Confirme d'abord les notes : le fichier les porte. »
- N9. « Les notes n'ont pas pu être enregistrées. »
- N10. « Lecture des notes… »
- N11. Les étapes déjà validées changent de numéro : « 2. Garder un codex data anonymisé », « 3. Les services adaptés et la mesure d'aide sont effacés », « 4. Clore ».
- N12. Dans la fusion de deux codex : « les notes finales livrées ».

## Source ou stock

Source seulement. Les trimestres DÉJÀ clos n'ont pas de `notesLivrees` : la même liste est à offrir à « Clore définitivement » (demande n° 262, pas encore fait).

## Vérifié, non vérifié

- Vitest complet : 15 488 verts, 1 rouge connu (sentinelle anti-cache, réglée à l'assemblage). 11 essais neufs, dont 3 témoins vus rouges.
- Chromium : `cloture-trimestre-1293` et `clore-et-alleger-un-trimestre` verts (6 essais), la liste jouée dans la vraie page.
- Non vu : Safari, iPad (la liste de 30 élèves et plus dans la fenêtre), le reste de Playwright, un vrai trimestre.

## Trouvailles

- Inscrit et continuer : la note calculée enregistrée d'un groupe peut être en retard (elle ne se recalcule que pour le groupe ouvert). La liste est la réponse retenue ; aucun recalcul n'est ajouté.
- Inscrit et continuer : `calculeeAuMoment` reçoit la note enregistrée au dixième ; à la consultation d'un trimestre clos, l'alerte « la note calculée a changé » pourrait paraître si le calcul non arrondi s'en écarte d'un centième ou plus. Non mesuré.
