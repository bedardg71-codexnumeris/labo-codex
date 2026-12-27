# Rapport : dire quelles notes ont changé

25 déc. 2026 (Fable). Consigne : `CONSIGNE-2026-12-25-notes-changees.md` (branche `plan/sortie-de-la-beta-2026-12-25`).
Base : `lot/1.302-d-classes-sans-regle` (7414cb9). PR en brouillon ; ni fusion, ni release, ni Nouvelles.

## Ce qui est codé

- `js/notes-changees.js` (neuf) : la liste `CORRECTIONS` (vide : aucune version ne corrige encore un calcul), la comparaison, la fenêtre « Des notes ont changé », « Garder l'ancienne note » par `NoteRetenue.fixer(da, ancienne, nouvelle)`.
- `js/portfolio.js` : `_calculerEtStockerIndicesCPInterne` marque chaque entrée (`actuel.correction`) et passe l'ancienne et la nouvelle au suivi ; la liste s'écrit AVANT `indicesCP`.
- `js/trimestre-v2-orchestre.js` : un groupe-cours qui devient actif est vérifié à son tour.
- Clé neuve `<trim>_notesChangees`, inscrite à `CLES_NAMESPACEES`, `db._SSOT_OWNERS`, `CorrectionDA`, la Réserve, le schéma du fichier anonymisé, les libellés de la fusion, `docs/DATA-OWNERSHIP.md`. Elle voyage avec le codex.
- Tant que `CORRECTIONS` est vide, le module ne fait rien : aucune marque, aucune écriture, aucune minuterie. La version publiée avec ce lot ne change donc rien chez les gens.

## Ce qui est mesuré

- Vitest, suite complète : 16 050 verts sur 16 054 au premier passage ; 3 rouges venaient de ce lot (complexité), corrigés et rejoués verts ; reste le rouge connu de l'anti-cache (jetons `?v=`, posés à la release).
- `tests/unit/notes-changees-2026-12-25.test.js` : 33 essais, sur le vrai `portfolio.js` et le vrai module. Cassé exprès cinq fois (l'indice écrit avant l'écart, la marque absente, la pratique ignorée, le trimestre toujours suivi, l'ancienne note réécrite) : rouge à chaque fois.
- `tests/integration/notes-changees-2026-12-25.spec.js` : 5 essais verts sous WebKit **Linux** (pas Safari), sur la démo : la liste, « Plus tard » puis rechargement, « Garder l'ancienne note », « J'ai vu » puis rechargement, la note retenue au profil et à l'export ; la fenêtre à 1180 et 820 px, en clair et en sombre (captures : `/mnt/project-files/sortie-beta/notes-changees/`).

## Écarts avec la consigne, et limites

1. **Les quatre familles.** Le banc passe les cinq codes (SOM, STD, SPE, DEN, CIB) dans le vrai `portfolio.js`, mais avec une pratique de banc qui rend la note ; les moteurs réels des familles ne tournent que dans l'essai par l'écran, sur la pratique de la démo.
2. **Plusieurs groupes.** Le calcul d'un groupe non actif ne peut pas se faire en lecture seule (la pratique, les élèves et les productions se lisent par le groupe actif). Chaque groupe est donc montré quand il devient actif, comme la consigne le prévoit. Un groupe jamais rouvert n'est jamais comparé.
3. **Le démarrage par l'écran.** Un rechargement oublie la correction fictive (elle ne vit que dans la page) : après chaque rechargement, le banc la redéclare et appelle `verifier()`, la fonction que le démarrage appelle. La minuterie du démarrage elle-même (attente de `demarrageTermine`, 1,5 s) n'est pas jouée par un banc.
4. **Le tableau de notation** n'est pas ouvert par le banc : il lit `NoteRetenue.pour`, que le banc interroge après rechargement. Le profil et l'export sont lus pour vrai.
5. **Note en retard.** L'ancienne note d'un groupe peu ouvert peut dater d'avant une saisie, une pondération changée, une pratique retouchée pendant qu'un autre groupe était actif : l'écart apparaît alors sans lien avec la correction. La fenêtre le dit, pour la saisie seulement.
6. **Un même DA dans deux cours** : une seule entrée dans `indicesCP`, donc une seule ligne ; la comparaison exige la même pratique. Mesuré à la lecture, non refondu.
7. **La 1.294 (#738)** est sortie avant : ses écarts ne seront pas listés. **La note d'une production** n'est pas couverte.
8. **Safari et l'iPad** : non essayés (une vérification tournait sur le Mac).

## Suppositions

**Grégoire, 25 déc. 2026 : S1 validée (14 h 20, « Non, jamais »), S2 validée (14 h 21, « Oui, 60 »). S3 à S8 : gardées telles quelles, dit à Grégoire, sans objection.**

- S1. **Un trimestre qu'un plus récent a remplacé n'est jamais comparé** (en plus d'un trimestre archivé) : c'est ce qui tient A2025 et H2026 hors de la liste même s'ils sont rouverts sans être clos. L'ordre vient de l'identifiant (h, e, a + année).
- S2. **Le seuil de réussite** est la note de passage de l'application (`NOTE_DE_PASSAGE`, 60), pas un seuil de l'échelle.
- S3. Tant qu'une ligne attend, « Maintenant » suit la note du jour ; si la note revient à l'ancienne, la ligne part.
- S4. Après « J'ai vu », l'entrée reste rangée (marquée vue) ; une correction suivante repart de la note vue.
- S5. Une note retenue fixée ailleurs pendant que la ligne attend retire la ligne.
- S6. La fenêtre attend la fin d'un parcours assisté et la fermeture d'une autre fenêtre. Échap et un clic à côté valent « Plus tard ».
- S7. Si la liste ne peut pas s'écrire, l'ancienne note reste dans `indicesCP` (l'indice de ces élèves n'est pas mis à jour à ce calcul) et sera comparée au suivant.
- S8. Une marque inconnue (codex d'une version plus récente) ne conclut rien : pas de ligne.

## Mots

**M1 à M7 validés par Grégoire le 25 déc. 2026, 14 h 21 (« Validé »).**

| N° | Où | Mot |
|---|---|---|
| M1 | un seul élève | « La note du cours a changé pour 1 étudiant·e. » |
| M2 | la note passe au-dessus du seuil | « 66,2 · au-dessus du seuil de réussite » |
| M3 | note absente d'un côté | « — » (lu « aucune note » par un lecteur d'écran) |
| M4 | après « Garder l'ancienne note » | « Ancienne note gardée » (le bouton disparaît) |
| M5 | le geste échoue | « L'ancienne note n'a pas pu être gardée. Réessaie, ou fixe-la dans le profil de l'étudiant·e. » |
| M6 | plusieurs corrections en attente | leurs phrases, séparées par « ; » |
| M7 | fusion de deux codex | « la liste des notes changées par une correction » |

## À faire à la première correction réelle

Ajouter une entrée à `CORRECTIONS` (`version`, `phrase` sans point final, validée avec la ligne des Nouvelles, `familles`). Rien d'autre.

## Croisements

`js/portfolio.js` et `js/note-retenue.js` sont identiques, sur les lots 1.299 à 1.304, à ce que porte cette base ou `main` : aucun autre lot n'y touche. Conflits ordinaires possibles à l'assemblage sur `index.html`, `styles.css` (fin du fichier) et les registres (`trimestres.js`, `reserve.js`, `correction-da.js`, `db.js`, `codex.js`, `codex-data-anonyme.js`), où d'autres lots ajoutent aussi des lignes.
