# Rapport : « copie » devient « production » (premier lot de la 1.284)

22 décembre 2026. Branche `lot/copie-devient-production`, partie de `main` 7781fa7 (1.283.0).
Consigne : `CONSIGNE-2026-12-20-copie-vers-production.md` et `TEXTES-VALIDES.md` (dossier du projet `copie-production/`).
PR en brouillon. Ni fusion, ni release, ni ligne écrite dans `js/changelog-data.js`.

## En bref

- **277 lignes de texte changées** dans `index.html` et 47 fichiers de `js/` (section 1).
- **193 phrases douteuses**, en onze familles, laissées telles quelles au premier passage (section 2), puis **tranchées par Grégoire le 22 décembre** et appliquées au second passage (section 5).
- Une sentinelle neuve refuse tout « copie » visible, dans les fichiers touchés, qui n'est pas dans une liste explicite.
- Les jetons anti-cache des 47 fichiers JS passent à `?v=20261221p`.

## Les règles appliquées

- **R0.** « copie » (l'objet de l'étudiant·e) devient « production ». Les deux mots sont féminins : les accords ne bougent pas.
- **R1.** Quand la phrase nomme aussi la production au sens de consigne, l'objet de l'étudiant·e est marqué par « reçue » ou « remise ».
- **R2.** Quand la phrase parle du document lui-même et nomme la production, elle dit « fichier ».
- **R3.** Statuts : « production non recevable », « production non remise » (aussi à la place de « travail non remis »), « Production incomplète ».
- **R4.** « copie » au sens de duplicata reste : « Créer une copie », copie d'essai, copie indépendante, « copie complète » du codex, presse-papiers.

Non touchés, comme la consigne le demande : identifiants, clés de stockage, classes CSS, noms de fichiers, commentaires, `console.*`, champs des formats d'export, `js/changelog-data.js`, `scripts/`, `plans de travail/`.

## Ce que j'ai supposé (à corriger en dix secondes si c'est faux)

1. **« reçue(s) » sur les libellés nus qui se confondraient avec la gestion des consignes** (R1 étendue). Exemples : « Importer les productions reçues » (accueil et import), « Modifier les productions reçues », « Importer une production reçue », « Supprimer une production reçue », « Réimporter la production reçue ». Motif : le 19 octobre, « Importer des productions » avait été renommé « Importer des copies » justement parce que « productions » y désignait les consignes.
2. **« la production remise »** dans deux définitions du glossaire.
3. **R2 (« fichier »)** à six endroits hors du groupe 2 validé : glossaire (Réassigner), deux messages de `travaux-ui.js`, « Aucun fichier ni évaluation » (`travaux-export-pdf.js`), « les trois fichiers répondent » (parcours Recevoir), « l'évaluation du fichier » (Aide).
4. **R3 étendue** à l'accueil (« N productions non remises ») et à une phrase de l'Aide (« une production non remise »).
5. **Textes lus par les élèves** : l'introduction par défaut de l'autoévaluation dit « dans ta production » (`export-pdf.js`) ; la synthèse dit « Note de la production : » et « Cette production n'a pas de niveau général ». Ces mots s'impriment sur leurs PDF : à relire.
6. **Le prompt d'IA des cartouches** dit « détail de production » (`cartouches.js`).
7. **Les messages du codex** (productions manquantes, causes, boutons « Écrire sans cette production ») suivent R0. Effet de bord à relire : « fichier de production reçu », « Fichiers de productions à recevoir ».
8. **Les noms d'objectifs Plausible** (« Copies importées », « Copie annotée ») ne changent pas : ils doivent rester identiques à ceux créés dans Plausible le 16 décembre.
9. **Le repli de nom de fichier « Copie »** (`travaux-import.js`) ne change pas : c'est un nom de fichier.
10. **Les essais qui comparent le code à un fichier de référence daté** de `plans de travail/` (textes d'aide, barèmes, modèles de parcours) lisent maintenant ce fichier à travers `versProduction()` (`tests/unit/_helpers/copie-devient-production.js`, des paires de phrases explicites). Les fichiers de référence restent tels que validés à leur date.

## Source ou stock

Le lot change des textes du code : il tarit la source. Il ne touche à aucune donnée déjà écrite chez les gens. Ce qui reste dans le stock et dira encore « copie » : les textes que l'enseignant·e a saisis ou importés (introduction d'autoévaluation personnalisée, cartouches, noms de fichiers), et les PDF déjà exportés. Rien n'est réécrit d'office.

## 1. Avant, après : tous les textes changés

Le numéro de ligne est celui de la branche. Les longues phrases sont réduites aux mots autour du changement.

