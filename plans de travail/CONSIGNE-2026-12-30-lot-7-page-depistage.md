# Consigne – dépistage, lot 7 : la page Suivi › Dépistage

Version visée : 1.315. Écrite le 30 déc. 2026 (Toronto). **Codage approuvé** par Grégoire le 30 déc. à 10 h 22 (cmsg_01RKzinztM57Dr587zTUePXbMtN2WP46QPxY4tquCZep4F). Fusion et mise en ligne pas approuvées. PR brouillon, à part, sur la branche du lot 5.

**Dépendance** : le sélecteur « Vue concise | Vue détaillée » vit dans `js/vues-ecrans.js`, sur la PR 380 (1.314). Le reprendre, ne pas le récrire. Si la 1.314 n'est pas encore dans `main`, coder d'abord les points 1 à 4, puis le point 5 dès que la pièce est disponible. Lignes lues sur la branche du lot 2 : refaire les recherches.

## Ce que Grégoire a décidé

- 29 déc., 22 h 29 : les nombres des constats se règlent dans cette page, qui demande un ménage.
- 30 déc., 9 h 56 (cmsg_01RKzinztM57Dr587zTUePXb4c2LSZqFJiz1nGnfgr61BN) : quatre cartes, rangées selon ce que l'enseignant·e cherche à savoir.
- 10 h 12 (cmsg_01RKzinztM57Dr587zTUePXbTbom5Sr35h7xD52KgEnAUZ) : le contenu de la vue concise.
- 10 h 16 (cmsg_01RKzinztM57Dr587zTUePXbHbRe8rSK67iUYrSgKPkZvR) : une case retirée, une renommée.
- 10 h 18 (cmsg_01RKzinztM57Dr587zTUePXbVJNS2xdLZ344jBvmN5br1Q) : phrases à trous et fenêtre d'analyse unique.
- Fil de l'accueil, 29 déc. : la règle des deux vues et le sélecteur.

## 1. Quatre cartes (vue détaillée)

Elles remplacent les cartes SOLO, ACP et RàI de `#suivi-depistage`. Les identifiants des champs (`v2-pref-*`, `v2-seuil-*`) ne changent pas.

| Carte | Contenu |
| --- | --- |
| **Les constats** | les phrases à trous (point 2), dont la fenêtre d'analyse ; les trois seuils d'assiduité et de complétion ; « Ce que tes seuils donnent sur ton groupe » |
| **Les forces et les défis** | grille suivie ; développement des habiletés ; sensibilité des flèches par critère ; observation SOLO et son guide |
| **L'intervention** | la RàI et son guide ; « La réponse du groupe » |
| **L'affichage** | onglet Engagement ACP et le guide ACP ; indicateurs visuels des seuils ; moyenne du groupe (lot 5) ; masquer les notes par travail ; axe des barres de l'Aperçu |

SOLO, ACP et RàI gardent leur nom et leur guide ; ils ne servent plus de titres de carte. Aucune valeur enregistrée ne change. Reprendre le sommaire « Sur cette page » et l'introduction. La phrase de la RàI « se règlent dans le bloc SOLO ci-dessus » devient fausse : la corriger.

## 2. Les nombres des constats

