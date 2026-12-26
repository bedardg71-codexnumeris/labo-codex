# Rapport : le suivi d'un trimestre à l'autre est borné (lot A)

**25 décembre 2026.** Cadrage : `CADRAGE-2026-12-25-suivi-longitudinal-borne-et-anonymise.md`. Feu vert de Grégoire : 25 déc., 13 h 54.

## Ce que le lot fait

- Labo › Suivi longitudinal porte une zone neuve, « Jusqu'où tu suis ces étudiant·es » : pour chaque cours d'origine des inscrit·es, les cours visés et le nombre de trimestres d'attente.
- Sous chaque inscrit·e, une ligne dit où en est son suivi : sans fin (aucune règle), en attente (cours manquants et date d'échéance), complet, ou délai passé.
- Un repli « Règle propre à cet·te étudiant·e » remplace la règle du cours pour une seule personne.
- **Rien n'est fermé, rien n'est détruit.** Le geste de fermeture et le fichier anonymisé sont le lot B.

## Source ou stock

Source et stock. Un registre écrit avant ce lot n'a pas de règles : il se lit tel quel, l'écran dit « suivi sans fin » et demande la règle ; rien n'est écrit à l'ouverture, rien n'est fermé d'office (décision du 25 déc., 13 h 54).

## Mots validés par Grégoire

**VALIDÉS par Grégoire le 25 déc. 2026, 14 h 21 (« Validé ») : les mots L1 à L16 et les suppositions S1 à S8.**

| N° | Où | Texte |
|---|---|---|
| L1 | Titre de la zone | Jusqu'où tu suis ces étudiant·es |
| L2 | Aide de la zone | Un suivi garde un dossier sous un nom : il lui faut une fin. Pour chaque cours d'origine, dis dans quels cours tu attends une note et pendant combien de trimestres. Chaque étudiant·e inscrit·e de ce cours suit cette règle. |
| L3 | Zone, sans inscrit·e | Inscris d'abord un·e étudiant·e : la règle se donne par cours d'origine. |
| L4 | Champ | Cours visés (exemple dans le champ : 601-102-MQ, 601-103-MQ) |
| L5 | Champ | Trimestres d'attente |
| L6 | Bouton | Enregistrer |
| L7 | Cours sans règle | Aucune règle pour ce cours : le suivi de ses étudiant·es est sans fin. |
| L8 | Refus | Nomme au moins un cours visé (six au plus), séparés par des virgules. |
| L9 | Refus | La durée est un nombre entier de trimestres, de 1 à 12. |
| L10 | Repli sous l'élève | Règle propre à cet·te étudiant·e |
| L11 | Aide du repli | Elle remplace la règle du cours pour cet·te étudiant·e seulement. |
| L12 | Bouton du repli | Revenir à la règle du cours |
| L13 | État | Suivi sans fin : aucune règle ne dit quels cours tu attends. |
| L14 | État | En attente de 601-102-MQ, 601-103-MQ, jusqu'au 2028-12-25. |
| L15 | État | Suivi complet : toutes les notes attendues sont là. Ce suivi pourra être fermé et anonymisé. |
| L16 | État | Délai passé depuis le 2028-12-25 : sans résultat pour 601-103-MQ. Ce suivi pourra être fermé et anonymisé. |

## Suppositions à confirmer

- **S1.** Un trimestre d'attente vaut six mois, comptés de la date d'inscription au suivi. Quatre trimestres font donc deux ans. L'écran écrit la date d'échéance pour que ce compte se voie.
- **S2.** Le suivi attend jusqu'au jour de l'échéance compris ; il devient « délai passé » le lendemain.
- **S3.** Un cours visé est tenu pour obtenu dès qu'une note y est saisie, quelle que soit la note (un échec compte comme un résultat).
- **S4.** Les codes de cours se comparent sans égard à la casse ni aux espaces.
- **S5.** Un·e élève qui a des dossiers dans deux cours d'origine suit les deux règles : les cours visés s'ajoutent, l'attente est la plus longue.
- **S6.** Bornes de saisie : six cours visés au plus, de 1 à 12 trimestres.
- **S7.** La date d'échéance s'écrit comme les autres dates de cet écran (2028-12-25), pas en lettres.
- **S8.** La règle se saisit même quand le trimestre actif est clos, comme le reste de cet écran.

## Vérifié

- Vitest complet depuis `tests/` : 15 691 verts, aucun rouge. 34 bancs neufs (`tests/unit/suivi-longitudinal-borne-lot-a-2026-12-25.test.js`), dont 3 témoins par mutation.
- Chromium, vrai écran à 768 px, trimestre actif clos : essai R6 neuf, vert (refus, règle, deux notes, « suivi complet », trimestres identiques octet pour octet).
- Non vu : Safari, iPad, le mode sombre de la zone neuve.

## Trouvailles

- **Inscrite, pas corrigée** : l'essai R5 de `registre-longitudinal-915.spec.js` (une tuile dépliée ne déplace pas sa voisine) est rouge sous Chromium sur `main` aussi (5 px d'écart), sans ce lot. Le verdict de référence est WebKit ; à regarder au prochain verdict.
- **À coder au lot C** : une fusion de codex ne réunit pas les règles de deux registres (la clé est traitée comme un bloc).

## Ce qui reste

Lot B (fichier anonymisé des suivis, « Fermer les suivis complets ») et lot C (rappels à l'accueil et à la clôture définitive, Aide, fusion).
