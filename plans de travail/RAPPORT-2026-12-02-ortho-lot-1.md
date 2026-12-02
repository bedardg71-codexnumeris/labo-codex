# Orthopédagogie, lot 1 : le dossier, la séance, le niveau (2 déc. 2026)

**Relais.**
- **Branche** : `claude/ortho-1-dossier-seance-niveau-ww6trg`, partie de `claude/friendly-davinci-l7f3nn` (`c65e8304`). Le mandat nommait `lot/ortho-1-dossier-seance-niveau` : la session du nuage impose son propre nom de branche et ne pousse que là. Même contenu, autre nom.
- **Fait** : une personne seule crée son service, ouvre le dossier d'un·e élève, inscrit une séance, pose un niveau ou une remarque sur un processus (dans une séance ou sans séance) et relit le dossier. Rejoué de bout en bout sous Chromium, à 1180 et à 820 px.
- **Rien dans `main`. Ni bump ni changelog.** Ce lot ne part pas dans la mise à jour du jeudi 3 déc.
- **Je ne me suis arrêté sur aucun des trois points d'arrêt du mandat** (voir « Les trois points d'arrêt »).
- **Reste, hors de ma portée** : le verdict WebKit sur le Mac et l'essai sur l'iPad (ici, Chromium seulement) ; la relecture des 104 textes (`TEXTES-2026-12-02-ortho-lot-1.md`).
- **Fichiers des deux autres sessions** : aucun de ceux que le mandat nomme. Deux fichiers partagés par tous sont touchés : `index.html` (une section, trois lignes de menu, une feuille, quatre scripts, dix jetons `?v=`) et `tests/unit/vue-simple.test.js` (trois valeurs épinglées, voir « Bancs existants retouchés »).

Légende : **mesuré** = lu dans le code ou obtenu par une commande ; **supposé** = décidé par moi, à corriger si tu le vois autrement.

---

## 1. Ce que j'ai bâti, et où

| Pièce | Fichier | Rôle |
|---|---|---|
| Le magasin | `js/orthopedagogie/dossiers-service.js` (neuf) | Propriétaire et seul écrivain de la clé globale `dossiersService`. Les quatre étages, l'échelle, les processus, les observations, la relecture d'un dossier. |
| La vue | `js/orthopedagogie/vue-orthopedagogie.js` (neuf) | Trois écrans : « Dossiers », le dossier d'un·e élève, « Processus et échelle ». Reçoit son hôte (`afficherDans(hote, requetes)`) ; ne lit ni le contexte ni la liste du trimestre. |
| L'hôte | `js/orthopedagogie/hote-orthopedagogie.js` (neuf) | Déduit la vue du contexte, pose la classe « vue-ortho », répond aux requêtes de la vue, porte les mots du menu et la porte de Suivi. |
| Le style | `css/orthopedagogie.css` (neuf) | Jetons du design system, aucune couleur neuve. Cibles tactiles de 44 px au moins. |
| Le magasin en paramètre | `js/pratiques/inscriptions-cibles.js`, `ensembles-cibles.js`, `note-cibles.js` | `lireToutes(magasin)`, `inscrire(…, { magasin })`, `annuler(…, { magasin })`, `lireTous(magasin)`, `lireParId(id, magasin)`, `enregistrer(…, { magasin })`, `lireEleve(conf, da, liste, magasins)`. **Sans magasin, le trimestre, mot pour mot comme avant.** |
| La clé globale | `js/trimestres.js` | `'dossiersService'` à `CLES_GLOBALES`. |
| La correction d'un DA | `js/correction-da.js` | Une famille de plus (`dossiersService`), une catégorie, un mot de refus. |
| Le codex | `js/codex.js` | Le nom de la clé dans la fenêtre de fusion. Rien d'autre : le codex emporte déjà toute clé. |
| Le contexte | `js/contexte.js` | Une ligne : `HoteOrthopedagogie.suivreContexte()` sur le chemin commun des bascules. |
| La porte | `js/rencontres.js` | Le titre de la page vient du point unique ; sur un service, en vue étendue, la carte qui mène à la vue, au-dessus des rencontres ; le mot de fin de création. |
| Le libellé | `js/config.js`, **ligne 80 seulement** | `label: 'Rencontres'` devient `label: 'Orthopédagogie'`. L'identifiant `rencontres` ne change pas. Diff : une ligne. |
| L'accueil | `js/accueil.js` | Le chemin de la carte « Organiser tes rencontres » dit « Suivi › Orthopédagogie » (par `motNature`). |
| La page | `index.html` | La section `section-orthopedagogie` et son hôte ; deux lignes de menu et leur filet ; la feuille ; les scripts ; le titre de Suivi › Orthopédagogie, vide en HTML ; la ligne « Navigation » de l'Aide. |
| Les documents | `docs/orthopedagogie/SCHEMA-dossiers-service.md` (neuf), `docs/DATA-OWNERSHIP.md`, `BACKLOG.md`, `plans de travail/TEXTES-2026-12-02-ortho-lot-1.md` (neuf) | |
| Les bancs | `tests/unit/ortho-lot-1-dossiers-service-2026-12-02.test.js` (36 essais), `tests/integration/ortho-lot-1-dossier-seance-niveau.spec.js` (3 essais) | |

