# Rapport — lot du Cadre issu des décisions du 11 déc. 2026

Branche : `lot/cadre-decisions-2026-12-11`, partie de `main` (1.272.0, 7f465c1c). Visée : 1.273.
Rien de fusionné, rien en ligne, rien au changelog. Jetons `?v=20261210k`.
Décisions de Grégoire (11 déc., 7 h 26 à 8 h 18, Toronto), une par tour, à la suite du rapport de la session 13.

## Codé

- **#848 (a)** : le menu de Cadre › Cours dit « Cours ou service » (libellé), « Sélectionner un cours ou un service... » (option vide) et « Sélectionne un cours ou un service pour l'éditer, ou crée un nouveau cours. » (état vide), quel que soit le contexte. `choisirObjet` quitte `mots-nature.js`.
- **#1065** : supprimer un horaire qu'un groupe-cours emploie est refusé ; le refus nomme le groupe-cours. Source tarie ; les `horaireId` déjà orphelins (stock) ne sont pas réécrits.
- **#1079 (2.105, 2.106)** : bouton « Dupliquer » sur la fiche d'un cours ou d'un service (décision du 15 oct.). La fiche passe en création, remplie, « (copie) » au nom ; rien n'est écrit avant « Créer ».
- **#1079 (2.3)** : « Fermer » dans le formulaire d'ajout d'un·e élève, avec la question existante.
- **#1079 (2.28, 2.33)** : « Consulter » à côté de « Rouvrir » sur un trimestre clos ; infobulles « Ouvrir en lecture seule » et « Rouvrir pour permettre les modifications ». Captures : /mnt/project-files/cadre-2026-12-11/.

## Fermé ou rayé (BACKLOG à jour)

#1290 (lecture seule voulue), #346, #1079 (2.27), note « Groupe associé ». Les fiches livrées en 1.272.0 par la PR n° 109 (#1300, #1299, #1289, #1063) sont cochées.

## Codé après une seconde question (8 h 44)

- **#1079 (2.115)** — J'avais dit « trois endroits » : c'était faux. « Inconnu » servait d'auteur par défaut à une douzaine d'endroits et de valeur reconnue comme « pas d'auteur ». Décision précisée par Grégoire : ce que l'utilisateur partage SANS profil est signé « Utilisateur·rice de Luciole » ; « Inconnu » reste pour un matériel REÇU sans auteur. Un point unique, `AUTEUR_SANS_PROFIL` (`js/cc-license.js`), lu par les dix autres fichiers. Source et stock : les fichiers déjà partagés gardent « Inconnu », toujours reconnu comme « pas d'auteur » (`AUTEURS_NON_ATTRIBUES`) ; rien n'est réécrit. Les deux scripts d'audit et de réparation reconnaissent les deux mots. Les Nouvelles de l'époque (« mention « Inconnu » ») ne sont pas réécrites.

## Ce que j'ai décidé seul (à corriger en dix secondes si ça ne convient pas)

1. État vide de Cadre › Cours : une virgule ajoutée avant « ou crée un nouveau cours » (deux « ou » de suite).
2. Le libellé « Cours ou service » est sans deux-points : il n'est lu que par le lecteur d'écran (depuis #1148). La synthèse vide n'existe plus : rien à y écrire.
3. Refus de #1065 : titre « Horaire non supprimé » ; pluriel dérivé pour plusieurs groupes-cours (« Cet horaire sert aux groupes-cours A et B. Donne-leur d'abord… »).
4. « Fermer » à l'ajout ne paraît qu'avec une saisie : ce formulaire reste toujours à l'écran, un « Fermer » sur un formulaire vide ne ferait rien.
5. « Consulter » ne paraît pas sur le trimestre clos déjà actif.
6. « Dupliquer » garde le code du cours : la création pose alors sa question habituelle sur le code déjà pris.

## Vérifié

- Vitest complet vert après le dernier commit. En route : 3 rouges du lot (classe CSS sans règle, cliquet de complexité 427 → 426, sentinelle u-hide), puis 1 rouge vu par le Vitest de la PR (#616, une borne en caractères dans la sentinelle u-hide que j'avais retouchée) : réglés.
- Break-tests : #1065, « Dupliquer », « Fermer » rougissent quand on retire leur garde.
- Chromium : `bibliotheque-liste-1159` 16/16 (dont « Consulter » à 1440 et 820 px) ; 44 verts sur 47 parmi les bancs du Cadre. Les 3 rouges (`1028-archiver-copies:245`, `clore-et-alleger-un-trimestre:327`, `groupe-nomme-son-cours-872b`) rougissent aussi sur `main` : hors branche.
- Safari et iPad : dus au Mac.

## Inscrit à part (idée, pas de fiche ouverte sans vécu)

Un service créé par la porte a encore besoin du Cadre (ajouter des élèves ; renommer, supprimer, groupe du trimestre suivant introuvables ailleurs). Grégoire : un·e enseignant·e de centre d'aide enseigne souvent aussi, les deux entrées doivent rester. Piste : rendre le service autonome dans Suivi.
