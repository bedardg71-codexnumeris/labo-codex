# Inventaire : les réglages de « Ta pratique de notation » (vue simple) et la fiche d'une pratique (2 déc. 2026)

Branche `lot/fiche-complete-2026-12-02`, partie de `lot/retouches-1.262-2026-12-01` (`6a89c89`). Lecture seule du code ; les
numéros de ligne sont ceux de cette branche. Point de départ : `MESURE-2026-12-01-vue-simple-en-vue-etendue.md` (§ 2, § 4.3,
§ 5), dont chaque constat repris ici a été relu dans le code.

**Verdict sur l'arrêt : il ne joue pas.** Le temps 2 se code. Les trois cas sont examinés au § 4.

Fichiers : l'écran est `js/vue-simple.js` (rendu, gestes) et `js/vue-simple-donnees.js` (fonctions pures) ; la fiche est
`index.html` (les champs `mat-*`) et `js/pratiques-gestion.js` (lecture `remplirFormulairePratique`, `:1488` ; écriture
`appliquerFormulaireDansCollection`, `:2215`).

---

## 1. Le tableau

« Même champ ? » : la fiche et l'écran lisent et écrivent-ils le même champ enregistré.

### 1.1 Pratiques qui cumulent : cumulative en points, hybride (en points ou en niveaux)

| Réglage, en mots d'utilisateur | Champ enregistré | Où la fiche l'offre | Même champ ? | Quand l'écran le verrouille |
|---|---|---|---|---|
| « La règle qui construit la note » : toutes, les N meilleures, les N plus récentes ; « Nombre de productions retenues » (`vue-simple.js:1520`, `:1134`) | `configuration.portfolio.methodeSelection`, `.nombreARetenir` (et `.minimumCompletion` s'il suivait le nombre) ; en points, le TYPE suit la règle (`type`, `configuration.type`, `pratiques[0]` : cumulatif si tout compte, par sélection sinon ; `vue-simple-donnees.js:384`) | Type « Hybride » : carte « Construction de la note », `index.html:5824-5833` (règle, nombre), `:5849` (bloc Obligatoires = tout compte) ; `fiche-deux-blocs.js:99`. Type « Cumulative » : aucune règle, le type se change au menu `index.html:5557` | **Oui avec un seul bloc.** Avec les deux blocs, la fiche écrit `categories.selection.regle` et pose `methodeSelection: 'hybride'` : l'écran lit alors « autre » et ne règle pas. Reste un cas faux, § 3 | Règle « autre » (`regleStd`, `vue-simple-donnees.js:453`) : « La règle de cette pratique se change en vue étendue. » Pratique sous l'ancienne forme `.config` : rien ne se règle |
| « La reprise » : « J'offre une possibilité de reprise » (`:1521`, `:1158`) | le bloc plat `pratique.jetons` (`actif`, et au départ `nombre: 1`, `delaiDuree: 2`… ; `vue-simple-donnees.js:486-509`) | Accordéon « Système de jetons », `index.html:6070` (« Activer »), `:6087-6162` (le détail, que l'écran n'a pas) | **Oui** (le bloc de l'écran est exactement celui que la fiche écrit en cochant « Activer » avec 1 jeton) | Jetons réglés ailleurs (`configuration.jetons` ou `config.jetons` : assistant, import) : la fiche les verrouille aussi (`pratiques-gestion.js:1629-1633`) |
| **(b) « Quel résultat compte après une reprise ? »** : le meilleur des deux, ou celui de la reprise (`:1154`, `:1163`) | `configuration.repriseCompte` (`'reprise'`, ou absent = le meilleur ; `vue-simple-donnees.js:402-410`) | **Absent** (0 occurrence dans `pratiques-gestion.js` et dans `index.html`) | Sans objet | Ne paraît que si la reprise est offerte (famille déduite `hybrideParReprises`). Verrou du bloc « La reprise » : jetons réglés ailleurs |
| **(a) « L'inscription des résultats »** : en points ou en niveaux (`:1522`, `:1185`) | `configuration.inscription` (`'points'`, ou absent = en niveaux). L'écran pose aussi le TYPE : en niveaux, par sélection ; en points, selon la règle (`poserInscription`, `vue-simple-donnees.js:390`) | **Absent** (0 occurrence) | Sans objet | Ne paraît que pour une hybride, ou une pratique qui n'est pas en points (`:1522`). **Figée dès qu'un résultat existe** dans un groupe qui a cette pratique, avec ou sans grille (`_aDesResultats`, `:1175` ; `:1500`, `:1886`) : « Ce groupe a déjà des résultats : la façon d'inscrire un résultat ne change plus. » |
| « Tes niveaux » : lettre, nom, valeur de chaque niveau ; ajouter, retirer, ordonner (`:1523`, `:1200`). Hors d'une pratique en points | L'ÉCHELLE : `echellesTemplates` (une copie « Mes niveaux » propre à la pratique, `echelleReglee`, `vue-simple-donnees.js:751`) et `configuration.echelleId` qui la désigne | Carte « Échelle de performance », `index.html:5771` : un MENU qui choisit une échelle du trimestre ; ses niveaux se règlent dans Conception › Échelles | **Même champ pour le pointeur** (`configuration.echelleId`). **Modèle différent pour les niveaux** : § 2 | Échelle embarquée dans la pratique ou introuvable (`_echelleLue`, `:1016`). Un niveau ou une lettre déjà inscrits dans un résultat ne se retirent ni ne se changent (`refusDesNiveaux`) |
| « Changer de famille » ; à la création, le choix de la famille pose la pratique sur le groupe (`:1544`, `:1568`) | `groupesCours[].pratiqueId` (par `PratiqueManager.changerPratiqueActive`) | « Appliquer au cours actif », `index.html:6177` (`appliquerPratiqueAuCours`, `pratiques-gestion.js:2856`) | Oui | Le groupe a des productions (par standards : des niveaux inscrits) : « … sa pratique de notation ne change plus de famille. » La fiche n'a pas ce verrou |

