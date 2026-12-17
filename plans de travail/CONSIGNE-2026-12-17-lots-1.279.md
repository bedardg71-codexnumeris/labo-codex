# Consigne de codage – 1.279 (17 décembre 2026)

> Écrite par Claude (Opus), fil « Proposer le contenu de la 1.279 », sur main `a1e4b9de` (1.278.0 + relais).
> Codage : **Fable** (règle du projet). Une PR en **brouillon** par lot, vers `main`. Ni fusion, ni release, ni mise en ligne.
> Contenu de la 1.279 arrêté par Grégoire le 17 déc. (3 h 20 à 4 h 40, Toronto) : PR 159 (IPB par critère), PR 160 (légende des palettes), et les trois lots ci-dessous.
> Faits « lus » = lus dans le code, pas vus à l'écran. À vérifier par un banc avant de coder dessus.

## Règles communes

- Chaque lot part de `main` à jour. Banc Vitest pour le cœur pur, banc Playwright pour le geste (Chromium dans le nuage ; WebKit au verdict du Mac).
- Contre-épreuve : chaque essai neuf doit rougir sur `main` d'aujourd'hui.
- Tout texte d'écran neuf est listé dans le rapport du lot (numéroté), pour validation par Grégoire. Aucun emoji (règle du 16 déc.).
- Aucune écriture en masse dans les données d'un utilisateur. Tarir n'est pas réparer.
- Un rapport par lot dans `plans de travail/`, copie dans `/mnt/project-files/plan-1.279/`.

---

## Lot R – #978 : compter une intervention pour une absence (choix de l'utilisateur)

