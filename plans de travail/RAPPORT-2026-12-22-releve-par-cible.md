# Rapport : le relevé par cible remis à l'élève, lots A, B et C (22 déc. 2026)

Cadrage : `CADRAGE-2026-12-22-releve-par-cible.md` (approuvé par Grégoire le 22 déc., 13 h 29). Branche `lot/regle-par-cible`, partie de `assemblage/1.284.0-2026-12-22`. Mots affichés : `TEXTES-2026-12-22-releve-par-cible.md`, tous à valider.

## Ce qui est codé

- **Lot A, la règle cible par cible.** Chaque cible porte un réglage facultatif `niveauRetenu` (meilleur, récent, deuxième meilleur). Absent, la règle de la pratique s'applique : aucune pratique existante ne change. Le « deuxième meilleur » retient le plus haut niveau obtenu au moins deux fois (D, M donne D ; D, M, M donne M ; I, D, M donne D ; M, M, I donne M). Un seul résultat : la cible est « À confirmer », aucun niveau n'est retenu et la note attend, même à la fin du trimestre, jusqu'à ce que l'enseignant·e confirme (geste dans la case, réversible, rangé comme une entrée de plus au journal des inscriptions).
- **Lot B, les cibles jumelées.** Une cible « finale » désigne sa cible du trimestre (`jumelleId`). Si son niveau est plus haut, il remplace celui du trimestre dans la note ; jamais l'inverse. Refus : une chaîne, deux finales pour la même cible.
- **Lot C, le relevé.** `js/pratiques/releve-cibles.js` : un modèle pur, un aperçu, un PDF (un·e élève) ou un .zip d'un PDF par élève (groupe). Deux cibles jumelées tiennent sur une ligne. Boutons : « Relevé de l'élève » au profil, « Relevés du groupe » au tableau des cibles.

## Vérifié, et comment

- Vitest, suite entière, une fois avec les trois lots : 15 204 verts sur 15 206. Les deux rouges : une classe sans règle CSS (corrigée, sentinelle rejouée verte) et la sentinelle anti-cache, attendue rouge tant que `scripts/release.mjs` n'a pas rejetonné les fichiers changés depuis la release 1.284.0 (travail de l'assemblage).
- Bancs neufs : `par-standards-regle-par-cible-2026-12-22` (50 essais, cinq mutations du code réel jouées, toutes rouges) et `par-standards-releve-eleve-2026-12-22` (25 essais, sur un vrai PDF jsPDF dont le texte est relu).
- **Non vérifié** : aucun essai dans un navigateur (ni Playwright ni Safari). L'allure du PDF et des fenêtres n'a été vue par personne. Le téléchargement du .zip n'est couvert par aucun essai.

## Suppositions et limites, à confirmer

1. Les occasions à venir ne viennent que des productions assignées au groupe actif où la cible est cochée ; le portfolio et les diagnostics n'y sont pas.
2. Une production dont l'échéance est passée sans niveau inscrit n'apparaît ni dans les occasions passées ni dans celles à venir.
3. Le numéro de la cible est ajouté devant l'étiquette, sauf si elle commence déjà par un chiffre ou par « Cible n ».
4. Le niveau « sans donnée » de l'échelle, s'il est inscrit, se lit comme un niveau (« 0 · Aucune trace ») ; seule une cible sans aucune inscription dit « Pas encore évaluée ».
5. La phrase d'exemple prend les deux niveaux du milieu de l'échelle : D et M avec 0-IDME. Avec une autre échelle, elle change de lettres.
6. Les commentaires ne sont pas gardés : ils partent avec le PDF.
7. Le mode anonymisé n'est pas traité dans le PDF : le relevé porte le vrai nom.
8. La vue simple, l'assistant et le comparateur de pratiques décrivent encore la seule règle de la pratique.
9. Les plafonds à D (autocorrection, jeton de la cible 11) restent manuels, comme convenu.
10. `js/export-pdf.js` expose quatre fonctions de plus (`creerDocument`, `ajouterEntete`, `finaliser`, `nomEnseignant`) pour que le relevé partage l'en-tête et le pied des autres PDF.