### 1.2 Par spécifications

| Réglage | Champ enregistré | Où la fiche l'offre | Même champ ? | Quand l'écran le verrouille |
|---|---|---|---|---|
| « Tes paliers » : nom, note, nombre de productions acceptables par type (`:1527`, `:1241`) | `configuration.forfaits[]` (`lettre`, `note`, `travaux`) | « Forfaits », `index.html:5960` (`afficherForfaitsMat`, `pratiques-gestion.js:2604`) | **Oui** | La pratique porte `tableBundles` (le calcul le lit avant `forfaits`) : « La règle de cette pratique se change en vue étendue. » Voir § 3 |
| « Tes types de productions » : nom, ajouter, retirer (`:1528`, `:1223`) | `configuration.typesTravaux[]` | « Types de travaux », `index.html:5948` (`afficherTypesTravauxMat`, `:2467`) | **Oui** | Même verrou ; un type porté par des productions ne se retire pas, un nom qui rattacherait ou détacherait des productions est refusé |

### 1.3 Par standards

| Réglage | Champ enregistré | Où la fiche l'offre | Même champ ? | Quand l'écran le verrouille |
|---|---|---|---|---|
| « Tes cibles » : nom, critères, critère essentiel ; ajouter, retirer (`:1475`, `:1438`) | `ensemblesCibles` (un seul écrivain, `EnsemblesCibles.enregistrer`) ; la pratique le désigne par `configuration.ensembleCiblesId` | La fiche MONTRE les cibles (`index.html:6005`) et ouvre l'assistant pour les modifier (`modifierCiblesDansAssistantMat`, `pratiques-gestion.js:1972`) | **Oui** (même collection, même écrivain) | L'ensemble de cibles est introuvable. Retirer une cible qui porte des niveaux inscrits pose une question |
| « Tes niveaux » | l'échelle de la pratique | section « Par standards » de la fiche (lecture) ; l'assistant | Oui | **Toujours** en lecture à l'écran : « Ces niveaux se règlent en vue étendue. » |
| « Quels résultats comptent dans la note ? » (`:1477`, `:1465`) | `configuration.niveauRetenu` | `index.html:6015` (`poserRegleRetenuParStandardsMat`, `:1805`) | **Oui** (même question de confirmation, `confirmerChangementRegleRetenu`) | Aucun |
| « La note » : second seuil, notes finales | `configuration.doubleSeuil`, `.notesFinales` | `index.html:6020-6036`, `:5751` | Oui | L'écran les LIT seulement |

