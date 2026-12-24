# Rapport : le fichier partagé dit d'où il vient et ce qu'il est (1.296, lot C)

24 décembre 2026 (Fable, dans le nuage). Fiches #840, #696, #1091.
Consigne : `CONSIGNE-2026-12-23-reunir-et-partager.md` (lot C). Feu vert de Grégoire : 23 déc., 19 h 55.
Branche : `lot/1.296-c-fichier-partage-840-696-1091`, partie de `essai/reunion-provisoire-1.288-1.290-parcours` (1101839d).
PR en BROUILLON. Ni fusion, ni release, ni ligne dans `js/changelog-data.js`. Données fictives seulement.

## Ce qui est codé

Quatre commits, un par fiche puis un de clôture, pour être repris un à un sur la vraie branche.

| Commit | Fiche | Fichiers |
|---|---|---|
| 1 | #840 | partage-schemas.js, partage-format.js, partage-validation.js, partage-export.js (une ligne), partage-import.js, partage-section.js, un banc neuf |
| 2 | #696 | partage-export.js, partage-import.js, un banc neuf |
| 3 | #1091 | partage-export.js, un banc neuf, `bareme-1-editeur.test.js` (liste des lecteurs de `descripteurs`) |
| 4 | clôture | banc Playwright du lot, BACKLOG, DATA-OWNERSHIP, ce rapport |

### #840, la nature du contexte

