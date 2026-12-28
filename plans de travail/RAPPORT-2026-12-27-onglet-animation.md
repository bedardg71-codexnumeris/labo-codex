# Rapport — « Animation » devient un onglet principal (27 déc. 2026, visé pour la 1.308)

**Consigne** : `/mnt/project-files/navigation-animation/CONSIGNE-2026-12-27-onglet-animation.md` (décisions de Grégoire du 27 déc., 18 h 34 à 19 h 11 ; feu vert de codage à 19 h 33, heure de Toronto).
**Branche** : `lot/navigation-onglet-animation-1.308`, partie du sommet de `assemblage/1.308.0-2026-12-27` (`ccc5e7c`).
**Fiche** : #1416. **Ni fusion ni mise en ligne** dans ce lot.

## 1. Ce qui a changé

1. **La barre** : Accueil, Cadre, Conception, **Animation**, Évaluation, Suivi, Labo. Sous 780 px, « Animation » est dans la liste des sections, à la même place.
2. **Quatre sous-onglets** : Tableau blanc (ouvert d'office), Questions flash, Tirage au sort, Équipes. La rangée de quatre boutons de Labo › Animation n'existe plus ; `changerOutilAnimation`, `outilAnimationAffiche` et `data-outil-animation` sont retirés, sans alias.
3. **Le thème** : le bouton clair/sombre a quitté la barre du haut. C'est une ligne du menu, juste avant « Réglages », avec l'icône du thème et le mot « Mode sombre » ou « Mode clair ». Elle se voit aussi dans la vue simple et dans la vue des services (une exception dans chacune des deux feuilles de style, qui cachent les autres lignes).
4. **« Suivi longitudinal » s'appelle « Cheminement »**. Il reste dans Labo, en dernier ; son identifiant (`labo-longitudinal`) et son adresse au compteur n'ont pas changé.
5. **Labo** : Exploration, Études, Bilan, Cheminement.

### Zones protégées

`js/config.js` et `js/navigation.js` sont modifiés, avec l'accord de Grégoire cité en commentaire. Les deux empreintes de `tests/unit/vue-simple.test.js` sont recalculées. ⚠ À recalculer encore si un autre lot de la 1.308 touche l'un de ces deux fichiers.

## 2. Ce qui a été mesuré (Chromium et WebKit sous Linux ; Safari du Mac et l'iPad ne sont PAS vus)

| Largeur | Barre (gauche à droite) | Bord droit du logo | Bord gauche du Codex |
|---|---|---|---|
| 1180 px | 269 à 901 | 191 | 1018 |
| 1024 px | 203 à 836 | 187 | 866 |
| 820 px | 133 à 651 | 106 | 667 |
| 790 px | 112 à 631 | 105 | 638 |
| 780 px | 107 à 626 | 105 | 628 |

- La barre tient sur une ligne et ne chevauche rien à 820, 1024 et 1180 px (banc, point 3).
- **À 780 px il reste 2 px de chaque côté.** Proposition, non codée : relever le seuil de la liste mobile de 780 à 800 px environ. À 790 px il reste 7 px de chaque côté ; à 820 px rien ne changerait. C'est une décision de mise en page que Grégoire peut juger sur l'iPad en portrait partagé.
- **Hauteur du document ouvert** : la zone rend les 88 px de la rangée supprimée. À 1180 × 820, elle commence à 208 px et mesure 700 px (612 avant) ; à 820 × 1180, 1060 px. Elle finit au même endroit qu'avant (88 px sous le bas de la fenêtre, la page défile, comme du temps de l'onglet Modélisation). Le plein écran n'est pas touché (sa règle est à part, et les bancs du plein écran sont verts).
- **Sous-onglets d'Animation à 820 px** : une ligne, bord droit à 649 px.
- **Ouvrir « Animation » sans document n'écrit rien** : le rangement local et la base sont lus avant et après le toucher, clé par clé (banc, point 1).
- **Le tableau blanc s'éteint par un seul chemin**, `_eteindreTableauBlancEnQuittant` dans `navigation.js` : vers un autre sous-onglet, une autre section, ou une section sans sous-onglet. ⚠ Ce dernier cas (vers l'Accueil ou la vue simple) ne nettoyait rien avant ce lot : c'est corrigé ici, parce que l'onglet est maintenant à un toucher de l'Accueil.
- **Le changement de groupe ferme toujours le document de l'autre groupe** (demande 322) : `tableau-blanc-rangement.spec.js`, 22 verts.
- **Labo avec `COMPARATEUR_VISIBLE` à faux** : vérifié à la lecture seulement (`_configurationVisible` retire « Exploration », le premier sous-onglet devient « Études »). La constante vaut vrai et n'est pas réglable de l'extérieur : pas de banc.
- **Labo s'ouvre de nouveau sur « Exploration »** (comme avant le 23 déc.), puisque « Animation » n'y est plus le premier sous-onglet.
- **Sur un service** : la barre de la vue étendue garde « Animation » ; la vue des services a sa propre barre, inchangée.