### 1.4 Ce que l'écran ne règle pas et que la fiche règle

Le nom, la description, la discipline, la licence ; l'affichage de la note ; « Notes finales » ; les deux blocs, leurs poids, la
répartition, la non-remise, le rangement de chaque production ; le minimum d'évaluations ; le seuil d'acceptabilité ; le détail
des jetons ; le second seuil ; la dénotation. Rien à faire ici : ce sont les réglages que les neuf phrases de l'écran renvoient
à la vue étendue.

---

## 2. La différence de modèle sur les niveaux (décrite, non résolue ici)

- **L'écran** règle les niveaux **dans une échelle propre à la pratique**. Elle naît avec la pratique (`_naitreEchelle`,
  `:1935`), ou elle est **copiée** au premier réglage quand la pratique lisait une échelle que d'autres lisent aussi
  (`_enregistrerNiveaux`, `:1780` ; `lueAilleurs`). L'échelle du trimestre n'est jamais modifiée. Après un changement de
  valeur, l'écran offre de mettre à jour les résultats déjà inscrits (`_lotAMettreAJour`, `:1803`).
- **La fiche** ne règle aucun niveau : elle **désigne** une échelle partagée du trimestre (`mat-echelle-id`). Les niveaux se
  règlent dans Conception › Échelles, et ce réglage vaut pour toutes les pratiques, productions et grilles qui lisent l'échelle.
- **Le champ commun** est le pointeur `configuration.echelleId` : les deux le lisent. Une pratique réglée à l'écran paraît dans
  la fiche avec l'échelle « Mes niveaux » choisie au menu ; choisir une autre échelle dans la fiche détache la pratique de sa
  copie, sans l'effacer.
- **Conséquence sur une note** (lu, non joué) : aucune tant qu'on ne change rien. Un résultat inscrit garde la valeur écrite
  à la saisie ; le tableau marque « ≠ » ceux dont l'échelle a changé.

**Ma recommandation** : ne pas porter l'éditeur de niveaux dans la fiche. La fiche garde le menu et gagne, à côté, un lien vers
l'échelle désignée dans Conception › Échelles. Critère : un seul éditeur de niveaux par vue, et l'échelle partagée reste le
modèle de la vue étendue, où des grilles la lisent. Ce que cette recommandation ne règle pas : modifier dans Conception ›
Échelles une échelle « Mes niveaux » n'offre pas la mise à jour des résultats que l'écran offre. C'est une décision sur ce
qu'un résultat déjà inscrit doit valoir, donc à Grégoire.

---

## 3. Ce que la relecture ajoute à la mesure

1. **Mesure § 3 I, confirmé à la lecture, et resserré.** Le calcul d'une pratique à deux blocs (`categories.actif`) lit
   `categories.selection.regle` (`lireModeleDeuxBlocs`, `pratique-registre.js:1183`), pas `portfolio.methodeSelection`. La fiche,
   en écrivant deux blocs, pose `methodeSelection: 'hybride'` : l'écran lit « autre » et n'offre rien. Le défaut ne touche donc
   que les pratiques qui portent `categories.actif` **avec** une méthode « meilleurs », « recents » ou « tous » (forme d'avant
   le 29 nov., import). Pour elles, `_reglable('regle')` (`vue-simple.js:1496`) offre un réglage que le calcul ignore. Temps 2.
