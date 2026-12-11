# Lot L4 du rapprochement : Suivi, profil, dépistage (session 12 de la nuit du 9 au 10 déc. 2026)

Branche `lot/L4-suivi-profil-depistage-2026-12-10`, partie de `3e79f2d5` (sommet de la 1.270 au lancement). Aucune fusion, rien au changelog, jetons `?v=` laissés à la release. Mac non sollicité. Pause demandée par Grégoire vers 21 h (Toronto), reprise le 10 déc. à 7 h 38.

## Fait (chaque fiche : banc rouge avant, vert après)

| Fiche | Ce qui change | Preuve | Stock |
|---|---|---|---|
| #1054 | L'import CSV du bilan réflexif, les résultats de démonstration et la modale « Importer un questionnaire » ne tombent plus sur un nom indéfini. | `tests/unit/bilan-reflexif-noms-de-portee-1054.test.js` (portée lue par acorn, neuf fichiers) ; `tests/integration/bilan-reflexif-import-csv-1054.spec.js` (Chromium, rouge sans le correctif : « CLE_RESULTATS is not defined ») | Rien d'écrit avant l'erreur |
| #707 | « Programme » affiche le code quand la table ne le connaît pas. | `tests/unit/profil-programme-code-707.test.js` | Aucun |
| #1265 | À 390 px, les filtres du Suivi passent à la ligne au lieu de déborder ; à 820 px, « Réinitialiser » n'est plus coupé. | `tests/integration/suivi-filtres-390-1265.spec.js` ; captures avant et après dans `/mnt/project-files/nuit-2026-12-09/L4-captures/` | Aucun |
| #1199 | Les repères de P (Suivi du groupe) lisent les copies des élèves du groupe actif, plus celles de tout le cours. | `tests/unit/echelle-du-groupe-1199.test.js` ; harnais de la sentinelle #541 ajusté (sa copie appartient à un élève du groupe) | Rien d'écrit |
| #1112 | Sans aucune donnée, l'Accompagnement garde « Confidentiel », l'historique et « + Nouvelle intervention » (retour de l'orthopédagogue). | `tests/unit/accompagnement-sans-donnee-garde-le-suivi-1112.test.js` | Aucun ; aucun mot neuf |
| #1084, 7.13 et 7.14 | « En consolidation » remplace « Progression lente » (diagnostic, Aide) et entre dans le bilan : « (1 récente, 2 constantes, 1 en consolidation) ». Mots de la décision du 13 oct. | `tests/unit/en-consolidation-1084.test.js` ; sentinelle du lot C (A6) renommée | Aucun |

Périmées, mesurées : #1062 (l'écrivain retiré le 23 nov., #1304 ; stock gardé par décision du 22 nov.) ; « Les deux listes de l'hybride » (retirées le 29 nov.) ; #1084 7.65 et 7.89 (même écrivain retiré).

## Vérification

- Vitest complet : 14 030 verts, 2 rouges. Le premier, `sentinelle-anticache-fichiers-modifies`, est attendu sur une branche de lot (les jetons se posent à la release ; rouge aussi avec des jetons bumpés à la main, mesuré) ; la CI de la PR ne le compte pas. Le second, `sentinelle-858-decoupe-qui-refuse`, venait de mon banc #1054 (découpe par `indexOf`) : corrigé par `tranche()` le 10 déc. (3cc60b03), relevé par la CI.
- Chromium : les deux specs neuves, `bilan-reflexif-rendu`, `barres-apercu-axe`, `graphique-suit-les-presences` : 8 sur 8 verts. WebKit à jouer sur le Mac à la réunion.
- Sentinelle de l'Aide (lot 2d) : elle rougissait comme prévu au correctif de #1054 ; elle dit maintenant le correctif. ↻ 10 déc., 8 h 51 : l'import et le rapport reviennent à l'Aide (mots validés par Grégoire), avec la sentinelle du lot 1 (commit d50f2dae).

## Pour Grégoire (une question par ligne)

1. #1054 : l'import des résultats et le rapport d'analyse marchent ; veux-tu qu'on les rende à l'Aide (il faut quelques phrases, à valider) ? **Réponse, 10 déc., 8 h 51 : oui ; deux puces posées telles quelles.**
2. #1199 : quand deux groupes d'un même cours ont des échelles différentes, chaque groupe lit maintenant la sienne ; ça te convient (je l'ai jugé technique) ? **Réponse, 10 déc., 8 h 58 : « Ça convient ».**
3. #1084 : le cas « En consolidation » entre dans « en difficulté sur les fondamentaux », comme ton exemple du 13 oct. ; confirmes-tu qu'il compte dans ce total ? **Réponse, 10 déc., 9 h : il reste dans le total (après un « on le sort » retiré par Grégoire lui-même).**
4. #1195 : dans un ancien trimestre rouvert, quelle grille de dépistage lire : celle du même nom, ou une grille désignée par trimestre ? **Tranchée le 10 déc., 8 h 53 (decisions-2026-12-10.md) : une grille par trimestre ; dans un ancien trimestre sans grille, l'écran propose d'en choisir une.**
5. #1084 7.19 : nommer la cause « Décrochage » à l'écran demande une phrase ; laquelle ? **Réponse, 10 déc., 15 h 58 (carte du fil de tri) : « Décrochage : la mobilisation passe avant les critères. », dans la carte RàI du profil. Codé : règle unique `eleveEnDecrochage` (le statut posé dans la fiche, #554), banc `tests/unit/carte-rai-dit-le-decrochage-1084.test.js`.**
6. #1084 7.88 : masquer la carte RàI sur un service (intention scellée) : je peux le faire sans mot neuf ; on y va ? **Réponse, 10 déc., 16 h (carte du fil de tri) : « Oui, la masquer ». Codé dans les deux états de l'écran (avec données, « En attente ») par `contexteActifEstService` ; banc `tests/unit/carte-rai-masquee-sur-un-service-1084.test.js`.**

Gardées sans y toucher : #1322 et #1203 (tes décisions d'attendre), #1206 (voisine de #1203), #978 (attend un cas réel), #1118 (chantier avec invitations à écrire), #465 (moteur, laborieuse), #551 (recoupe la cumulative de la session 1), #1194 (non mesurable), #1086 (A.36 contredit la règle #394 de l'export recherche ; A.52 et A.58 à voir à l'écran), #1084 7.37, 7.49 et 7.92.

Suite du 10 déc. (jour) : les six questions sont répondues ; 7.19 et 7.88 codées sur la même branche, pour la 1.273.

## Trouvailles

- Aucune hors du lot.
