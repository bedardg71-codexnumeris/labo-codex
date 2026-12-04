# Inventaire : ce que la fiche d'une pratique montre, forme par forme (2 déc. 2026, écrit le 3)

Branche `lot/fiche-composee-2026-12-02`, partie de `main` (`0646f87`, 1.264.0). Il prolonge
`INVENTAIRE-2026-12-02-reglages-vue-simple-et-fiche.md` (les champs, leurs écrivains, leurs verrous) : ici, ce que la fiche
MONTRE selon la forme de la pratique, et qui LIT chaque réglage. Les numéros de ligne sont ceux de cette branche.

**Méthode.** Lecture du code (`index.html` : 5530-6225 ; `js/pratiques-gestion.js`), puis une sonde sous Chromium
(1180 × 820, espace vide, « Modèle cumulatif » passé d'un type à l'autre par le menu) qui relève les champs visibles.
« Par standards » et la démo : lus dans le code, non sondés à ce temps-ci.

**Critère de « sans objet ».** Un réglage est sans objet pour une forme quand AUCUN lecteur ne le lit pour elle : ni un
calcul, ni un écran. « Lu par le calcul » veut dire lu par ce qui construit une note ou décide d'un résultat. Un réglage lu
seulement par un affichage est dit « a un sens (affichage) ».

**Verdict sur l'arrêt : il ne joue pas** (§ 4). Le temps 2 se code.

---

## 1. Les six formes, et à quoi la fiche les reconnaît

| Sigle ici | Forme | Ce que la fiche lit pour la reconnaître |
|---|---|---|
| CP | Cumulative inscrite en points | menu « Type de pratique » = Cumulative (`sommative`) et « En points » cochée (`configuration.inscription === 'points'`) |
| CG | Cumulative évaluée avec une grille | menu = Cumulative, « En points » décochée |
| HY | Hybride | menu = Hybride (`standards`) ; inscrite en points ou en niveaux |
| SP | Par spécifications | menu = PAN-Spécifications |
| DE | Par dénotation | menu = PAN-Dénotation |
| ST | Par standards | menu = Par standards (`cibles`), verrouillé |

Le calcul suit le TYPE (`methodeDeLaFamille`, `pratique-registre.js:450`), jamais la famille déduite que le badge affiche.

---

## 2. Le tableau

Dans une case : **sens** (a un sens) ; **s.o.** (sans objet) ; « lu : » nomme le lecteur du CALCUL pour cette forme.
Dernière colonne : ce que la fiche fait aujourd'hui du réglage là où il est sans objet.

### 2.1 En-tête et chaîne des étapes

| Bloc ou réglage | CP | CG | HY | SP | DE | ST | Aujourd'hui, quand sans objet |
|---|---|---|---|---|---|---|---|
| Badge de famille, titre, description courte | sens | sens | sens | sens | sens | sens | (jamais sans objet) |
| « Dupliquer », « Supprimer » | sens | sens | sens | sens | sens | sens | (jamais) |
| Chaîne : « Méthode » | sens | sens | sens | sens | sens | sens | (jamais) |
| Chaîne : « Échelle » (`etapeEchelleDeLaPratique`, `pratiques-gestion.js:1380`) | s.o. | s.o. | sens ; lu : `pratique-configurable.js:66` | s.o. | s.o. | s.o. | **cachée** (ne paraît que pour la méthode `conversion_niveaux`). Défaut : point 5, § 3 |
| Chaîne : « Pondération » (`etapePonderationSommative`, `:1386`) | **s.o.** : en points, la pondération d'une production tient lieu de points, le total n'a pas à faire 100 | sens | s.o. | s.o. | s.o. | s.o. | CP : **montrée**, « à régler » tant que le total n'est pas 100 %. Les autres : cachée |
| Chaîne : « Groupe-cours » | sens | sens | sens | sens | sens | sens | (jamais) |

### 2.2 Carte « Informations de base »