- Le manifeste porte `natureContexte`, un CODE d'une liste fermée (`partageSchemas.NATURES_CONTEXTE`) : `cours`, `service`, `centre-aide`. Ce sont les valeurs déjà en base (`cours.nature`, `cours.typeService`). Les mots viennent de `js/mots-nature.js` par `partageFormat.motNatureContexte` ; aucun module de partage ne les recopie (le banc le vérifie).
- Le code est lu du contexte actif au moment du partage (`coursDuContexteActif` et `typeServiceDe`, modes.js, appelés tels quels).
- Rien ne s'écrit dans le matériel : la nature vit au manifeste, puis au registre d'import (`partage_packagesImportes[].natureContexte`). Les items de `partage_*` ne la portent pas.
- Elle s'affiche à trois endroits : la fenêtre de réception, la liste des packages importés (Réglages › Données) et la ligne de chaque item de « Partagés par des collègues » dans les cinq bibliothèques.
- Un document reçu puis repartagé garde sa nature d'origine (`partageSection.natureContextePour`). Reçu sans nature, il repart sans nature : celle du contexte de qui retransmet n'est jamais empruntée.
- Un fichier sans nature s'ouvre et ne montre rien.
- Pas de filtre (#327), comme le dit la consigne.

### #696, la copie

- Fenêtre de partage : une phrase de plus, après celle de la signature.
- Fenêtre de réception : la phrase « Les items importés restent à part… » est remplacée par une seule phrase qui dit la copie et sa place à part.
- Rien dans les fenêtres de suppression (le banc le tient).

### #1091, trop de niveaux

- Constat reproduit par le banc : une grille dont un critère porte 21 descripteurs, ou une échelle de 11 niveaux, donne un paquet que notre propre validation refuse. L'export s'arrêtait donc à l'auto-contrôle (« détail dans la console »).
- `partageExport.messageTropDeNiveaux` nomme ce qui dépasse AVANT la fenêtre de partage : le ou les critères d'une grille (seule, ou emportée par une cartouche ou une production), l'échelle (seule, ou emportée par une pratique).
- Les bornes (20 et 10) sont lues au schéma, pas recopiées.
- La saisie n'est pas bridée.
- Inchangé : une grille dont l'échelle liée a plus de 10 niveaux part sans cette échelle (`echellePeutVoyager`, #1090).

## Source et stock

Source seulement. Le stock n'est pas touché : les packages déjà importés n'ont pas de nature au registre, et rien ne s'affiche pour eux. Aucun rattrapage n'est possible (le fichier d'origine ne la portait pas), aucun n'est tenté.

## Compatibilité

Le manifeste est fermé. Une Luciole d'avant cette version REFUSE un fichier qui porte `natureContexte` et dit de recharger la page. Un fichier parti sans cours actif ne porte pas le champ et reste lisible partout. Dans l'autre sens, rien ne change : cette version ouvre tous les fichiers d'avant.
À dire dans les Nouvelles. Ligne proposée : « Un fichier partagé dit maintenant de quel contexte il vient (enseignement, orthopédagogie ou centre d'aide). Pour l'ouvrir, la personne qui le reçoit doit avoir cette version : si Luciole refuse le fichier, elle recharge la page. »

## Textes VALIDÉS par Grégoire

**Validés en bloc le 23 déc. 2026, 20 h 24 (Toronto), « validé », sans retouche : T1 à T7 et S1 à S7.** S7 reste un point de l'assemblage : le mot « Provenance » est gardé ici, et se compare aux textes du lot A quand ils sont soumis.

| | Où | Texte |
|---|---|---|
| T1 | réception, liste des packages importés, ligne d'un item de « Partagés » | « Provenance : Orthopédagogie » (ou « Enseignement », « Centre d’aide »). Dans les bibliothèques : « par Nom · Provenance : Orthopédagogie » |
| T2 | fenêtre de partage | « La personne reçoit une copie. Ce qu'elle en fait ne change rien à ton original. » |
| T3 | fenêtre de réception | « C'est une copie : ce que tu en fais ne change rien à l'original. Elle reste à part, dans la section « Partagés ». » |
| T4 | partage refusé, un critère | « Le critère « X » a des descripteurs pour plus de 20 niveaux. Retire ceux qui ne servent plus avant de partager. » |
| T5 | partage refusé, plusieurs critères (NEUF) | « Les critères « X » et « Y » ont des descripteurs pour plus de 20 niveaux. Retire ceux qui ne servent plus avant de partager. » |
| T6 | partage refusé d'une cartouche ou d'une production (NEUF) | « Dans la grille « G », le critère « X » a des descripteurs pour plus de 20 niveaux. Retire ceux qui ne servent plus avant de partager. » |
| T7 | partage refusé d'une échelle, ou d'une pratique qui l'emporte (NEUF) | « L'échelle « E » a plus de 10 niveaux. Retire ceux qui ne servent plus avant de partager. » |

T1 à T4 sont les T7 à T10 de la consigne. T5 à T7 n'y étaient pas.

## Suppositions CONFIRMÉES par Grégoire (23 déc., 20 h 24)

- **S1** (SC1 de la consigne) : trois natures, « Enseignement », « Orthopédagogie », « Centre d’aide ».
- **S2** : la provenance s'affiche aussi pour l'enseignement (« Provenance : Enseignement »), pas seulement pour les services.
- **S3** : sans cours actif au moment du partage, le fichier part sans nature. Rien n'est deviné.
- **S4** : la copie faite par « Dupliquer vers ce trimestre » ne garde pas la provenance. Elle devient ton matériel ; l'attribution à l'auteur·e, elle, reste.
- **S5** : dans les bibliothèques, la provenance suit l'auteur·e sur la même ligne, séparée par un point médian.
- **S6** : une pratique dont l'échelle a plus de 10 niveaux est refusée comme l'échelle seule (T7).
- **S7** : le mot « Provenance ». Le lot A (comparer deux exemplaires) emploie aussi « provenance », pour l'origine d'un exemplaire. Deux sens pour un mot si les deux lots gardent le leur : à trancher à la validation des textes des quatre lots.

## Vérification

- Vitest, suite entière, depuis `tests/` : 1 144 fichiers, 15 653 essais, tous verts. La sentinelle `anticache-fichiers-modifies`, rouge sur la réunion, est verte ici : pas cherché pourquoi (clone superficiel du nuage, sans doute) ; elle reste à attendre rouge avant la release.
- Bancs neufs : `partage-nature-du-contexte-840` (21), `partage-copie-696` (5), `partage-trop-de-niveaux-1091` (13).
- Six break-tests joués, tous rouges comme attendu :
  1. la garde de #1091 éteinte dans `exporterEntite` : (i) et (j) rouges ;
  2. le compte de #1091 qui prend toutes les clés : (f) rouge ;
  3. le ré-export sans la nature d'origine : X.a et X.b rouges ;
  4. des lecteurs injectés qui devinent le contexte actif : X.c rouge ;
  5. `natureContexte` déclaré sans liste fermée : R.c et T.b rouges ;
  6. un texte de copie posé dans la suppression : rouge.
- Chromium (indice, pas verdict) : `partage-fichier-dit-ce-qu-il-est-1296-c.spec.js`, 4 essais verts, trajet réel entre deux espaces (orthopédagogie, centre d'aide, sans cours actif, puis fenêtre de partage et refus). Les bancs du partage déjà là : 15 verts sur 16 ; le rouge est `lot-j0-bis-partage-apres-preparation` (« réel »), qui exige le partage natif de WebKit et ne touche pas ce lot.
- **WebKit n'a pas été joué** (le nuage ne l'a pas). À jouer sur le Mac à l'assemblage : les bancs du partage et celui du lot.
- Complexité : `validerPackage` reste à 31, aucune fonction neuve au-dessus de 15 (`construirePackage` passe de 14 à 15).
- Captures (données fictives), dans `/mnt/project-files/plan-1.296/` : `lot-c-fenetre-de-partage-1180.png`, `lot-c-fenetre-de-reception-1180.png`, `lot-c-liste-des-partages-1180.png`.

## À la main, sur le Mac et l'iPad

1. Dans un service d'orthopédagogie, partager une grille ; l'ouvrir dans un autre espace : « Provenance : Orthopédagogie » à la réception et dans « Partagés ».
2. Repartager ce document reçu depuis un cours d'enseignement : la provenance reste « Orthopédagogie ».
3. Ouvrir un fichier fait avant cette version : aucune provenance, aucune erreur.

## Trouvailles, inscrites et laissées

- Les autres bornes du schéma (plus de 10 niveaux dans une cartouche, plus de 50 critères, un texte de plus de 5 000 caractères) mènent encore au message qui renvoie à la console. Hors du lot : la consigne nomme deux bornes. Pas de fiche ouverte, aucun symptôme vécu.
- L'aide de la page (index.html, « collaboration ») ne dit pas encore la provenance ni la copie. Laissé pour l'assemblage, avec les textes validés.

## Pour l'assemblage

- `index.html` n'est pas touché : `scripts/release.mjs` posera les jetons des fichiers changés.
- Si le lot A garde son bandeau de comparaison avec « provenance », voir S7.
- `tests/unit/bareme-1-editeur.test.js` (I.b) nomme `partage-export.js` parmi les lecteurs de `descripteurs` : conflit possible si un autre lot touche cette liste.
