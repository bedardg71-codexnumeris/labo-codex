# Rapport – 1.279, lot N (#1353) : le non-remis réglable dans la fiche de la pratique

> 17 décembre 2026. Codé par Claude (Fable), dans le nuage, fil « Régler le non-remis dans la fiche (#1353) ».
> Consigne : `plans de travail/CONSIGNE-2026-12-17-lots-1.279.md`, section « Lot N » (branche `plan/consigne-1.279`).
> Branche : `lot/non-remis-fiche-1353`, partie de `main` `a1e4b9de` (1.278.0). PR en brouillon vers `main`. Ni fusion, ni release.

## Ce qui est fait

Dans Conception › Pratiques, la fiche d'une pratique **cumulative** montre un réglage « Un travail non remis », entre
la règle de la copie non recevable et « Notes finales ». Deux choix : « Il compte pour 0 », « Il sort du calcul ».

- **Patron de la copie non recevable (#1176), repris tel quel** : `poserSortNonRemisMat` (pose à l'ouverture de la fiche),
  `relireSortNonRemisMat` (relit quand la famille change au menu), `appliquerSortNonRemisMat` (écrit au geste seulement),
  `choisirSortNonRemisMat` (le geste). `js/pratiques-gestion.js`.
- **Une pratique sans règle écrite** se lit « Il compte pour 0 » (lecture du registre, `sortNonRemisDeLaPratique`) ; rien
  n'est écrit dans `pratiquesConfigurables` tant qu'on ne touche pas au réglage, même si un autre champ de la fiche
  s'enregistre.
- **Le geste** écrit `configuration.sortNonRemis`, le champ que l'assistant écrit et que le calcul lit déjà (#738). Aucun
  champ neuf, aucune migration.
- **Mêmes familles que l'assistant** : la cumulative seulement. Le bloc est caché pour toute autre famille (la fiche
  demande au registre si la famille a cette règle ; elle ne tient pas de liste à elle).
- **Mêmes mots que l'assistant** : une sentinelle Vitest compare la fiche et l'étape « Un travail non remis » ; elle rougit
  si l'un des deux change sans l'autre.

Source ou stock : **source seulement**. Le lot ajoute un endroit où régler une règle qui existait ; il ne touche à aucune
donnée déjà écrite. Aucune écriture au chargement.

## Textes d'écran (à valider)

Tous viennent de l'étape « Un travail non remis » de l'assistant ; aucun mot neuf.

| N° | Où | Texte | Origine |
|---|---|---|---|
| N1 | Titre du réglage | Un travail non remis | titre de l'étape |
| N2 | Sous le titre | Quand tu inscris qu'un travail n'a pas été remis, que devient-il dans la note ? | question de l'étape |
| N3 | Premier choix | Il compte pour 0 | libellé |
| N4 | Sous N3 | Il entre dans la moyenne avec 0. | description |
| N5 | Second choix | Il sort du calcul | libellé |
| N6 | Sous N5 | Il n'entre pas dans la moyenne, comme un travail pas encore évalué. Il reste non remis dans la complétion. | description |
| N7 | Sous les choix | C'est ta règle pour toute la pratique. | première phrase de la note de l'étape |

## Suppositions (décidées seul, à corriger au besoin)

- **S-N1. La seconde phrase de la note de l'assistant n'est pas reprise dans la fiche.** L'assistant dit : « C'est ta règle
  pour toute la pratique. Elle se change en rouvrant ta pratique dans l'assistant. » Dans la fiche, la seconde phrase
  n'a pas de sens ; seule la première y est (N7).
- **S-N2. La phrase de l'assistant est laissée telle quelle.** Elle reste vraie, mais elle est devenue incomplète : la
  règle se change maintenant aussi dans la fiche. Proposition, **non appliquée** : « C'est ta règle pour toute la
  pratique. Elle se change ici ou dans les réglages de ta pratique. » À trancher par Grégoire.
- **S-N3. L'ordre des choix est celui de l'assistant** (« 0 » d'abord), alors que le réglage voisin de la copie non
  recevable met « l'écarter » d'abord. Consigne suivie : mêmes mots, même ordre que l'assistant.
- **S-N4. Aucune question avant d'écrire.** Changer cette règle change la note des élèves qui ont un travail non remis
  (c'est son but). L'assistant l'écrit sans avertir ; la fiche fait de même (patron exact). La fiche « Par standards »,
  elle, demande confirmation avant de changer sa règle du niveau retenu : si Grégoire veut la même prudence ici, c'est un
  ajout à demander.
- **S-N5. Une règle déjà écrite reste dans la pratique quand elle change de famille.** Elle devient inerte (le registre ne
  la lit que pour la cumulative) et redevient lisible si la pratique revient en cumulative. Même comportement que la règle
  de la copie non recevable.

## Bancs

- **Vitest**, `tests/unit/sentinelle-1353-non-remis-fiche-mots.test.js` (3 essais) : mots égaux à ceux de l'assistant ;
  aucun choix coché d'avance dans la page ; bloc caché au départ.
- **Playwright**, `tests/integration/non-remis-fiche-1353.spec.js` (2 essais, Chromium dans le nuage) :
  1. cumulative sans règle : lue « Il compte pour 0 », note 57 ; un autre champ s'enregistre sans écrire la règle ;
     « Il sort du calcul » s'écrit, la note passe à 95 ; rouverte, la fiche montre le choix ; **l'assistant rouvert montre
     le choix de la fiche** à son étape ; retour à « 0 », la note revient à 57 ;
  2. hors cumulative : bloc caché, rien écrit ; passer la cumulative en spécifications au menu cache le bloc sans rien
     écrire, revenir le relit « 0 ».
- `tests/integration/fiche-composee-2026-12-02.spec.js` : la liste des réglages attendus des trois formes cumulatives
  reçoit `mat-sort-non-remis` (le banc compte chaque réglage visible).

**Contre-épreuve** (code de `main`, essais du lot) : les 3 essais Vitest rouges ; les 2 essais Playwright rouges ; le banc A
de la fiche composée rouge aux deux tailles.

**Résultats** : Vitest entier, 1 092 fichiers, 14 661 essais, verts. Playwright sous Chromium : les deux essais neufs
verts, `copie-non-recevable-choix-1176` vert (3), `fiche-composee` vert sauf le banc D (voir plus bas).
**WebKit : non joué** (pas de WebKit dans le nuage) ; à prendre au verdict du Mac.

## Trouvaille (inscrire et continuer)

`fiche-composee-2026-12-02.spec.js`, banc D (« la page ne saute pas… »), rougit sous Chromium quand il est joué seul :
3 fois sur 3 **sur `main` sans le lot**, comme avec le lot (écart de 479 px à la case des jetons, après le défilement).
Joué avec tout le fichier, il a passé une fois sur deux. Ce n'est pas le lot. Sous WebKit, il fait partie de la base du
verdict : à regarder là. Non inscrit au BACKLOG (aucun symptôme vécu).

## Pour l'assemblage

- Fichiers : `index.html` (bloc de la fiche, jetons `?v=` de `styles.css` et de `js/pratiques-gestion.js`),
  `js/pratiques-gestion.js`, `styles.css` (une règle), trois fichiers d'essais, ce rapport.
- Conflits probables : les lignes `?v=` d'`index.html`, si un autre lot touche `styles.css`.
- BACKLOG : #1353 à cocher à l'assemblage (non touché ici, pour ne pas croiser les autres lots).
- Nouvelles, proposition : « La règle du travail non remis d'une pratique cumulative (il compte pour 0, ou il sort du
  calcul) se règle maintenant aussi dans la fiche de la pratique, dans Conception › Pratiques. »
- Essai à la main suggéré (iPad) : ouvrir la fiche d'une cumulative, toucher « Il sort du calcul », vérifier la note d'un
  élève qui a un travail non remis, puis rouvrir la pratique dans l'assistant.
