# RAPPORT — 30 décembre 2026 — la démarche « Construire une cartouche » (brouillon)

Grille acceptée par Grégoire à 12 h 38 ; il était convenu de coder la cartouche ensuite. Lu ainsi : codage en brouillon, ni
version, ni fusion, ni mise en ligne. Branche `lot/demarche-cartouche`, posée sur `lot/demarche-grille-f` (PR n° 396) : la PR
contient donc la grille et la 1.314. Cadrage : maquette et textes acceptés à 12 h 33 et 12 h 36.

## Ce qui est fait

- Trois étapes : « Ta production », « Tes commentaires », « Relire et associer ». Trois départs pour les commentaires : reprendre
  une cartouche (copie), écrire un critère à la fois, une rencontre avec une IA (skill, modèle, puis fichier vérifié).
- La cartouche naît au premier commentaire, jamais avant. Associer est un geste ; si la production en emploie une autre, la question d'abord.
- Critères algorithmiques : leurs cases ne comptent plus, ni dans la démarche ni dans la chaîne de la fiche (`casesDeLaMatrice`).
  La fiche le dit sous le nom du critère ; on peut toujours remplir ces cases là.
- Donnée neuve : `<trim>_cartoucheEnChantier` (docs/DATA-OWNERSHIP.md). Modules : `js/demarche-cartouche.js`, `js/cartouches-par-etapes.js`
  (écritures), `js/demarche-cadre.js` (tiré de demarche-grille.js, commun aux deux démarches ; la grille garde ses écrans).

## Suppositions, à confirmer

1. Une production sans échelle : on en choisit une pour la cartouche ; la production, elle, n'est pas modifiée.
2. La reprise ne copie que les commentaires des critères et des niveaux d'ici (critères rejoints par identifiant, puis par nom),
   jamais les deux textes de « contexte » de l'autre production.
3. Changer de production garde la cartouche en chantier si la grille et l'échelle sont les mêmes ; sinon elle reste rangée et le chantier repart.
4. Deux cartouches du même nom sous une grille sont refusées ; le nom proposé reçoit « (2) ».
5. Associée mais incomplète, la cartouche est dite « prête » et la démarche se replie ; le compte reste visible.
6. Production sans grille : seul chemin offert, « Construire une grille ». Une grille existante s'associe dans la fiche de la production.
7. Le modèle remis à l'IA omet les critères algorithmiques ; celui de la fiche ne change pas.
8. La phrase du skill, commune à Conception › Cartouches, dit encore d'importer « dans une cartouche ouverte ». Laissée telle quelle.
9. Mots neufs, hors de la maquette : ceux de `MOTS` dans `js/demarche-cartouche.js`.

## Vérifié, et pas vérifié

- Vitest ; bancs Chromium de la cartouche (7) et de la grille (9), largeurs 1180, 820 et 390. Le modèle téléchargé, rempli, revient dans ses cases.
- PAS éprouvés : Safari, l'iPad, un vrai fichier rendu par une IA, une grille analytique (ses bornes remplacent les niveaux) à l'écran.