## 3. Les cartes de l'accueil (« Tes outils », 1.307)

- `animation` est ajouté aux onglets de la banque, après Conception ; quatre fiches neuves ; la fiche `labo-animation` part.
- **Une carte rangée sous l'ancien nom `labo-animation` devient « Tableau blanc »**, à la lecture, dans les cartes choisies comme dans les pages récentes, sans doublon.
- **Source ou stock ?** Le stock n'est PAS réécrit : ouvrir l'accueil laisse `outilsAccueil` et `laboCodex.outilsRecents` tels quels (banc, point 5). L'ancien nom n'est remplacé dans le codex que le jour où la personne modifie elle-même ses cartes. La table `ANCIENS` de `js/accueil-outils.js` doit donc rester tant que des codex de la 1.307 circulent.

## 4. Le compteur de pages (Plausible)

- Quatre adresses neuves, qui partent de zéro : `/etendue/animation/tableau-blanc`, `/etendue/animation/questions-flash`, `/etendue/animation/tirage-au-sort`, `/etendue/animation/equipes`.
- **`/etendue/labo/animation` s'arrête** (elle garde ses comptes passés).
- `/etendue/labo/suivi-longitudinal` est inchangée : la série continue sous le nom « Cheminement ».

## 5. Les mots à valider par Grégoire (codés tels que proposés)

| N° | Où | Mots codés |
|---|---|---|
| A1 | Bulle de Cheminement | « Inscris le dossier d'un·e étudiant·e au registre et retrouve ses résultats d'un cours à l'autre. » |
| A2 | Bulle de l'onglet Animation | « Tableau blanc, questions flash, tirage au sort et formation d'équipes pour l'animation en classe. » |
| A3 | Bulle de l'onglet Labo | « Analyser ta démarche : exploration des pratiques, études, bilan réflexif et cheminement des étudiant·es. » |
| A4 | Aide, vue d'ensemble du Labo | « Le Labo a quatre sous-onglets. » ; la ligne « Animation » est partie ; « Suivi longitudinal » y est devenu « Cheminement ». |
| A5 | Aide, carte des quatre outils | Titre : « Tableau blanc, questions flash, tirage au sort et équipes ». Navigation : « Animation ». Liste dans le même ordre, phrases inchangées. |
| A6 | Cartes de l'accueil | Tableau blanc : « Montrer et annoter un document » ; Questions flash : « Une question tirée de ta banque » ; Tirage au sort : « Un nom au hasard » ; Équipes : « Des équipes de 2, 3 ou 4 ». |
| A7 | Menu | « Mode sombre » / « Mode clair » |

## 6. Les suppositions (décidées seul, à corriger au besoin)

- **S1** La carte d'Aide des quatre outils (A5) reste dans Aide › Labo, en premier après la vue d'ensemble : un neuvième sous-onglet d'Aide déborderait à 820 px.
- **S2** Icônes des quatre cartes de l'accueil : stylo (Tableau blanc), point d'interrogation (Questions flash), flèche qui tourne (Tirage au sort), groupe (Équipes).
- **S3** Les bulles des sous-onglets reprennent celles des outils ; « Équipes » n'a pas de bulle, comme avant.
- **S4** Quitter le tableau blanc vers l'Accueil l'éteint aussi (voir § 2).
- **S5** « Suivi longitudinal » reste tel quel là où c'est un nom commun, et dans les Nouvelles passées (liste au § 7).

## 7. « Suivi longitudinal » gardé comme nom commun

`index.html` (légende d'une capture de l'Aide), `js/correction-da.js`, `js/trimestre-v2-etudiants.js`, `js/codex.js` (« 1 suivi longitudinal / n suivis longitudinaux » à la réunion de deux codex ; le titre de la rangée, lui, est devenu « Cheminement »), `js/productions.js`, une bulle de `js/accompagnement-contenu-hover.js`, `PRIVACY.md`, et les Nouvelles passées de `js/changelog-data.js`.