**Comment la vue se pose** (décision 7). `HoteOrthopedagogie.suivreContexte()` est appelée à chaque bascule de contexte et quand les données deviennent lisibles. Sur un service, elle pose la vue ; sur un cours, elle la retire. Rien n'est mémorisé : ni préférence, ni clé, ni `localStorage`. « Vue étendue » (le menu ☰, ou le bouton de la vue) vaut pour la page ouverte et pour ce service ; au rechargement, la vue se déduit de nouveau. En vue étendue sur un service, le menu ☰ offre « Vue d'orthopédagogie », et Suivi › Orthopédagogie montre la porte.

**Ce qui existe déjà chez les gens** (décision 8) : rien n'est lu, recopié ni réécrit. Le service, son groupe-cours, sa liste d'élèves et ses rencontres restent où ils sont. La liste des rencontres s'affiche comme avant sous Suivi › Orthopédagogie, en vue étendue.

---

## 2. Le schéma

Détail champ par champ : **`docs/orthopedagogie/SCHEMA-dossiers-service.md`**. En bref :

```
dossiersService = { format: 'dossiers-service', version: 1, services: { [coursId]: {
    coursId, echelleId,
    echelles:     [ { id, nom, niveaux: [ { code, nom, description, min, max, valeurCalcul, couleur } ] } ],
    ensemble:     { id, coursId, cibles: [ processus ] },
    dossiers:     [ { id, da, nom, prenom, dateOuverture,
                      episodes: [ { id, debut, fin, interventions: [], seances: [ { id, date, description, interventionId, horodatage } ] } ] } ],
    observations: [ { id, type, dossierId, seanceId, ensembleId, cibleId, niveau, echelleId, date, horodatage, origine, noteBreve, criteres, tampons, productionId } ]
} } }
```

- **Les quatre étages sont là** : dossier, épisode de service, intervention (liste vide), séance (`interventionId` vide).
- **Le dossier a son identité** (`DOS_…`). Le DA, le nom et le prénom sont des attributs. Une observation porte `dossierId`, jamais un DA : corriger un DA ne réécrit aucune observation.
- **Une observation porte toujours `date`**, et `seanceId` quand elle a une séance (`null` sinon).
- **L'échelle** : une liste (`echelles`), et le service en désigne une (`echelleId`). Un processus pourra un jour nommer la sienne (`cible.echelleId`) ; `DossiersService.echelleDuProcessus` est le seul endroit qui choisit. Chaque observation garde l'échelle de sa pose. Aucun dossier ne sera à réécrire.

### Ce que font de cette clé

