# Consigne : le fichier anonymisé garde ce que la comparaison lit

28 déc. 2026. Suite de la PR n° 330 (rapport `RAPPORT-2026-12-28-moteur-relit-une-cohorte-d-un-fichier.md`, § 4).
Codage avec Fable, PR en brouillon, sans version, dans le nuage. Rien sur la branche d'assemblage 1.308.0.

## Décisions de Grégoire (28 déc., 11 h 41 à 11 h 43, fil « Repenser la clôture définitive d'un trimestre »)

1. **Production non recevable.** Le fichier ne change pas (statut gardé, niveaux retirés, règle de l'export
   recherche). La relecture (`RelectureCohorte`) compte cette production 0 en cumulative, comme l'application, en
   lisant `non_recevable`. Preuve attendue : l'élève de la démo relu à 63,7 revient à 59,2.
2. **Carte d'alignement.** `planification_mindmap` entre dans le fichier. Ses textes libres passent par la relecture
   des passages, comme les annotations. La relecture regroupe alors les critères sous leur objectif, comme
   l'application.
3. **Réglages de la pratique.** La liste blanche garde `config`, `reglesSpeciales`, `structure_evaluations`,
   `systeme_reprises`, `gestion_criteres`, `seuils`, `portfolio`, `objectifs`, `variante`, `nbEvaluationsPrevues`,
   et `pointsAnalytiques` sur l'évaluation. Vérifier champ par champ qu'aucun ne porte un texte libre ou une
   identité ; un champ douteux passe par la relecture des passages ou reste dehors, et le rapport le nomme.

## À inscrire du même coup (constats 3 et 10 du rapport, sans décision requise)

- L'identifiant d'origine du groupe-cours reste dans les observations (`criteres:GC_DEMO`) : le remplacer par
  l'identifiant anonymisé.
- Dire dans le rapport si le format du fichier change de numéro et si un fichier d'avant se relit encore.

## Bornes

Aucune règle de calcul de l'application touchée. Aucun écran. Les fichiers déjà produits restent lisibles.
`champsEcartesLus` et `lecturesAbsentes` doivent se vider d'autant ; ce qui y reste est nommé au rapport.
À la fin : textes et suppositions numérotés, présentés d'un coup. Safari, iPad et données réelles : dire non joués.