2. **(a) n'est lu par aucun moteur de note.** `configuration.inscription` a deux lecteurs : le tableau
   (`tableau-notation.js:152`, `:170`) et l'écran simple. Il décide de la forme d'une case (un nombre ou un niveau) et de
   l'accès d'une cumulative au tableau. Ce que l'écran simple fait EN PLUS en le posant, c'est changer le type de la pratique,
   parce qu'il n'a pas de menu du type.
3. **(b) n'a d'effet que sur les reprises inscrites au tableau de la vue simple.** Son seul lecteur est le tableau
   (`tableau-notation.js:172`, `:915-916`), et « Inscrire une reprise » n'y est offert qu'en vue simple (`:162-171` ; mesure
   C3). Un jeton de reprise de la vue étendue remplace toujours l'original, quel que soit ce réglage.
4. **Le tableau lirait « en points » sur une pratique par spécifications** si le type d'une pratique en points était changé
   au menu de la fiche (`tableau-notation.js:155` ne regarde pas la famille). Possible aujourd'hui, rare ; le temps 2 le rend
   courant, donc il le garde.
5. **Trois formes de pratique pour lesquelles « se change en vue étendue » est faux** (§ 6).

---

## 4. Les trois cas d'arrêt

| Cas | Verdict | Motif |
|---|---|---|
| Un écart de plus que (a) et (b), qui demande un mot neuf ou une décision sur ce qu'une note veut dire | **Non** | Tous les autres réglages de l'écran ont leur champ dans la fiche (§ 1). Les cibles s'y modifient par l'assistant, ouvert depuis la fiche : même collection, aucun mot neuf. La différence sur les niveaux est exclue de l'arrêt par le mandat (§ 2) |
| Un réglage enregistré à deux endroits différents | **Non** | Le seul candidat est la règle sous deux blocs (§ 3, point 1) : c'est le constat I de la mesure, que le mandat range au temps 2 |
| (a) ou (b) ne peut pas entrer dans la fiche sans changer le calcul de pratiques déjà créées | **Non**, à une condition que je tiens (§ 5) | (a) : aucun moteur ne lit le champ. (b) : sans geste, la valeur lue reste « le meilleur des deux », comme aujourd'hui |

---

## 5. Ce que (a) et (b) feront dans la fiche : ce que je retiens pour le temps 2

**(a) « L'inscription des résultats »**
- Paraît pour les types « Cumulative » et « Hybride » de la fiche ; pas pour les spécifications, la dénotation ni les standards.
- Écrit **le champ seul** (`configuration.inscription`). Le type reste celui du menu « Type de pratique », que la fiche montre
  et que l'enseignant·e choisit. Supposition nommée : dans la fiche, « mêmes conséquences » veut dire le même champ et le même
  effet au tableau, pas le changement de type caché que l'écran fait faute de menu. L'inverse aurait fait basculer une
  pratique à deux blocs vers le calcul cumulatif sans que la fiche le dise.
- Même verrou que l'écran, par la même fonction : figée dès qu'un résultat existe.
- **Le cas d'acceptation, une cumulative née du « Modèle cumulatif »** : type cumulatif, pas de champ `inscription`. Choisir
  « En points » pose le champ ; le tableau l'accepte (`tableau-notation.js:152`). La note ne change pas de moteur (cumulatif).
- **Une cumulative qui a déjà des évaluations avec une grille** : le réglage est **figé**, rien ne s'écrit, aucune note ne
  bouge. Ce n'est donc pas un cas d'arrêt. Conséquence assumée : cette enseignante ne peut pas ouvrir le tableau à son groupe,
  et le message du tableau ne doit pas lui dire de choisir « En points ». Lu dans le code, non joué : lever le verrou pour ce
  cas ne changerait aucune note (le tableau refuse d'écrire sur une copie avec grille, `tableau-notation-donnees.js:235`, et le
  moteur cumulatif ne lit pas le champ). C'est le verrou de l'écran simple ; le lever est une décision de Grégoire.
