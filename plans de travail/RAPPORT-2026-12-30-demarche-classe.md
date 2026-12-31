# « Mettre ta classe en place » : rapport du lot (30 décembre 2026)

Brouillon pour la 1.317. Ni version, ni fusion, ni mise en ligne approuvées. La branche contient les PR 405, 402, 399 et 396.

## Ce que fait la démarche

1. **Ta classe** : la liste d'étudiant·es et les dates du trimestre. C'est l'écran de « Construire une note », prêté.
2. **Ton horaire** : une ligne par séance de la semaine. L'horaire est créé et lié au groupe d'un seul geste.
3. **Tes premières présences** : Suivi › Présences, avec un retour vers l'étape. Avant le premier cours, l'écran en dit la date.

La démarche ne range rien à elle : son avancement se lit dans les données du groupe choisi dans l'en-tête.

## Le recoupement avec « Construire une note »

Les deux commencent par la même étape, le même écran, les mêmes données : faite dans l'une, elle est faite dans l'autre. Ensuite, l'une mène à la note, l'autre aux présences. Les deux restent offertes dans la banque ; seule « Construire une note » est posée d'office à la première ouverture, comme avant.

## Suppositions à valider

1. Les deux démarches gardent leur première étape commune, sans en faire une troisième démarche.
2. L'étape « Ta classe » n'est faite qu'avec les trois dates (« Construire une note » se contente de la liste).
3. L'étape des présences est faite quand une séance est verrouillée.
4. Le profil d'enseignant·e, présent dans le parcours assisté, n'est pas dans la démarche.
5. Un horaire déjà en place ne se réécrit pas d'ici : un bouton l'ouvre dans le Cadre, parce que les présences comptent ses périodes.
6. Le nombre de périodes est proposé d'après les heures, sous les yeux, comme au Cadre.

Textes neufs : l'objet `MOTS` de `js/demarche-classe.js`.

## Ce qui a changé ailleurs

- `trimestre-v2-horaires.js` : `creerHoraireDuGroupeV2`, qui crée l'horaire et le lie ; elle refuse un groupe qui en a déjà un.
- `vue-simple.js` : l'écran « Ta classe » peut se prêter (`poserLaClasse`, `rendreLaClasse`).
- Le parcours assisté du même nom reste en place, inchangé.

## Limites

- Un service (centre d'aide, services adaptés) n'a pas d'horaire : la démarche demande de choisir un cours.
- Un horaire créé au Cadre sans être lié au groupe n'est pas proposé : la démarche en ferait un second.
- PAS éprouvés : Safari, l'iPad, la démonstration, un trimestre clos, deux groupes du même cours dans la démarche.

## Essais

Vitest au complet en quatre parties (17 404 verts), cinq essais neufs à l'écran, puis les bancs voisins sous Chromium : accueil, écrans de « Construire une note », horaire, calendrier, parcours assisté « Mettre ta classe en place ». Deux rouges d'environnement : `vue-simple-modeles-actuels-epingles` compare une largeur au centième de pixel (556,49 et 556,47) ; ils sont rouges aussi sans ce lot.

## Suite, 30 décembre : le clic qui suit une date

Le correctif de la 1.316 (`clicFini`) est repris : la date s'écrit tout de suite, mais la phrase et la chaîne d'étapes attendent la fin de l'appui (js/vue-simple.js). Cela vaut aussi pour l'écran « Ta classe » de « Construire une note ». Éprouvé sous Chromium, pas sous Safari.

## Suite, 30 décembre au soir : la première production sans passer par « Construire une note »

Défaut signalé par Grégoire sur iPad (aperçu de la PR 406) : sans classe, « Coller ma liste » ouvrait « Construire une note », qui enchaînait sur la pratique. Décision de Grégoire (19 h 10) : demander seulement le nom du cours.

- « Préparer une production », « Construire une grille » et « Construire une cartouche » demandent le nom du cours sur place. Le trimestre, le cours et un groupe sans étudiant·e naissent alors, puis la démarche continue (`nommerLeCours`, js/demarche-cadre.js ; `creerLeCours`, js/vue-simple.js).
- « Recevoir les productions » a besoin des étudiant·es : sans liste, elle mène à « Mettre ta classe en place », même si un cours existe déjà.
- L'écran « Ta classe » d'un groupe vide montre le volet « Ajouter des étudiant·es » déjà ouvert.
- Supposition : le trimestre créé est celui de la date du jour, comme dans « Construire une note ».
- Éprouvé sous Chromium ; ni Safari ni iPad.
