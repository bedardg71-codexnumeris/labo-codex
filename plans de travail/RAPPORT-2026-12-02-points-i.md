# Rapport — lot « points i » (2 décembre 2026)

**Branche** `lot/points-i-2026-12-02`, partie de `main` 1.264.0. **Rien dans `main`** : ni bump, ni changelog.
Textes proposés : `plans de travail/TEXTES-2026-12-02-infobulles.md`. Audit annoté :
`plans de travail/AUDIT-2026-11-30-fenetres-aide.md`.

**Fait** : 41 fiches retirées de l'écran (42 visées), 20 devenues infobulles, une intégrée au parcours 7, la fiche de
l'Exploration réduite à deux infobulles. Il reste deux fiches au catalogue : `accueil-donnees-demo` (ouverte par un lien
de l'Aide, pas par un « i ») et `conception-materiel` (suspendue, voir « Arrêt »).

---

## En tête : ce qui a changé au mécanisme d'infobulle, pour TOUTES les infobulles

**Mesuré avant le lot** (Chromium, 820 × 1180, écran tactile, démo) : un toucher bref n'ouvrait AUCUNE infobulle. Seul
l'appui long (400 ms) le faisait. Sur l'étiquette d'un champ, la bulle se refermait au relâchement du doigt.

**Corrigé dans `js/accompagnement.js`**, sans composant neuf :

- Un **repère de texte** (étiquette, titre, mot, phrase, en-tête de colonne) ouvre son infobulle d'un **toucher bref**.
  Elle tient jusqu'au toucher suivant : sur le même repère (elle se ferme), ailleurs (elle se ferme), sur un autre
  repère (l'autre s'ouvre).
- Un **bouton, un lien, un menu, un champ, un repli ou un en-tête d'accordéon** garde son geste au toucher bref. Son
  infobulle reste à l'**appui long**, et tient maintenant elle aussi jusqu'au toucher suivant (avant : elle se fermait
  au relâchement sur une étiquette).
- La bulle n'intercepte aucun toucher (`pointer-events: none`), ne pose aucun voile, ne bloque rien.
- Sa profondeur passe de 10 000 à 100 001 (`css/accompagnement.css`) : elle se montrait SOUS la fenêtre d'aperçu avant
  écriture (99 999).
- Elle respecte comme avant la préférence d'aide dans les pages, et se tait pendant un parcours.

**Mesuré après** (même banc) : 16 repères touchés, 16 bulles ouvertes, toutes refermées au toucher ailleurs ; largeur
320 px, toujours dans l'écran de 820 px (de 87 à 760 px selon le repère). Banc neuf :
`tests/integration/infobulle-au-toucher-2026-12-02.spec.js`, cinq essais, break-test fait (4 rouges sur 5 sans la
correction ; le cinquième tient un bouton, qui ne devait pas changer).

**Ce que je n'ai pas pu mesurer** : un vrai iPad. Sous Chromium tactile, toucher l'étiquette d'un champ de texte donne
le focus au champ et la bulle tient. Sur l'iPad, le clavier qui monte fait défiler la page ; j'ai prévu une demi-seconde
de grâce pour que ce défilement ne referme pas la bulle, mais c'est une **inférence**, pas une mesure. C'est le premier
geste à éprouver (voir « Gestes pour Grégoire », n° 7).

**Aucun repère visuel n'est ajouté** : rien ne dit à l'écran qu'un mot porte une infobulle. C'était déjà vrai des
quelque 400 infobulles en place ; je l'ai **supposé** acceptable, et c'est ta décision de forme si tu veux un signe.

---

## Arrêt : une fiche suspendue, `conception-materiel`

Le mandat dit : arrêt si un retrait enlève une information portée nulle part ailleurs. La contre-vérification des
retraits l'a trouvé pour **une** fiche : « Ton travail est gardé à chaque geste […] tu retrouves ta grille après
rechargement » n'est dit ni à l'écran de Mon matériel, ni dans l'Aide (la mesure du 1er déc. la croyait « proche de
l'Aide »). La fiche est **rétablie avec ses deux « i »**. Les 41 autres retraits ne sont pas touchés par cet arrêt.
⮕ À toi : la laisser, la retirer quand même, ou dire cette phrase ailleurs.

