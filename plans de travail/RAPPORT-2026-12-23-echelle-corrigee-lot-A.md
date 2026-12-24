# Rapport : les notes d'une échelle corrigée (1.289, lot A)

23 déc. 2026, Fable, dans le nuage. Fiches #1080 (3.114) et #1081 (4.45).
Consigne : `CONSIGNE-2026-12-22-corriger-son-materiel.md`, lot A seulement.
Branche `lot/1.289-a-echelle-corrigee-1080-1081`, partie de `lot/1.288-b-alertes-678-2026-12-23` (PR 233, ee41131) et empilée dessus. PR en brouillon ; ni fusion, ni release, ni ligne dans `js/changelog-data.js`.

## Ce qui est fait

1. **Un calcul sans écran (A1).** `noteDepuisPortee` (js/evaluation-calcul.js) porte la moyenne pondérée, le plafond d'une reprise ciblée et le niveau global ; `calculerNote` l'appelle. `noteDuCalculActuel` donne la note d'une évaluation déjà en base par `porteeDepuisEvaluation` puis `noteDepuisPortee`.
2. **Les évaluations touchées (A2).** `NotesEchelleCorrigee.inventaire` (js/notes-echelle-corrigee.js, module neuf) : trimestre actif, tous cours compris, évaluations verrouillées, non remplacées, avec grille, hors travail en cours, qui nomment l'échelle (directement ou par `pratique-<id>`), et dont la note diffère à la précision affichée. Rien dans A2025 ni H2026.
3. **L'écran (A3).** Une ligne sous l'aperçu des niveaux, dans la fiche de l'échelle, mise à jour après chaque champ. Une fenêtre : élève, production, note remise, note recalculée, case. Rien n'est coché d'avance.
4. **L'écriture (A4).** Codex proposé avant (`Codex.proposerAvantSuppression('recalculNotes')`, le module s'y prête). Une seule écriture par `modifierEtAnnoncer`. Chaque évaluation est relue dans le mutateur. Écrit : `noteFinale`, `niveauFinal`, `ponderationCouverte`, une entrée de journal `note_recalculee` (avant, après). `verrouillee` reste vrai.

## Ce qui a été mesuré

- **Témoin** (`tests/unit/temoin-calculer-note-demo-1080.test.js`) : sur les 101 évaluations de la démo, `calculerNote` rend la même note, le même niveau, la même ligne à copier et la même portée qu'avant la sortie du calcul. La référence a été écrite sur le code d'avant (ee41131).
- **Vitest** : 15 429 essais verts (suite complète, lancée depuis `tests/`). Banc neuf : 15 essais (`notes-echelle-corrigee-1080.test.js`). Quatre sentinelles accordées : #1007 (une porte de plus), lot 2 et lot 3 de l'analytique (la boucle vit dans `noteDepuisPortee`), #567 (couleur du journal prise dans la palette).
- **Chromium** (`tests/integration/notes-echelle-corrigee-1080.spec.js`, 6 essais verts) : la ligne et son compte, aucune note changée avant le geste, une seule case cochée, le journal, un code renommé, le mode anonymisé, un trimestre clos, 1180 et 820 px en clair et en sombre, cases et bouton à 44 px. Voisins rejoués verts : `chaines-etapes-1149-lot-3b`, `1007-propose-codex-avant-suppression`, `note-remise-1173`.
- **Pas joué** : Safari et l'iPad (WebKit ne s'installe pas dans le nuage) ; aucune donnée réelle.

## À valider par Grégoire

### Textes

1. La ligne de la fiche : « 12 évaluations verrouillées gardent une note différente de celle du calcul actuel. » Au singulier : « 1 évaluation verrouillée garde une note différente de celle du calcul actuel. »
2. Son bouton : « Voir ces évaluations ».
3. Le titre de la fenêtre : « Évaluations verrouillées et calcul actuel ».
4. Son premier paragraphe : « Ces évaluations sont verrouillées : elles gardent la note remise. Coche celles dont la note doit suivre le calcul actuel. Elles restent verrouillées. »
5. Dessous : « Les PDF déjà remis gardent l'ancienne note. »
6. La case : « Tout cocher ».
7. Les en-têtes : « Élève », « Production », « Note remise », « Note recalculée », « Recalculer ».
8. Les boutons : « Fermer », « Recalculer les évaluations cochées ».
9. Trimestre clos : « Ce trimestre est clos : ces notes ne peuvent pas être recalculées. »
10. La seconde liste : « Sans note au calcul actuel », puis « Le calcul actuel ne donne plus de note à ces évaluations. Elles gardent la note remise. » Colonne « Raison » : « Le niveau « D » n'a plus de valeur dans l'échelle. », « Un critère de la grille ne compte plus dans la note : Langue. », « La grille est introuvable. », « L'échelle est introuvable ou n'a plus de niveau. », « Aucun critère ne compte dans la note. »
11. La fenêtre du codex : « Recalculer ces évaluations remplace leur note remise. Ton codex à jour pourra te la rendre, jusqu'à ta mise à jour suivante. » Boutons : « Recalculer sans mettre à jour », « Mettre à jour, puis recalculer ».
12. Après le geste : « 3 notes recalculées. » ; si une évaluation a changé entre-temps : « 1 évaluation a changé entre-temps : elle garde sa note. »
13. Au journal de l'évaluation : « Note recalculée ». Le geste nommé par le témoin : « Recalculer les notes ».

### Suppositions

14. **SA2, vérifiée au code** : une évaluation `verrouillee: false` n'entre pas dans la note du cours (`evaluationEntreDansLaNote`, #706). Elle n'est donc pas listée. **Reste** : une évaluation ancienne sans le champ `verrouillee` compte dans la note, et n'est pas listée non plus (la consigne dit « verrouillées »). À trancher.
15. La ligne compte ensemble les évaluations à recalculer et celles qui n'ont plus de note au calcul actuel.
16. Un niveau global qui change sans que la note change (bornes d'un niveau corrigées, même valeur) n'est pas listé : la consigne compare la note.
17. Un critère algorithmique dont le niveau a été choisi à la main compte par la valeur de ce niveau, comme à l'écran. Trace lue en base : `niveauSelectionne` différent de `donneesAlgorithmiques[id].niveau`.
18. La ligne est sous l'aperçu des niveaux, pas au-dessus : elle paraît pendant la saisie sans déplacer les champs.
19. Une originale remplacée est exclue, même celle qui compte encore en attendant sa reprise (E4, 28 oct.).
20. Trimestre clos : les cases sont grisées et le bouton de recalcul n'est pas montré ; le geste refuse aussi par le témoin.
21. La liste est triée par production, puis par élève.
22. `dateModification` de l'évaluation ne change pas (« rien d'autre »).

## Limites et trouvailles

- **Source ou stock** : le lot ne répare aucun stock d'office. Il montre les notes en écart ; l'enseignant·e coche.
- **Non mesuré** : ce que le profil, le tableau de notation et les captures hebdomadaires affichent après un recalcul. Ils lisent `noteFinale` en base ; je n'ai pas joué ces écrans.
- **Inscrire et continuer** : `noteRedonnee` (js/comptes-erreurs-stock.js) refait la même moyenne et le même plafond à la main. Elle pourrait appeler `noteDepuisPortee`. Hors lot, non touché.
- **Dépendance** : la branche part de la PR 233, dont les mots attendent ta validation. Le lot A ne touche à aucun de ses avis.

Captures : `/mnt/project-files/plan-1.289/captures-lot-a/` (13 images, 1180 et 820 px, clair et sombre).