| Bloc ou réglage | CP | CG | HY | SP | DE | ST | Aujourd'hui, quand sans objet |
|---|---|---|---|---|---|---|---|
| « Nom de la configuration », « Description », « Discipline » | sens | sens | sens | sens | sens | sens | (jamais) |
| « Type de pratique » ; lu : `pratique-registre.js:450`, `pratique-configurable.js:97` | sens ; lu | sens ; lu | sens ; lu | sens ; lu | sens ; lu | sens ; lu ; verrouillé (`verrouillerTypeParStandardsMat`) | (jamais) |
| « Affichage de la note dans la rétroaction » (`affichageNote`) ; lecteurs : `evaluation.js:118`, `travaux-export-pdf.js:1069` | sens, mais seulement pour une production évaluée avec une grille : rien de ce qui s'inscrit au tableau ne le lit | sens | sens | sens | sens | comme CP | (montré partout ; aucun calcul ne le lit). Voir § 5, trouvaille A |
| « Notes finales » (`configuration.notesFinales`) | sens (titre, export : `tableau-notation.js:588`, `export-resultats-finaux.js:176`) | sens (titre du PDF, export) | sens ; lu : `profil-etudiant-actions.js:510` | sens (titre, export) | sens (export) | sens ; lu : `note-cibles.js:326`, `:373` | (jamais) |

### 2.3 Carte « Échelle de performance »