## Un texte demandé et non appliqué : la bulle « Range ton fichier » du parcours 6

Le mandat demandait de la mettre à jour ; son correctif interdit de toucher aux parcours hors de la bulle « Après
l'intervention » du parcours 7. J'ai suivi le correctif. **Conséquence** : sur cette branche, la bulle dit encore « Le
« i » de l'aperçu te dit ce que contient le fichier », et ce « i » n'existe plus. L'infobulle du titre ne le remplace
pas pendant le parcours (les infobulles se taisent). Proposition : retirer la phrase (TEXTES n° 26). Le parcours 6
lui-même n'est pas cassé : son code cherchait la fenêtre du « i » pour la refermer, il ne la trouve plus et continue
(spec `parcours-6-donnees-a-l-abri` : voir « Vérifications »).

---

## Deux retraits ôtent des textes que tu avais validés : c'est voulu

- **Le lien « Les trois façons d'évaluer un critère »** (fiche `grille-type-critere-detail`, et ses deux « i » de
  l'éditeur de grille) : retiré avec sa fiche.
- **La fiche de Mon matériel** : visée par le mandat, mais **suspendue** (ci-dessus). Son lien « Pour aller plus loin »
  vers la fiche des échelles, lui, est parti avec la fiche des échelles.

S'y ajoutent, par le passage en infobulle : le premier bloc de « Informations confidentielles » accepté le 30 nov.
(l'infobulle en garde le sens, pas le mot pour mot), les trois textes de « Les échelles de performance » acceptés le
29 nov. (l'infobulle garde l'alerte et le conseil), et l'aide du Comparateur relue le 15 oct. (deux parties gardées).

---

## Fiche par fiche

Pour une fiche retirée, la dernière colonne dit ce qui porte déjà son propos (repris de la mesure du 1er déc., § 3).

| N° | Fiche | Sort | Remplacement |
|---|---|---|---|
| 1 | `cadre-cours-balises` | Infobulle | TEXTES n° 1. |
| 2 | `construction-objectifs-reflexion` | Retirée | Aucun doublon à nommer : orpheline (retirer aussi la clé de popup:1275) |
| 3 | `evaluations-proceder` | Retirée | Doublons : `parcours-evaluer.js:1104`, `parcours-recevoir.js:653`, `terme:242` |
| 4 | `conception-productions` | Retirée | Doublons : `idx:4600-4604`, `productions.js:3025-3035` |
| 5 | `conception-materiel` | **SUSPENDUE** (condition d'arrêt) | Reste à l'écran avec ses deux « i ». Voir « Arrêt ». |
| 6 | `construction-grilles` | Retirée | Doublons : `idx:4964-4969`, `hover:284` |
| 7 | `construction-echelles` | Infobulle | TEXTES n° 2. |
| 8 | `construction-cartouches` | Infobulle | TEXTES n° 3 et 4. |
| 9 | `construction-pratiques` | Retirée | Doublons : `idx:5487-5492`, `hover:315` |
| 10 | `tableau-bord-rai` | Retirée | Orpheline (retirer la clé des « Voir aussi », popup:359, 819, 908) |
| 11 | `suivi-saisie` | Retirée | Doublon : `parcours-classe.js:414-419` |
| 12 | `calendrier-trimestre` | Retirée | Doublons : `idx:6203`, `parcours-classe.js:441` |
| 13 | `suivi-liste` | Infobulle | TEXTES n° 5. |
| 14 | `calendrier-vue` | Retirée | Doublon : `calendrier-vue.js:516-525` |
| 15 | `bibliotheque-fonctionnement` | Retirée | Doublon : `idx:10121-10141` |
| 16 | `bibliotheque-tampons-fonctionnement` | Retirée | Doublon : `idx:10147` |
| 17 | `evaluations-importer` | Retirée | Doublons : `parcours-recevoir.js:466-494`, `travaux-ui.js:4588` |
| 18 | `evaluations-annoter` | Retirée | Doublons : `parcours-recevoir.js:527`, `:611` |
| 19 | `archiver-travaux` | Retirée | Doublons : `travaux-ui.js:1429-1481` |
| 20 | `evaluations-liste` | Retirée | Doublons : `hover:332`, `parcours-recevoir.js:527` |
| 21 | `profil-etudiant-indicateurs` | Retirée | Doublons : `profil-etudiant-sections-affichage.js:2313-2366` |
| 22 | `profil-etudiant-accompagnement` | Retirée | Doublons : `parcours-lire-ta-classe.js:238`, `:269` |
| 23 | `interventions-planification` | Intégrée | Bulle « Après l'intervention » du parcours 7, les deux temps (TEXTES n° 23). |
| 24 | `suivi-apprentissage-fondamentaux` | Retirée | Orpheline (retirer la clé de popup:752, 1225) |
| 25 | `tableau-bord-apercu` | Retirée | Doublons : `idx:7385`, `parcours-lire-ta-classe.js:213` |
| 26 | `contexte-cours` | Retirée | Aucune |
| 27 | `contexte-horaire` | Retirée | Doublon : `parcours-classe.js:535-547` |
| 28 | `contexte-groupe-etudiants` | Retirée | Orpheline (retirer la clé de popup:359) |
| 29 | `depistage-interpretation` | Retirée | Orpheline (retirer la clé de popup:285, 1225) |
| 30 | `planification-alignement` | Retirée | Orpheline (retirer la clé de popup:976, 1009) |
| 31 | `labo-etudes` | Retirée | Doublon : `hover:777-778` |
| 32 | `apc-activite` | Infobulle | TEXTES n° 6. |
| 33 | `apc-grille-individuel` | Infobulle | TEXTES n° 7. |
| 34 | `objectif-verbes-actifs` | Infobulle | TEXTES n° 8. |
| 35 | `detail-tache-qualite` | Infobulle | TEXTES n° 9. |
| 36 | `echeance-indices` | Retirée | Doublon : `hover:248-249` |
| 37 | `echeances-multigroupes` | Retirée | Doublon : `idx:4920` |
| 38 | `retroaction-grille-descriptive` | Infobulle | TEXTES n° 3 et 4. |
| 39 | `categories-selection-obligatoires` | Retirée | Doublons : `idx:5808-5846` |
| 40 | `echelle-plage-notes` | Infobulle | TEXTES n° 10. |
| 41 | `echelle-valeur-ponctuelle` | Infobulle | TEXTES n° 11. |
| 42 | `grille-type-critere-detail` | Retirée | Doublon : `hover:260-261` |
| 43 | `grille-bareme` | Retirée | Doublon : `idx:10488-10504` |
| 44 | `grille-niveau-solo` | Infobulle | TEXTES n° 12. |
| 45 | `accueil-donnees-demo` | Reste (déjà partie comme « i ») | Ouverte par son lien de l'Aide. |
| 46 | `reserve-versement` | Retirée | Doublons : `hover:837-838`, `idx:12496` |
| 47 | `reserve-fsapi` | Retirée | Doublon : `reserve.js:1877-1889` |
| 48 | `reserve-ouvrir-versement` | Retirée | Doublons : `idx:12528`, `hover:843` |
| 49 | `reserve-types-ressources` | Infobulle | TEXTES n° 13. |
| 50 | `reserve-copie-double` | Infobulle | TEXTES n° 14. |
| 51 | `reserve-ref-manquante` | Retirée | Orpheline (retirer la clé de popup:1399) |
| 52 | `reserve-contenu-versement` | Retirée | Doublon : `reserve-ouvrir.js:820-876` |
| 53 | `reglages-reserve` | Infobulle | TEXTES n° 15. |
| 54 | `fichiers-multiples-examiner` | Retirée | Doublon : `idx:12727` |
| 55 | `fichiers-multiples-familles` | Infobulle | TEXTES n° 16. |
| 56 | `modal-nouveautes` | Retirée | Aucune |
| 57 | `modal-wizard-pratique` | Retirée | Doublon : `parcours-evaluer.js:775`, `:795` |
| 58 | `modal-apercu-pdf` | Retirée | Aucune |
| 59 | `modal-confidentiel` | Infobulle | TEXTES n° 17. |
| 60 | `modal-import` | Infobulle | TEXTES n° 18. |
| 61 | `modal-codex-data` | Retirée | Doublons : `idx:12629-12666` |
| 62 | `modal-export-preview` | Infobulle | TEXTES n° 19. |
| 63 | `comparateur-pratiques` | Deux infobulles (décision 5) | TEXTES n° 21 et 22 ; le reste tombe. |
| 64 | `import-autre-trimestre` | Infobulle | TEXTES n° 20. |
| 65 | `modal-suppression-ressource` | Retirée | Doublons : `idx:9807-9829` |

**Comptes** : 41 retirées, 20 infobulles (18 textes, deux paires fondues), 1 intégrée, 1 réduite à deux infobulles,
1 suspendue, 1 qui reste. Total 65.

Les quatre décisions du 2 déc. sont appliquées : le « Conseil » de `note-pratiques` (SPE, DEN, STD mot pour mot) ;
bibliothèque, tampons et barème hors de l'écran ; fondations ; `reserve-contenu-versement`.

### Décision 2 : ce que ces fiches disaient de vrai et que l'Aide ne dit pas (non ajouté à l'Aide)

- **Tampons** : le menu ⋮ d'une catégorie (« Tout garder dans ma bibliothèque », « Exporter ») ; « ta palette n'est pas
  touchée ». Et l'Aide laisse croire que « Retirer » et « Supprimer définitivement » valent aussi pour les tampons.
- **Barème** : le conseil « les mêmes points à deux copies semblables », avec son exemple.
- **Bibliothèque** : rien de perdu.

### Restes connus de la mesure, donc décidés avec elle

L'alerte des dates de `calendrier-trimestre` (non vérifiée ailleurs), la liste « Ce qui est archivé » de
`reserve-versement`, l'empreinte SHA-256, la pastille rouge des Nouveautés, « quitter l'assistant n'enregistre rien »,
la forme « 7 chiffres » du DA.

---

## Les infobulles : ce qui diffère du plan

- **Neuf ajouts, pas six.** Un élément ne porte qu'une infobulle. Neuf des vingt fiches visaient un contrôle qui en
  avait déjà une : leur propre s'ajoute à la suite du texte en place, que je n'ai pas retouché. Ces textes en place
  portent encore deux tirets cadratins et un « Clique » : hors du lot, non touchés.
- **« Deux paires fondues ».** Cartouches : une seule infobulle, sur le titre de la matrice. Échelle : j'ai gardé deux
  infobulles qui se répondent (Min et Max d'un côté, Valeur ponctuelle de l'autre), parce qu'un texte commun lu depuis
  « Min (%) » commençait par la valeur ponctuelle. **Supposition** : « fondues » veut dire écrites comme une paire.
- **Quatre fiches donnent plusieurs petites infobulles** : la carte Archives (cinq), les doublons (six), le Cadre (deux
  étiquettes, même texte), l'échelle (trois étiquettes).
- **Trois infobulles ne s'ouvrent qu'à l'appui long**, parce que leur contrôle est un geste : le repli « Importer depuis
  un autre trimestre » (n° 20), le bouton « Retirer » d'une archive (n° 15) et « Dériver une maquette » (n° 22). Les deux
  dernières ont aussi un repère de texte. Le repli n'en a pas : c'est la seule des vingt qu'un toucher bref n'ouvre pas.
- **Les blocs « Objectif » et « Détail de la tâche »** : leur infobulle vivait sur une rangée de contrôles. Elle est
  aussi posée sur la phrase grise d'en dessous, qu'un doigt ouvre.
- **`js/pratiques-gestion.js` (interdit)** passe encore `aide: 'bibliotheque-fonctionnement'` et
  `aide: 'import-autre-trimestre'` : plus rien ne les lit. Deux lignes mortes à retirer par la session qui tient ce
  fichier.
- **Non mesuré au toucher**, faute de données en démo : les en-têtes de la carte Archives (aucune archive), la fenêtre
  « Ouvrir une archive », la fenêtre des doublons, l'étiquette « maquette ». Ce sont des repères de texte (TH, H3, SPAN,
  LABEL) : la règle les couvre, le banc Playwright la tient sur un titre et une étiquette.

## L'intégration au parcours 7

Une ligne ajoutée à « Après l'intervention », dans « Je regarde » et « Nous faisons » (TEXTES n° 23). **Mesuré** : la
bulle fait 380 × 674 px ; sur un iPad couché (1180 × 820) elle va de 97 à 771 px, donc elle tient ; debout aussi (457 à
1131 sur 1180). La sentinelle `sentinelle-parcours-lire-ta-classe-2026-11-22` exige la ligne dans les deux temps
(break-test : ligne retirée du code, bulle rouge). Le bouton « Guide RàI » reste à l'écran des Interventions.

---

## Ce que j'ai supposé

1. Le correctif du mandat l'emporte sur sa liste : je n'ai pas touché au parcours 6.
2. Aucun repère visuel pour une infobulle.
3. « Paires fondues » : voir plus haut.
4. Le conseil « une échelle à quatre niveaux » reste, bien que l'échelle de départ en compte cinq avec « 0 – Aucun ».
5. Une pratique copiée « garde le lien » vers son échelle (l'audit C24 dit : l'identifiant, pas le nom).
6. « Mode » d'une archive : « dans ton dossier d'archives, ou en fichier ZIP téléchargé », sans nommer de navigateur
   (C71).
7. Le guide SOLO s'ouvre encore par la fiche « SOLO » du « Glossaire du parcours » (lu dans le code, non rejoué).
8. Deux titres de page sans contrôle (Échelles, Interventions) sont masqués en entier, comme les six du début du lot.
9. Une infobulle de plus que prévu : « Vérification », pour garder « une archive vérifiée offre « Faire revenir » », que
   ni l'écran ni l'Aide ne disaient avant le geste.

## Inscriptions (issue 2 : inscrire et continuer)

Aucune n'entre au BACKLOG d'office : la règle du 24 août demande un symptôme vécu. Elles sont ici pour que tu tries.

| Trouvaille | Où |
|---|---|
| Trois infobulles posées sur un titre masqué, donc inatteignables | `eval-liste`, `cn-echelle-titre`, `interv-titre` (`index.html`) |
| L'infobulle de la case « Recopier en double » dit « le suffixe « — copie » » sans la réserve de C100 | `js/accompagnement-contenu-hover.js`, `reserve-ouvrir-toggle-copie` |
| La règle CSS `.btn-aide-contextuelle.u-hide` (#1086) n'a peut-être plus d'objet | `css/` (non vérifié) |
| L'Aide dit des Études « que leur icône « i » explique » : ce sont des notes « Conseil », toujours là | `index.html`, Aide › Labo |
| Deux lignes `aide:` mortes | `js/pratiques-gestion.js` (interdit à ce lot) |
| La bulle « Range ton fichier » nomme un « i » parti | `js/parcours-donnees.js` (interdit à ce lot) |
| Des fichiers renvoient au cadrage retiré au premier commit | `00-CADRAGES-OUVERTS.md`, `RAPPORT-2026-12-02-assemblage-1.263.0.md`, `_ancienne-CONSIGNE-DEMARRAGE-COWORK-2026-09-12.md`, `_ancienne-CONSIGNE-DU-JOUR-2026-09-12-appartenance-par-le-service.md`, `_ancienne-CONSIGNE-DU-JOUR-2026-09-12-etiquettes.md`, `_ancienne-CONSIGNE-DU-JOUR-2026-09-12-rencontres-lots-1-2.md`, `observation/1-intentions-scellees.md` (tous dans `plans de travail/`) |

Commenté dans le code et oublié (issue 3) : le repli des icônes « Conseil » vers le catalogue (`gererClicPrimo`) est
retiré, plus aucune icône n'y menait. **Clé ou préférence orpheline : aucune** (une fiche ne garde aucun état ;
`docs/DATA-OWNERSHIP.md` n'est pas modifié).

## Source, stock

Ce lot ne touche que du code et des textes : aucune donnée chez l'utilisateur n'est lue autrement ni réécrite. Rien à
réparer dans le stock.

## L'audit du 30 nov.

Copie annotée sur la branche. **Constats C01 à C103 : 99 périmés** (74 par retrait de la fiche, 25 par passage en
infobulle sans le texte faux), **4 non touchés** (C01 à C03, C16). Hors tableau : § 1.2 périmé ; § 2 et § 4 périmés pour
les fiches parties ; les deux défauts en ligne, § 5, § 6 et quatorze des quinze trouvailles du § 7 non touchés.

## Vérifications

- **Vitest** (depuis `tests/`) : vert, 13 532 essais, à chaque commit et au pre-push. 19 fichiers de bancs adaptés :
  les essais qui ne tenaient qu'à une fiche retirée sont partis, les autres sont réancrés sur l'infobulle ou le repère
  qui la remplace, break-test fait pour chacun (source altérée, rouge vu, restaurée).
- **Playwright, Chromium seulement** : le banc neuf du toucher (5 essais), et les 16 specs qui touchent aux icônes
  d'aide : 25 rouges après les retraits, tous dus à une fiche, une icône ou un titre retiré ; 14 fichiers adaptés,
  tous verts ensuite ; une spec supprimée (`aide-cp-suit-la-case-1086`, qui ne tenait qu'à une fiche partie).
- **Le parcours 6 se joue encore de bout en bout** sans le « i » de l'aperçu (14 essais sur 14), et la bulle « Range
  ton fichier » se pose au bon endroit. Son texte nomme toujours le « i » parti (voir plus haut).
- **NON FAIT** : la suite Playwright complète, et WebKit. Aucun verdict au navigateur n'existe pour l'ensemble du lot ;
  Safari et l'iPad réels ne sont pas éprouvés. Le pre-push ne lance que Vitest.

Deux fragilités nées du lot, à connaître :

- La spec du glossaire (`aide-glossaire-en-savoir-plus-1152`) ouvre maintenant `conception-materiel`, la fiche
  suspendue. Si elle part, il ne reste qu'une fiche pour porter un terme souligné.
- `placerLEtageDeLAide` (l'aide qui passe au-dessus d'une fenêtre haute) n'a plus de « i » réel dans une telle fenêtre :
  il fonctionne, mais seul un « i » d'essai l'exerce. À retirer si `conception-materiel` part aussi.

---

## Gestes pour Grégoire

**Un seul chemin, sur l'iPad, en démo.** Rejoué sous Chromium tactile (820 × 1180) le 3 déc. : chaque ligne ci-dessous a
donné le résultat écrit. Entrée : accueil, « Explorer », puis « Explorer seul·e ». **Limite du rejeu** : j'ai changé
d'écran par le code, pas en touchant les onglets ; les touchers sur les repères, eux, sont de vrais touchers. La ligne
11 est rejouée par la spec « Je regarde » du parcours 7, lancée par son panneau.

Cinq écrans où un « i » a disparu (attendu : aucun « i » de fiche au titre) :

1. **Suivi › Interventions** : plus d'icône au titre ; le bouton « Guide RàI » est toujours là.
2. **Conception › Échelles** : plus d'icône au titre.
3. **Cadre › Trimestre**, carte du cours : plus d'icône à côté de « Pondération ».
4. **Réglages › Données** : plus d'icône sur la carte « Archives (dépôt local) ».
5. **Labo › Exploration** : plus d'icône au titre.

Cinq infobulles à toucher (attendu : la bulle s'ouvre au toucher bref, reste, se ferme quand tu touches ailleurs) :

6. **Suivi › Étudiant·es** : touche le titre « Liste des étudiant·es ».
7. **Conception › Échelles**, une échelle choisie au menu : touche le mot « Code » d'un niveau, puis « Min (%) ». ⚠ C'est
   ici que le clavier de l'iPad peut monter : dis-moi si la bulle se referme toute seule.
8. **Conception › Grilles**, une grille choisie : touche « Complexité SOLO du critère ».
9. **Conception › Productions**, une production choisie : touche la phrase grise sous « Objectif d'apprentissage ».
10. **Labo › Exploration** : touche les mots « Source des données : » (pas le menu).

La bulle du parcours :

11. **☰ › Assistance › « Lire ta classe et intervenir » › « Je regarde »**, jusqu'à la bulle 7 sur 8, « Après
    l'intervention » : l'avant-dernière ligne commence par « Selon le bilan ». iPad couché : la bulle tient à l'écran.

Et une douzième, hors chemin, parce que seul un doigt la juge : tous les textes de
`plans de travail/TEXTES-2026-12-02-infobulles.md` sont à relire.

---

## Retouches du 3 déc. (après l'essai de Grégoire sur l'iPad, aperçu de la demande n° 83)

Même branche, rien dans main, ni bump ni changelog. Deux commits : le comportement et les icônes (`4c9ce5154`), puis les mots, le pointillé et ses captures.

### Ce qui est mesuré, ce qui est inféré

Le conteneur n'a que Chromium : **rien de WebKit ni de l'iPad n'est mesuré ici.** Chaque cause ci-dessous dit son statut.

| Défaut vu par Grégoire | Cause | Statut | Correctif |
|---|---|---|---|
| 3 · le mot touché dans un rectangle bleu | La classe `tooltip-cible-active` (contour de 4 px, teinte, pulsation) posée sur le repère quand sa bulle s'ouvre | Mesuré sous Chromium tactile | Un repère ouvert au doigt ne la reçoit plus |
| 2 · « Source des données : » ouvre aussi le menu voisin | L'étiquette enveloppe le menu ; le clic fabriqué par le navigateur après le toucher l'activait | Mesuré (le focus allait au menu ; il n'y va plus) | Le relâchement du doigt sur un repère est annulé : ni clic ni focus fabriqués |
| 1 · la page remonte, il faut toucher deux fois | Un défilement survenu après la demi-seconde de grâce refermait la bulle | **Inféré** : Chromium ne remonte pas la page (défilement 0 avant comme après). Ce qui fait défiler WebKit reste inconnu | Deux protections : le clic et le focus fabriqués sont annulés ; la bulle suit son repère quand la page défile, au lieu de se fermer |
| 6 · le X de la fenêtre ne ferme pas | La fenêtre « Conseil » n'avait pas de hauteur maximale : 1010 px de haut pour celle de la liste. Sur un écran de 820 px de haut, son en-tête sortait par le haut (X à y = −72), et la cible ne faisait que 16 × 24 px | Mesuré. L'orientation de l'iPad de Grégoire (couché) est inférée. **Antérieur au lot** : même mesure avec les fichiers de main | Hauteur bornée à l'écran, corps défilant, X de 44 px |

Le X de quatre autres fenêtres, touché au doigt à 1180 × 820 et à 820 × 1180 : « Conseil » du Suivi du groupe, « Conseil » des Productions, la fiche « Données démo », « Informations confidentielles ». Les huit ferment.

À la souris et au clavier, une étiquette garde son comportement (essai du banc : le clic donne le focus à son champ).

### Le chemin d'essai iPad, rejoué sous Chromium tactile (820 × 1180, démo)

1. Conception › Grilles, une grille ouverte : toucher une fois « Complexité SOLO du critère ». Bulle ouverte ; défilement 0 ; aucun focus ; pas de contour ; rien de sélectionné. Toucher ailleurs : fermée.
2. Conception › Productions, une production ouverte : toucher une fois la phrase grise sous « Objectif d'apprentissage ». Bulle ouverte ; la page ne bouge pas (927 avant, 927 après) ; aucun focus ; pas de contour.
3. Labo › Exploration : toucher une fois « Source des données : ». Bulle ouverte ; le menu ne s'ouvre pas et ne prend pas le focus.
4. Hors de la démo, une étiquette sur un champ modifiable (essai 2 de `tests/integration/infobulle-au-toucher-2026-12-02.spec.js`) : bulle ouverte ; le champ ne prend pas le focus (donc pas de clavier) ; aucun clic fabriqué ; pas de défilement ; pas de contour ; rien de sélectionné ; le champ reste modifiable ensuite.
5. Suivi › Étudiant·es : aucune icône « i » à l'écran ; la phrase grise porte le renvoi au Cadre.

**Ce qui reste non mesurable sans iPad** : la page qui remonte au premier toucher (point 1), le clavier virtuel, la loupe et la sélection de texte de WebKit au toucher prolongé, le X au doigt réel.

### Point par point

- **5** · L'icône « i » de « Liste des étudiant·es » et sa fenêtre sont retirées. Son texte (le calcul des indices A, C et P) se lit mot pour mot dans la note « Conseil » du Suivi du groupe : les deux venaient de la même fonction. Le repli « Comment lire l'en-tête » couvre les moyennes et les corrélations. **Supposé** : le titre, qui répète son onglet, est masqué comme sur les autres pages sans icône ; le renvoi au Cadre passe sur la phrase grise.
- **Icônes « i » de l'ancienne forme qui restent** (hors des 65 fiches) : **13 cliquables**, toutes des notes « Conseil ». Neuf fixes : Conception › Productions, Grilles, Cartouches, Pratiques ; Suivi › Groupe (trois : indicateurs, apprentissage, trajectoires) ; Labo › Études (deux : corrélation, jetons). Quatre dessinées par le code : le rapport du profil, et trois blocs du profil d'un·e étudiant·e (Engagement, Habiletés, Accompagnement). S'y ajoutent quatre icônes décoratives, sans geste (Aide, Réglages, import, objectif d'une production).
- **7** · `cn-echelle-modifier` est sur « Nom de l'échelle » ; « Code » ne porte plus de bulle.
- **9** · `conception-materiel` et ses deux « i » sont retirés. La phrase utile est sur le titre « Étiquette ta grille ». **Supposé** : à l'accueil de Mon matériel le titre est masqué, donc la bulle ne vit que sur l'écran d'étiquetage. Il ne reste plus aucun bouton « i » de fiche dans l'application ; son mécanisme (`.btn-aide-contextuelle`, l'étage de l'aide) sert encore la fiche « Données démo » ouverte depuis l'Aide. *Inscrit et laissé* : le retrait de ce mécanisme est un lot à lui.
- **10** · La phrase du parcours 6 est retirée.
- **8, 11, 12** · Chaque phrase, avant et après, dans `plans de travail/TEXTES-2026-12-02-infobulles.md` (section « Retouches du 3 déc. »), avec ce qui n'est pas changé et pourquoi : `js/pratiques-gestion.js` (non écrit, il dit encore les anciens mots), le pack de démo (sa pratique « PAN – Spécifications (démo) » ne peut changer qu'à une release, sentinelle #825), les noms des pratiques prédéfinies et « PAN-Standards » (l'ancienne famille, devenue « Hybride » : le bon mot est à Grégoire), les Nouvelles, les copies déjà chez les gens.
- **4** · Le pointillé tient en un bloc, à la fin de `css/accompagnement.css` : le retirer retire le signe partout. Aucun bouton, menu, champ ni repli ne le reçoit (mesuré sur les trois écrans). Captures, 1180 px de large, clair et sombre : `plans de travail/captures-2026-12-03-pointille/` (`echelle-ouverte`, `production-ouverte`, `fiche-pratique`).

### Tests

Vitest : 13 533 essais, tous verts. Break-tests faits pour chaque banc neuf ou adapté sur le fond (icône remise, clé remise sur « Code », mot altéré, code du toucher d'avant). Playwright sous Chromium : les specs touchées passent, sauf cinq essais **déjà rouges sur le code poussé avant les retouches** (rejoués pour le vérifier) : quatre du bandeau de version (`bulle-et-bandeau-2026-11-23`, ligne 193) et un de la carte d'aide du matériel à 1180 × 820 (`carte-aide-materiel-2026-11-13`, ligne 218). WebKit n'est pas passé : le conteneur ne l'a pas.