- **Mot manquant** : pour une cumulative, l'état « pas en points » n'est pas « En niveaux » (le tableau la refuse), c'est
  « avec une grille ». L'écran simple n'a pas ce mot. Le temps 2 n'en invente pas : une case « En points » pour le type
  cumulatif, les deux choix « En points » et « En niveaux » pour le type hybride. Le mot est proposé au rapport.

**(b) « Quel résultat compte après une reprise ? »**
- Paraît quand la pratique offre des reprises (la famille déduite, comme l'écran) et qu'elle est de celles que le tableau
  accepte (hybride, ou cumulative en points). Verrou de l'écran : jetons réglés ailleurs.
- Même champ, même suite : s'il change, les cases qui portent déjà deux résultats sont marquées de nouveau
  (`remarquerLesPaires`), comme à l'écran. C'est une écriture dans les résultats, faite au geste de l'enseignant·e, jamais d'office.
- Limite à dire à Grégoire (§ 3, point 3) : en vue étendue, ce réglage ne gouverne aucun jeton de reprise.

---

## 6. Les neuf phrases « se règle en vue étendue » (mesure § 3 H), relues contre la fiche

| Phrase (`vue-simple.js`) | Vraie ? |
|---|---|
| `groupeMotAutres` (`:107`), `tableau.autreFamille` (`:315`) | Oui |
| `ciblesEtendue` (`:190`) : énoncés, poids, cibles terminales | Oui, par l'assistant ouvert depuis la fiche |
| `ciblesPoidsRegles` (`:198`) | Oui (un constat) |
| `niveauxCiblesAide` (`:201`) | Oui, par l'assistant |
| `noteCiblesSeuil` (`:204`), `noteCiblesFinales` (`:205`) | Oui (`index.html:6020`, `:5751`) |
| `pratiqueAutre` (`:308`) | Vraie, mais c'est l'un des deux messages du cas d'acceptation : le temps 2 lui donne un texte propre pour une cumulative qui n'inscrit pas en points |
| `regleAutre` (`:252`), employée à quatre endroits | **Vraie pour la règle** (deux blocs, « récentes parmi les meilleures »). **Fausse dans trois cas** : (1) des paliers sous la forme `tableBundles` : la fiche écrit `forfaits`, que le calcul ne lit pas alors (0 occurrence de `tableBundles` dans `pratiques-gestion.js`) ; (2) une échelle embarquée dans la pratique : la fiche écrit `configuration.echelleId`, le calcul lit l'échelle embarquée d'abord ; (3) une pratique sous l'ancienne forme `.config` : la fiche lit et écrit `configuration`. Les trois sont des formes d'import. Lu, non joué |

Ces trois cas sont du code étranger au lot : **inscrire et continuer** (issue 2). Ils sont repris au rapport.

---

## 7. Dispositions

| Constat | Disposition |
|---|---|
| (a) et (b) absents de la fiche | Temps 2 de ce lot |
| § 3, point 1 (la règle sous deux blocs) | Temps 2 de ce lot |
| § 3, point 4 (« en points » lu sur une pratique par spécifications) | Temps 2 de ce lot (garde de lecture au tableau) |
| § 2 (le modèle des niveaux) | Décrit ; recommandation donnée ; décision de Grégoire |
| § 5, le verrou d'une cumulative déjà évaluée avec des grilles | Assumé et dit ; décision de Grégoire s'il veut le lever |
| § 6, `regleAutre` fausse dans trois formes d'import | Inscrit au rapport (issue 2), non corrigé |
| § 3, point 3 ((b) sans effet sur les jetons de reprise ; mesure C3) | Inscrit au rapport ; mot proposé |

## 8. Ce que j'ai supposé

- « Les pratiques que l'écran sait créer » sont les quatre du mandat ; j'ai compté l'hybride en niveaux avec l'hybride, parce
  que l'écran le règle de la même façon.
- Rien de cet inventaire n'a été joué au navigateur : c'est une lecture du code. Les chemins du rapport le seront.
- Les numéros de ligne de la mesure ont glissé de deux à quatre lignes sur cette branche ; ceux d'ici sont relus.
