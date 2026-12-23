# Rapport : étiqueter un geste à la fois (1.288, lot C, #1281)

23 déc. 2026, fil du nuage (Fable). Consigne : `CONSIGNE-2026-12-22-premiers-pas.md`, lot C (dossier du projet, `plan-1.288/`) ; règles validées le 14 nov. : `CONSIGNE-2026-11-14-essai-novice.md`, lot 4 f.
Branche `lot/1.288-c-etiqueter-un-geste-1281`, partie de `assemblage/1.287.0-2026-12-23` (31f59b7), sur accord de Grégoire du 23 déc. (coder avant la mise en ligne de la 1.287). Rien n'a été poussé sur la branche d'assemblage. Si la 1.287 reçoit un correctif, il est à reprendre ici.
PR en brouillon. Ni release, ni ligne aux Nouvelles.

## Ce qui est fait

1. **Une seule consigne à la fois.** Dans la carte « Ta grille, pas à pas », les trois pas généraux se lisent jusqu'au premier geste (une étiquette prise ou posée), puis se replient. Un bouton « Comment étiqueter ? » les rend ; le geste suivant les replie de nouveau. Vaut pour l'exemple et pour la grille de la personne. Un étiquetage repris avec des étiquettes déjà posées s'ouvre replié.
2. **Ordre fixe de l'exercice** (« Étiqueter l'exemple moi-même »), sur la première section entière : titre, section, critère, élément observable, niveau, descripteur, points, total. Une partie à la fois, dans l'ordre de la grille. Dans la légende, l'étiquette d'un pas fait est grisée (elle reste prenable). Un type absent de la section est sauté. Une partie mal étiquetée reste à faire : le pas la redemande, et le geste demandé la corrige.
3. **« La première section est faite »** : les quatre lignes validées, dans la carte. Sur la page, « Voir la suite de l'exemple » paraît dans le bandeau au-dessus de la grille (sa place existe toujours : la grille ne bouge pas). Il pose le reste par `poserEtiquettes`, la pose du modèle d'« Évaluer », ouverte à l'exercice ; rien n'est recopié. Une étiquette déjà posée reste.
4. **Sur la grille de la personne** : aucun ordre, `aide()` suit le premier manque comme avant. Seule la règle 1 s'y ajoute.
5. **Rien ne s'écrit pendant l'exemple** : jugé au banc sur tout le stockage local et toute la base, avant et après l'exercice entier.

Le modèle d'« Évaluer une première production » (parcours-evaluer.js) n'est pas touché. `config.js` et `navigation.js` non plus.

## Fichiers

`js/materiel-dissection-lecture.js` (l'ordre et les mots, fonction pure `exercice`), `js/materiel-dissection.js` (l'aide de l'exercice, le grisé, le bouton de la suite, les pas repliés), `js/materiel-aide.js` (les lignes et le bouton de la carte), `index.html` (un bouton), `styles.css` (une règle), `BACKLOG.md` (fiche #1281 annotée, non cochée).

## Textes à valider par Grégoire

> **VALIDÉ par Grégoire le 23 déc. 2026, 17 h 05 (Toronto)** : C1, C2, C3 et les suppositions S1 à S7, présentés en un seul lot dans le fil (« c’est bon »). Rien à changer au code.

Validés le 14 nov., repris mot pour mot : « La première section est faite », « L'application ne devine rien : sur ta propre grille, chaque partie recevra son étiquette de ta main. », « Continue avec la seconde section, si tu veux t'exercer encore », « Ou touche « Voir la suite de l'exemple » : elle est déjà préparée », le bouton « Voir la suite de l'exemple », le lien « Comment étiqueter ? ».

Neufs, **à valider** :
- **C1.** La consigne d'un pas : « Prends « Titre », puis touche « Journal de lecture ». » (le nom de l'étiquette, puis les premiers mots de la partie ; calquée sur les phrases de l'aide du 12 nov.).
- **C2.** Sa fin quand plusieurs parties attendent la même étiquette : « Il en reste 4 dans cette section. » (la partie demandée comprise).
- **C3.** Après « Voir la suite de l'exemple », la ligne d'état de la page redit une phrase existante : « L'exemple, avec toutes ses étiquettes posées. »

## Suppositions, à contredire au besoin

- **S1.** « Lu une fois » = jusqu'au premier geste dans l'étiquetage ouvert, à chaque ouverture (rien n'est retenu d'une visite à l'autre : aucune écriture).
- **S2.** « Comment étiqueter ? » est un bouton de la carte, pas un lien souligné : la carte n'a qu'un lien, celui de sa sortie.
- **S3.** La description de la grille (« Rendre compte d'une lecture… ») n'est pas dans l'ordre décidé : elle n'est pas demandée et reste pour la suite.
- **S4.** Le total (dernière rangée, hors de la section) est le dernier pas, comme le dit l'ordre décidé.
- **S5.** Une étiquette grisée reste prenable ; le gris ne dit que l'avancement. La section finie, plus rien n'est grisé : la seconde section se fait avec les mêmes étiquettes.
- **S6.** Un outil en main (« Couper », « Rattacher ») garde sa phrase dans la carte, comme avant.
- **S7.** Interrupteur éteint (pas de carte), l'exercice garde le grisé et « Voir la suite de l'exemple » sur la page ; la consigne, elle, n'existe que dans la carte.

## Ce qui change ailleurs, à savoir

- « Il reste N parties sans étiquette : pose une étiquette sur chacune. » (écrit le 14 nov., jamais validé) n'a plus de cas : retiré.
- Pendant un parcours, si la personne ouvre l'exercice depuis la page, le halo et les flèches suivent aussi l'ordre fixe (ils viennent de la même aide).
- Quatre bancs existants jugeaient l'ancienne aide de l'exercice (le premier manque) : leurs attentes sont réécrites pour l'ordre fixe, et dites dans chaque fichier (`carte-aide-materiel` I2 et I4, `dissection-ipad` P4, `dissection-legende` L7, `essai-novice-lot4` f). Dans I2, « les trois étapes reviennent après Échap » devient « elles sont repliées, « Comment étiqueter ? » les rend ».

## Essais

- Vitest complet : 15 404 verts (dont 11 neufs, `exercice-ordre-fixe-1281.test.js`). La sentinelle de complexité a rougi en route (`ouvrir` à 16) ; ramenée à 15, compte inchangé (420).
- Chromium, bancs de l'étiquetage : `exercice-ordre-fixe-1281` (3 neufs), `carte-aide-materiel`, `dissection-ipad`, `dissection-legende`, `dissection-defilement-aide`, `essai-novice-lot4`, `materiel-aide-accompagnement`, `materiel-dissection-1` : 36 verts.
- Break-tests faits (six, notés en tête des deux bancs neufs).
- Captures à 1180 × 820 et 820 × 1180, clair et sombre : dossier du projet, `plan-1.288/lot-c-captures/` (20 images).
- **Non vus** : WebKit, Safari du Mac, iPad (au doigt). À l'assemblage. À regarder sur l'iPad : la carte qui change de hauteur quand les trois pas se replient, et le bouton de la suite dans le bandeau à 820 px.

## Trouvailles

Aucune hors du lot.
