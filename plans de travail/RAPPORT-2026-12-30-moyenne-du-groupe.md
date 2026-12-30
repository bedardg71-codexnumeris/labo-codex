# Rapport : la moyenne du groupe au profil (dépistage, lot 5)

30 déc. 2026. Consigne : `CONSIGNE-2026-12-29-lot-5-moyenne-du-groupe.md`. Branche `lot/moyenne-du-groupe`, partie de `lot/constats`
(PR 387, #1422). Version visée : 1.315. Fusion et mise en ligne non approuvées. Fiche #1423.

## Ce qui change

- Préférence neuve `afficherMoyenneDuGroupe`, éteinte au départ, dans la démo aussi. Case « Moyenne du groupe » dans Suivi › Dépistage.
  Éteinte, le profil n'affiche rien de neuf.
- Profil › Productions : « groupe : 65 % » sous le résultat, quand au moins la moitié des élèves actifs ont un résultat qui compte.
- Profil › Accompagnement, carte « Contexte d'apprentissage » : « Performance (P) : 68 % · groupe : 71 % ». La moyenne est celle de
  l'en-tête de Suivi › Étudiant·es : même fonction, sortie de la liste.
- « Progression temporelle ACP » n'est plus un onglet du profil : bloc replié au bas de « Engagement ACP ». Ses graphiques se dessinent à
  la première ouverture.
- `js/moyenne-du-groupe.js` ne fait que lire. Aucun calcul du dépistage (constats, RàI, indices) ne le consulte.

## Décisions prises au codage, à confirmer

1. La moyenne paraît aussi à côté de « Non recevable » et de « Niveau inscrit ». Une production diagnostique n'en a pas.
2. La case est dans la carte « Micro-données ACP », après « Graphiques d'évolution ACP ».
3. Par travail, la moyenne garde une décimale, comme les notes voisines. La moyenne générale est à l'entier, comme l'en-tête de la liste.
4. La note différée masque les moyennes par travail ; la moyenne générale reste.
5. Le bloc « Progression temporelle ACP » se referme quand on change d'élève.
6. Son en-tête est un vrai bouton (clavier, état ouvert ou fermé annoncé) ; le mot « Voir » est retiré.

## Preuves

- Vitest : banc neuf `moyenne-du-groupe-2026-12-30`. Quatorze défauts introduits exprès, quatorze rouges.
  Suite complète : 17 352 verts, un seul rouge attendu, l'anti-cache, jusqu'au changement de version.
- Témoin dans la démo (hybride, « Par standards », cumulative fictive) : notes, indices, niveaux RàI identiques avant et après ; moyennes et
  corrélations de l'en-tête aussi.
- Navigateur : banc neuf de trois essais, Chromium et WebKit Linux ; captures à 1180 et 820 px, clair et sombre (dossier du projet,
  `depistage/lot-5/`). Voisins : verts sous les deux moteurs, sauf les rouges intermittents décrits plus bas.

## Trouvé en chemin

- **Corrigé (banc du lot 1, #1419).** L'essai « cumulative » de `profil-corrections` rougissait par moments, aussi au lot 4 (3 fois sur 24).
  Il rechoisissait le groupe déjà actif, puis écrivait pendant que l'application finissait ce changement. Étape retirée : 20 verts sur 20.
- **Inscrit ici, non corrigé.** `depistage-dans-suivi-1381`, « un réglage changé tient après un rechargement », rougit par moments, sous WebKit
  Linux (2 fois sur 18 au lot 4, 9 fois sur 37 ici) et une fois sous Chromium (puis 18 verts sur 18). L'essai recharge aussitôt après le clic.
  Lu et mesuré : le réglage est écrit dans localStorage, mais au démarrage `db.js` (`syncToLocalStorageCache`, #300) le remplace par la valeur
  d'IndexedDB, dont l'écriture finit après coup. Inférence : le rechargement arrive avant la fin de cette écriture. La règle précède ce lot ;
  que ce lot (une préférence de plus à chaque geste) allonge un peu l'attente n'est ni établi ni écarté.
- L'essai au clavier des constats a rougi une fois sur 17 (« inactive » : la fenêtre du navigateur n'avait pas le focus) ; jamais au lot 4 sur 12.

Non essayé : iPad, Safari sur le Mac, données réelles.