| Qui | Quoi |
|---|---|
| Codex, enregistrer | L'emporte, comme toute clé. |
| Codex, ouvrir | La clé du fichier remplace celle de l'appareil, en entier. |
| Codex, fusionner | D'un bloc : « ici » ou « l'autre » pour la clé entière. Pas de fusion dossier par dossier (inscrit, #1343). |
| Réserve | Ne l'emporte pas (décision 9 ; inscrit, #1341). |
| `supprimerTrimestre` | Ne l'atteint pas. Les dossiers restent. |
| Correction d'un DA | L'attribut `da` du dossier suit. Rien d'autre ne bouge. Un autre dossier qui porte déjà le nouveau DA refuse la correction. |
| Anonymisation | Rien n'est écrit. L'écran dit « Dossier 1 », « Dossier 2 » et tait le DA. Le texte d'une séance ou d'une remarque n'est pas filtré (inscrit, #1343). |
| Démonstration | Tout va à `demo_dossiersService`. |
| Trimestre clos | Sans effet : la clé n'appartient à aucun trimestre. |

---

## 3. Les trois points d'arrêt du mandat

1. **Une zone protégée hors de la ligne 80 ?** Non. `js/navigation.js` et `noms_stables.json` ne sont pas touchés (mesuré : `git diff` vide ; l'empreinte de `navigation.js` épinglée par `vue-simple.test.js` tient). `afficherSection` montre toute section dont l'élément existe : la vue n'a besoin d'aucune entrée dans `config.js`.
2. **Le magasin en paramètre change-t-il ce qui s'écrit dans le trimestre d'un·e enseignant·e ?** Non. Sans magasin, les trois modules lisent et écrivent `cle('inscriptionsCibles')` et `cle('ensemblesCibles')` par les mêmes appels qu'avant. Mesuré : les 13 404 essais Vitest de la base passent sans qu'aucun banc des cibles soit retouché ; l'essai M0 du banc neuf le tient des deux côtés (sans magasin, les clés du trimestre ; avec, la clé globale seule) ; le banc Playwright vérifie qu'après tout le chemin, les clés du trimestre actif sont vides.
3. **« Le dernier niveau inscrit » tient-il avec une échelle à deux champs ?** Oui, **à une condition que j'ai remplie**. Le constat de la mesure se confirme : `NoteCibles.retenirDansLHistorique` ne retient rien tant que l'ordre des niveaux est illisible, même sous la règle « recent », et l'ordre se lit dans les bornes `min` et `max`. Un code et un nom seuls ne suffiraient donc pas. Le reste est rempli d'office (`niveauxDOffice`) : des parts égales de 0 à 100 dans l'ordre des lignes. Mesuré : de 2 à 9 niveaux, `ordreDeLEchelle` rend un ordre lisible, et le dernier niveau se lit (essais M6 et M8). Ces bornes ne sont pas des notes et ne s'affichent nulle part.

---

## 4. Ce que j'ai supposé

1. **Le nom de la clé** : `dossiersService`. Le nom du module : `DossiersService`.
2. **Un service par cours de nature « service »** (`services[coursId]`). Deux services ont deux magasins.
3. **Les séances vivent dans leur épisode** (`episode.seances`), les observations dans une liste du service (`observations`), sur le moule des inscriptions : on y ajoute, on n'y efface rien.
4. **Dans une séance, l'observation prend la date de la séance.** Sans séance, l'intervenant·e donne la date (aujourd'hui d'office).
5. **Une observation s'annule** (elle reste au dossier, barrée ; la précédente redevient « le dernier niveau »). Le mandat ne le demandait pas : sans cela, un niveau posé par erreur ne se rattrape pas. Second geste exigé.
6. **Un critère se coche « observé » ou reste sans réponse.** L'écran ne pose pas « non respecté ».
7. **Un processus s'ajoute et se renomme, ne se retire pas.** Une séance ne se modifie pas. Un·e élève s'ajoute dans Cadre, pas dans la vue.
8. **Un code de niveau déjà inscrit ne se retire ni ne se change** ; son nom, oui. Sans cette garde, ses traces deviendraient illisibles.
9. **L'ordre des niveaux est l'ordre des lignes**, du plus bas au plus haut. L'écran le dit.
10. **Poids 1 et « non terminale » d'office** pour chaque processus, comme la vue simple.
11. **Un·e élève sans DA se reconnaît par son nom et son prénom** pour savoir s'il a déjà un dossier ; avec DA, par le DA.
12. **Sous un banc Playwright (`navigator.webdriver`), la vue ne s'ouvre pas d'office.** Même règle et même motif que la vue simple : les bancs existants du service naviguent en vue étendue. Le banc du lot éteint ce drapeau pour éprouver la vraie règle, et un essai tient le cas piloté. Aucun·e utilisateur·rice n'a ce drapeau.
13. **Quitter la vue quand l'appareil est en vue simple** passe par `VueSimple.basculer('etendue')` : la personne a demandé la vue étendue, ce choix-là est le sien et se mémorise comme depuis le menu de la vue simple. La vue d'orthopédagogie, elle, ne se mémorise jamais.
14. **Le libellé de `config.js` reste une chaîne**, comme tu l'as écrit. Le verrou du point unique reçoit une exception nommée pour cette ligne (voir § 6). L'autre voie était d'appeler `motNature` depuis la zone protégée : je ne l'ai pas prise.
15. **Le titre de la page Suivi › Orthopédagogie dit « Orthopédagogie »** et reste visible, bien qu'il répète maintenant son onglet (texte 103, à toi).
16. **Les jetons `?v=` des fichiers touchés portent le jour du build (29 nov.)** avec une lettre neuve, comme l'a fait la branche de base : la sentinelle anti-cache l'exige, et je ne touche pas au build.
17. **En anonymisation, la vue dit « Dossier 1 », « Dossier 2 »** (le rang dans le service).
18. **En démonstration, la clé est `demo_dossiersService`**, sur le modèle des devis.

---

## 5. Ce que j'ai inscrit (BACKLOG)

Numéros pris à la suite de #1336 ; à reprendre à la fusion si une autre branche les a pris.

- **#1341** : le dossier d'orthopédagogie ne part pas avec la Réserve (décision 9), à décider avec toi.
- **#1342** : les huit suites que le mandat met hors du lot (fermer et rouvrir un épisode ; les interventions et leur banque ; les tampons dans la vue ; les codes sur une copie et le diagnostic erreurs sur mots ; les indices ; les sous-groupes ; le remplacement d'une orthopédagogue ; la branche des codes en lettres).
- **#1343** : six limites du lot (la fusion d'un bloc ; les dossiers d'un service retiré ; séance et processus qui ne se retirent pas ; l'ajout d'un·e élève hors de la vue ; le critère sans « non respecté » ; le texte libre non filtré en anonymisation).

### Trouvailles en chemin (règle des trois issues)

| Trouvaille | Issue |
|---|---|
| Au rechargement, la vue se posait puis l'accueil de la vue étendue reprenait la place (un autre module navigue quand les données deviennent lisibles). C'était mon lot : corrigé (l'hôte repose la section à chaque suivi du contexte), et le banc le tient. | 1, corrigé (mon propre lot) |
| `sentinelle-carte-rendu-unique-437`, « le titre de la sous-section survit » : son motif ne tenait plus au titre de la carte (qui a reçu une seconde classe depuis). Il n'était vert que par le titre « Rencontres (ortho.) », que ce lot change. Réancré sur le titre de la carte, qu'il voulait protéger. | 1, corrigé (mon changement le faisait rougir) |
| `db._SSOT_OWNERS` (`js/db.js`) ne nomme ni `registreLongitudinal`, ni `devisMinisteriels`, ni ma clé : aide de développement seulement. | 3, laissé |
| Le sous-titre de la page de Suivi, la bulle de l'onglet et la carte de l'accueil parlent encore de « rencontres ». Vrai en vue étendue ; rien n'y dit les dossiers. | à toi (les mots ; listé dans TEXTES) |

---

## 6. Bancs existants retouchés, et pourquoi

Aucun banc des modules de cibles n'est touché. Neuf bancs épinglaient le libellé « Rencontres » ou la forme que ce lot change sur ton autorisation ; chacun porte une note datée.

| Banc | Ce qui change |
|---|---|
| `sentinelle-accueil-porte-ortho-et-champ2-846` | Le libellé attendu dans `config.js`. |
| `sentinelle-en-tete-epure-2026-11-07` (unité) et `en-tete-epure-2026-11-07.spec.js` | La liste des onglets de Suivi. |
| `sentinelle-onglet-interventions-masque-sur-service-lot-e` | Idem. |
| `vue-simple.test.js` | Le libellé ; **l'empreinte de `config.js` reprise** (`c8a45e9a…`, base précédente `0ed9d3e5…`) ; les deux lignes de menu ajoutées après les lignes d'avant, qui ne bougent pas. |
| `accueil-epure-2026-11-07.spec.js` | Le chemin de la carte. |
| `sentinelle-aide-2026-10-28-lot-4` | La ligne « Navigation » de l'Aide ; le fichier TEXTES du 28 oct. reste intact, la retouche s'applique dans le banc. |
| `sentinelle-etiquettes-nature-un-point-unique` | Une exception nommée : la ligne 80 de `config.js`, qui doit s'y trouver une fois, telle quelle. |
| `sentinelle-carte-rendu-unique-437` | Réancré (voir § 5). |

---

## 7. Mesures

- **Vitest** (depuis `tests/`) : base `c65e8304` = 13 404 essais verts. Après le lot : **1 001 fichiers, 13 446 essais, tous verts.**
- **Playwright, Chromium seulement** (`playwright.chromium.config.js`) : le banc du lot, 3 essais verts (le chemin entier à 1180 px, à 820 px, et le cas piloté). Les quatre bancs existants qui touchent Suivi › Orthopédagogie (`accueil-epure`, `en-tete-epure`, `pages-sans-doublons`, `pages-sans-emboitement`) : 7 rouges sur 28 **avant** mes changements, 6 **après**, les mêmes (des écarts de Chromium, déjà connus de cette configuration) ; aucun rouge neuf.
- **Non mesuré** : WebKit, l'iPad, la suite Playwright entière. Un vert Chromium est un indice, pas un verdict Safari.
- **Complexité** : aucune fonction neuve au-dessus de 15 ; `creerMonService` reste à 38.
- **Sécurité** : tout texte de l'intervenant·e passe par `echapperHtml` (essai M12, le HTML relu par jsdom : aucun `<img>`, aucun attribut `on…`) ; aucun gestionnaire en ligne ; aucun `console.log`.

### Break-test

Chaque altération a été faite dans le code, le banc lancé, le rouge constaté, puis défaite.

**Vitest (24 altérations, toutes vues).** B1 `inscrire` ignore le magasin (7 rouges) · B2 `lireToutes` l'ignore (2) · B3 `enregistrer` l'ignore (10) · B4 l'observation garde `da` (2) · B5 la relecture retient le meilleur (1) · B6 `min` à 0 pour tous les niveaux (**0 au premier essai** : l'ordre se départageait encore par `max` ; les bornes d'office sont maintenant épinglées, 1 rouge) · B7 un stock d'une version plus récente s'écrit (1) · B8 un stock illisible s'écrit (1) · B9 la démo écrit la clé réelle (1) · B10 `corrigerDA` ne change rien (2) · B11 la clé sort de `CLES_GLOBALES` (1) · B12 un second dossier pour le même DA (1) · B13 un code inscrit se retire (1) · B14 le journal oublie les observations sans séance (1) · B15 `seanceId` toujours vide (2) · B16 `lireEleve` ignore le magasin (1) · B17 un dossier sans épisode (3) · B18 la famille de `CorrectionDA` ne fait rien (1) · V1 le nom d'un processus non échappé (1) · V2 la description d'une séance non échappée (1) · V3 l'anonymisation dit le nom (1) · V4 l'anonymisation dit le DA (1) · V5 la vue étendue demandée est ignorée (1) · V6 la vue navigue elle-même au lieu de demander à l'hôte (1).

**Playwright, Chromium (12 altérations, toutes vues).** P1 la vue ne se déduit jamais (2 rouges) · P2 le drapeau des bancs ignoré (1) · P3 l'hôte ne repose pas la section d'une vue déjà posée, le défaut du rechargement (**0 sous une première forme**, qui retirait puis reposait la vue par accident ; 2 sous sa forme exacte) · P4 « Vue étendue » ne retire pas la vue (2) · P5 `contexte.js` n'appelle pas l'hôte (3) · P6 la bande du groupe reste visible (2) · P7 l'observation perd sa séance (2) · P8 un « 75 % » glissé dans une trace (2) · P9 la porte de Suivi absente (3) · P10 une colonne de 900 px dans l'échelle (**0 au premier essai** : un ancêtre rognait le débordement ; la mesure regarde maintenant chaque élément de la vue, 2 rouges) · P11 le libellé redevient « Rencontres » (2).

---

## 8. La mesure du 1er déc., revérifiée

Ses constats tiennent, à trois précisions près.

- **« Les deux champs de l'échelle suffisent »** (supposé par la mesure) : non, pas seuls. L'ordre se lit dans les bornes ; je les remplis d'office (§ 3, point 3).
- **La couture** : la mesure comptait un écrivain et quatre lectures. Trois modules suffisent ; `tableau-cibles.js` n'est pas touché, la vue ayant ses propres écrans. `retenirParCible` est une fonction pure : la vue l'appelle avec la liste, l'échelle et la règle « recent », sans passer par une pratique.
- **Le moment où la vue se pose** : `contexte.js`, pas `vue-simple.js` (fichier d'une autre session).
- **« 24 fichiers contiennent Rencontres »** : neuf bancs épinglaient réellement ce que le lot change (§ 6).

---

## 9. Gestes pour Grégoire

**Un chemin, sur l'iPad, depuis un espace vide.** Je l'ai rejoué moi-même de bout en bout sous Chromium avant de l'écrire, à 820 et à 1180 px de large, drapeau des bancs éteint : c'est le banc `ortho-lot-1-dossier-seance-niveau.spec.js`, mêmes gestes, mêmes noms. Ce que la machine n'a pas pu dire, et que seul l'iPad dira : Safari, le toucher, le clavier, le sélecteur de date.

L'aperçu s'ouvre sur un espace vide (c'est une autre adresse que ton application). Élève et processus fictifs.

| # | Geste | Ce que tu dois voir |
|---|---|---|
| 1 | Ouvre l'aperçu dans Safari. | L'application s'ouvre en vue simple (c'est la règle d'un espace vide). |
| 2 | Menu ☰ › « Vue étendue ». | L'accueil de la vue étendue, avec « Par où commencer ? ». |
| 3 | Sous « Tu es orthopédagogue ? », touche « Commencer ». | Suivi, onglet **« Orthopédagogie »** (plus « Rencontres »), et les trois questions. |
| 4 | Dates : 24 août 2026 et 18 déc. 2026. Nom : « Aide en français (fictif) ». Élèves, une ligne chacun : « Zoé Tremblay-Fictif » puis « 9990002 ; Inventé ; Yan ». Touche « Créer mon service d'orthopédagogie ». | **La vue d'orthopédagogie s'ouvre d'office** : le nom du service en titre, « Dossiers » et « Processus et échelle », deux « Élèves sans dossier ». La barre de la vue étendue et la bande du groupe ont disparu. |
| 5 | « Processus et échelle » › « Ajouter un processus ». Nom : « Réviser son texte ». Critères : « Relit à voix haute », puis à la ligne « Repère ses erreurs ». « Enregistrer le processus ». Ajoute un second processus, « Planifier son écrit », sans critère. | Les deux processus dans la liste, « 2 critères » et « Sans critère ». |
| 6 | Plus bas, « Échelle du service » : cinq niveaux proposés. Change le nom du niveau 3 pour « Y arrive avec aide ». « Enregistrer l'échelle ». | « Échelle enregistrée. » |
| 7 | « Dossiers » › sur la ligne de Zoé, « Ouvrir le dossier ». | Le dossier de Zoé : « Dossier ouvert le 2 décembre 2026. Épisode de service en cours depuis le 2 décembre 2026. » Sous « Processus », deux fois « Aucun niveau inscrit ». |
| 8 | « Inscrire une séance ». La date est celle du jour. Écris : « Relecture d'un paragraphe écrit la semaine passée. » « Inscrire la séance ». | « Séance inscrite. » Sous « Séances et observations », « Séance du 2 décembre 2026 » et son texte. |
| 9 | Dans cette séance, « Inscrire une observation dans cette séance ». Processus : « Réviser son texte ». Niveau : « Y arrive avec aide ». Coche « Relit à voix haute ». « Inscrire l'observation ». | « Dans la séance du 2 décembre 2026. » avant d'inscrire, sans champ de date. Après : « Réviser son texte », dernier niveau inscrit **« Y arrive avec aide »**, « le 2 décembre 2026 ». |
| 10 | En haut du dossier, « Inscrire une observation » (sans séance). Date : 27 nov. 2026. Processus : « Planifier son écrit ». Niveau : laisse « Aucun niveau, une simple remarque ». Remarque : « Croisée au corridor : elle a fait un plan seule. » « Inscrire l'observation ». | « Sans séance. Elle paraîtra à sa date dans le dossier. » avant d'inscrire. Après : en bas, « Observation du 27 novembre 2026, sans séance », avec la remarque. « Planifier son écrit » dit toujours « Aucun niveau inscrit ». |
| 11 | Relis le dossier, de haut en bas. Touche « 1 trace » sous « Réviser son texte ». | Chaque processus, son dernier niveau, ses traces datées (la trace dit sa séance et le critère coché). Puis les séances et les observations, de la plus récente à la plus ancienne. **Aucune note, aucun pourcentage, nulle part.** |
| 12 | Recharge la page. | La vue d'orthopédagogie revient d'elle-même. « Relire le dossier » rouvre celui de Zoé, intact. |
| 13 | Menu ☰ › « Vue étendue », puis Suivi › « Orthopédagogie ». | Une seule ligne dans le menu. En vue étendue : la carte « Tes dossiers sont dans la vue d'orthopédagogie. », et dessous la liste des rencontres, comme avant. Le bouton de la carte ramène à la vue. |

Deux gestes de plus, si tu veux les éprouver : sur une observation, « Annuler » puis « Confirmer l'annulation » (elle reste, barrée, et le niveau précédent revient) ; à 820 px (l'iPad à la verticale), rien ne doit déborder à droite.

**Ce que je te demande de regarder en particulier** : le sélecteur de date de Safari dans les deux formulaires ; le clavier qui ne masque pas le bouton « Inscrire » ; les 104 textes, sur place.