## 8. Les Nouvelles de la 1.308

`js/changelog-data.js` n'est pas touché par ce lot. Le fil d'assemblage pose lui-même le titre et les lignes validés par Grégoire (`/mnt/project-files/assemblage-1.308/NOUVELLES-1.308.md`). Le codage ne s'en écarte pas : onglet entre Conception et Évaluation, quatre outils dans l'ordre dit, thème dans le menu, « Cheminement » resté dans Labo.

## 9. Les bancs

- **Vitest complet** : 16 780 essais verts (1 207 fichiers). Onze fichiers de sentinelles adaptés à la nouvelle disposition, aucun désactivé ; quatre essais neufs sur la traduction de `labo-animation`.
- **Banc neuf** `tests/integration/onglet-animation-2026-12-27.spec.js` : 10 essais, verts sous Chromium et sous WebKit Linux. Il porte les six points de la consigne, plus « Cheminement » dans Labo.
- **Break-tests joués** : sans l'appel à `nettoyer()`, le point 2 rougit ; sans la table `ANCIENS`, le point 5 ; sans l'exception de `css/vue-simple.css`, puis sans celle de `css/orthopedagogie.css`, le point 4. (Une première forme du point 5 restait verte sans `ANCIENS` : elle a été réécrite.)
- **Bancs adaptés** : 22 fichiers, dont huit qui listent ou mesurent les lignes du menu (« Mode sombre » s'y ajoute). Aucun désactivé.
- **Bancs voisins rejoués sous WebKit Linux** (26 fichiers qui touchent la barre, le menu ou Labo) : 198 verts, 6 rouges au premier passage. Quatre venaient du lot et sont réglés (trois dans `vue-simple.spec.js`, un dans `portrait-trimestre`, voir § 10). **Deux étaient déjà rouges sur le sommet de départ** (`ccc5e7c`, rejoué à part) : `parcours-je-regarde-2026-11-16.spec.js:297` et `registre-longitudinal-915.spec.js:368` (R5). Ils ne sont pas touchés.
- **Sous Chromium** : le banc neuf et les bancs du tableau blanc sont verts. Trois essais de `en-tete-epure-2026-11-07.spec.js` y sont rouges, sur le sommet de départ aussi (banc réglé pour WebKit).
- **La suite Playwright complète n'a PAS été jouée** dans le nuage : c'est le verdict du Mac.
- **Captures** : 24 images dans `/mnt/project-files/navigation-animation/captures/` (1180 et 820 px, clair et sombre, menu ouvert compris). `CAPTURES_ANIMATION=<dossier>` les refait.

## 10. Trouvailles en chemin

- **Commenter et oublier** : dans Équipes, un cadre (`fieldset.equipes-groupe`) est emboîté dans la carte de l'outil. Le banc « pages sans emboîtement » ne l'avait jamais mesuré, parce qu'Équipes était caché à l'ouverture de la page. Aucun symptôme vécu : Équipes est laissé hors de la liste du banc, avec un commentaire. La consigne interdit de retoucher les outils.
- **Corrigé maintenant** (dans le parcours livré) : toucher « Animation » puis repartir aussitôt laissait une erreur dans la console, sous Chromium (`rendreImage` de `js/travaux-visionneuse.js` dessinait sur un canevas déjà rendu, quand l'image du document finissait de charger après le départ). Rien ne s'affichait de travers et rien ne s'écrivait. Une garde d'une ligne ; `navigation-animation-rythme-1237.spec.js` le couvre (il rougissait sans elle).
- **Corrigé maintenant** (banc) : la pratique hybride fictive de `tests/fixtures/portrait-fictif.js` ne nommait pas son échelle. « Exploration », redevenue la page d'ouverture de Labo, la signalait comme non constructible. La fiction nomme maintenant son échelle, comme l'application l'exige depuis #898.
- **Vue simple** : la ligne du thème y mesure 46 px de haut (le plancher des cibles de cette vue), 44 ailleurs.
- **Inscrire** : rien d'autre.

## 11. Ce qui attend

- Grégoire : les mots A1 à A7 et les suppositions S1 à S5.
- Le verdict Safari du Mac, puis son essai sur l'iPad.
- Le seuil de la liste mobile (§ 2), s'il veut le relever.
