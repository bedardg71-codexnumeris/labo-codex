# Rapport — trois restes du BACKLOG : #402, #481, #393 (29 décembre 2026, pour la 1.311)

Branche `lot/trois-restes-402-481-393`, partie de `main` 8a9f42e (1.310.0). Brouillon : ni fusion, ni release, ni Nouvelles.

## #402 — plage de dates à une seule borne : rien à coder

- Mesuré dans la page (WebKit de Linux et Chromium) : une semaine de planification sans date de fin affiche « La semaine de planification n'a pas de date de fin : elle sera ignorée du calendrier tant que les deux bornes ne sont pas saisies. » C'est `validerCadreTrimestre` (#369), déjà couvert par `sentinelle-validation-cadre-369.test.js`.
- L12, lu au code : `dateRemise` factice absent de `portfolio.js` ; la note ne se relit plus du DOM (`noteCalculeeCourante`, #572) ; `heures` lu selon la fiche (`indices.js`, #728).
- L13 : le repli « jours ÷ 5 » ne sert qu'un calendrier ancien sans numéro de semaine. Laissé.

## #481 — rechoisir le même fichier : codé

- **Les quatre bibliothèques n'avaient pas le défaut.** Elles vident leur champ dès le choix : éprouvé sur les deux moteurs, et maintenant gardé par un essai.
- **Quatre autres champs l'avaient** : la liste d'étudiant·es, « Importer des données », l'image d'un tampon, les résultats du bilan réflexif. Une liste corrigée puis rechoisie sous le même nom ne se relisait pas.
- **Correctif** : un champ marqué `data-rechoisir` se vide au clic qui ouvre le sélecteur (un écouteur dans `main.js`). Source seulement, aucune donnée touchée.
- **Effet de bord accepté** : ouvrir le sélecteur puis annuler efface le nom du fichier affiché ; l'aperçu déjà lu reste.
- **Marques de suppression** : aucune borne posée. Un même élément n'est marqué qu'une fois (environ 22 octets par marque, soit 22 Ko pour mille suppressions). Depuis #463, la marque sert à dire « supprimée dans ce trimestre » à l'import ; en effacer pourrait faire revenir du matériel de départ supprimé. Tranché par Grégoire : aucune n'est effacée.

## #393 — documentation et ancienne forme

- `METHODE-ALIGNEMENT.md` : deux notes datées disent l'ordre réel. Le code ne change pas.
- La conversion à l'export citée par l'audit n'existe plus. L'ancienne forme (tableau creux) ne peut subsister que dans `portfoliosEleves`, réparée au chargement pour le trimestre actif. Un trimestre passé jamais rouvert peut la garder ; aucun écran ne l'affiche (#714). La convertir écrirait dans les données. Tranché par Grégoire : laissée telle quelle.

## Validé

Grégoire, 29 déc. 2026, 10 h 17 (Toronto) : « Validé », les quatre points (fermer #402, l'effet de bord du sélecteur, fermer #481 sans effacer de marque, fermer #393 sans convertir). Les trois fiches sont cochées.

## Vérifié

- `tests/integration/rechoisir-le-meme-fichier-481.spec.js` : cinq essais ; l'écouteur neutralisé, les quatre essais du correctif rougissent.
- Vitest entier : 16 907 verts sur 16 909 ; les deux autres ont dépassé leur délai sous la charge et passent rejoués seuls.
- WebKit de Linux, bancs voisins (listes, imports, codex, tampons, Cadre) : sept essais rouges, les mêmes rejoués sur `main` : `codex-1011-ouvert-sans-espace` (2) et `codex-1012-fichier-d-origine` (1), `StorageManager` absent ; `lot-i-bis-la-case-ouvre-un-codex` (2) ; `parcours-2-ma-classe` lignes 414 et 541, qui rougissent des deux côtés, mais pas toujours à la même étape.
- Non éprouvé : Safari du Mac, iPad.

## Trouvaille

- À l'import, un élément supprimé puis revenu dans le trimestre peut encore se lire « (supprimée dans ce trimestre) » (`import-export.js`, lu au code, non reproduit). Hors du lot.
