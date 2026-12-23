# Rapport — 1.287, lot B : les écrans du lien critère-objectif et le bilan d'une intervention

**23 décembre 2026.** Fiches #1259 (étapes 3 et 4) et #1261. Consigne : `CONSIGNE-2026-12-22-reperer-et-accompagner.md`, lot B ; plan : `PLAN-1259-v2-2026-12-22.md`.
Branche `lot/1259-ecrans-et-bilan`, partie de `lot/1259-lien-critere-objectif` (lot A, PR n° 219, sommet ddbfc2101). PR en brouillon, empilée sur la PR 219. Ni fusion, ni release, ni ligne aux Nouvelles ; rien de coché au BACKLOG.

## 0. Depuis la première remise (23 déc., 14 h 30, Toronto)

**Validé par Grégoire** dans le chat du projet, 14 h 29 à 14 h 30 (« Ça convient », trois fois), sur ce que le coordinateur lui a montré :
- la grille : « Évalue l'objectif », « Proposés d'après ton devis », rien de coché d'avance, la phrase d'aide du pli et la question du premier lien ;
- le bilan : le tableau, les trois phrases qui le suivent, la phrase du stock, **avec un changement, codé : « 0 pt » au lieu de « +0 pts » quand rien n'a bougé** ;
- le profil (colonne « Critère ou objectif », critères avec leur niveau) et la fiche d'intervention (« Critères et objectifs ciblés », « Objectif », « Critères : … » sans niveau) : **SB8 est donc confirmée** ;
- le rapprochement de la démo (Rigueur et Plausibilité).