| Fichier : ligne | Avant | Après |
|---|---|---|
| index.html : 5650 | Une copie non recevable (plagiat, IA non … | Une production non recevable (plagiat, IA non … |
| index.html : 5654 | value="ecarter" data-on-change="choisirSortNonRecevableMat"> L'écarter, comme une copie non remise | value="ecarter" data-on-change="choisirSortNonRecevableMat"> L'écarter, comme une production non remise |
| index.html : 5659 | … règle. Quand tu marques une copie non recevable, elle apparaît déjà cochée ; tu peux la changer pour cette copie-là. | … règle. Quand tu marques une production non recevable, elle apparaît déjà cochée ; tu peux la changer pour cette production-là. |
| index.html : 7430 | … dû et qu'au moins une copie du groupe est évaluée. | … dû et qu'au moins une production du groupe est évaluée. |
| index.html : 8256 |  |  |
| index.html : 8502 | … travail en cours : cette copie n'a pas de note et ne compte pas dans la note de l'étudiant·e. Décoche la case « Incomplet » pour évaluer la copie terminée. | … travail en cours : cette production n'a pas de note et ne compte pas dans la note de l'étudiant·e. Décoche la case « Incomplet » pour évaluer la production terminée. |
| index.html : 9347 | … Annoter et en Évaluer. La copie prend l'autre côté. | … Annoter et en Évaluer. La production prend l'autre côté. |
| index.html : 10321 | … verrouillées ; un brouillon, une copie « Incomplet ; travail en cours » et une production diagnostique n'y entrent pas. Une production à pondération 0, comme un artefact de portfolio, n'y entre pas non plus ; une production facultative évaluée, si. Un travail non remis sort de la moyenne ; une copie non recevable y vaut 0. Pendant une reprise, l'originale compte jusqu'à ce que la reprise soit réévaluée et verrouillée. Un jeton de délai ne change rien à la note. Avec un « Verrou sur une évaluation », la note est plafonnée si cette évaluation reste sous son seuil. Sans aucune copie qui compte, la note n'est … | … verrouillées ; un brouillon, une production « Incomplet ; travail en cours » et une production diagnostique n'y entrent pas. Une production à pondération 0, comme un artefact de portfolio, n'y entre pas non plus ; une production facultative évaluée, si. Une production non remise sort de la moyenne ; une production non recevable y vaut 0. Pendant une reprise, l'originale compte jusqu'à ce que la reprise soit réévaluée et verrouillée. Un jeton de délai ne change rien à la note. Avec un « Verrou sur une évaluation », la note est plafonnée si cette évaluation reste sous son seuil. Sans aucune production qui compte, la note n'est … |
| index.html : 10323 | … note n'est pas calculable. Une copie non recevable est non satisfaisante ; un travail non remis ou une copie « Incomplet ; travail en … | … note n'est pas calculable. Une production non recevable est non satisfaisante ; une production non remise ou une production « Incomplet ; travail en … |
| index.html : 10325 | … comptent : le niveau d'une copie n'y entre pas. Tant qu'une … | … comptent : le niveau d'une production n'y entre pas. Tant qu'une … |
| index.html : 10327 | … soit son statut : une copie non recevable, une reprise ou … | … soit son statut : une production non recevable, une reprise ou … |
| index.html : 10383 | … tu regardes dans toutes les copies pour en juger. Dans un … | … tu regardes dans toutes les productions pour en juger. Dans un … |
| index.html : 10412 | … tu te poses devant la copie. | … tu te poses devant la production. |
| index.html : 10413 | … tu regardes dans toutes les copies pour juger d’un critère. On … | … tu regardes dans toutes les productions pour juger d’un critère. On … |
| index.html : 10414 | … que tu observes dans une copie, à un niveau donné ; une réponse possible à la question du critère. Une seule vaut pour une copie. | … que tu observes dans une production, à un niveau donné ; une réponse possible à la question du critère. Une seule vaut pour une production. |
| index.html : 10420 | … lequel donne le résultat d’une copie. Avec les niveaux, l’application te demande, pour chacun, sa plage de notes et la note qu’une copie reçoit à ce niveau : … | … lequel donne le résultat d’une production. Avec les niveaux, l’application te demande, pour chacun, sa plage de notes et la note qu’une production reçoit à ce niveau : … |
| index.html : 10427 | … attendent, et la note d’une copie affiche « -- » tant … | … attendent, et la note d’une production affiche « -- » tant … |
| index.html : 10446 | … »), ce qu’on attend d’une copie qui les obtient et, si … | … »), ce qu’on attend d’une production qui les obtient et, si … |
| index.html : 10487 | … que tu comptes sur la copie. Tu choisis le calcul dans … | … que tu comptes sur la production. Tu choisis le calcul dans … |
| index.html : 10489 | … de la longueur de la copie : le même nombre d’occurrences coûte moins sur une copie plus longue. Tu fixes la … | … de la longueur de la production : le même nombre d’occurrences coûte moins sur une production plus longue. Tu fixes la … |
| index.html : 10490 | … à chaque 60 mots. Une copie qui l’atteint a la note entière ; en deçà, la note baisse en proportion. Une copie sans occurrence a la note … | … à chaque 60 mots. Une production qui l’atteint a la note entière ; en deçà, la note baisse en proportion. Une production sans occurrence a la note … |
| index.html : 10491 | … soit la longueur de la copie. La longueur reste comptée pour … | … soit la longueur de la production. La longueur reste comptée pour … |
| index.html : 10493 | … Quand une donnée de la copie vaut 0 » dit ce … | … Quand une donnée de la production vaut 0 » dit ce … |
| index.html : 10505 | … Cas d'interprétation » situe la copie par des paliers, d'après une … | … Cas d'interprétation » situe la production par des paliers, d'après une … |
| index.html : 10506 | … selon une valeur de la copie : un compte, la note, … | … selon une valeur de la production : un compte, la note, … |
| index.html : 10509 | … que tu poses, sur toute copie évaluée avec cette grille. Chaque … | … que tu poses, sur toute production évaluée avec cette grille. Chaque … |
| index.html : 10510 | … puis le cas de sa copie dans les paliers, puis le … | … puis le cas de sa production dans les paliers, puis le … |
| index.html : 10513 | … pondérations avant de corriger. Une copie déjà évaluée garde sa note. … | … pondérations avant de corriger. Une production déjà évaluée garde sa note. … |
| index.html : 10686 | … « Importer » range les copies. | … « Importer » range les productions. |
| index.html : 10688 | 3. Suivre les copies : dans Annoter, chaque copie porte une pastille, « Importé … | 3. Suivre les productions : dans Annoter, chaque production porte une pastille, « Importé … |
| index.html : 10693 | … disque » range aussi les copies dans un dossier de ton … | … disque » range aussi les productions dans un dossier de ton … |
| index.html : 10711 | Une rangée par copie attendue. « Statut » porte … | Une rangée par production attendue. « Statut » porte … |
| index.html : 10713 | … l'étudiant·e, la production et l'évaluation de la copie. | … l'étudiant·e, la production et l'évaluation du fichier. |
| index.html : 10715 | … les rangées cochées, envoie les copies à la corbeille, après une … | … les rangées cochées, envoie les productions à la corbeille, après une … |
| index.html : 10732 | … », dans le tableau des copies, ouvre la visionneuse. Sous la barre des copies, une deuxième barre porte les … | … », dans le tableau des productions, ouvre la visionneuse. Sous la barre des productions, une deuxième barre porte les … |
| index.html : 10750 | … barre (sous la barre des copies) : « Verrouiller », « Effacer la saisie », la case « Incomplet », puis trois menus : « Intégrité », « Jeton » (voir « Utiliser les jetons ») et « Paramètres » (la grille, l'échelle et la cartouche). Cochée, « Incomplet » met la copie de côté, sans note ni jeton, et elle garde sa pastille « Incomplet » : voir « Copies non remises, non recevables, soupçonnées … | … barre (sous la barre des productions) : « Verrouiller », « Effacer la saisie », la case « Incomplet », puis trois menus : « Intégrité », « Jeton » (voir « Utiliser les jetons ») et « Paramètres » (la grille, l'échelle et la cartouche). Cochée, « Incomplet » met la production de côté, sans note ni jeton, et elle garde sa pastille « Incomplet » : voir « Productions non remises, non recevables, soupçonnées … |
| index.html : 10751 | … la tranche qui décrit la copie, puis ses points, ou passe … | … la tranche qui décrit la production, puis ses points, ou passe … |
| index.html : 10778 | … Propriétés du fichier » d'une copie, la case « Cette copie est une reprise : appliquer … | … Propriétés du fichier » d'une production, la case « Cette production est une reprise : appliquer … |
| index.html : 10792 | ▼ Copies non remises, non recevables, soupçonnées … | ▼ Productions non remises, non recevables, soupçonnées … |
| index.html : 10798 | Une copie peut être non remise, non … | Une production peut être non remise, non … |
| index.html : 10807 | … : la Liste marque la copie « Non recevable (Plagiat) » … | … : la Liste marque la production « Non recevable (Plagiat) » … |
| index.html : 10811 | Une copie non recevable compte comme non remise dans la complétion (C) ; elle reste dans le total attendu. Dans la note, c'est toi qui choisis son sort. Ta pratique de notation porte ta règle ; quand tu marques une copie non recevable, ta règle apparaît déjà cochée sous le menu, et tu peux la changer pour cette copie-là. | Une production non recevable compte comme non remise dans la complétion (C) ; elle reste dans le total attendu. Dans la note, c'est toi qui choisis son sort. Ta pratique de notation porte ta règle ; quand tu marques une production non recevable, ta règle apparaît déjà cochée sous le menu, et tu peux la changer pour cette production-là. |
| index.html : 10813 | … elle est traitée comme une copie non remise. En cumulative, elle n'entre pas dans la moyenne ; en spécifications, elle compte comme un travail non remis ; en hybride, elle manque au portfolio, avec ce que ta pratique fait d'une copie manquante. Une terminale écartée laisse … | … elle est traitée comme une production non remise. En cumulative, elle n'entre pas dans la moyenne ; en spécifications, elle compte comme une production non remise ; en hybride, elle manque au portfolio, avec ce que ta pratique fait d'une production manquante. Une terminale écartée laisse … |
| index.html : 10815 | … est ton jugement : la copie n'y entre pas par calcul. | … est ton jugement : la production n'y entre pas par calcul. |
| index.html : 10817 | … Pratiques. Une reprise remplace la copie non recevable, quel que soit … | … Pratiques. Une reprise remplace la production non recevable, quel que soit … |
| index.html : 10824 | … À vérifier », et la copie s'évalue normalement d'ici ta décision. | … À vérifier », et la production s'évalue normalement d'ici ta décision. |
| index.html : 10829 | … copie), met de côté une copie inachevée, sans note ni jeton : elle n'entre pas dans la note, et compte comme remise dans la complétion (C) jusqu'à ce que tu décoches la case pour évaluer la copie terminée. | … copie), met de côté une production inachevée, sans note ni jeton : elle n'entre pas dans la note, et compte comme remise dans la complétion (C) jusqu'à ce que tu décoches la case pour évaluer la production terminée. |
| index.html : 10832 | … évaluation est gardée, mais la copie montre « Non recevable » … | … évaluation est gardée, mais la production montre « Non recevable » … |
| index.html : 10846 | Cet écran sort tes copies et tes évaluations de l'application, … | Cet écran sort les productions de tes étudiant·es et tes évaluations de l'application, … |
| index.html : 10850 | Export Léa : la copie annotée et son évaluation en … | Export Léa : la production annotée et son évaluation en … |
| index.html : 10853 | … de l'écran dit ce que tes copies occupent. | … de l'écran dit ce que les productions reçues occupent. |
| index.html : 10896 | … n'y entre qu'une fois qu'une copie, au moins, compte dans la … | … n'y entre qu'une fois qu'une production, au moins, compte dans la … |
| index.html : 11011 | … a été posé sur les copies de l’étudiant·e, sur le trimestre … | … a été posé sur les productions de l’étudiant·e, sur le trimestre … |
| index.html : 11065 | … » de l'échelle de tes copies ; si ton échelle n'en … | … » de l'échelle de tes productions ; si ton échelle n'en … |
| index.html : 11098 | … début de trimestre, une seule copie peut l'allumer ; | … début de trimestre, une seule production peut l'allumer ; |
| index.html : 11102 | … dû et au moins une copie du groupe évaluée). | … dû et au moins une production du groupe évaluée). |
| index.html : 11249 | … dans la grille de la copie. Entre deux défis de même … | … dans la grille de la production. Entre deux défis de même … |
| accompagnement-contenu-hover.js : 315 | 'Ce qu’on attend d’une copie qui obtient ces points.', | 'Ce qu’on attend d’une production qui obtient ces points.', |
| accompagnement-contenu-hover.js : 325 | … la tranche qui décrit la copie, puis ses points.', | … la tranche qui décrit la production, puis ses points.', |
| accompagnement-contenu-hover.js : 412 | 'Recevable ou non. Une copie non recevable (plagiat, IA non … | 'Recevable ou non. Une production non recevable (plagiat, IA non … |
| accompagnement-contenu-hover.js : 479 | … codes spécifiques directement sur la copie de l\'étudiant·e.', | … codes spécifiques directement sur la production de l\'étudiant·e.', |
| accompagnement-contenu-hover.js : 485 | … re-déposer. Ne concerne que les copies allégées avant le retrait de … | … re-déposer. Ne concerne que les productions allégées avant le retrait de … |
| accompagnement-contenu-hover.js : 539 | … avec lesquels tu évalues chaque copie. Tu peux la choisir plus … | … avec lesquels tu évalues chaque production reçue. Tu peux la choisir plus … |
| accompagnement-contenu-hover.js : 805 | 'Annote les copies et évalue selon la grille … | 'Annote les productions et évalue selon la grille … |
| accompagnement-contenu-hover.js : 960 | … lequel donne le résultat d’une copie. Avec les niveaux, tu diras … | … lequel donne le résultat d’une production. Avec les niveaux, tu diras … |
| accompagnement-contenu-terme.js : 108 | … que tu comptes sur la copie).', | … que tu comptes sur la production).', |
| accompagnement-contenu-terme.js : 131 | … tu te poses devant la copie.', | … tu te poses devant la production.', |
| accompagnement-contenu-terme.js : 140 | … tu regardes dans toutes les copies pour juger d’un critère. On … | … tu regardes dans toutes les productions pour juger d’un critère. On … |
| accompagnement-contenu-terme.js : 149 | … que tu observes dans une copie, à un niveau donné ; une réponse possible à la question du critère. Une seule vaut pour une copie.', | … que tu observes dans une production, à un niveau donné ; une réponse possible à la question du critère. Une seule vaut pour une production.', |
| accompagnement-contenu-terme.js : 178 | … et ce qu’on attend d’une copie qui les obtient. Chaque critère … | … et ce qu’on attend d’une production qui les obtient. Chaque critère … |
| accompagnement-contenu-terme.js : 187 | … 4), ce qu’on attend d’une copie qui les obtient et, si … | … 4), ce qu’on attend d’une production qui les obtient et, si … |
| accompagnement-contenu-terme.js : 224 | … que tu comptes sur la copie. La rétroaction se construit au … | … que tu comptes sur la production remise. La rétroaction se construit au … |
| accompagnement-contenu-terme.js : 251 | … que tu apposes sur les copies importées pour annoter le travail … | … que tu apposes sur les productions importées pour annoter le travail … |
| accompagnement-contenu-terme.js : 378 | … production (un tampon pos\u00e9 sur sa copie), d\u2019une observation en classe ou … | … production (un tampon pos\u00e9 sur la production remise), d\u2019une observation en classe ou … |
| accompagnement-contenu-terme.js : 577 | … tu regardes dans toutes les copies pour juger d’un critère. Dans … | … tu regardes dans toutes les productions pour juger d’un critère. Dans … |
| accompagnement-contenu-terme.js : 623 | … l’étudiant·e, la production ou l’évaluation d’une copie. « Réassigner », dans le menu « Actions » d’une rangée de la Liste, ouvre les « Propriétés du fichier » ; « Réassigner la sélection » le fait pour plusieurs copies.', | … l’étudiant·e, la production ou l’évaluation d’un fichier. « Réassigner », dans le menu « Actions » d’une rangée de la Liste, ouvre les « Propriétés du fichier » ; « Réassigner la sélection » le fait pour plusieurs fichiers.', |
| accueil-aujourdhui.js : 332 | … esc(titres.length > 1 ? `${titres.length} travaux non remis` : `Non remis : ${titres[0]}`), … | … esc(titres.length > 1 ? `${titres.length} productions non remises` : `Non remis : ${titres[0]}`), … |
| accueil.js : 198 | … 'evaluations\|evaluations-importer', icone: 'ico-acc-importer', titre: 'Importer des copies', desc: 'Fichiers PDF ou images … | … 'evaluations\|evaluations-importer', icone: 'ico-acc-importer', titre: 'Importer les productions reçues', desc: 'Fichiers PDF ou images … |
| atelier-algo.js : 74 | … que tu relèves sur la copie, et ce à quoi tu … | … que tu relèves sur la production, et ce à quoi tu … |
| atelier-algo.js : 75 | … tu les poses sur la copie, sans les modifier. Chaque code … | … tu les poses sur la production, sans les modifier. Chaque code … |
| atelier-algo.js : 78 | 'Les paliers situent la copie par rapport à la limite … | 'Les paliers situent la production par rapport à la limite … |
| atelier-algo.js : 79 | … la valeur établie sur sa copie, l’étudiant·e reçoit un commentaire précis … | … la valeur établie sur sa production, l’étudiant·e reçoit un commentaire précis … |
| atelier-algo.js : 81 | … à ta place sur chaque copie. Ce que dit chaque cas … | … à ta place sur chaque production. Ce que dit chaque cas … |
| atelier-algo.js : 91 | … à 0 alors que la copie porte au moins un code.', | … à 0 alors que la production porte au moins un code.', |
| atelier-algo.js : 92 | … sont acquis et que la copie porte au moins un code. … | … sont acquis et que la production porte au moins un code. … |
| atelier-algo.js : 93 | … pour toi seul·e, quand la copie ne porte ni tampon ni … | … pour toi seul·e, quand la production ne porte ni tampon ni … |
| atelier-algo.js : 101 | … la limite atteinte par la copie', | … la limite atteinte par la production', |
| atelier-algo.js : 108 | … lit le cas de sa copie sous le critère, après le … | … lit le cas de sa production sous le critère, après le … |
| atelier-algo.js : 115 | … de l’étudiant·e, jamais sur sa copie.', | … de l’étudiant·e, jamais sur sa production.', |
| atelier-algo.js : 120 | … formule, le palier situe la copie par rapport à la limite.', | … formule, le palier situe la production par rapport à la limite.', |
| atelier-algo.js : 142 | … rien n’est écrit sur sa copie)', | … rien n’est écrit sur sa production)', |
| atelier-algo.js : 165 | return 'Quand la copie porte au moins un code, … | return 'Quand la production porte au moins un code, … |
| atelier-algo.js : 171 | … à 0 alors que la copie porte au moins un code … | … à 0 alors que la production porte au moins un code … |
| atelier-algo.js : 173 | … sont acquis et que la copie porte au moins un code … | … sont acquis et que la production porte au moins un code … |
| atelier-algo.js : 175 | aucuneTexte: 'Quand la copie ne porte ni tampon ni … | aucuneTexte: 'Quand la production ne porte ni tampon ni … |
| atelier-algo.js : 195 | siCode: 'Si la copie portait au moins un code, … | siCode: 'Si la production portait au moins un code, … |
| atelier-algo.js : 199 | siAucunCode: 'Si la copie ne portait aucun code :', | siAucunCode: 'Si la production ne portait aucun code :', |
| atelier-algo.js : 230 | … lit le cas de sa copie sous le critère, après les … | … lit le cas de sa production sous le critère, après les … |
| cartouches.js : 2447 | … écris. N\'invente aucun détail de copie'); | … écris. N\'invente aucun détail de production'); |
| codex.js : 1289 | … (n === 1 ? ' copie' : ' copies') + ' sur ' + … | … (n === 1 ? ' production' : ' productions') + ' sur ' + … |
| codex.js : 1298 | … ' + (une ? 'cette copie' : 'ces copies') + ' : si tu … | … ' + (une ? 'cette production' : 'ces productions') + ' : si tu … |
| codex.js : 1330 | … ' + (une ? 'cette copie' : 'ces copies') + ' : rouvre le … | … ' + (une ? 'cette production' : 'ces productions') + ' : rouvre le … |
| codex.js : 1391 | … codex n\'aura pas toutes tes copies', | … codex n\'aura pas toutes tes productions', |
| codex.js : 1395 | … une ? 'Écrire sans cette copie' : 'Écrire sans ces copies' | … une ? 'Écrire sans cette production' : 'Écrire sans ces productions' |
| codex.js : 1409 | … sélection n\'aura pas toutes ses copies', | … sélection n\'aura pas toutes ses productions', |
| codex.js : 1411 | … 1 ? 'Écrire sans cette copie' : 'Écrire sans ces copies' | … 1 ? 'Écrire sans cette production' : 'Écrire sans ces productions' |
| codex.js : 1418 | … manquantes + (une ? ' copie' : ' copies') + ' sur ' + … | … manquantes + (une ? ' production' : ' productions') + ' sur ' + … |
| codex.js : 2547 | fichiersTravaux: ['copie', 'copies'], | fichiersTravaux: ['production', 'productions'], |
| codex.js : 2548 | corbeilleFichiers: ['copie à la corbeille', 'copies à la corbeille'], | corbeilleFichiers: ['production à la corbeille', 'productions à la corbeille'], |
| codex.js : 4377 | copiesExportees: { premiere: 'Retirer ces copies les efface pour de bon.', … | copiesExportees: { premiere: 'Retirer ces productions les efface pour de bon.', … |
| codex.js : 4398 | copieCorbeille: { premiere: 'Supprimer cette copie l\'efface pour de bon.', pronom: … | copieCorbeille: { premiere: 'Supprimer cette production l\'efface pour de bon.', pronom: … |
| codex.js : 4399 | … efface pour de bon ces copies.', pronom: 'les' }, | … efface pour de bon ces productions.', pronom: 'les' }, |
| codex.js : 4404 | fusionCopies: { premiere: 'Fusionner ces copies efface pour de bon celles … | fusionCopies: { premiere: 'Fusionner ces productions efface pour de bon celles … |
| codex.js : 4405 | copieImportee: { premiere: 'Supprimer cette copie l\'efface pour de bon.', pronom: … | copieImportee: { premiere: 'Supprimer cette production l\'efface pour de bon.', pronom: … |
| codex.js : 4431 | reparationImage: { premiere: 'Réparer cette copie remplace son fichier par le … | reparationImage: { premiere: 'Réparer cette production remplace son fichier par le … |
| codex.js : 4640 | … 1 ? ' fichiers de copies reçus.' : ' fichier de copie reçu.')); | … 1 ? ' fichiers de productions reçus.' : ' fichier de production reçu.')); |
| codex.js : 4643 | lignes.push(statsTravaux.erreurs.length + ' fichier(s) de copie non reçu(s) : leur copie est dite « manquante ».'); | lignes.push(statsTravaux.erreurs.length + ' fichier(s) de production non reçu(s) : leur production est dite « manquante ».'); |
| codex.js : 4761 | … 0.5), 'Import des fichiers des copies…', msg); | … 0.5), 'Import des fichiers des productions…', msg); |
| codex.js : 4907 | lignes.push('Fichiers de copies à recevoir : ' + … | lignes.push('Fichiers de productions à recevoir : ' + … |
| composeur-calcul.js : 53 | … 'Quand une donnée de la copie vaut 0', | … 'Quand une donnée de la production vaut 0', |
| demo-activation.js : 511 | … la fin de l\'import des copies avant d\'entrer dans la démo.' | … la fin de l\'import des productions avant d\'entrer dans la démo.' |
| demo-activation.js : 512 | … la fin de l\'import des copies avant de quitter la démo.'); | … la fin de l\'import des productions avant de quitter la démo.'); |
| demo-activation.js : 839 | … la fin de l\'import des copies avant de remettre la démo … | … la fin de l\'import des productions avant de remettre la démo … |
| donnees-v2.js : 1184 | dependances.push(`${copiesCount} copie(s) y sont rattachées`); | dependances.push(`${copiesCount} production(s) reçue(s) y sont rattachées`); |
| echelles.js : 3433 | if (n.copies) parts.push(p(n.copies, 'copie', 'copies')); // #1075, point 3 : … | if (n.copies) parts.push(p(n.copies, 'production reçue', 'productions reçues')); // #1075, point 3 : … |
| evaluation-chargement.js : 1692 | … `Remplacer les commentaires de cette copie par ceux de la cartouche … | … `Remplacer les commentaires de cette production par ceux de la cartouche … |
| evaluation-chargement.js : 1693 | … dans la rétroaction de cette copie seront perdues.', | … dans la rétroaction de cette production seront perdues.', |
| evaluation-chargement.js : 2239 | … dès que tu modifies cette copie.'; | … dès que tu modifies cette production.'; |
| evaluation-chargement.js : 2274 | … normalement. Si tu modifies cette copie, il faudra ' | … normalement. Si tu modifies cette production, il faudra ' |
| evaluation-enonces.js : 404 | … nombre d\'erreurs comptées sur la copie, à la correction.' }, | … nombre d\'erreurs comptées sur la production, à la correction.' }, |
| evaluation-enonces.js : 501 | … 'Affiché à l\'enseignant·e quand la copie ne porte ni tampon ni … | … 'Affiché à l\'enseignant·e quand la production ne porte ni tampon ni … |
| evaluation-formules.js : 116 | … de la longueur de la copie : le même nombre d’occurrences coûte moins sur une copie plus longue. Tu fixes la … | … de la longueur de la production : le même nombre d’occurrences coûte moins sur une production plus longue. Tu fixes la … |
| evaluation-formules.js : 131 | … à chaque 60 mots. Une copie qui l’atteint a la note entière ; en deçà, la note baisse en proportion. Une copie sans occurrence a la note … | … à chaque 60 mots. Une production qui l’atteint a la note entière ; en deçà, la note baisse en proportion. Une production sans occurrence a la note … |
| evaluation-formules.js : 146 | … soit la longueur de la copie. La longueur reste comptée pour … | … soit la longueur de la production. La longueur reste comptée pour … |
| evaluation-projection.js : 154 | … nombre d\'erreurs comptées sur la copie, à la correction.' }, | … nombre d\'erreurs comptées sur la production, à la correction.' }, |
| evaluation-projection.js : 158 | … ce N. Vide sur une copie sans erreur.' }, | … ce N. Vide sur une production sans erreur.' }, |
| evaluation-projection.js : 160 | … 'Le nombre d\'erreurs que la copie ferait sur la longueur de … | … 'Le nombre d\'erreurs que la production ferait sur la longueur de … |
| evaluation-projection.js : 162 | … nom du palier que la copie atteint, tel qu\'il est écrit … | … nom du palier que la production atteint, tel qu\'il est écrit … |
| evaluation-projection.js : 432 | … de l\'étudiant·e, jamais sur sa copie. Laisser vide pour ne lever … | … de l\'étudiant·e, jamais sur sa production. Laisser vide pour ne lever … |
| evaluation-sauvegarde.js : 579 | … évaluation est gardée, mais la copie montre «\u00a0Non recevable\u00a0» au lieu … | … évaluation est gardée, mais la production montre «\u00a0Non recevable\u00a0» au lieu … |
| evaluation-sauvegarde.js : 603 | … ne vaut que pour cette copie.', | … ne vaut que pour cette production.', |
| evaluation-sauvegarde.js : 604 | … ne vaut que pour cette copie.', | … ne vaut que pour cette production.', |
| evaluation-sauvegarde.js : 606 | ecarter: 'l\'écarter, comme une copie non remise\u00a0: elle n\'entre pas … | ecarter: 'l\'écarter, comme une production non remise\u00a0: elle n\'entre pas … |
| evaluation-sauvegarde.js : 614 | ecarter: 'l\'écarter, comme une copie non remise\u00a0: elle manque au … | ecarter: 'l\'écarter, comme une production non remise\u00a0: elle manque au … |
| evaluation-sauvegarde.js : 619 | ecarter: 'l\'écarter, comme une copie non remise\u00a0: elle manque aux … | ecarter: 'l\'écarter, comme une production non remise\u00a0: elle manque aux … |
| evaluation-sauvegarde.js : 632 | ecarter: 'l\'écarter, comme une copie non remise', | ecarter: 'l\'écarter, comme une production non remise', |
| evaluation-sauvegarde.js : 946 | notifications.warning('Copie incomplète', | notifications.warning('Production incomplète', |
| export-pdf.js : 1035 | … que tu trouves dans ta copie. ' | … que tu trouves dans ta production. ' |
| grilles.js : 3494 | Une copie déjà évaluée garde sa note. … | Une production déjà évaluée garde sa note. … |
| grilles.js : 3589 | Quand une donnée de la copie vaut 0 ${rangees}${off.divise ? ` | Quand une donnée de la production vaut 0 ${rangees}${off.divise ? ` |
| grilles.js : 3866 | ? `Sur toute copie évaluée avec cette grille, la … | ? `Sur toute production évaluée avec cette grille, la … |
| grilles.js : 3888 | Sans cette case, la copie utilise la palette générale (Annoter › palette). Cochée, ce sont ces sous-critères qui deviennent les codes de la copie. | Sans cette case, la production utilise la palette générale (Annoter › palette). Cochée, ce sont ces sous-critères qui deviennent les codes de la production. |
| grilles.js : 4985 | … l’élève se pose devant sa copie', | … l’élève se pose devant sa production', |
| grilles.js : 4986 | … l’élève se pose devant sa copie' | … l’élève se pose devant sa production' |
| guides-pedagogiques.js : 192 | … dû et au moins une copie du groupe évaluée). | … dû et au moins une production du groupe évaluée). |
| liste-evaluations.js : 598 | … + (n > 1 ? 'copies sélectionnées' : 'copie sélectionnée'); | … + (n > 1 ? 'productions sélectionnées' : 'production sélectionnée'); |
| liste-evaluations.js : 686 | html += ' Aucune copie à déplacer vers « ' … | html += ' Aucune production à déplacer vers « ' … |
| liste-evaluations.js : 688 | … += ' ' + pl(n, 'copie', 'copies') + ' vers « ' … | … += ' ' + pl(n, 'production', 'productions') + ' vers « ' … |
| liste-evaluations.js : 709 | ' plus de copie liée (l’évaluation elle-même est conservée). ' … | ' plus de fichier lié (l’évaluation elle-même est conservée). ' … |
| liste-evaluations.js : 717 | … += ' ' + pl(recap.ambigus.length, 'copie non déplacée', 'copies non déplacées') + | … += ' ' + pl(recap.ambigus.length, 'production non déplacée', 'productions non déplacées') + |
| liste-evaluations.js : 718 | ' : deux copies d’un·e même étudiant·e sont cochées. … | ' : deux productions d’un·e même étudiant·e sont cochées. … |
| liste-evaluations.js : 753 | … (ids.length > 1 ? ' copies' : ' copie') + ' ' + | … (ids.length > 1 ? ' productions' : ' production') + ' ' + |
| liste-evaluations.js : 792 | … (n > 1 ? ' copies' : ' copie'); | … (n > 1 ? ' productions' : ' production'); |
| liste-evaluations.js : 801 | … (nb > 1 ? ' copies réassignées' : ' copie réassignée') + ' vers « … | … (nb > 1 ? ' productions réassignées' : ' production réassignée') + ' vers « … |
| liste-evaluations.js : 857 | … + (e.nom \|\| '')).trim() : 'Copie sans étudiant·e', | … + (e.nom \|\| '')).trim() : 'Production sans étudiant·e', |
| liste-evaluations.js : 881 | … += ' ' + pl(recap.evaluees.length, 'copie déjà évaluée', 'copies déjà évaluées') + | … += ' ' + pl(recap.evaluees.length, 'production déjà évaluée', 'productions déjà évaluées') + |
| liste-evaluations.js : 882 | … restent dans la liste, sans copie liée. ' + noms(recap.evaluees) + ' … | … restent dans la liste, sans fichier lié. ' + noms(recap.evaluees) + ' … |
| liste-evaluations.js : 947 | … (nb > 1 ? ' copies mises à la corbeille.' : ' copie mise à la corbeille.')); | … (nb > 1 ? ' productions mises à la corbeille.' : ' production mise à la corbeille.')); |
| liste-evaluations.js : 1555 | ? ` ` | ? ` ` |
| liste-evaluations.js : 1956 | ? ' Cette copie est une reprise : appliquer … | ? ' Cette production est une reprise : appliquer … |
| liste-evaluations.js : 2069 | notifications.info('Réassignation annulée', 'La copie garde son étudiant·e et sa … | notifications.info('Réassignation annulée', 'Le fichier garde son étudiant·e et sa … |
| materiel-dissection-lecture.js : 60 | … tu te poses devant la copie', groupe: 'Les critères' }, | … tu te poses devant la production', groupe: 'Les critères' }, |
| materiel-dissection-lecture.js : 61 | … tu regardes dans toutes les copies pour juger du critère', groupe: … | … tu regardes dans toutes les productions pour juger du critère', groupe: … |
| materiel-dissection-lecture.js : 67 | … que tu vois dans une copie, à un niveau donné', precision: 'Une réponse possible à la question du critère (une seule vaut pour une copie)', groupe: 'Les réponses' }, | … que tu vois dans une production, à un niveau donné', precision: 'Une réponse possible à la question du critère (une seule vaut pour une production)', groupe: 'Les réponses' }, |
| materiel-dissection-lecture.js : 72 | … que tu écris sur la copie', precision: 'Un code d’annotation : … | … que tu écris sur la production', precision: 'Un code d’annotation : … |
| materiel-dissection.js : 165 | … tu te poses devant la copie, ou « Descripteur » sur … | … tu te poses devant la production, ou « Descripteur » sur … |
| materiel-dissection.js : 864 | … laquelle donne le résultat d’une copie.'; // L2, validé G. 19 … | … laquelle donne le résultat d’une production.'; // L2, validé G. 19 … |
| materiel-dissection.js : 1093 | choix: 'Le résultat d’une copie viendrait :', | choix: 'Le résultat d’une production viendrait :', |
| materiel-dissection.js : 1097 | … couvre, et la note qu’une copie reçoit à ce niveau.', | … couvre, et la note qu’une production reçoit à ce niveau.', |
| materiel.js : 43 | … D’ici là, la note d’une copie évaluée avec cette grille affichera … | … D’ici là, la note d’une production évaluée avec cette grille affichera … |
| materiel.js : 57 | … production, puis évalue une première copie avec elle. ' + | … production, puis évalue une première production reçue avec elle. ' + |
| materiel.js : 100 | … production, puis évalue une première copie avec elle. ' + | … production, puis évalue une première production reçue avec elle. ' + |
| modal-backup-reminder.js : 226 | une copie complète, copies de tes étudiant·es comprises, que … | une copie complète, productions de tes étudiant·es comprises, que … |
| observation-criteres.js : 29 | … dit, critère par critère, sans copie.', | … dit, critère par critère, sans production.', |
| palette-algo.js : 65 | … critère écrit seul sur chaque copie. Chaque bloc prend la valeur réelle de la copie évaluée.', | … critère écrit seul sur chaque production. Chaque bloc prend la valeur réelle de la production évaluée.', |
| palette-algo.js : 70 | … remplit quand tu évalues la copie' | … remplit quand tu évalues la production' |
| palette-algo.js : 78 | … : sa valeur sur la copie évaluée.', // étape 4c, les … | … : sa valeur sur la production évaluée.', // étape 4c, les … |
| palette-algo.js : 86 | … 'Le nombre compté sur la copie, à la correction : les … | … 'Le nombre compté sur la production, à la correction : les … |
| palette-algo.js : 90 | … nombre saisi à la correction, copie par copie.' }; | … nombre saisi à la correction, production par production.' }; |
| palette-algo.js : 116 | … court du palier que la copie atteint.' }; | … court du palier que la production atteint.' }; |
| palette-algo.js : 120 | … projeté', aide: 'Ce que la copie compterait sur la longueur de … | … projeté', aide: 'Ce que la production compterait sur la longueur de … |
| parcours-evaluer.js : 1601 | "Compare-le à la copie. S'il ne lui ressemble pas, … | "Compare-le à la production. S'il ne lui ressemble pas, … |
| parcours-evaluer.js : 1607 | "La note de la copie se calcule à mesure, d'après … | "La note de la production se calcule à mesure, d'après … |
| parcours-recevoir-modele.js : 90 | … "C'est fait : les trois copies sont dans la zone. Rien … | … "C'est fait : les trois productions sont dans la zone. Rien … |
| parcours-recevoir-modele.js : 93 | "Sous « Aperçu », chaque copie a trouvé son étudiant·e : … | "Sous « Aperçu », chaque production a trouvé son étudiant·e : … |
| parcours-recevoir-modele.js : 94 | … le moment de vérifier qu'aucune copie ne s'est trompée de nom", | … le moment de vérifier qu'aucune production ne s'est trompée de nom", |
| parcours-recevoir-modele.js : 98 | consignes: ["Touche la copie de Tapir Doux, puis l'engrenage … | consignes: ["Touche la production de Tapir Doux, puis l'engrenage … |
| parcours-recevoir-modele.js : 123 | "Sous « Aperçu », sa copie porte maintenant la mention « … | "Sous « Aperçu », sa production porte maintenant la mention « … |
| parcours-recevoir-modele.js : 124 | … à quelle production les trois copies répondent : leur grille et … | … à quelle production les trois fichiers répondent : leur grille et … |
| parcours-recevoir-modele.js : 130 | … "C'est fait : les trois copies sont importées.", | … "C'est fait : les trois productions sont importées.", |
| parcours-recevoir-modele.js : 131 | … vois où en est chaque copie de ton groupe.", | … vois où en est chaque production de ton groupe.", |
| parcours-recevoir-modele.js : 133 | … : « Importé ». Leur copie attend d'être annotée et évaluée", | … : « Importé ». Leur production attend d'être annotée et évaluée", |
| parcours-recevoir-modele.js : 137 | pasLaBonneCopie: "Ce modèle travaille la copie de Loutre Enjouée : reviens … | pasLaBonneCopie: "Ce modèle travaille la production de Loutre Enjouée : reviens … |
| parcours-recevoir-modele.js : 140 | confirme: "C'est fait : la copie de Loutre Enjouée est ouverte.", | confirme: "C'est fait : la production de Loutre Enjouée est ouverte.", |
| parcours-recevoir-modele.js : 143 | … là que tu lis la copie et que tu y poses … | … là que tu lis la production et que tu y poses … |
| parcours-recevoir-modele.js : 145 | … que tu poses sur la copie ; chacun ajoute sa phrase … | … que tu poses sur la production ; chacun ajoute sa phrase … |
| parcours-recevoir-modele.js : 146 | … une fois, elles servent d'une copie à l'autre et d'un trimestre … | … une fois, elles servent d'une production à l'autre et d'un trimestre … |
| parcours-recevoir-modele.js : 162 | … les notes déjà sur la copie sont celles de Loutre Enjouée … | … les notes déjà sur la production sont celles de Loutre Enjouée … |
| parcours-recevoir-modele.js : 184 | … tu as posés sur sa copie", | … tu as posés sur sa production", |
| parcours-recevoir-modele.js : 200 | … reçoit un PDF : sa copie annotée, suivie de sa synthèse" | … reçoit un PDF : sa production annotée, suivie de sa synthèse" |
| parcours-recevoir-modele.js : 207 | … Loutre Enjouée lira : sa copie avec tes marques, puis ta … | … Loutre Enjouée lira : sa production avec tes marques, puis ta … |
| pratiques/construction-attributs.js : 158 | … prend la place de la copie d\'origine dans la note'; | … prend la place de la production d\'origine dans la note'; |
| profil-etudiant-calculs.js : 2065 | … 'la note de passage (tes copies n\'ont pas d\'échelle unique)', | … 'la note de passage (tes productions n\'ont pas d\'échelle unique)', |
| profil-etudiant-calculs.js : 2066 | … passage (aucune échelle de tes copies ne le fixe encore)', | … passage (aucune échelle de tes productions ne le fixe encore)', |
| profil-etudiant-calculs.js : 2067 | … passage (aucune échelle de tes copies ne le fixe encore)' | … passage (aucune échelle de tes productions ne le fixe encore)' |
| profil-forces-defis.js : 26 | … lu dans l’échelle de la copie : force au seuil de … | … lu dans l’échelle de la production : force au seuil de … |
| profil-forces-defis.js : 52 | if (t.copies) morceaux.push(pluriel(t.copies, 'copie', 'copies')); | if (t.copies) morceaux.push(pluriel(t.copies, 'production', 'productions')); |
| rythme.js : 1095 | … ~' + t.copies + ' copies · ' + formaterDureeTexte(t.heures * … | … ~' + t.copies + ' productions · ' + formaterDureeTexte(t.heures * … |
| rythme.js : 1242 | … jour.toLowerCase() + ' — les copies seront encore là lundi.'); | … jour.toLowerCase() + ' — les productions seront encore là lundi.'); |
| synthese-retroaction-rendu.js : 511 | const TEXTE_PORTEE_INCOMPLETE = 'Cette copie n’a pas de niveau général'; | const TEXTE_PORTEE_INCOMPLETE = 'Cette production n’a pas de niveau général'; |
| synthese-retroaction-rendu.js : 540 | ${esc('Note de la copie : ' + formaterNotePourcentage(o.note))} | ${esc('Note de la production : ' + formaterNotePourcentage(o.note))} |
| tableau-bord-apercu.js : 1597 | … `${raison === 'echelles-divergentes' ? 'Les copies de ce groupe n\'ont pas d\'échelle unique' : 'Les copies de ce groupe sont notées … | … `${raison === 'echelles-divergentes' ? 'Les productions de ce groupe n\'ont pas d\'échelle unique' : 'Les productions de ce groupe sont notées … |
| tables-cas-algo.js : 93 | moyenne: 'la copie ne porte aucune occurrence' | moyenne: 'la production ne porte aucune occurrence' |
| traces-apprentissage.js : 55 | … pour cet·te étudiant·e, sur ses copies et à l’écran Observer, et … | … pour cet·te étudiant·e, sur ses productions et à l’écran Observer, et … |
| traces-apprentissage.js : 62 | colCopies: 'Sur ses copies', | colCopies: 'Sur ses productions', |
| traces-apprentissage.js : 71 | … pour l’instant, ni sur ses copies ni à l’écran Observer.', | … pour l’instant, ni sur ses productions ni à l’écran Observer.', |
| traces-apprentissage.js : 72 | … 'Aucun tampon d’observation sur ses copies pour l’instant.', | … 'Aucun tampon d’observation sur ses productions pour l’instant.', |
| travaux-annotation.js : 3485 | … (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cle('annotationsTravaux'), 'Annoter la copie', options && options.discret)) return; | … (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cle('annotationsTravaux'), 'Annoter la production', options && options.discret)) return; |
| travaux-archivage.js : 1024 | lignes.push(`${sansSynthese.length} copie(s) livrée(s) SANS leur page de … | lignes.push(`${sansSynthese.length} production(s) livrée(s) SANS leur page de … |
| travaux-doublons-ui.js : 104 | if (_refuseSiClos('Garder les copies multiples')) return; | if (_refuseSiClos('Garder les productions multiples')) return; |
| travaux-doublons-ui.js : 454 | if (_refuseSiClos('Appliquer les choix des copies multiples')) return; | if (_refuseSiClos('Appliquer les choix des productions multiples')) return; |
| travaux-export-pdf.js : 796 | … 'aucune évaluation enregistrée pour cette copie' }; | … 'aucune évaluation enregistrée pour cette production' }; |
| travaux-export-pdf.js : 814 | ? 'la note de cette copie ne porte pas sur toute … | ? 'la note de cette production ne porte pas sur toute … |
| travaux-export-pdf.js : 1024 | alert('Aucune copie ni évaluation enregistrée pour cet·te … | alert('Aucun fichier ni évaluation enregistrée pour cet·te … |
| travaux-import.js : 1083 | … throw new Error('Trimestre clos : copie non importée.'); | … throw new Error('Trimestre clos : production non importée.'); |
| travaux-import.js : 1119 | … (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cle('fichiersTravaux'), 'Importer les copies')) { | … (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cle('fichiersTravaux'), 'Importer les productions reçues')) { |
| travaux-import.js : 2136 | … (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cle('fichiersTravaux'), 'Réimporter la copie')) return; | … (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cle('fichiersTravaux'), 'Réimporter la production reçue')) return; |
| travaux-outils.js : 837 | … = 'Les codes de cette copie viennent de sa grille « … | … = 'Les codes de cette production viennent de sa grille « … |
| travaux-outils.js : 1469 | … 'Ils \u00e9taient pos\u00e9s sur des copies, sans \u00eatre dans tes tampons. Tu les trouves' : 'Il \u00e9tait pos\u00e9 sur des copies, sans \u00eatre dans tes tampons. … | … 'Ils \u00e9taient pos\u00e9s sur des productions, sans \u00eatre dans tes tampons. Tu les trouves' : 'Il \u00e9tait pos\u00e9 sur des productions, sans \u00eatre dans tes tampons. … |
| travaux-outils.js : 4732 | … ; ils restent sur les copies o\u00f9 tu les as pos\u00e9s.\n\nTes … | … ; ils restent sur les productions o\u00f9 tu les as pos\u00e9s.\n\nTes … |
| travaux-outils.js : 4867 | … tampon retir\u00e9 reste sur les copies o\u00f9 tu l\u2019as pos\u00e9.'); | … tampon retir\u00e9 reste sur les productions o\u00f9 tu l\u2019as pos\u00e9.'); |
| travaux-outils.js : 5200 | … ; ils restent sur les copies o\u00f9 tu les as pos\u00e9s. … | … ; ils restent sur les productions o\u00f9 tu les as pos\u00e9s. … |
| travaux-outils.js : 5385 | … dix codes servent à toute copie dont la grille ne porte … | … dix codes servent à toute production dont la grille ne porte … |
| travaux-stockage.js : 337 | … && options.geste) \|\| 'Modifier les copies', options)) return false; | … && options.geste) \|\| 'Modifier les productions reçues', options)) return false; |
| travaux-stockage.js : 358 | if (_refuseSiClos(cle('fichiersTravaux'), 'Importer une copie')) return null; // #1140 | if (_refuseSiClos(cle('fichiersTravaux'), 'Importer une production reçue')) return null; // #1140 |
| travaux-stockage.js : 413 | if (_refuseSiClos(cle('fichiersTravaux'), 'Supprimer une copie', options)) return false; // #1140, … | if (_refuseSiClos(cle('fichiersTravaux'), 'Supprimer une production reçue', options)) return false; // #1140, … |
| travaux-ui.js : 1022 | … > 0 ? `${importees} ${pluriel(importees, 'copie', 'copies')}` : '' } | … > 0 ? `${importees} ${pluriel(importees, 'production', 'productions')}` : '' } |
| travaux-ui.js : 1065 | Prépare et importe les copies de tes étudiant·es | Prépare et importe les productions de tes étudiant·es |
| travaux-ui.js : 1225 | 'Aucune copie à afficher : celles de … | 'Aucune production à afficher : celles de … |
| travaux-ui.js : 2470 | ? ` Copie de ${nbFichiersCopie} fichiers ` | ? ` Production de ${nbFichiersCopie} fichiers ` |
| travaux-ui.js : 4392 | … `, dont ${nbCorbeille} dont la copie est à la corbeille` : … | … `, dont ${nbCorbeille} dont la production est à la corbeille` : … |
| travaux-ui.js : 4469 | ? ' 1 copie porte une marque d\'exportation antérieure … | ? ' 1 production porte une marque d\'exportation antérieure … |
| travaux-ui.js : 4470 | : ` ${nbAnciennes} copies portent une marque d'exportation antérieure … | : ` ${nbAnciennes} productions portent une marque d'exportation antérieure … |
| travaux-ui.js : 4474 | ' Aucune copie de ce groupe n\'a encore … | ' Aucune production de ce groupe n\'a encore … |
| travaux-ui.js : 4496 | ? ' 1 de ces copies est évaluée. Son évaluation reste : la note, la grille et la rétroaction ne bougent pas. Seule la copie annotée ne s\'ouvrira plus ici. … | ? ' 1 de ces productions est évaluée. Son évaluation reste : la note, la grille et la rétroaction ne bougent pas. Seule la production annotée ne s\'ouvrira plus ici. … |
| travaux-ui.js : 4497 | : ` ${nbEvaluees} de ces copies sont évaluées. Leur évaluation reste : la note, la grille et la rétroaction ne bougent pas. Seule la copie annotée ne s'ouvrira plus ici. … | : ` ${nbEvaluees} de ces productions sont évaluées. Leur évaluation reste : la note, la grille et la rétroaction ne bougent pas. Seule la production annotée ne s'ouvrira plus ici. … |
| travaux-ui.js : 4502 | ? 'Cette copie a déjà été exportée : son fichier existe ailleurs, sur ton ordinateur. La retirer d\'ici libère de l\'espace tout de suite. Les copies qui n\'ont pas encore été … | ? 'Cette production a déjà été exportée : son fichier existe ailleurs, sur ton ordinateur. La retirer d\'ici libère de l\'espace tout de suite. Les productions qui n\'ont pas encore été … |
| travaux-ui.js : 4503 | : 'Ces copies ont déjà été exportées : leur fichier existe ailleurs, sur ton ordinateur. Les retirer d\'ici libère de l\'espace tout de suite. Les copies qui n\'ont pas encore été … | : 'Ces productions ont déjà été exportées : leur fichier existe ailleurs, sur ton ordinateur. Les retirer d\'ici libère de l\'espace tout de suite. Les productions qui n\'ont pas encore été … |
| travaux-ui.js : 4514 | … === 1 ? `Retirer cette copie (${taille})` : `Retirer ces ${n} copies (${taille})`, | … === 1 ? `Retirer cette production (${taille})` : `Retirer ces ${n} productions (${taille})`, |
| travaux-ui.js : 4519 | … (n === 1 ? '1 copie retirée' : `${n} copies retirées`) | … (n === 1 ? '1 production retirée' : `${n} productions retirées`) |
| travaux-ui.js : 4520 | : `${retirees} copies retirées sur ${n}`; | : `${retirees} productions retirées sur ${n}`; |
| travaux-ui.js : 4724 | … dans l\'inspecteur ; pour une copie en plusieurs fichiers, coche-les dans … | … dans l\'inspecteur ; pour une production en plusieurs fichiers, coche-les dans … |
| travaux-ui.js : 5755 | … ${mesure.nomProductionActuelle} » n’aura plus de copie liée ` + | … ${mesure.nomProductionActuelle} » n’aura plus de fichier lié ` + |
| travaux-ui.js : 6410 | notifications.info('Réassignation annulée', 'La copie garde son étudiant·e et sa … | notifications.info('Réassignation annulée', 'Le fichier garde son étudiant·e et sa … |
| travaux-ui.js : 7105 | … = 'Le fichier de cette copie est introuvable : elle ne … | … = 'Le fichier de cette production est introuvable : elle ne … |
| travaux-ui.js : 7617 | fait: 'Copie réparée : la page s\'affiche … | fait: 'Production réparée : la page s\'affiche … |
| travaux-ui.js : 7618 | impossible: 'Cette copie ne peut pas être réparée … | impossible: 'Cette production ne peut pas être réparée … |
| travaux-visionneuse.js : 221 | introuvable: 'Le fichier de cette copie est introuvable.' | introuvable: 'Le fichier de cette production est introuvable.' |
| travaux-visionneuse.js : 261 | message: 'Une page de cette copie s\'affiche blanche : sa photo … | message: 'Une page de cette production s\'affiche blanche : sa photo … |
| travaux-visionneuse.js : 262 | bouton: 'Réparer la copie' | bouton: 'Réparer la production' |
| trimestre-v2-etudiants.js : 937 | … + ' ' + pluriel(c.copies, 'copie', 'copies'), | … + ' ' + pluriel(c.copies, 'production', 'productions'), |
| wizard-pratique-v2.js : 385 | … dans la moyenne, comme une copie non remise.', 'Elle compte pour … | … dans la moyenne, comme une production non remise.', 'Elle compte pour … |
| wizard-pratique-v2.js : 387 | … manque au portfolio, comme une copie non remise. Une terminale écartée … | … manque au portfolio, comme une production non remise. Une terminale écartée … |
| wizard-pratique-v2.js : 389 | … ['Elle est traitée comme une copie non remise.', 'Elle vaut 0.']; | … ['Elle est traitée comme une production non remise.', 'Elle vaut 0.']; |
| wizard-pratique-v2.js : 920 | titre: 'Une copie non recevable', | titre: 'Une production non recevable', |
| wizard-pratique-v2.js : 921 | description: 'Quand tu marques une copie non recevable (plagiat, IA non … | description: 'Quand tu marques une production non recevable (plagiat, IA non … |
| wizard-pratique-v2.js : 935 | … règle. Quand tu marqueras une copie non recevable, elle apparaîtra déjà cochée, et tu pourras la changer pour cette copie-là. La règle elle-même se change … | … règle. Quand tu marqueras une production non recevable, elle apparaîtra déjà cochée, et tu pourras la changer pour cette production-là. La règle elle-même se change … |

## 2. Cas douteux : laissés tels quels au premier passage, avec une proposition

**Tranchés depuis : voir la section 5.** Le tableau reste comme il a été relu. Au premier passage, aucun n'était tranché. La proposition est une piste, parfois mécanique : c'est à relire avec Grégoire, famille par famille.

- **A, « copie verrouillée »** : c'est l'évaluation qui se verrouille ; la proposition dit « évaluation » là où la phrase parle du verrou, « production » ailleurs.
- **B, « Copie de référence »** : terme installé (#1229) ; « production de référence » se confondrait avec une consigne modèle.
- **C, copie fictive, réglée, de modélisation** : objets de l'atelier et du composeur, pas des remises d'élèves.
- **D, réserve et archives** (102 phrases, surtout `reserve-*.js`) : la consigne les met à part. Une seule décision règle la famille.
- **E, texte de la 1.283** validé mot pour mot le 21 décembre : « N copies évaluées depuis ton dernier codex ».
- **F, la démo** : le bouton « Retirer les copies », validé le 7 octobre, cité par l'Aide.
- **G, orthopédagogie** : un service n'a pas de « production » au sens de consigne ; « Relever une copie » a été validé le 10 décembre.
- **H, export pour la recherche** : prose des notes du fichier exporté (les champs ne changent de toute façon pas).
- **I, « copie papier »**, **J, « sans copie »**, **K, copies liées, reprises et phrases où R1 ou R2 alourdit**.

### A. « copie verrouillée » (c’est l’évaluation qui se verrouille) (8)

| Fichier : ligne | Texte laissé | Proposition |
|---|---|---|
| accompagnement-contenu-terme.js : 614 | Une copie évaluée ne compte dans la note qu’une fois verrouillée : « Verrouiller », en haut de Paramètres et de la palette Annotation. | Une évaluation ne compte dans la note qu’une fois verrouillée : « Verrouiller », en haut de Paramètres et de la palette Annotation. |
| evaluation-sauvegarde.js : 947 | Une copie « Incomplet ; travail en cours » ne se verrouille pas : décoche la case pour évaluer la copie terminée. | Une production « Incomplet ; travail en cours » ne se verrouille pas : décoche la case pour évaluer la production terminée. |
| index.html : 10321 | Seules comptent les copies évaluées et verrouillées ; un brouillon, une production « Incomplet ; travail en cours » et une production diagnostique n'y entrent pas. | Seules comptent les évaluations verrouillées ; un brouillon, une production « Incomplet ; travail en cours » et une production diagnostique n'y entrent pas. |
| index.html : 10494 | Au moment d'évaluer, il s'affiche en chiffres sous le résultat ; sur une copie verrouillée que le calcul actuel ne redonne plus, cette ligne se cache. | Au moment d'évaluer, il s'affiche en chiffres sous le résultat ; sur une évaluation verrouillée que le calcul actuel ne redonne plus, cette ligne se cache. |
| index.html : 10711 | « Statut » porte sa pastille, de « Non reçu » à « Évalué » ; une copie « Non verrouillée » ne compte pas encore dans la note. | « Statut » porte sa pastille, de « Non reçu » à « Évalué » ; une évaluation « Non verrouillée » ne compte pas encore dans la note. |
| index.html : 10760 | Dès qu'un critère porte un niveau, la copie se dit « Évalué » ici, « Non verrouillée » dans la Liste : elle ne compte pas encore dans la note. | Dès qu'un critère porte un niveau, la production se dit « Évalué » ici, « Non verrouillée » dans la Liste : elle ne compte pas encore dans la note. |
| index.html : 10760 | Verrouiller , dans la deuxième barre, à côté du bouton du mode, l'y fait entrer ; en mode Annoter, ce bouton reste caché tant que la copie n'a pas d'évaluation. | Verrouiller , dans la deuxième barre, à côté du bouton du mode, l'y fait entrer ; en mode Annoter, ce bouton reste caché tant que la production n'a pas d'évaluation. |
| index.html : 10761 | Verrouillée, la copie montre la note remise, et la ligne « Note remise : … | Verrouillée, l’évaluation montre la note remise, et la ligne « Note remise : … |

### B. « Copie de référence » (#1229) et copies de référence de l’essai (10)

| Fichier : ligne | Texte laissé | Proposition |
|---|---|---|
| atelier-algo.js : 183 | Copies de référence | Productions de référence |
| miroir-algo.js : 108 | Donne une pondération à ce critère : l'essai montrera la note de chaque copie. | Donne une pondération à ce critère : l'essai montrera la note de chaque production. |
| miroir-algo.js : 110 | Sans limite fixée, ces copies ont la longueur fixée dans le calcul : à cette longueur, chaque | Sans limite fixée, ces productions ont la longueur fixée dans le calcul : à cette longueur, chaque |
| reserve-ouvrir.js : 1253 | référence(s) rebranchée(s) sur les copies | référence(s) rebranchée(s) sur les productions |
| travaux-reference.js : 31 | Copie de référence | Production de référence |
| travaux-reference.js : 33 | Choisir une copie… | Choisir une production… |
| travaux-reference.js : 38 | Fermer la copie de référence | Fermer la production de référence |
| travaux-reference.js : 39 | Aucune autre copie de cette production. | Aucune autre production de cette production. |
| travaux-reference.js : 40 | Choisis la copie à mettre en regard. | Choisis la production à mettre en regard. |
| travaux-reference.js : 41 | Cette copie ne s’ouvre pas ici. | Cette production ne s’ouvre pas ici. |

### C. Copie fictive, copie réglée, copie de modélisation (17)

| Fichier : ligne | Texte laissé | Proposition |
|---|---|---|
| atelier-algo.js : 148 | cas de la copie fictive | cas de la production fictive |
| atelier-algo.js : 182 | Copie fictive | Production fictive |
| atelier-algo.js : 213 | Copie réglée sur le palier « | Production réglée sur le palier « |
| atelier-algo.js : 214 | Aucune copie n’atteindrait ce palier avec cette limite. | Aucune production n’atteindrait ce palier avec cette limite. |
| atelier-algo.js : 216 | Copie réglée : les codes | Production réglée : les codes |
| atelier-algo.js : 218 | Copie réglée : | Production réglée : |
| atelier-algo.js : 219 | Copie réglée : trois fois le code | Production réglée : trois fois le code |
| atelier-algo.js : 220 | Copie réglée : aucun code. | Production réglée : aucun code. |
| atelier-algo.js : 221 | Aucune copie fictive n’atteindrait ce cas. | Aucune production fictive n’atteindrait ce cas. |
| atelier-algo.js : 243 | cas de la copie fictive | cas de la production fictive |
| codex.js : 2549 | copie de modélisation | production de modélisation |
| codex.js : 2549 | copies de modélisation | productions de modélisation |
| composeur-calcul.js : 34 | Comme dans un tableur : tu poses les données de la copie, tes nombres et les opérations. | Comme dans un tableur : tu poses les données de la production, tes nombres et les opérations. |
| composeur-calcul.js : 34 | Le résultat se voit sur la copie fictive pendant que tu écris. | Le résultat se voit sur la production fictive pendant que tu écris. |
| composeur-calcul.js : 52 | Sur la copie fictive : | Sur la production fictive : |
| palette-algo.js : 67 | Après la flèche : la valeur que le bloc prendrait sur la copie fictive. | Après la flèche : la valeur que le bloc prendrait sur la production fictive. |
| parcours-recevoir-modele.js : 77 | Commence par la Modélisation d'« Évaluer une première production » : ce modèle reçoit les copies de la production qu'on y crée. | Commence par la Modélisation d'« Évaluer une première production » : ce modèle reçoit ce qui est remis pour la production qu'on y crée. |

### D. La réserve et les archives (102)

| Fichier : ligne | Texte laissé | Proposition |
|---|---|---|
| accompagnement-contenu-hover.js : 37 | « Vérifier » relit l’archive copie par copie ; une archive vérifiée offre « Faire revenir ». | « Vérifier » relit l’archive production par production ; une archive vérifiée offre « Faire revenir ». |
| accompagnement-contenu-terme.js : 651 | Une fois l’archive vérifiée, ce qu’elle garde peut quitter l’application (« Archiver les copies… », « Renvoyer aux archives… »), puis revenir par « Faire revenir ». | Une fois l’archive vérifiée, ce qu’elle garde peut quitter l’application (« Archiver les productions… », « Renvoyer aux archives… »), puis revenir par « Faire revenir ». |
| accompagnement-contenu-terme.js : 660 | Pour l’archive d’un groupe-cours, ses copies reviennent sous leurs fiches ; rien n’est remplacé ni effacé. | Pour l’archive d’un groupe-cours, ses productions reviennent sous leurs fiches ; rien n’est remplacé ni effacé. |
| codex.js : 3193 | Les copies aux archives ici ne sont pas reprises. | Les productions aux archives ici ne sont pas reprises. |
| codex.js : 4646 | Les copies aux archives ici n'ont pas été reprises de l'autre codex. | Les productions aux archives ici n'ont pas été reprises de l'autre codex. |
| reserve-copies.js : 84 | Les annotations restent aussi, mais ne se voient qu'avec leur copie. | Les annotations restent aussi, mais ne se voient qu'avec leur production. |
| reserve-copies.js : 88 | Archiver les copies… | Archiver les productions… |
| reserve-copies.js : 89 | Retirer de l'application les copies de ce trimestre : son archive vérifiée les garde, ses données restent | Retirer de l'application les productions de ce trimestre : son archive vérifiée les garde, ses données restent |
| reserve-copies.js : 91 | Archivage des copies… | Archivage des productions… |
| reserve-copies.js : 93 | Archiver les copies de | Archiver les productions de |
| reserve-copies.js : 96 | copie quittera | production quittera |
| reserve-copies.js : 96 | copies quitteront | productions quitteront |
| reserve-copies.js : 99 | Garde bien cette archive : c'est elle qui conserve les copies. | Garde bien cette archive : c'est elle qui conserve les productions. |
| reserve-copies.js : 101 | copie d'un·e étudiant·e supprimé·e reste | production d'un·e étudiant·e supprimé·e reste |
| reserve-copies.js : 101 | copies d'étudiant·es supprimé·es restent | productions d'étudiant·es supprimé·es restent |
| reserve-copies.js : 104 | Archiver les copies | Archiver les productions |
| reserve-copies.js : 107 | Des copies de | Des productions de |
| reserve-copies.js : 110 | copie ajoutée | production ajoutée |
| reserve-copies.js : 110 | copies ajoutées | productions ajoutées |
| reserve-copies.js : 111 | copie modifiée | production modifiée |
| reserve-copies.js : 111 | copies modifiées | productions modifiées |
| reserve-copies.js : 114 | Pour archiver ses copies : archive le trimestre de nouveau, vérifie la nouvelle archive, puis archive ses copies. | Pour archiver ses productions : archive le trimestre de nouveau, vérifie la nouvelle archive, puis archive ses productions. |
| reserve-copies.js : 119 | Les copies de | Les productions de |
| reserve-copies.js : 121 | copie retirée | production retirée |
| reserve-copies.js : 121 | copies retirées | productions retirées |
| reserve-copies.js : 123 | Pour faire revenir les copies : | Pour faire revenir les productions : |
| reserve-copies.js : 127 | Archivage des copies inachevé | Archivage des productions inachevé |
| reserve-copies.js : 129 | L'archivage des copies de | L'archivage des productions de |
| reserve-copies.js : 135 | Copies non archivées | Productions non archivées |
| reserve-copies.js : 136 | Ce trimestre n'a plus de copie dans l'application : il n'y a rien à archiver. | Ce trimestre n'a plus de production dans l'application : il n'y a rien à archiver. |
| reserve-copies.js : 144 | Copie aux archives : sa note, sa grille, sa rétroaction et ses annotations restent dans l'application | Production aux archives : sa note, sa grille, sa rétroaction et ses annotations restent dans l'application |
| reserve-copies.js : 146 | Cette copie est aux archives. | Cette production est aux archives. |
| reserve-copies.js : 147 | Ses résultats, sa grille et sa rétroaction restent dans l'application ; ses annotations aussi, mais elles ne se voient qu'avec la copie. | Ses résultats, sa grille et sa rétroaction restent dans l'application ; ses annotations aussi, mais elles ne se voient qu'avec la production. |
| reserve-copies.js : 148 | Pour la revoir : fais revenir les copies de | Pour la revoir : fais revenir les productions de |
| reserve-copies.js : 153 | Cette copie est aux archives : le dossier ne contient que la synthèse (note, grille, rétroaction). | Cette production est aux archives : le dossier ne contient que la synthèse (note, grille, rétroaction). |
| reserve-copies.js : 155 | Cette copie est aux archives. | Cette production est aux archives. |
| reserve-copies.js : 157 | Cette copie est aux archives : fais-la revenir avant de modifier ses pages. | Cette production est aux archives : fais-la revenir avant de modifier ses pages. |
| reserve-copies.js : 165 | Les copies de | Les productions de |
| reserve-emprunter.js : 89 | copie revenue | production revenue |
| reserve-emprunter.js : 89 | copies revenues | productions revenues |
| reserve-emprunter.js : 90 | copie déjà là | production déjà là |
| reserve-emprunter.js : 90 | copies déjà là | productions déjà là |
| reserve-emprunter.js : 91 | copie d'un·e étudiant·e supprimé·e, laissée dans l'archive | production d'un·e étudiant·e supprimé·e, laissée dans l'archive |
| reserve-emprunter.js : 91 | copies d'étudiant·es supprimé·es, laissées dans l'archive | productions d'étudiant·es supprimé·es, laissées dans l'archive |
| reserve-emprunter.js : 92 | fiche sans copie dans l'archive | fiche sans fichier dans l'archive |
| reserve-emprunter.js : 92 | fiches sans copie dans l'archive | fiches sans fichier dans l'archive |
| reserve-emprunter.js : 101 | Une séance ou une copie de | Une séance ou une production de |
| reserve-emprunter.js : 106 | Le stockage des copies n'est pas disponible dans cette page. | Le stockage des productions n'est pas disponible dans cette page. |
| reserve-emprunter.js : 115 | une copie de l'archive ne concorde pas avec son empreinte | une production de l'archive ne concorde pas avec son empreinte |
| reserve-ouvrir.js : 1076 | — copie | — production |
| reserve-ouvrir.js : 1252 | copie(s) en double | production(s) en double |
| reserve-reglages.js : 73 | title="Relire cette archive, copie par copie"> | title="Relire cette archive, production par production"> |
| reserve-renvoyer.js : 100 | copie ajoutée | production ajoutée |
| reserve-renvoyer.js : 100 | copies ajoutées | productions ajoutées |
| reserve-renvoyer.js : 101 | copie modifiée | production modifiée |
| reserve-renvoyer.js : 101 | copies modifiées | productions modifiées |
| reserve-renvoyer.js : 118 | copie retirée | production retirée |
| reserve-renvoyer.js : 118 | copies retirées | productions retirées |
| reserve-renvoyer.js : 146 | Son archive a changé depuis sa vérification, ou une copie y est illisible. | Son archive a changé depuis sa vérification, ou une production y est illisible. |
| reserve-renvoyer.js : 147 | Son archive a changé depuis sa vérification, ou une copie y est illisible. | Son archive a changé depuis sa vérification, ou une production y est illisible. |
| reserve-renvoyer.js : 151 | Le stockage des copies n'est pas disponible dans cette page. | Le stockage des productions n'est pas disponible dans cette page. |
| reserve-revenir.js : 56 | Remettre dans l'application les copies de cette archive | Remettre dans l'application les productions de cette archive |
| reserve-revenir.js : 57 | Retour des copies… | Retour des productions… |
| reserve-revenir.js : 58 | copies sur | productions sur |
| reserve-revenir.js : 60 | Faire revenir les copies | Faire revenir les productions |
| reserve-revenir.js : 62 | Les copies de cette archive ( | Les productions de cette archive ( |
| reserve-revenir.js : 63 | Rien n'est remplacé ni effacé : une copie déjà là, ou qui a changé depuis l'archive, reste telle quelle. | Rien n'est remplacé ni effacé : une production déjà là, ou qui a changé depuis l'archive, reste telle quelle. |
| reserve-revenir.js : 68 | Copies revenues | Productions revenues |
| reserve-revenir.js : 69 | Copies revenues, archive abîmée | Productions revenues, archive abîmée |
| reserve-revenir.js : 70 | copies de l'archive sont abîmées | productions de l'archive sont abîmées |
| reserve-revenir.js : 70 | copie de l'archive est abîmée | production de l'archive est abîmée |
| reserve-revenir.js : 71 | copies revenues | productions revenues |
| reserve-revenir.js : 71 | copie revenue | production revenue |
| reserve-revenir.js : 72 | copies déjà là | productions déjà là |
| reserve-revenir.js : 72 | copie déjà là | production déjà là |
| reserve-revenir.js : 73 | copies changées depuis l'archive, laissées telles quelles | productions changées depuis l'archive, laissées telles quelles |
| reserve-revenir.js : 73 | copie changée depuis l'archive, laissée telle quelle | production changée depuis l'archive, laissée telle quelle |
| reserve-revenir.js : 74 | copies sans fiche dans l'application | productions sans fiche dans l'application |
| reserve-revenir.js : 74 | copie sans fiche dans l'application | production sans fiche dans l'application |
| reserve-revenir.js : 75 | copies d'étudiant·es supprimé·es | productions d'étudiant·es supprimé·es |
| reserve-revenir.js : 75 | copie d'un·e étudiant·e supprimé·e | production d'un·e étudiant·e supprimé·e |
| reserve-revenir.js : 76 | copies n'ont pas pu être écrites | productions n'ont pas pu être écrites |
| reserve-revenir.js : 76 | copie n'a pas pu être écrite | production n'a pas pu être écrite |
| reserve-revenir.js : 79 | Impossible de faire revenir les copies | Impossible de faire revenir les productions |
| reserve-revenir.js : 82 | Cette archive date d'avant les empreintes : ses copies ne peuvent pas revenir. | Cette archive date d'avant les empreintes : ses productions ne peuvent pas revenir. |
| reserve-revenir.js : 83 | Le stockage des copies n'est pas disponible dans cette page. | Le stockage des productions n'est pas disponible dans cette page. |
| reserve-trimestre.js : 54 | Déposer une copie complète de ce trimestre hors du navigateur | Déposer une production complète de ce trimestre hors du navigateur |
| reserve-trimestre.js : 61 | copie | production |
| reserve-trimestre.js : 69 | copie(s) : | production(s) : |
| reserve-trimestre.js : 72 | copie(s) ( | production(s) ( |
| reserve-trimestre.js : 206 | Empreintes des copies… | Empreintes des productions… |
| reserve-verifier.js : 62 | copies sur | productions sur |
| reserve-verifier.js : 65 | copies sont présentes et intactes, et les données concordent. | productions sont présentes et intactes, et les données concordent. |
| reserve-verifier.js : 69 | copies sur | productions sur |
| reserve-verifier.js : 73 | Cette archive date d'avant les empreintes : elle ne peut pas être vérifiée copie par copie. | Cette archive date d'avant les empreintes : elle ne peut pas être vérifiée production par production. |
| reserve-verifier.js : 82 | copie | production |
| reserve-verifier.js : 85 | du groupe sans copie dans l'archive | du groupe sans fichier dans l'archive |
| reserve-verifier.js : 97 | copies et les données du trimestre sont présentes et intactes. | productions et les données du trimestre sont présentes et intactes. |
| reserve-verifier.js : 98 | copies sur | productions sur |
| reserve-verifier.js : 102 | du trimestre sans copie dans l'archive | du trimestre sans fichier dans l'archive |
| reserve-verifier.js : 107 | copies, | productions, |
| reserve.js : 1232 | Copie mise de côté incomplète : | Production mise de côté incomplète : |

### E. Texte de la 1.283 validé mot pour mot avec « copie » (2)

| Fichier : ligne | Texte laissé | Proposition |
|---|---|---|
| codex.js : 3664 | 1 copie évaluée | 1 production évaluée |
| codex.js : 3665 | copies évaluées | productions évaluées |

### F. La démo (mots du bouton validés le 7 oct.) (8)

| Fichier : ligne | Texte laissé | Proposition |
|---|---|---|
| accompagnement-contenu-popup.js : 89 | Ce que tu fais dans la démo est provisoire : une nouvelle version du pack démo remplace tes évaluations, et « Retirer les copies » efface les copies importées. | … « Retirer les productions importées » efface les productions importées. (suit le bouton de la démo) |
| demo-activation.js : 756 | Retirer la copie | Retirer la production importée (le bouton de la démo ; l’Aide et la fenêtre « Données démo » le citent et suivraient) |
| demo-activation.js : 756 | Retirer les copies | Retirer les productions importées (le bouton de la démo ; l’Aide et la fenêtre « Données démo » le citent et suivraient) |
| demo-activation.js : 757 | Retirer la copie importée dans la démo ? | Retirer la production importée dans la démo ? |
| demo-activation.js : 757 | copies importées dans la démo ? | productions importées dans la démo ? |
| demo-activation.js : 758 | Tes vraies copies et tes données ne sont pas touchées. | Les productions de tes vrais groupes et tes données ne sont pas touchées. |
| demo-activation.js : 786 | Retirer les copies | Retirer les productions importées (le bouton de la démo ; l’Aide et la fenêtre « Données démo » le citent et suivraient) |
| index.html : 10046 | Ce que tu fais dans la démo est provisoire : une nouvelle version du pack démo remplace tes évaluations, et « Retirer les copies » efface les copies importées. | … « Retirer les productions importées » efface les productions importées. (suit le bouton de la démo) |

### G. Orthopédagogie (pas de « production » au sens de consigne dans un service) (16)

| Fichier : ligne | Texte laissé | Proposition |
|---|---|---|
| orthopedagogie/dossiers-service.js : 135 | » est déjà compté dans une copie : tu peux changer son nom, son type ou sa famille, pas le retirer ni changer ses lettres. | » est déjà compté dans une production : tu peux changer son nom, son type ou sa famille, pas le retirer ni changer ses lettres. |
| orthopedagogie/dossiers-service.js : 138 | Écris le nombre de mots de la copie : un nombre entier, 1 ou plus. | Écris le nombre de mots de la production : un nombre entier, 1 ou plus. |
| orthopedagogie/dossiers-service.js : 1539 | Relever les codes d'une copie | Relever les codes d'une production |
| orthopedagogie/vue-orthopedagogie.js : 209 | Les codes que tu poses sur une copie, chacun avec son nom. | Les codes que tu poses sur une production, chacun avec son nom. |
| orthopedagogie/vue-orthopedagogie.js : 219 | Il se lit à côté du rapport de chaque copie. | Il se lit à côté du rapport de chaque production. |
| orthopedagogie/vue-orthopedagogie.js : 223 | Copies relevées | Productions relevées |
| orthopedagogie/vue-orthopedagogie.js : 224 | Aucune copie relevée pour l'instant. | Aucune production relevée pour l'instant. |
| orthopedagogie/vue-orthopedagogie.js : 225 | Relever une copie | Relever une production |
| orthopedagogie/vue-orthopedagogie.js : 226 | Relever les codes d'une copie | Relever les codes d'une production |
| orthopedagogie/vue-orthopedagogie.js : 227 | Nombre de mots de la copie | Nombre de mots de la production |
| orthopedagogie/vue-orthopedagogie.js : 233 | Monte-la d'abord, puis reviens relever la copie. | Monte-la d'abord, puis reviens relever la production. |
| orthopedagogie/vue-orthopedagogie.js : 235 | Copie relevée. | Production relevée. |
| pack-demo-10.js : 10586 | Première rencontre : portrait de l'élève, copie diagnostique de 400 mots relevée. | Première rencontre : portrait de l'élève, production diagnostique de 400 mots relevée. |
| pack-demo-10.js : 10621 | Copie de fin d'étape relevée ; l'élève relit seule avec sa liste de vérification. | Production de fin d'étape relevée ; l'élève relit seule avec sa liste de vérification. |
| pack-demo-10.js : 11300 | Copie diagnostique. | Production diagnostique. |
| pack-demo-10.js : 11355 | Copie de fin d'étape. | Production de fin d'étape. |

### H. L’export pour la recherche (prose du fichier exporté ; les champs ne changent pas) (9)

| Fichier : ligne | Texte laissé | Proposition |
|---|---|---|
| trimestres.js : 2019 | Une copie non recevable (non_recevable : « plagiat » ou « ia ») part sans ses niveaux : criteres vide, note_finale et niveau_final à null (jamais 0). | Une production non recevable (non_recevable : « plagiat » ou « ia ») part sans ses niveaux : criteres vide, note_finale et niveau_final à null (jamais 0). |
| trimestres.js : 2020 | performance_par_critere ne compte plus les copies non recevables : nb_evaluations et taux_maitrise ne se comparent pas tels quels à ceux d'un fichier 1.3. | performance_par_critere ne compte plus les productions non recevables : nb_evaluations et taux_maitrise ne se comparent pas tels quels à ceux d'un fichier 1.3. |
| trimestres.js : 2023 | Une capture garde les valeurs du jour où elle a été prise : son P peut inclure une copie déclarée non recevable ensuite. | Une capture garde les valeurs du jour où elle a été prise : son P peut inclure une production déclarée non recevable ensuite. |
| trimestres.js : 2025 | Si des copies ont été déclarées non recevables depuis, cliquer « Recalculer les captures » (Réglages › Captures et recherche) avant d'exporter. | Si des productions ont été déclarées non recevables depuis, cliquer « Recalculer les captures » (Réglages › Captures et recherche) avant d'exporter. |
| trimestres.js : 2027 | Une copie non recevable part aussi sans ses gestes d'annotation : dans profilsRLO, actions et ratios_cognitifs à null ; seule la mention observe reste. | Une production non recevable part aussi sans ses gestes d'annotation : dans profilsRLO, actions et ratios_cognitifs à null ; seule la mention observe reste. |
| trimestres.js : 2043 | Chaque copie porte un compte pour CHAQUE tampon du catalogue (0 compris). | Chaque production porte un compte pour CHAQUE tampon du catalogue (0 compris). |
| trimestres.js : 2044 | tracesApprentissage.copies : une entrée par évaluation, comme observations.evaluations. observe : false = aucune annotation trouvée pour la copie (ce n'est pas « zéro tampon »). | tracesApprentissage.copies : une entrée par évaluation, comme observations.evaluations. observe : false = aucune annotation trouvée pour la production (ce n'est pas « zéro tampon »). |
| trimestres.js : 2044 | Une copie non recevable part avec observe et sans ses comptes (comptes à null). | Une production non recevable part avec observe et sans ses comptes (comptes à null). |
| trimestres.js : 2045 | Ceux qu'on inscrit pour une production n'y sont pas : ce sont les tampons des copies, déjà comptés. | Ceux qu'on inscrit pour une production n'y sont pas : ce sont les tampons des productions, déjà comptés. |

### I. « Copie papier » (2)

| Fichier : ligne | Texte laissé | Proposition |
|---|---|---|
| accompagnement-contenu-terme.js : 251 | Ils permettent d'identifier des éléments précis (erreurs, réussites, points d'attention) directement sur le document, comme tu le ferais avec un stylo sur une copie papier. | Ils permettent d'identifier des éléments précis (erreurs, réussites, points d'attention) directement sur le document, comme tu le ferais avec un stylo sur papier. |
| index.html : 11418 | Le tableur où tu calcules tes notes est sous ta responsabilité ; les copies de travaux que tu ramènes à la maison aussi. | Le tableur où tu calcules tes notes est sous ta responsabilité ; les travaux que tu ramènes à la maison aussi. |

### J. « Sans copie » (une évaluation sans fichier) (3)

| Fichier : ligne | Texte laissé | Proposition |
|---|---|---|
| parcours-recevoir-modele.js : 134 | Les sept autres étudiant·es ont déjà leur évaluation, posée par l'exemple, sans copie : l'export, à la fin, portera ainsi sur une classe entière | Les sept autres étudiant·es ont déjà leur évaluation, posée par l'exemple, sans fichier : l'export, à la fin, portera ainsi sur une classe entière |
| index.html : 10778 | Les appliquer : en mode Évaluer, le menu « Jeton » de la deuxième barre (« Appliquer un jeton : ») ; sans copie, dans le panneau « Paramètres » ; dans les « Propriétés du fichier » d'une production, la case « Cette production est une reprise : appliquer un … | Les appliquer : en mode Évaluer, le menu « Jeton » de la deuxième barre (« Appliquer un jeton : ») ; sans fichier, dans le panneau « Paramètres » ; dans les « Propriétés du fichier » d'une production, la case « Cette production est une reprise : appliquer un … |
| index.html : 10829 | La case « Incomplet » de la deuxième barre, en mode Évaluer (« Incomplet ; travail en cours » dans le panneau « Paramètres », sans copie), met de côté une production inachevée, sans note ni jeton : elle n'entre pas dans la note, et compte comme remise dans … | La case « Incomplet » de la deuxième barre, en mode Évaluer (« Incomplet ; travail en cours » dans le panneau « Paramètres », sans fichier), met de côté une production inachevée, sans note ni jeton : elle n'entre pas dans la note, et compte comme remise dans … |

### K. Liées, reprises, phrases où R1 ou R2 alourdit (16)

| Fichier : ligne | Texte laissé | Proposition |
|---|---|---|
| accompagnement-contenu-hover.js : 586 | Le groupe sans ses reprises : à chaque production reprise, la note de la copie d'origine remplace celle de la reprise (la médiane suit). | Le groupe sans ses reprises : à chaque production reprise, la note de l'originale remplace celle de la reprise (la médiane suit). |
| evaluation.js : 2783 | n’apparaît pas au calendrier et ses copies ne comptent pas dans les courbes de progression. | n’apparaît pas au calendrier et ce qui est remis pour elle ne compte pas dans les courbes de progression. |
| liste-evaluations.js : 714 | copie déjà sur la cible, laissée telle quelle | fichier déjà sur la cible, laissé tel quel |
| liste-evaluations.js : 714 | copies déjà sur la cible, laissées telles quelles | fichiers déjà sur la cible, laissés tels quels |
| liste-evaluations.js : 731 | Le module des copies n’est pas chargé. | Le module des travaux n’est pas chargé. |
| liste-evaluations.js : 885 | copie liée | production liée |
| liste-evaluations.js : 885 | copies liées | productions liées |
| liste-evaluations.js : 923 | copies | productions |
| liste-evaluations.js : 923 | une copie | une production |
| liste-evaluations.js : 2064 | Le module des copies n’est pas chargé. | Le module des travaux n’est pas chargé. |
| travaux-ui.js : 1063 | Prépare et importe les productions de tes étudiant·es Dépose les copies numérisées (PDF ou images) : le processus les optimise, regroupe les pages d'une même copie et les associe à une production, prêtes à annoter. | Dépose les fichiers numérisés (PDF ou images) : le processus les optimise, regroupe les pages d’un même travail et les associe à une production, prêts à annoter. |
| travaux-ui.js : 2504 | Production de cette copie | Production de ces fichiers |
| travaux-ui.js : 4818 | copie(s) seront créées | N production(s) reçue(s) seront créées … |
| travaux-ui.js : 4994 | aucune évaluation à reprendre, la copie devient l’original pour : | aucune évaluation à reprendre, la production devient l’originale pour : |
| index.html : 10325 | Parmi les productions dont la copie compte, ta pratique en retient selon sa « Construction de la note » : les N meilleures (les preuves de maîtrise les plus fortes), les N dernières (le niveau atteint en fin de parcours), toutes, ou, en « Deux blocs », les … | Parmi les productions qui comptent, ta pratique en retient selon sa « Construction de la note » : les N meilleures (les preuves de maîtrise les plus fortes), les N dernières (le niveau atteint en fin de parcours), toutes, ou, en « Deux blocs », les … |
| index.html : 10713 | Le menu « Actions » d'une rangée n'offre que ce que la copie permet : « Évaluer », « Annoter », « Consulter », « Modifier » (l'éditeur de pages)… | Le menu « Actions » d'une rangée n'offre que ce que la rangée permet : « Évaluer », « Annoter », « Consulter », « Modifier » (l'éditeur de pages)… |

## 3. Ligne proposée pour les Nouvelles

> Dans toute l'application, le travail remis par un·e étudiant·e s'appelle maintenant une « production » ; « copie » ne désigne plus qu'un duplicata, comme dans « Créer une copie ».

Proposée seulement : rien n'est écrit dans `js/changelog-data.js`. À ajuster selon ce que deviennent les cas douteux (la phrase serait fausse tant que la réserve et la démo disent « copie »).

## 4. Ce qui est mesuré, ce qui ne l'est pas

**Mesuré**

- **Vitest, suite entière** (lancée depuis `tests/`) : 1 109 fichiers, 14 995 essais verts, 0 rouge. Rejouée après les dernières retouches.
- **La sentinelle** (`tests/unit/sentinelle-copie-devient-production-2026-12-22.test.js`) : pour chacun des 48 fichiers touchés, le relevé des « copie » visibles doit être exactement la liste de `tests/fixtures/copie-devient-production/liste-blanche.json` (58 extraits gardés au sens de duplicata, 9 techniques, 71 douteux). **Elle peut échouer** : en remettant « Importer des copies » dans `accueil.js`, elle rougit (1 rouge sur 51), puis reverdit une fois le texte remis.
- **Anti-cache** : `node scripts/verifier-anticache-stage.mjs` sort à 0 (47 jetons `20261221p`).
- **Chromium (nuage)** : 46 fichiers d'essais des écrans touchés, 295 essais. Les textes attendus ont été mis à jour, aucune assertion retirée. Rouges restants, **tous rouges ou intermittents aussi sur `main` 7781fa7**, rejoués un par un des deux côtés :
  - `1028-archiver-copies:245` et `nettoyage-sans-perte-892:100` (une taille en Ko ou en Mo qui diffère sous Chromium) ;
  - `codex-1011-ouvert-sans-espace` (4 essais), `codex-1012-avertissement:323`, `codex-1012-fichier-d-origine:372` ;
  - `critere-algorithmique-presentation:300`, `fiche-composee-2026-12-02:359` ;
  - `je-regarde-commentaires:79` (820 × 1180) et `je-regarde-recevoir:99` (les deux formats) ;
  - `critere-algorithmique-calculs-4c:159`, intermittent des deux côtés (3 rouges sur 4 sur `main`, 1 sur 4 sur la branche).
- **Tous les autres fichiers d'essais d'intégration** : relus par un script, pas joués. Toute chaîne attendue qui dit « copie » et que le code ne contient plus a été corrigée. En tout, 29 fichiers d’essais d’intégration ont des textes attendus mis à jour.

**Non mesuré**

- **WebKit** : rien n'a tourné sous Safari. Le verdict du Mac reste à l'assemblage.
- `critere-algorithmique-calculs-4a:71` a rougi une fois sur la branche (défilement de 6 px pour 2 permis), puis a passé 2 fois sur 2 ; vert 1 fois sur 1 sur `main`. Trop peu de passes pour dire si « production », plus long que « copie », y change quelque chose : à regarder sous WebKit.
- **La mise en page** : « production » a cinq lettres de plus que « copie ». Aucune capture n'a été comparée ; un bouton ou une rangée étroite peut passer sur deux lignes, surtout sur iPad en portrait.
- **Les fichiers d'essais non joués** (le reste de `tests/integration/`) : une attente bâtie par morceaux, que le script ne sait pas lire, peut encore dire « copie ».
- **Les objets Plausible** : rien n'a été vérifié du côté de Plausible, les noms d'objectifs n'ayant pas changé.
- **Le sens** : que chaque « production » se lise bien comme l'objet de l'étudiant·e et non comme la consigne reste un jugement de lecture, phrase par phrase. Le tableau de la section 1 sert à ça.


## 5. Second passage : la relecture du 22 décembre appliquée

Grégoire a relu le rapport le 22 décembre, de 4 h 12 à 4 h 15 (fil « Remplacer « copie » par « production » » ; décisions consignées dans `TEXTES-VALIDES.md`, section « Relecture de la PR 194 »). Les dix suppositions sont gardées. Les onze familles prennent les propositions de la section 2 telles quelles, sauf quatre retouches de sa main :

| Fichier | Texte retenu |
|---|---|
| `reserve-trimestre.js` : 54 | « Déposer une copie complète de ce trimestre hors du navigateur » **garde « copie »** (duplicata). |
| `travaux-reference.js` : 39 | « Personne d'autre n'a remis cette production. » |
| `travaux-ui.js` : 1067 | « Dépose les fichiers numérisés (PDF ou images) : le processus les optimise, réunit les pages d'un·e même étudiant·e et les associe à une production, prêts à annoter. » |
| `travaux-ui.js` : 2504 | « Production de ce fichier » |

**Ce que j'ai décidé seul en l'appliquant, à confirmer :**

1. **Quatre « copie » de la réserve restent, au sens de duplicata**, contre la proposition mécanique de la section 2 : le suffixe « — copie » donné à un élément importé en double, « N copie(s) en double », « référence(s) rebranchée(s) sur les copies » (`reserve-ouvrir.js` : 1076, 1252, 1253) et « Copie mise de côté incomplète » (`reserve.js` : 1232, la copie d'un fichier qu'on déplace). Même raisonnement que la retouche de `reserve-trimestre.js` : 54. Écrire « — production » aurait été faux.
2. **« Production de ce fichier »** : le libellé avait deux formes, « Production de cette copie » quand plusieurs fichiers sont réunis, « Production de ce fichier » sinon. Les deux disent maintenant « Production de ce fichier », y compris quand il y en a plusieurs. Si « Production de ces fichiers » convient mieux au pluriel, c'est une ligne.
3. **Le bouton de la démo** s'allonge : « Retirer les productions importées (N) ». Il vit dans le bandeau du bas, aminci à 30 px : à regarder sur iPad en portrait.
4. **Les données de la démo** (`pack-demo-10.js`, quatre remarques du service d'orthopédagogie) disent « production ». La version du pack n'a pas bougé : une démo déjà chargée garde ses anciens mots jusqu'au prochain pack. C'est assumé, pas réparé.
5. **« 1 productions sur 4 manquent »** : la faute d'accord existait déjà (« 1 copies sur 4 ») ; elle n'est pas de ce lot et n'est pas corrigée ici.

**Mots techniques laissés** : `'copies'` comme nom d'étape interne de la réserve (jamais affiché), et le nom de champ `tracesApprentissage.copies` dans la prose de l'export pour la recherche.

**La sentinelle** couvre maintenant 65 fichiers ; sa liste « douteux » est vide ; « garde » compte 65 extraits, « technique » 10.

**Mesuré au second passage**

- **Vitest, suite entière** : 1 109 fichiers, 15 012 essais verts, 0 rouge (17 de plus qu'au premier passage : la sentinelle juge 17 fichiers de plus).
- **La sentinelle peut échouer** sur un fichier neuf : « Archiver les copies » remis dans `reserve-copies.js` la fait rougir (1 rouge sur 69), puis elle reverdit.
- **Anti-cache** : jetons `20261221q` pour les 27 fichiers JS retouchés ; le contrôle sort à 0. `pack-demo-10.js` est hors de ce contrôle (son jeton se calcule au chargement).
- **Chromium (nuage)** : les 24 fichiers d'essais retouchés au second passage, 117 essais. Rouges restants, tous rouges aussi avant ce passage : `1028-archiver-copies:245`, `e1-archiver-trimestre:141` et `e3-renvoyer-trimestre:251` (la taille en Ko qui diffère sous Chromium), `clore-et-alleger-un-trimestre:327`, `critere-algorithmique-presentation:300`.

**Toujours non mesuré** : WebKit ; la mise en page (le bouton de la démo, les rangées de la réserve) ; les essais d'intégration non joués, relus par script seulement.

**Ligne des Nouvelles** : validée telle que proposée en section 3. Elle s'écrit au changelog à l'assemblage, pas sur cette PR.

## 6. Troisième passage : deux retouches confirmées, et un rouge attendu

Confirmé par Grégoire le 22 décembre à 6 h 54 (commit 37a3f46) :

- les quatre « copie » de duplicata de la réserve **restent** ;
- le libellé de l'import reprend deux formes : « Production de ces fichiers » quand plusieurs fichiers sont réunis, « Production de ce fichier » sinon ;
- la vérification d'une archive s'accorde : « 1 production sur 4 manque ou ne concorde pas. », « 2 productions sur 4 manquent ou ne concordent pas. ».

**Un rouge à connaître avant l'assemblage.** Une fois le second passage commité, `sentinelle-825-ouverture-immuable` rougit dans Vitest lancé sur un dépôt complet (1 rouge sur 15 012) : `js/pack-demo-10.js` a changé (les quatre remarques du service d'orthopédagogie) et son jeton anti-cache est le numéro de build, donc il ne peut changer qu'avec une release. C'est le comportement voulu de cette sentinelle : elle reverdit à la release de la 1.284, à l'assemblage. Le « 15 012 verts » de la section 5 a été mesuré avant le commit, quand la sentinelle ne voyait pas encore le changement ; le Vitest de GitHub, lui, est vert sur a153e10. Si l'on préfère une PR verte seule, il suffit de remettre `pack-demo-10.js` tel qu'il était et de porter ces quatre mots à l'assemblage.

**Mesuré** : Vitest entier, 15 011 verts et ce seul rouge ; Chromium sur `e1-archiver-trimestre`, `lot-a2-verifier-archive` et `reunir-en-une-copie-1231` : 5 verts, 1 rouge déjà connu (`e1:141`, la taille en Ko sous Chromium, qui s'arrête avant la phrase accordée ; celle-ci est jugée par Vitest et par `lot-a2`).