### Décisions de Grégoire
- 17 déc. 3 h 43 : #978 entre dans la 1.279.
- 3 h 45 : « Il faut laisser le choix à l'utilisateur » (compter ou non dans l'assiduité).
- 3 h 57 : « Oui » à ce geste : au passage d'une intervention à « Terminée », pour chaque participant·e qui a manqué une séance du cours, Luciole demande « Compter cette intervention pour l'absence du [date de la séance] ? ». L'utilisateur choisit la séance, ou répond « Non ». Avec une séance choisie, une présence facultative est écrite **à la date de cette séance**. Avec « Non », rien n'est écrit.
- Mots acceptés le 14 déc. 8 h 51 (#978, date corrigée) : « La date a changé. Reporter les présences au [nouvelle date] ? Celles du [ancienne date] restent ; retire-les à la main au besoin. » ; boutons « Reporter », « Pas maintenant ».

### Faits lus
- Depuis le 23 nov. (#1304), aucune intervention n'écrit de présence : la case, la question et l'écrivain (`transfererPresencesVersModule`, `ajouterPresencesIntervention`) sont retirés (commentaire en tête de `sauvegarderPresencesIntervention`, `js/interventions.js` ~1610). Passer à « Terminée » enregistre sans question (`nouveauStatut === 'completee'`, ~1578). Le mot affiché est « Terminée » depuis le 27 nov. ; la valeur reste `completee`.
- L'intervention porte `etudiants` (DA présents), `duree` (en périodes, 0,5 à 4), `date`, `groupeCoursId`.
- `calculerAssiduite` (`js/indices.js` ~200) ne compte que les dates de séances saisies. À une telle date, il additionne la présence régulière et les présences `facultatif: true` du même DA, **plafonnées** aux périodes de la séance (~282). Une présence facultative à la date d'une séance compense donc bien l'absence, sans dépasser 100 %. Même règle dans `calculerAssiduitePourAffichage` (~432).
- **PIÈGE** (`js/saisie-presences.js` ~1067-1103) : réenregistrer une séance retire **toutes** les fiches du DA à cette date (régulière et facultative) et n'en réécrit qu'une, avec les périodes du champ, marquée `facultatif` si une facultative existait. Une compensation écrite par le lot serait donc perdue, et la fiche régulière deviendrait facultative, au premier réenregistrement de la séance. Le lot doit corriger cela : une séance réenregistrée garde intactes les fiches de compensation.

### À coder
1. Au passage à « Terminée » (et seulement là), une fenêtre propose, pour chaque participant·e de l'intervention ayant une absence (totale ou partielle) à une séance saisie du cours de l'intervention, de compter l'intervention pour une de ces séances (choix d'une date dans une liste), ou « Non ». Une seule séance par participant·e. Aucun choix coché d'avance.
2. Écriture : une fiche `{ date: <séance>, da, periodesPresentes: <duree de l'intervention>, facultatif: true, coursId, interventionId }` dans `presences`. Marquer `interventionId` pour reconnaître la compensation (lecture, retrait, piège ci-dessus). Pas de doublon pour la même intervention et le même DA.
3. Date corrigée après « Terminée » : la question acceptée le 14 déc. (adaptée : voir supposition S2) ; les anciennes compensations restent.
4. Un·e participant·e ajouté·e après « Terminée » : la même question, pour lui ou elle seulement.
5. Le piège de la saisie (ci-dessus) : corrigé, avec banc.
6. Les textes « congé, absence motivée » de la fiche (contexte « Séance de rattrapage », bloc « Gestion des absences », infobulle `interv-gestion-absences`, notés au BACKLOG sous #1304) : les lister au rapport avec une proposition, **sans les changer**.

### Suppositions à faire valider (dire au rapport)
- S1. Seules les séances manquées **avant ou le jour** de l'intervention sont proposées ; la plus récente d'abord.
- S2. Le mot « complétée » des phrases du 14 déc. devient « terminée », mot de l'écran depuis le 27 nov.
- S3. Les périodes écrites = la durée de l'intervention ; le plafond par séance du calcul fait le reste.

### Bancs attendus
Compensation qui fait monter A ; « Non » n'écrit rien ; plafond à 100 % ; réenregistrer la séance garde la compensation ; date corrigée ; participant·e ajouté·e ; stock d'avant le 23 nov. intact.

---

## Lot N – #1353 : le non-remis réglable dans la fiche de la pratique

### Décision de Grégoire
17 déc. 3 h 59 : « Oui », dans la 1.279. Mêmes mots que l'étape « Un travail non remis » de l'assistant.

### Faits lus
- Assistant : étape `non-remis-cumulative` (`js/wizard-pratique-v2.js` ~883-905), condition `typePratique === 'sommative'`, champ `sortNonRemis` (`zero` « Il compte pour 0 », `ecarter` « Il sort du calcul »), écrit dans `configuration.sortNonRemis` ; lecture par `window.sortNonRemisDeLaPratique(configuration, typeCanon)` ; valeurs permises `window.SORTS_NON_REMIS`. Sans règle écrite : « 0 », rien écrit si l'on n'y touche pas.
- Fiche (Conception › Pratiques, `js/pratiques-gestion.js`) : le patron voisin de la copie non recevable (#1176) : `poserSortNonRecevableMat` (~2560), `relireSortNonRecevableMat` (~2575), `appliquerSortNonRecevableMat` (~2587, écrit au geste seulement, ~2867), `choisirSortNonRecevableMat` (~2595).

### À coder
Le même réglage dans la fiche, sur ce patron exact (poser, relire quand la famille change, écrire au geste seulement), visible dans les mêmes familles que l'assistant. Mêmes libellés et descriptions que l'assistant. Bancs : lecture d'une pratique sans règle (« 0 », rien écrit), choix « Il sort du calcul » écrit et relu, l'assistant rouvert montre le choix de la fiche.

---

## Lot T – Tampons : jamais effacés, figés à l'export du PDF

### Décisions de Grégoire (17 déc.)
- 4 h 33-4 h 36 : quand il précise des tampons en pleine correction, **tout le groupe de l'évaluation en cours** suit la nouvelle version (pas la moitié ancienne, la moitié neuve) ; les **évaluations antérieures** ne doivent pas changer.
- 4 h 38 : il verrouille après chaque évaluation, donc le verrouillage n'est pas la frontière. « Une copie antérieure est une copie qui a été figée dans un PDF, exportée et remise sur Léa. »
- 4 h 39 : règle acceptée : **à l'export du PDF, la copie fige le nom, le dessin et la phrase de chacun de ses tampons** ; ensuite plus rien ne bouge sur elle. Une copie verrouillée non exportée suit les réglages du moment.
- 4 h 39 : dans la 1.279, seulement (T1) ne plus effacer un tampon supprimé et (T2) figer à l'export. La 1.280 prendra : la bibliothèque qui montre tout, le stock des copies déjà remises, « Retrouvés », « Réinitialiser ».
- Remplace le § 4 (« le verrouillage fige ») du plan `plans de travail/PLAN-2026-11-02-tampons-tous-dans-la-bibliotheque.md`. Le reste du plan (modèle de données § 2) sert de guide.

### Faits lus (main a1e4b9de)
- Enregistrer la fenêtre des tampons (`js/travaux-outils.js` ~4240-4262) reconstruit `tamponsPersonnalises` à partir des rangées affichées : « Supprimer » (`supprimerTamponRetroObs`, ~4399, retire la rangée) efface donc la définition. Supprimer une catégorie à soi (`supprimerCategorieRetroObs`, ~4537) emporte ses tampons. Après rechargement, un tampon sans définition n'a plus d'image (les images ne sont chargées que pour le catalogue, ~1851) et disparaît de la copie.
- « Réinitialiser » (`reinitialiserRetroObservations`, ~4282) efface `tamponsPersonnalises`, `personnalisationObservations` (images, noms repris) et `retroactionsObservations` (phrases). L'import (~4790-4836) remplace `tamponsPersonnalises`.
- Depuis la 1.275 (lot A des traces), un registre `tamponsRetires` (~1211) garde nom, catégorie et critère d'un tampon retiré, pas son image ni sa phrase.
- Déjà fait : PR 136 (retirer un intégré de la palette ; « Utiliser » démasque).
- L'export du PDF marque la copie par `travauxStockage.marquerExporte(fichierId)` (`js/travaux-stockage.js` ~1290 : `blobStatut: 'exporte'`, `dateExport`) ; appelants : `js/travaux-export-pdf.js` 155, 954, 1457 ; `js/travaux-archivage.js` 762, 845. Marque fiable depuis le 16 sept. 2026 (#892).
- Lecteurs à faire passer par le résolveur : l'écran et le PDF (`getImageAutocollant`, nom, teinte ; `travaux-export-pdf.js` ~403), la synthèse (`synthese-retroaction-data.js` ~770, ~802), la rétroaction (`observationsDesTampons`, `travaux-outils.js` ~1578 ; `evaluation-retroaction.js` ~212, ~804).
- La 1.278 (PR 156) a changé dessins, noms et phrases des tampons fournis à identifiant constant : toutes les copies, déjà remises comprises, montrent déjà le nouveau jeu. Hors de ce lot (stock, 1.280).

### T1 – Un tampon supprimé n'est plus effacé
Supprimer un tampon à soi, supprimer sa catégorie, « Réinitialiser », importer : la définition (nom, catégorie, image, phrase) reste en base ; le tampon sort de la palette (masqué, `elementsMasques`). Il reste peint sur les copies, à l'écran et au PDF, après rechargement. Les mots du menu « Supprimer » sont à proposer (le plan du 2 nov. proposait « Retirer de ma palette » et la phrase « Un tampon retiré reste dans ta bibliothèque et sur les copies où tu l'as posé. ») ; les soumettre au rapport, ne pas les figer.

### T2 – Figer à l'export du PDF
- À chaque `marquerExporte`, écrire dans l'évaluation de la copie (ou dans la métadonnée de la copie : choisir et justifier au rapport) un figé `{ date, tampons: { <id>: { nom, phrase, categorie, nomCategorie, image } } }` pour les seuls tampons posés sur cette copie. `image` : nom de fichier pour un fourni non repris, donnée de l'image sinon.
- Un seul résolveur : copie exportée → son figé ; sinon → réglages du moment. Écran, PDF, synthèse et rétroaction y passent.
- Le figé voyage avec le codex et la Réserve (banc aller-retour).
- **S4 TRANCHÉE (Grégoire, 17 déc. 7 h 20, « oui bonne idée »)** : **ré-export** d'une copie (déverrouillée, retouchée, réexportée) : les tampons déjà figés gardent leur figé ; les tampons neufs sont figés avec les valeurs du moment. (Question 2 du plan du 2 nov., option A.)
- Supposition S5 : les traces d'apprentissage du profil (`tamponSuivi`) ne changent pas dans ce lot (lecture par identifiant) ; le dire au rapport.
- Les copies déjà exportées avant la 1.279 n'ont pas de figé et continuent de suivre les réglages : stock de la 1.280. Rien n'est écrit chez l'utilisateur au chargement.

### Bancs attendus
Supprimer puis recharger : le tampon reste peint (écran, PDF) ; Réinitialiser et importer : idem. Copie exportée : renommer, changer le dessin et la phrase d'un tampon → rien ne bouge (écran, PDF régénéré, synthèse, rétroaction) ; copie verrouillée non exportée → tout suit. Ré-export (S4, tranchée). Codex aller-retour.