- Cinq phrases, où seul le nombre se change (textes P5 à P9).
- Elles remplacent les constantes `VALEURS_DE_DEPART` de `js/constats.js`, qui restent les valeurs par défaut. Ranger les choix avec `seuilsInterpretation` (mêmes chemins d'écriture et de restauration que `sauvegarderSeuilsV2`), clés neuves, sans migration : une clé absente vaut le départ.
- **Fenêtre unique** : `resultatsRegardes` n'est plus un nombre à part. D2 et F2 lisent `nombreProductionsAnalyse`, par la fonction qui le lit déjà pour la RàI et les profils (`obtenirNombreProductionsPourPatterns`). Vérifier que la difficulté persistante du lot 3 la lit aussi ; sinon, la brancher.
- F1 à F4 suivent les nombres de D1 à D5, sans champ à eux. `resultatsPrecedents` (2) reste fixe.
- Un nombre « concerné » ne peut pas dépasser le nombre « regardé ». Baisser la fenêtre sous le nombre concerné ramène ce dernier à la fenêtre, et l'écran le montre.
- Bornes : travaux non remis 1 à 10 ; résultats concernés 1 à la fenêtre ; fenêtre 3 à 12 (inchangée) ; écart 1 à 30 points ; absences 1 au nombre de séances ; séances regardées 3 à 15 ; séances sans trace 1 à 15.
- « Remettre les valeurs par défaut » vaut pour toute la carte des constats, fenêtre comprise ; les flèches par critère gardent leur propre remise.
- Le « 5 points » du dernier résultat et le « 5 points » des flèches restent deux réglages distincts : l'un lit des résultats, l'autre la moyenne d'un critère. Le dire dans l'aide.
- En alternative, l'écart de D3 se compte en niveaux (lot 4) : la phrase le dit et le champ des points est masqué.

## 3. Une case retirée

« Graphiques d'évolution ACP » (`v2-pref-graphiques`, préférence `afficherGraphiques`). La section repliée d'« Engagement ACP » (lot 5) paraît toujours. Retirer la case, ses lecteurs, son aide (`pref-affichage-graphiques`) et la clé des `DEFAUTS`. Une valeur déjà enregistrée reste en place sans lecteur : ne rien effacer.

## 4. Une case renommée

`v2-pref-depistage-acp` devient « Montrer l'onglet Engagement ACP ». Elle n'arrête aucune collecte ni aucun calcul : elle montre ou cache l'onglet. La clé `depistageAcp` et sa valeur ne changent pas. Suivre ce nom dans les aides, le guide et `js/parcours-lire-ta-classe.js` (l. 401 à 410).

## 5. La vue concise

Un élément par carte :

1. **Les constats** : les cinq phrases, avec les nombres réglés, en lecture seule.
2. **Les forces et les défis** : la grille suivie. Absent en « Par standards », où les cibles suffisent.
3. **L'intervention** : la case de la RàI.
4. **L'affichage** : la case de la moyenne du groupe.

- Un seul jeu de champs dans la page : la vue concise cache le reste, elle ne double aucun identifiant.
- **Piège** : `ouvrirOutilsObservation(cibleId)` (`js/tableau-bord-apercu.js`) amène à un champ précis depuis le profil, le Suivi du groupe, les invitations et le repère « note différée ». Si le champ n'est pas dans la vue concise, ouvrir la vue détaillée pour cette fois, sans changer la dernière vue choisie.
- Le parcours « Lire ta classe » vise le menu de la grille : il doit marcher dans les deux vues.

## 6. La liste : les parenthèses des en-têtes

Décidé le 30 déc. à 11 h 02 (cmsg_01RKzinztM57Dr587zTUePXb8wbKTtKuAXMQgEBiABBXF4). Dans Suivi › Étudiant·es, retirer « (assiduité) », « (complétion) » et « (performance) » sous A, C et P. Les mots restent dans le nom accessible et dans l'aide de l'en-tête. Mesurer la largeur gagnée à 1180 px, avec un et deux groupes (la liste dépassait de 73 px avec deux groupes au lot 4).

## Hors du lot

Aucun changement de calcul autre que la fenêtre unique ; ni Réglages › Préférences ; ni le profil ; ni la liste, sauf le point 6. `navigation.js` et `config.js` : ne pas y toucher sans accord.

## Textes à montrer à Grégoire à la fin du codage

- P1 (introduction) : « Ce que Luciole relève dans les travaux, les présences et les traces. Elle constate ; tu juges de la suite. Chaque réglage s'enregistre dès que tu le changes. »
- P2 à P4 (sous-titres) : « qui, d'après les travaux et les présences » ; « sur quoi, d'après les critères ou les cibles » ; « adapter le modèle de la Réponse à l'intervention »
- P5 : « Travaux non remis : à partir de [1] »
- P6 : « Sous le seuil minimal de réussite : [2] des [3] derniers résultats »
- P7 : « Dernier résultat plus bas : d'au moins [5] points que chacun des deux précédents »
- P8 : « Absences récentes : [2] des [5] dernières séances »
- P9 : « Aucune trace depuis [3] séances, malgré la présence »
- P10 (sous les phrases) : « Les forces suivent les mêmes nombres. »
- P11 (la fenêtre) : « Ce nombre de résultats sert aussi à la RàI et au profil. »
- P12 : « Montrer l'onglet Engagement ACP » ; aide : « Montre ou cache cet onglet du profil. Les indices restent calculés. »

## Suppositions à lui dire

- S1 : les bornes du point 2.
- S2 : les nombres valent pour tous les groupes, comme les réglages actuels de la page.
- S3 : un lien qui mène à un champ détaillé ouvre la vue détaillée pour cette fois seulement.
- S4 : qui avait caché les graphiques d'évolution les revoit, repliés.

## Essais

- Valeurs de départ : constats, niveaux RàI, profils et notes identiques à ceux d'avant le lot, dans les groupes de la démo.
- Fenêtre à 4 : constats, RàI, profils et difficulté persistante en alternative la suivent.
- Champ vide, hors bornes, concerné plus grand que regardé ; remise aux valeurs par défaut ; rechargement.
- Chaque appelant de `ouvrirOutilsObservation`, dans les deux vues.
- Bancs et sentinelles qui lisent la page : chercher `suivi-depistage`, `accordeon-acc-`, `v2-pref-graphiques` (une vingtaine de fichiers dans `tests/`).
- Chromium et WebKit, 1180 et 820 px, clair et sombre, clavier. Captures dans `/mnt/project-files/depistage/lot-7/`.
- Données fictives seulement ; aucun emoji. Dire ce qui n'est pas joué : iPad, Safari du Mac, données réelles.