| Bloc ou réglage | CP | CG | HY | SP | DE | ST | Aujourd'hui, quand sans objet |
|---|---|---|---|---|---|---|---|
| « Échelle à utiliser » et son aperçu (`configuration.echelleId`) | **s.o.** | **s.o.** | sens ; lu : `pratique-registre.js:486` puis `pratique-configurable.js:66-68` (sans échelle, la pratique ne se construit pas), `tableau-notation.js:165` (les niveaux d'une case) | sens (affichage : `construction-attributs.js:420`) ; aucun calcul (`profil-etudiant-helpers.js:659`) | sens ; lu : `profil-etudiant-helpers.js:662` puis `pratique-configurable.js:145` (le niveau de la note globale) | s.o. dans cette carte : son échelle se lit dans sa section (`note-cibles.js:368`) | CP et CG : **montrée**, « — Sélectionner une échelle — ». ST : cachée |

Pourquoi sans objet pour une cumulative, en points ou avec une grille : la méthode `moyenne_ponderee` n'exige aucune échelle
(`pratique-configurable.js:24`, `:66`) ; sa note globale ne se situe dans aucune échelle (`profil-etudiant-helpers.js:651`) ;
l'Exploration le dit (« Pas d'échelle en SOM, par design », `construction-attributs.js:418`) ; la chaîne des étapes ne lui
montre déjà pas « Échelle ». Une évaluation avec une grille prend l'échelle choisie à l'évaluation, pas celle de la pratique
(`evaluation-chargement.js:261` ne lit que l'ancienne forme `.config.echelle`).

### 2.4 Carte « Structure des évaluations »

| Bloc ou réglage | CP | CG | HY | SP | DE | ST | Aujourd'hui, quand sans objet |
|---|---|---|---|---|---|---|---|
| Texte « Évaluations habituelles : chaque évaluation a sa propre pondération… » et le renvoi à Conception › Productions | **s.o.** (aucun réglage dessous ; il décrit des évaluations avec une grille) | sens | s.o. | s.o. | s.o. | s.o. | CP : **montré**. Les autres : caché |
| Texte « Hybride : la note retient… » | s.o. | s.o. | sens | s.o. | s.o. | s.o. | caché |
| « Construction de la note » : les deux blocs (« Utiliser ce bloc », « Règle », « Nombre à retenir », « Poids du bloc », « Répartition », « Production non remise »), le total, « Où va chaque production », « Ta note, en clair » | s.o. | s.o. | sens ; lu : `lireModeleDeuxBlocs`, `pratique-registre.js:1183` | s.o. | s.o. | s.o. | caché. À l'intérieur de HY, les champs d'un bloc non utilisé sont **grisés** (maquette acceptée le 28 nov. ; § 6, supposition 4) |
| Minimum d'évaluations (`portfolio.minimumCompletion`) | s.o. | s.o. | sens (affichage et alerte : `etudiants.js:979`, `profil-etudiant-calculs.js:1869`) | s.o. | s.o. | s.o. | caché |
| Texte « PAN-Spécifications », « Seuil d'acceptabilité (%) », « Types de productions », « Table des forfaits (bundles) » | s.o. | s.o. | s.o. | sens ; lu : `pratique-pan-specifications.js:52-57` | s.o. | s.o. | caché |
| Texte « PAN-Dénotation », « Cibles d'apprentissage », « Méthode de suggestion », « Grille de critères (optionnelle) » | s.o. | s.o. | s.o. | s.o. | sens ; lu : `pratique-configurable.js:405` (cibles), `denotation-saisie-ui.js:62` (suggestion) | s.o. | caché |
| Texte « Par standards », les cibles (lecture), « Modifier les cibles dans l'assistant », « Quels résultats comptent dans la note ? », « Double seuil », seuil et plafond | s.o. | s.o. | s.o. | s.o. | s.o. | sens ; lu : `note-cibles.js:187` (règle), `:261` (double seuil) | caché. Dans ST : seuil et plafond **cachés** quand le double seuil est éteint ; la case **verrouillée** sans cible terminale, avec sa phrase |
| « Sélectionne un type de pratique pour configurer… » | s.o. | s.o. | s.o. | s.o. | s.o. | s.o. | ne paraît que sans type |

### 2.5 Carte « L'inscription des résultats »

| Bloc ou réglage | CP | CG | HY | SP | DE | ST | Aujourd'hui, quand sans objet |
|---|---|---|---|---|---|---|---|
| « Comment inscris-tu le résultat d'une production ? » (`configuration.inscription`) ; lecteur : `tableau-notation.js:194` (la forme d'une case, l'accès d'une cumulative au tableau). Aucun moteur de note | sens | sens (c'est ce choix qui la fait passer à CP) | sens | s.o. | s.o. | s.o. | **caché** (`composerInscriptionMat`, `pratiques-gestion.js:2048`). Verrouillé, avec sa phrase, dès qu'un résultat existe |
| « Quel résultat compte après une reprise ? » et sa phrase de portée (`configuration.repriseCompte`) ; lecteur : `tableau-notation.js:196`, `:968` (la reprise inscrite au tableau, en vue simple) | sens si la pratique offre des reprises | s.o. (le tableau ne la reçoit pas) | sens si la pratique offre des reprises | s.o. | s.o. | s.o. | **caché** (même fonction) |

### 2.6 Accordéon « Système de jetons »

| Bloc ou réglage | CP | CG | HY | SP | DE | ST | Aujourd'hui, quand sans objet |
|---|---|---|---|---|---|---|---|
| « Activer le système de jetons » ; lecteurs : `evaluation-jetons.js:81-113` (le bloc résolu), `pratique-registre.js:249-257` (la famille affichée, CUM ou HYB) | sens | sens | sens | sens | sens | sens | (montré partout) |
| « Avec des jetons de reprise, ta pratique est hybride… » | sens | sens | sens | s.o. | s.o. | s.o. | caché hors des pratiques qui cumulent (`jetonsRendentHybrideMat`) |
| « Nombre de jetons », « Durée du délai », « Permettre un délai sur une reprise » ; lecteur : `evaluation-jetons.js:453` | sens, pour une production évaluée avec une grille | sens | sens | sens | sens | comme CP | cachés tant que la case est décochée |
| « Évaluation originale » : garder ou supprimer ; lecteur : `evaluation-jetons.js:637`. Un jeton de reprise ne s'applique PAS à un résultat inscrit au tableau (`evaluation-jetons.js:599`) | sens seulement pour une production évaluée avec une grille (point 3, § 3) | sens | sens | sens | sens | comme CP | caché tant que la case est décochée |
| « Reprise ciblée », « Note maximale » | s.o. | s.o. | s.o. | s.o. | s.o. | s.o. | cachée partout depuis #1152 (29 oct.) ; les champs restent dans la page et se réécrivent tels quels |
| « Les jetons de cette pratique ont été réglés à sa création… » | | | | | | | paraît quand les jetons sont réglés ailleurs ; les champs sont alors **verrouillés** |

### 2.7 Bas de la fiche

| Bloc ou réglage | CP | CG | HY | SP | DE | ST | Aujourd'hui, quand sans objet |
|---|---|---|---|---|---|---|---|
| Panneau des métadonnées (auteur, licence) | sens | sens | sens | sens | sens | sens | (jamais) |
| « Appliquer au cours actif » | sens | sens | sens | sens | sens | sens | (jamais) |

---

## 3. Les six points vus à l'essai du 2 déc.

| N° | Constat | Confirmé ? | Cause | Disposition |
|---|---|---|---|---|
| 1 | CP montre « Échelle à utiliser » et « Structure des évaluations : Évaluations habituelles… » | **Oui** (sonde) | `afficherConfigurationTypeMat` (`:1736`) ne connaît que le type ; la carte de l'échelle n'est cachée que pour ST | Temps 2 : les deux sont cachées pour CP ; l'échelle l'est aussi pour CG (§ 2.3). J'y ajoute l'étape « Pondération » de la chaîne pour CP (§ 2.1) |
| 2 | Les deux questions de la 1.263.0 sont en capitales | **Oui** | Ce sont des `legend` dans un `fieldset.deux-blocs-groupe` : `styles.css:31145` leur donne `text-transform: uppercase`, le style des petites étiquettes « Règle », « Répartition ». La question par standards (« Quels résultats comptent dans la note ? ») a le sien, `cibles-reglages-question` (`css/tableau-cibles.css:802`) : graisse 600, pas de capitales | Temps 2 : les deux questions prennent le style de la question par standards |
| 3 | Deux réglages de reprise | **Oui** | « Quel résultat compte après une reprise ? » : `configuration.repriseCompte`, lu par le tableau pour une reprise qui y est inscrite. « Évaluation originale » : `jetons.repriseOriginale`, lu par le jeton de reprise appliqué à une évaluation avec une grille, que le tableau refuse (`evaluation-jetons.js:599`). Deux champs, deux lecteurs, aucun recouvrement | Chacun paraît déjà là où un lecteur existe (§ 2.5, § 2.6). Aucun n'est caché de plus : pour CP, « Évaluation originale » garde un lecteur dès qu'une production est évaluée avec une grille. Phrases proposées au rapport |
| 4 | « Modèle cumulatif », hybride par ses jetons, porte « HYB » au tableau | **Oui** (sonde : le badge passe de CUM à HYB en cochant les jetons) | Voulu depuis le 28 nov. : le sigle dit la famille DÉDUITE des réglages (`familleDeduiteDeLaPratique`, `pratique-registre.js:272`), le nom est celui que la personne a donné. Le modèle s'appelle « cumulatif », la pratique ne l'est plus | Aucun nom changé. Décrit au rapport |
| 5 | « Hybride (démo) » montre « Échelle à choisir » | **Oui** (lu) | La pratique porte son échelle intégrée (`echelle`, à la racine : `js/pack-demo-10.js:7426`) et aucun `configuration.echelleId`. Le calcul lit l'échelle intégrée D'ABORD (`pratique-registre.js:471`) ; la pastille ne lit que `configuration.echelleId` (`pratiques-gestion.js:1381`) | Temps 2 : la pastille lit l'échelle comme le calcul la résout |
| 6 | Trois listes de noms | **Oui**, et il y en a quatre | Voir § 3.1 | Aucun nom changé. Une seule liste proposée au rapport |

### 3.1 Les listes de noms

| Où | Cumulative | Hybride | Spécifications | Dénotation | Standards |
|---|---|---|---|---|---|
| Fiche, menu « Type de pratique » (`index.html:5572-5579`) et description courte (`FAMILLES_TAXONOMIQUES`, `pratiques-gestion.js:127`) | Cumulative | Hybride | PAN-Spécifications | PAN-Dénotation | Par standards |
| Assistant (`TYPE_BADGES`, `wizard-pratique-v2.js:57-72` ; choix `:236-241`) | Cumulative | Hybride | PAN – Spécifications | PAN – Dénotation | Par standards |
| Registre, le nom dit au profil et ailleurs (`REPRESENTATIONS_PRATIQUES`, `pratique-registre.js:91-97`) | Cumulative | Hybride | PAN par spécifications | Dénotation | PAN par standards |
| Vue simple (`vue-simple.js:122-176`) | Cumulative | Hybride | Par spécifications | (absente) | Par standards |

Dans la fiche elle-même, la carte « Structure des évaluations » nomme encore la cumulative « Évaluations habituelles ».

---

## 4. Les trois cas d'arrêt

| Cas | Verdict | Motif |
|---|---|---|
| Cacher un réglage « sans objet » changerait ce que le calcul fait | **Non** | Les trois choses que le temps 2 cache n'ont aucun lecteur pour la forme en cause : l'échelle d'une cumulative (§ 2.3), le texte « Évaluations habituelles » (aucun réglage), l'étape « Pondération » (un compte, pas un réglage). Le champ caché reste dans la page avec sa valeur : l'enregistrement d'un champ voisin la réécrit telle quelle (`appliquerFormulaireDansCollection`, `pratiques-gestion.js:2457`) |
| Composer la fiche exige plus de deux mots neufs | **Non** | Aucun mot neuf |
| Un même réglage est enregistré à deux endroits que la fiche et le calcul ne lisent pas pareil | **Non pour ce que le lot compose** ; trois cas connus et un cas neuf existent ailleurs, voir ci-dessous | |

**Ce que j'ai dû trancher sur le troisième cas.** Lu à la lettre, il joue déjà sans ce lot :
- l'échelle intégrée (`echelle`) contre `configuration.echelleId` ; les paliers `tableBundles` contre `forfaits` ; l'ancienne
  forme `.config` contre `configuration`. Ce sont les trois formes d'import du rapport du lot d'avant (§ 7, trouvaille 2), connues
  quand le mandat a été écrit, et le mandat demande pour la première de « corriger la lecture » (point 5) ;
- **un cas neuf** : « Affichage de la note dans la rétroaction » (§ 5, trouvaille A), lu à deux endroits par des écrans, par
  aucun calcul.

Ma lecture : l'arrêt vise un réglage que le lot cacherait ou montrerait sur la foi d'un champ que le calcul ne lit pas.
Aucun de ces quatre cas n'est caché ni montré par la composition : elle se décide sur le type du menu, « En points » et les
jetons, lus là où le calcul et le tableau les lisent. **Une lecture stricte se serait arrêtée ici.** Je le dis dans ma réponse
finale.

---

## 5. Trouvailles de l'inventaire

| Lettre | Trouvaille | Issue |
|---|---|---|
| A | **« Affichage de la note dans la rétroaction » a deux lecteurs qui ne lisent pas le même champ.** La fiche écrit `pratique.affichageNote`, à la racine (`pratiques-gestion.js:2392`). Le formulaire d'évaluation et l'aperçu du PDF le lisent là (`evaluation.js:118`, `travaux-export-pdf.js:1069`). Le PDF de rétroaction, quand la copie ne porte pas son propre choix, lit `configuration.affichageNote` (`synthese-retroaction-data.js:1371-1373`, par `obtenirConfigPratiqueActive`, qui rend `configuration`) : il ne voit jamais ce que la fiche écrit. Lu, non joué. Aucune note en cause | 2, inscrite |
| B | **Le changement de type ne remplit pas la section qu'il fait paraître.** Les champs d'une famille ne sont posés qu'à l'ouverture, et seulement pour le type enregistré (`remplirFormulairePratique`, `:1537`, `:1565`, `:1587`). Passer une cumulative à « Hybride » montre deux blocs dont aucun n'est coché, et écrit « tous » (sonde). Pire : les champs cachés gardent ce que la fiche OUVERTE AVANT y a laissé. Une pratique qui portait un réglage d'hybride, rouverte en cumulative puis remise en « Hybride », se le fait écraser | **1, corrigé au temps 2** : c'est le chemin que le mandat demande (« revenir au choix d'avant et retrouver ce qui était inscrit ») |
| C | **Cocher « Activer le système de jetons » fait paraître « Quel résultat compte après une reprise ? » AU-DESSUS de la case** : la page descend sous le doigt (depuis la 1.263.0). Même effet à attendre de « En points », qui cachera deux cartes au-dessus d'elle | **1, corrigé au temps 2** (la personne garde sa place) |
| D | Passer une pratique à « PAN-Dénotation » sans cible n'enregistre rien (« Aucune cible », `:2244`) : le menu dit Dénotation, la chaîne et la pratique enregistrée disent l'ancien type, jusqu'à la première cible (sonde) | 2, inscrite |
| E | Une échelle intégrée à la pratique : le menu « Échelle à utiliser » dit « — Sélectionner une échelle — », et y choisir une échelle écrit un champ que le calcul ne lit pas (déjà la trouvaille 2 du lot d'avant). Le temps 2 corrige la pastille, pas le menu : le dire à l'écran demande des mots | 2 ; mot proposé au rapport |

---

## 6. Ce que le temps 2 fera, et ce que j'ai supposé

**Ce qui sera caché de plus** (aucun champ effacé, aucune valeur changée) :
1. la carte « Échelle de performance » pour une cumulative (CP et CG) ;
2. la carte « Structure des évaluations » pour CP (elle n'a plus de contenu) ;
3. l'étape « Pondération » de la chaîne pour CP.

**Ce qui se recompose au geste** : le type, « En points », les jetons. Les champs que le type fait paraître sont posés d'après
la pratique enregistrée (trouvaille B) ; la page garde sa place (trouvaille C).

**Suppositions.**
1. L'échelle est cachée pour une cumulative évaluée avec une grille aussi, pas seulement en points : le mandat ne nomme que
   la seconde, le code ne donne de lecteur à aucune des deux (§ 2.3).
2. « Affichage de la note » et les jetons restent montrés pour CP et ST : un lecteur existe dès qu'une production est évaluée
   avec une grille, ce que ni l'une ni l'autre n'interdit.
3. L'échelle reste montrée pour SP : aucun calcul ne la lit, mais l'Exploration l'affiche.
4. L'intérieur de « Construction de la note » n'est pas recomposé : les champs d'un bloc non utilisé y restent grisés, comme
   dans la maquette acceptée le 28 nov. Les cacher changerait une maquette acceptée.
5. Une cumulative jamais réglée en hybride, passée à « Hybride » dans la fiche, continue de recevoir « tous » (ce que la
   fiche écrit aujourd'hui depuis une page neuve). Le modèle du calcul, sans réglage, lirait « les 4 meilleures »
   (`pratique-registre.js:1205`) : choisir entre les deux est une décision sur la note, je garde l'existant.

## 7. Dispositions

| Constat | Disposition |
|---|---|
| Points 1, 2, 5 | Temps 2 de ce lot |
| Point 3 | Rien à cacher de plus ; phrases proposées au rapport |
| Points 4 et 6 | Décrits ; une liste proposée au rapport ; aucun nom changé |
| Trouvailles B et C | Temps 2 de ce lot |
| Trouvailles A, D, E | Inscrites au rapport (issue 2), non corrigées |
| Le grisé dans « Construction de la note » | Laissé ; décision de Grégoire s'il veut le cacher |
