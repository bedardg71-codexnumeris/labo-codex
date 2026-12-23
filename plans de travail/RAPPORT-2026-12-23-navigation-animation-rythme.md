# Rapport : lot de navigation de la 1.287 (#1237 et le déplacement de Rythme)

23 déc. 2026, codage Fable dans le nuage. Branche `lot/navigation-1.287-animation-rythme`, partie de `main` à `31e955eb9` (1.286.0 en ligne). PR en brouillon ; ni fusion, ni release, ni ligne au changelog. Le Mac n'a pas été sollicité.

Consigne : `/mnt/project-files/plan-1.287/CONSIGNE-2026-12-22-reperer-et-accompagner.md`, les trois ajouts du 23 déc. (la révision de 8 h 01 remplace la destination de #1237 ; la rangée de boutons, 8 h 34). Décisions de Grégoire du 23 déc. : 7 h 45, 7 h 48, 8 h 01, 8 h 34 (Toronto), accord compris pour `js/config.js` et `js/navigation.js`, pour ces déplacements seulement.

## Fait

**La navigation (zones protégées, pour ces déplacements seulement).**
- `js/config.js` : « Animation » quitte la liste `suivi` et prend, dans `labo`, la place de « Modélisation » ; « Rythme » quitte `labo` et ferme `evaluations`, après « Exporter ». Labo : Observation, Animation, Exploration, Études, Bilan, Suivi longitudinal (six). Évaluation : Préparer, Liste, Tableau de notation, Annoter, Exporter, Rythme (six). Suivi : six sur un cours, cinq sur un service.
- `js/navigation.js` : la table des infobulles, l'initialisateur (`labo-animation` appelle le tirage, les questions et, si c'est l'outil affiché, la modélisation) et le nettoyage à la sortie (`window.modelisation.nettoyer()` suit la page `labo-animation`).
- Identifiants : `suivi-animation` devient `labo-animation`, `labo-rythme` devient `evaluations-rythme`, `labo-modelisation` disparaît. Aucun alias gardé (zéro dette). Ce sont des identifiants d'écran : rien n'est rangé sous eux dans les données.

**La page Animation (`index.html`, `js/boite-outils.js`, `styles.css`).**
- La barre latérale est retirée. Une rangée de quatre boutons la remplace : Questions flash, Tirage au sort, Équipes, Modélisation, sur le modèle de la rangée des sections du profil (#1151 : `.rangee-selection`, `.rangee-selection-section`, plein quand `aria-current`). L'outil choisi prend toute la largeur.
- Modélisation est le quatrième panneau (`#model-conteneur-principal`). Elle ne construit rien tant qu'on ne la choisit pas ; choisir un autre outil la nettoie (annotation éteinte, document fermé, contexte de la visionneuse rendu), quitter la page aussi. Revenir à l'outil rouvre le document laissé ouvert, comme le faisait le retour sur l'ancien onglet.
- `js/modelisation.js` : `nettoyer()` ne fait rien si l'outil n'est pas à l'écran (un drapeau), parce que la page se quitte aussi depuis un autre outil.
- Styles retirés : `.layout-sidebar-2col` (l'Animation était sa dernière page) et sa requête de largeur, `.animation-layout` et ses deux règles, et deux règles de la Modélisation qui visaient des identifiants disparus depuis longtemps (`#boite-outils-modelisation`, `#section-boite-outils`). Ajouté : une règle, `.rangee-selection-animation .rangee-selection-sections` (pas de filet au-dessus d'une rangée d'une seule ligne).
- La zone du document de la Modélisation rend les 88 px de la rangée (`calc(100vh - 208px)` au lieu de `- 120px`), pour finir au même endroit qu'avant.

**Rythme (`index.html`, `js/rythme.js`).** Le bloc de la page est déplacé tel quel dans la section Évaluation : durées, « Estimation de la charge », « Planification », « Hygiène de travail » (rappels de pause compris), « Portrait temporel ». `rythme.js` observe le nouvel identifiant ; un écouteur de clic qui visait des attributs inexistants (`data-sous-section`, `data-section`) est retiré, il ne s'exécutait jamais.

**L'Aide (`index.html`).**
- La carte de l'Animation (`accordeon-aide-tirage-sort`) passe de l'Aide du Suivi à celle du Labo, entre « Observation » et « Exploration ». Elle gagne la phrase de la Modélisation, reprise mot pour mot de la vue d'ensemble du Labo.
- Vue d'ensemble du Labo : six sous-onglets ; « Animation » à la place de « Modélisation » ; « Rythme » retiré.
- Aide de l'Évaluation : une carte neuve après « Exporter les travaux », avec la phrase de Rythme reprise mot pour mot.

**Les infobulles (`js/accompagnement-contenu-hover.js`).** `nav-labo-animation` et `nav-eval-rythme` (onglets), `outil-modelisation` (le bouton de la rangée), `nav-labo` révisée. `nav-suivi` ne nommait pas l'Animation : inchangée.

**Le compteur de pages (`js/mesure-usage.js`).** Voir plus bas.

**BACKLOG.** #1237 annotée (codée, à cocher à la fusion). #1378 inscrite pour Rythme, qui n'avait pas de fiche. Rien n'est coché.

## Mesures

- **Six sous-onglets d'Évaluation à 820 px (iPad en portrait)** : une seule ligne, 566 px de boutons, le dernier finit à 698 px sur 820 ; ni la barre ni la page ne défilent de côté. Labo, six sous-onglets : une ligne, 605 px, fin à 717 px. Mesuré sous Chromium et WebKit Linux par le banc du lot. Non mesuré sur l'iPad.
- **Liens de l'accueil** : « En attente » ne mène pas à la page Rythme ; il lit `Rythme.estimationsDeLaCharge` et dit « d'après ton rythme de travail ». Rien à changer, sauf deux commentaires.
- **Parcours** : aucun `parcours-*.js` ne nomme les pages Animation, Modélisation ou Rythme (les mentions de « Modélisation » y sont l'étape du modèle de leçon). Rien à changer. À revérifier par le lot des parcours de la 1.291.
- **Sur un service** : Labo reste visible ; l'Animation y est donc toujours atteignable.

## Le compteur de pages (Plausible)

- `/etendue/suivi/animation` devient `/etendue/labo/animation` ; `/etendue/labo/rythme` devient `/etendue/evaluation/rythme` ; `/etendue/labo/modelisation` disparaît (Modélisation est un outil, plus une page).
- Effet au tableau de bord : les trois anciennes adresses cessent de compter à la mise en ligne, les deux nouvelles partent de zéro. Les comptes d'avant restent sous les anciennes adresses ; ils ne s'additionnent pas seuls. L'usage de la Modélisation n'est plus mesuré à part : il est compris dans celui de la page Animation.
- Rien à déclarer dans Plausible : ce sont des pages, pas des objectifs. Les 24 gestes ne changent pas.

## Suppositions (à confirmer)

- **S1.** À l'arrivée sur la page, l'outil ouvert est « Questions flash », comme avant. Le choix de l'outil tient le temps de la séance (tant que la page n'est pas rechargée), pas d'une ouverture à l'autre.
- **S2.** Modélisation n'a pas de carte à bandeau comme les trois autres outils : sa barre d'outils vient directement sous la rangée, pour laisser la hauteur au document projeté.
- **S3.** Le bouton « Modélisation » de la rangée porte la bulle de l'ancien onglet, mot pour mot. Les trois autres boutons n'ont pas de bulle : celle de « Questions flash » et de « Tirage au sort » est sur le titre de leur carte, comme avant.
- **S4.** Les anciens identifiants ne sont gardés nulle part. Un lien direct vers `labo-rythme` ou `suivi-animation` n'existait dans aucun écran (mesuré).
- **S5.** La carte d'Aide de l'Animation garde son identifiant (`tirage-sort`), pour ne pas casser la recherche de l'Aide ni les sentinelles qui la lisent.

## Textes : VALIDÉS par Grégoire le 23 déc. 2026 (14 h 15 à 14 h 16, Toronto, dans le chat du projet)

- **N1, changé à la validation.** Infobulle de l'onglet Labo : « Analyser ta démarche et animer ta classe : observation, animation, exploration des pratiques, études, bilan réflexif et suivi longitudinal. » La proposition du lot (« Analyser ta démarche : observation, animation en classe… ») est remplacée par cette version, recommandée par le coordinateur et acceptée par Grégoire (« ok », 14 h 15).
- **N2, validé tel quel.** Infobulle de Labo › Animation : « Questions flash, tirage au sort, formation d'équipes et modélisation pour l'animation en classe. »
- **N3, validé tel quel.** Titre de la carte d'Aide : « Questions flash, tirage au sort, équipes et modélisation ».
- **N4, validé tel quel.** Aide, vue d'ensemble du Labo : « Le Labo a six sous-onglets. » et « « Animation » : quatre outils pour la classe, un à la fois (voir « Questions flash, tirage au sort, équipes et modélisation »). » Le nombre sera à revoir dans la 1.288, quand « Observation » passera dans Suivi.
- **N5, validé tel quel.** Aide de l'Évaluation, carte neuve : « Le rythme de travail », avec « Navigation : Évaluation → Rythme ».

Repris mot pour mot, seulement déplacés : la bulle de Rythme, la bulle de la Modélisation, la phrase de la Modélisation et celle de Rythme dans l'Aide.

Les suppositions S1 à S5 n'ont pas été présentées à Grégoire.

## Essais

- **Vitest complet : 15 266 verts** (1 120 fichiers), avant le commit. Vingt essais ont rougi à cause des déplacements et sont ajustés, chacun avec sa note datée : douze sentinelles (les listes d'onglets, l'ordre des cartes de l'Aide, la table du compteur, les deux empreintes des fichiers protégés dans `vue-simple.test.js`, les bulles validées du lot 5 de l'Aide). Deux bulles et un titre validés le 28 oct. sont remplacés par des textes validés le 23 déc. : les sentinelles les tiennent mot pour mot.
- **Banc neuf** : `tests/integration/navigation-animation-rythme-1237.spec.js`, cinq essais (la navigation ; la rangée et la pleine largeur ; la Modélisation allumée, nettoyée au changement d'outil et à la sortie ; les deux largeurs). **Vert sous Chromium et sous WebKit Linux.**
- **Bancs voisins sous WebKit Linux** (`PW_EXCLURE_WEBKIT_LINUX=1`) : `animation-equipes-1039`, `pages-sans-emboitement`, `pages-sans-doublons`, `aide-forme-1152`, `aide-lot-2c`, `2c-bis`, `2d`, `aide-lot-4`, `en-tete-epure`, `registre-longitudinal-915`, `ortho-lot-3-navigation-et-menu`, `barre-outils-compacte`, `tableau-de-notation-1`. Verts après ajustement de cinq d'entre eux, sauf :
  - `aide-lot-2c-bis-1152`, « la recherche trouve le profil, le report… » : **rouge sur `main` aussi** (rejoué sur `31e955eb9`), sans lien avec ce lot. Le mot « report » a quitté l'Aide le 23 nov. (#1304).
  - `registre-longitudinal-915`, R5 : rouge puis vert au deuxième passage, déjà aux intermittentes (#1361).
- **Captures** : `/mnt/project-files/navigation-1.287/`, vingt images (les quatre outils et Rythme, à 1180 et 820 px, clair et sombre), prises sous Chromium.

## Non vérifié

- **Safari sur le Mac et sur l'iPad.** Rien n'a été vu dans Safari : le verdict WebKit se joue sur le Mac, à l'assemblage.
- **Un document ouvert dans la Modélisation sous WebKit Linux.** Ce navigateur refuse de ranger un Blob dans IndexedDB depuis `file://` (« Error preparing Blob/File data to be stored in object store ») : « + Ouvrir » y échoue, sur `main` comme ici. Le banc sonde le navigateur : sous Chromium il ouvre un document par le geste et juge le nettoyage avec un document ouvert ; sous WebKit Linux il juge le nettoyage sans document. Sur le Mac, l'essai jouera la branche complète.
- **La hauteur de la zone du document** sous la rangée, à l'iPad, document ouvert : réglée par calcul, vue sur capture vide seulement.
- **La projection réelle en classe** (Modélisation sous la rangée de boutons, en-tête resserré).

## Trouvailles, hors du lot

- `.sidebar-navigation`, `.sidebar-liste` et les `.sidebar-item*` n'ont plus d'écran statique qui les emploie ; `js/pratiques.js` rend encore des `.sidebar-item` et `design-system.html` montre le composant. Laissés en place : ce n'est pas le code du lot. Issue : commentaire, rien à inscrire.
- `aide-lot-2c-bis-1152`, rouge sur `main` sous WebKit Linux (plus haut). Issue : à voir à l'assemblage, s'il n'est pas déjà dans la base des rouges connus.
- `fichiersModelisation` est rendue « nue » par `cle()` (avertissement à la console) : déjà connu et écrit sous #1014.

## Pour l'assemblage

- Deux fichiers protégés changent : `vue-simple.test.js` porte leurs nouvelles empreintes. Un autre lot qui toucherait `js/config.js` ou `js/navigation.js` (le déplacement d'« Observation » prévu à la 1.288) devra les recalculer.
- `BACKLOG.md` : conflit possible sur les premières lignes (« Dernier ID utilisé ») avec les autres lots de la 1.287 ; #1378 à renuméroter s'il est pris.
- Nouvelles : une ligne à proposer à Grégoire (les trois déplacements). Rien n'est écrit dans `js/changelog-data.js`.
- La consigne de la 1.291 (parcours) et celle de la 1.288 (« Observation » vers Suivi) partent de cet état.
