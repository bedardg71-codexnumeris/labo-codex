# Rapport : les rencontres d'un service au calendrier (#1084, entrée 7.92)

Lot C de la 1.287, codé le 23 déc. 2026 (Fable). Base : `main` à la 1.286.0 (31e955e). Branche `lot/1.287-c-rencontres-au-calendrier`.
PR en brouillon ; ni fusion, ni release, ni ligne aux Nouvelles. BACKLOG non coché.

## Fait

- **Sur un service seulement**, Cadre › Calendrier pose un badge les jours où une rencontre du contexte actif existe. Le nombre s'affiche à partir de deux.
- La liste est celle de Suivi › « Services d'aide » : `interventionsDuContexteActif`, sans les brouillons jamais enregistrés (`jamaisSauvegardee`). Une rencontre sans date valide n'est pas placée.
- Le titre passe par `titreInterventionAffiche` (la règle de `_titreAffiche`), avec le mot « Rencontre » : en mode anonymisé, l'infobulle dit « Rencontre du 15 septembre », jamais le titre écrit.
- Toucher le jour ouvre Suivi › « Services d'aide » (`naviguerVers('suivi', 'rencontres')`). La cible est la cellule entière ; le badge ne prend pas le toucher.
- La légende gagne l'entrée « Rencontre », sur un service seulement.
- **Dans un cours, le calendrier est identique à l'octet près**, avec ou sans interventions (essai 7).

Fichiers : `js/interventions.js` (une fonction neuve, `rencontresDuServiceParDate`, et son export ; rien d'autre n'y bouge, pour ne pas croiser le lot B), `js/calendrier-vue.js`, `styles.css`.

## Suppositions

- **SC1** (consigne) : toucher le jour ouvre la page des rencontres, pas la rencontre elle-même. Avec deux rencontres le même jour, il n'y aurait pas eu de cible unique.
- **SC2** : sur un service, un jour de rencontre mène aux rencontres même s'il est aussi un jour de cours à l'horaire (la saisie des présences de ce jour reste offerte par Suivi › Présences). Un service créé par les trois questions n'a pas d'horaire : le cas ne se présente que si quelqu'un lui en donne un.
- **SC3** : le badge est un carré arrondi vert, en haut à gauche, pour se distinguer de l'échéance (rond, en haut à droite) par la forme et la place autant que par la couleur. Les deux tiennent ensemble dans une cellule.
- **SC4** : rencontres planifiées, en cours et complétées sont toutes montrées, sans distinction de statut.
- Les jetons de cache d'`index.html` ne sont pas touchés : la release les refait.

## Limite à connaître

Le calendrier lit les rencontres tenues comme des interventions (Suivi › « Services d'aide », vue étendue), comme la consigne le demande. **Les séances inscrites dans les dossiers de la vue d'orthopédagogie ou du centre d'aide (`dossiersService`) n'y paraissent pas** : c'est une autre donnée, et la vue des services n'offre pas l'onglet Cadre. Rien n'est inscrit au BACKLOG : à Grégoire de dire si ce besoin est vécu.

## Textes à valider

| N° | Où | Texte |
|---|---|---|
| C1 | Légende du calendrier | « Rencontre » |
| C2 | Infobulle, une rencontre | « Rencontre : ‹titre› » |
| C3 | Infobulle, plusieurs | « 2 rencontres · ‹titre› · ‹titre› » |

Quand une échéance tombe le même jour, l'infobulle la dit d'abord, puis « · », puis les rencontres.

## Essais

- `tests/unit/rencontres-au-calendrier-1084.test.js` : sept essais sur les modules réels. Break-tests joués : service forcé à vrai (essai 7 rouge), filtre des brouillons retiré (2), titre brut (5), échappement retiré (6).
- `tests/integration/rencontres-au-calendrier-1084.spec.js` : depuis un espace vide, à 1180 et à 820 px. Vert sous Chromium et sous WebKit Linux. Break-test joué sous Chromium : geste retiré de la cellule, les deux largeurs rougissent.
- Vitest complet : 1 121 fichiers, 15 273 essais, verts. La sentinelle de complexité a rougi en route (`genererHtmlMois` à 34) : la marque du jour et l'entrée de légende sont extraites, et un `if` vide a été retiré de la boucle.
- Bancs voisins du calendrier sous Chromium (`pages-sans-emboitement`, `portes-relais-cadre`, `vue-simple`) : 72 verts.

## Non vérifié

- Safari sur le Mac et le vrai toucher sur l'iPad.
- Le mode sombre n'a pas été regardé à l'écran (le badge emploie `--vert-leger`, défini dans les deux modes).
- L'Aide n'a pas d'entrée sur la légende du calendrier : rien n'y est ajouté.
- La démo n'a pas de service avec des rencontres : le badge ne s'y voit pas sans en créer une.

## Geste pour Grégoire (sur le Mac ou l'iPad, après la mise en ligne)

Dans un service, vue étendue : Suivi › « Services d'aide », planifier une rencontre, puis Cadre › Calendrier. Le jour porte un carré vert ; le toucher ramène aux rencontres.