**Validé ensuite** (14 h 31 à 14 h 34) : **SB4** (« Oui » : le groupe d'avant reste figé, même si quelqu'un s'ajoute plus tard) ; puis, d'un « Oui c'est bien », le dernier groupe de textes : la bulle 6 du parcours, les passages de l'Aide (forces et défis, dépistage), la phrase du lien rompu, et les bulles et passages qui redisent ce que le bilan compare.

**Pas montrés mot pour mot à Grégoire** (petits libellés) : la phrase du pli sans carte ni devis, « L'objectif « … » n'existe plus. » (lien à moitié rompu), « Retirer ce lien », les noms des types de blocs, « aucun pour l'instant », « Sans titre », le sous-titre du tableau de bord, « groupe : 68 % (21) », « 1 sur 2 ». Suppositions pas encore confirmées : SB1, SB2, SB3, SB5, SB6, SB7, SB9, SB10.

**Supposition ajoutée, SB10** : l'écart nul avec le groupe s'écrit aussi « 0 pt » (même forme que l'évolution nulle).

**Correction du lot A reprise** (commit c0c0379f de la PR 219, fusionné ici sans conflit) : un lien vers un devis dont l'identifiant vient d'ailleurs se retrouve par son libellé. Le pli compare maintenant les liens par l'objectif qu'ils désignent : la case d'un tel lien est cochée, et la décocher le retire sans en poser un second. Essai Vitest C6 (mutation détectée) et essai d'écran dans « A ter ».

**Banc d'écran sans pause fixe** : la sentinelle `sentinelle-pauses-apres-ouverture` refusait ses 21 délais ; il attend maintenant le repos de l'application.

Mesuré après ces reprises : Vitest entier 15 342 verts sur 15 345 avant le retrait des pauses, soit les deux sentinelles de release et celle des pauses, verte depuis ; banc d'écran 7/7 sous Chromium et WebKit Linux ; `objectifs-des-criteres-1259` et `materiel-devis` verts sous Chromium.

## 1. Ce qui est fait

**La grille (étape 3).** Sous chaque critère, un pli « Évalue l'objectif » (`js/grille-objectifs.js`, neuf). Il offre les blocs admis des cartes du cours, puis les éléments des devis rangés ; en tête, « Proposés d'après ton devis » quand un critère de performance ressemble au nom du critère. Rien n'est coché d'avance, plusieurs choix sont permis. Cocher écrit le lien par les portes d'écriture des autres champs d'un critère (grille enregistrée ou en création). Un lien vers un devis pose d'abord les identifiants dans la réserve. Sans carte ni devis : une phrase, aucun menu vide. Lien rompu : une phrase et un bouton « Retirer ce lien ». Au premier lien d'une grille déjà évaluée : la question de la consigne.

**Les lecteurs (étape 4).** Forces et défis et la carte RàI nomment l'objectif et, dessous, les critères qui le nourrissent avec leur niveau. La fiche d'intervention offre l'objectif à la place de ses critères (« Critères et objectifs ciblés »), le compte « en défi » et l'objectif suggéré le suivent. Le sous-titre du tableau de bord nomme l'objectif de fondation.

**Le bilan (#1261).** `js/interventions-bilan.js` (neuf, module pur). Le tableau compare, pour chaque critère ou objectif ciblé puis pour l'assiduité et la complétion : avant, après, évolution, écart avec le reste du groupe avant et après. L'« avant » d'une personne fige A, C, ses critères et ses objectifs ; l'« avant » du groupe est un agrégat (moyenne et nombre), sans aucun DA. Une ligne ne compare que les personnes qui ont les deux temps et dit combien. Un inconnu reste un tiret, jamais 0. Sur un service d'aide : le tableau d'avant ce lot, sans A, C ni groupe.

**Le stock.** Une intervention commencée avant ce lot n'est pas complétée : tiret pour A, C et le groupe d'avant, et la phrase de la consigne. Aucune donnée existante n'est réécrite.

**Aide, bulles, parcours.** Trois passages de l'Aide, deux bulles (`interv-criteres-cibles`, `interv-bilan`), trois bulles du septième parcours ; le geste « Je regarde » coche l'objectif que la rigueur évalue.

## 2. Suppositions du lot A que ce lot tient pour acquises

Aucune n'est confirmée par Grégoire. Si l'une tombe, voici ce qui bouge ici.

1. **SA1, pondération d'un objectif = la plus haute de ses critères.** Le lot B ne la calcule pas ; il l'hérite dans l'ordre des lignes et le compte « en défi ».
2. **Un lien à moitié rompu suit l'objectif restant.** Le pli dit alors « L'objectif « … » n'existe plus. » sans « suivi par son nom ».
3. **Le choix de démo (Rigueur et Plausibilité reliés à « Mettre en œuvre une posture analytique »).** La bulle 6 de « Je regarde » nomme cet objectif mot pour mot, et le geste du parcours le coche. Un autre choix de démo oblige à récrire cette bulle.
4. **Identifiants d'éléments de devis tirés du texte.** Le pli s'appuie dessus : il appelle `devisLecture.donnerLesIds` au geste et range l'`elementId` rendu dans le lien et dans la case. Il ne calcule aucun identifiant lui-même. Si le fil « Garder le lien quand le devis change » change la façon de donner l'identifiant, le pli suit, pourvu que `donnerLesIds` et `cleObjectif` gardent leur forme.
5. **Interventions lues par nom, objectifs à côté.** `snapshotAvant[da].criteres` reste par nom de critère ; les objectifs sont rangés à côté (`objectifs`). La mémoire du lot A demandait de retirer `MOYENNES_PAR_NOM` : je l'ai gardé, le bilan d'un critère ciblé par son nom en a besoin.

## 3. Suppositions propres à ce lot

- **SB1.** Cartes offertes : celles des cours dont une production emploie la grille ; sinon celles du cours actif. Pour chaque cours, ses cartes, à défaut celles sans cours.
- **SB2, ressemblance.** Un mot d'au moins quatre lettres, hors mots vides, de même racine (cinq premières lettres) dans le nom du critère et dans le critère de performance.
- **SB3.** Le titre reste « Critères ciblés » quand aucun objectif n'est offert.
- **SB4, le groupe.** « Avant » : figé une fois, au premier « avant », sur les autres étudiant·es du groupe-cours. « Après » : les autres étudiant·es d'aujourd'hui. Une personne ajoutée plus tard à l'intervention reste donc dans le groupe d'avant.
- **SB5.** Sur un service d'aide, ni A, ni C, ni groupe ne sont figés.
- **SB6.** La question du premier lien est la fenêtre native du navigateur (`confirm`).
- **SB7.** Un critère remplacé par un objectif garde sa case s'il était déjà ciblé ; un objectif ciblé puis disparu garde la sienne.
- **SB8.** Dans la fiche d'intervention, l'objectif montre « Critères : Rigueur, Plausibilité » SANS niveau : la fiche vaut pour un sous-groupe, il n'y a pas un niveau unique. Écart avec la ligne 66 de la consigne, qui demandait le niveau partout.
- **SB9.** Les grilles de la démo sont en lecture seule : leurs cases paraissent, désactivées.

## 4. Textes à valider

Grille : « Évalue l'objectif » · « aucun pour l'instant » · « Proposés d'après ton devis » · « Carte « nom » » · « Devis CODE » · les types (« Compétence », « Idée maîtresse », « Connaissance factuelle », « Connaissance conceptuelle », « Connaissance procédurale », « Connaissance métacognitive », « Élément de compétence ») · « Sans titre » · « Deux critères reliés au même objectif sont suivis ensemble, même s'ils portent des noms différents. » · « Pour relier ce critère à un objectif, crée une carte dans Conception › Alignement, ou range un devis ministériel dans Conception › Apporter mon matériel. » · « L'objectif « … » n'existe plus. Ce critère est suivi par son nom. » · « L'objectif « … » n'existe plus. » · « Retirer ce lien » · « Les productions déjà évaluées avec cette grille seront suivies par cet objectif. Des forces et des défis peuvent changer ; aucune note ne change. »

Fiche d'intervention : « Critères et objectifs ciblés » · « Objectif » (badge) · « Critères : … ».

Bilan : « Critère ou objectif » · « Avant » · « Après » · « Évolution » · « Écart avec le groupe, avant » · « Écart avec le groupe, après » · « Assiduité » · « Complétion » · « groupe : 68 % (21) » · « 1 sur 2 » · « Le groupe : les autres étudiant·es du groupe-cours, sans les personnes de l'intervention. Entre parenthèses, le nombre de personnes qui ont une valeur. » · « Une ligne ne compare que les personnes qui ont une valeur avant et après ; leur nombre est indiqué quand il en manque. » · « Cette intervention a commencé avant que Luciole garde ces données. » · « Comparaison automatique, avant et après l'intervention : les critères et les objectifs ciblés, l'assiduité, la complétion et l'écart avec le reste du groupe. » · « Une remontée n'est qu'un signe : qui part du plus bas remonte souvent un peu, même sans intervention. » (phrase reprise du parcours).

Profil : « Critère ou objectif » (en-tête) · « Rigueur : En Développement » (forme) · tableau de bord : « Critères et objectifs multistructurels surveillés : ».

Bulles : `interv-criteres-cibles` (« Critères de la grille de dépistage et objectifs suivis que l'intervention cible. Un critère relié à un objectif laisse sa place à cet objectif. […] ») et `interv-bilan` (« […] sur les critères et les objectifs ciblés, l'assiduité et la complétion, avec l'écart entre les personnes de l'intervention et le reste du groupe. […] »).

Parcours « Lire ta classe » : bulle 6 de « Je regarde » (« « Critères et objectifs ciblés » : la fiche cochait tout ce qui est en défi ; l'exemple ne garde que l'objectif « Mettre en œuvre une posture analytique », celui que la rigueur et la plausibilité évaluent. On n'agit pas sur tout à la fois. ») et les deux bulles « Après l'intervention ». La ligne « Sous « Critères ciblés » » de « Nous faisons » est restée d'origine : avec le matériel de l'enseignant·e, le titre dépend de ses liens.

Aide : trois passages (fiche d'intervention et bilan, Forces et défis, grille de dépistage).

## 5. Mesuré

- Vitest entier : 15 335 verts sur 15 337 avant les derniers ajouts ; bancs neufs rejoués ensuite (32 essais verts). Les deux rouges existent aussi sur la branche du lot A (vérifié) : `sentinelle-anticache-fichiers-modifies` (jetons `?v=` à refaire à la release) et `sentinelle-825-ouverture-immuable` (pack de démo changé sans release). Je n'ai pas re-jetonné.
- Bancs neufs : `bilan-intervention-1261.test.js` (18), `grille-objectifs-1259.test.js` (14), dix mutations jouées, toutes détectées ; `ecrans-et-bilan-1259-1261.spec.js` (7 essais).
- Chromium : banc neuf 7/7 ; huit bancs voisins, 42 verts, 0 rouge.
- WebKit Linux : 30 verts, 2 rouges, tous deux dans `je-regarde-lire-ta-classe` (essai B, deux tailles). Le même essai est rouge sur la branche du lot A sous WebKit, au même endroit (rang « 4 sur 10 ») : hérité, pas de ce lot. Sous Chromium il est vert.
- Pas de défilement de côté de la page à 820 px (grille et bilan). Captures clair et sombre : `/mnt/project-files/plan-1.287/lot-b/`.
- **Deux défauts trouvés par le banc d'écran, corrigés** : le pli n'offrait aucune carte dans l'application, puis sa case n'écrivait rien. Les deux tenaient à des fonctions enfermées dans la fermeture d'un autre fichier, invisibles en Vitest. Trois fonctions de `grilles.js` sont maintenant sorties sur `window`.

## 6. Non vérifié

Safari sur Mac et iPad. La suite Playwright entière. Le pli dans une grille en création (`temp`) à l'écran. Le mode anonymisé. Un bilan réel après plusieurs semaines (le banc recule l'« avant » à la main). Le partage d'une grille portant des liens (lot A). `correction-da.js` : `snapshotAvant` est indexé par DA comme avant ; `avantGroupe` n'en porte aucun.

## 7. Trouvailles

1. **Inscrire :** les deux sentinelles rouges et l'essai WebKit de « Je regarde » rouge viennent du lot A ; à régler sur sa branche ou à l'assemblage.
2. **Inscrire :** la cible (`determinerCibleIntervention`) n'est affichée par aucun écran du profil ; « l'objectif en titre » de la consigne n'a donc rien à y changer.
3. **Conflit prévisible avec le lot C (PR 218) : faible.** Dans `js/interventions.js`, la PR 218 ajoute une fonction après `interventionsDuContexteActif` et une ligne d'export ; dans `styles.css`, un bloc vers la ligne 9054. Aucune de ces lignes ne recoupe les miennes. Les jetons d'`index.html` se croiseront à la release, comme toujours.
4. Réglé : « +0 pts → » pour une évolution nulle devient « 0 pt → » (voir § 0).
