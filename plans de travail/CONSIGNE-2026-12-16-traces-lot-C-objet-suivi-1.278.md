# Consigne de codage : traces d'apprentissage, lot C (1.278) : un seul moteur sur l'objet suivi

Version 2 (QD1-QD3 réglées), 16 déc. 2026, fil « Écrire la consigne de codage de la 1.278 » (Opus). Pour un fil de codage **Fable** (`claude-fable-5-2`), règle de Grégoire du 10 déc. (codage avec Fable ; cadrage et vérifications avec Opus).
Mesuré en lecture sur la branche `assemblage/1.277.0-2026-12-16` = `de18a13d1` (1.277.0, lot B compris, PR 147). Rien n'est codé.

**Le codage ne démarre qu'une fois la 1.277.0 en ligne.** Partir alors du `main` qui la porte et le noter au rapport.

Sources à lire avant de coder :
- `/mnt/project-files/plan-1.278/CADRAGE-lot-C-objet-suivi.md` (QC1-QC5 tranchées le 14 déc.) ;
- `plans de travail/CONSIGNE-2026-12-15-traces-lot-B-observer-criteres-1.277.md` et `RAPPORT-2026-12-15-traces-lot-B.md` (ce que le lot B écrit) ;
- `/mnt/project-files/plan-1.275/CADRAGE-profil-categorie-suivie.md` (Q6, Q7).

## 0. Ce qui est décidé

- **Q7** (14 déc., 9 h 14) : force = niveau retenu au seuil de maîtrise ou plus ; défi = sous le seuil minimal de réussite ; entre les deux = en progression ; une trace sans niveau ne pèse pas.
- **QC1** : en cumulative et en hybride, le niveau retenu d'un critère est **le plus récent**.
- **QC2** : le nouveau calcul **remplace l'ancien pour tout le monde**, avec la mention « à l'essai » à l'écran ; aucun réglage pour revenir en arrière.
- **QC3** : le dépistage suit **dans la 1.278** : patterns et paliers RàI, signalements du tableau de bord, critères ciblés des interventions lisent le nouveau défi.
- **QC4** : **tous les critères du cours, reconnus par leur nom**, quelle que soit la grille (comme Q6). La grille de référence du dépistage cesse d'être une condition de Forces et défis.
- **QC5** : une échelle sans ses repères, ou un critère en points sans niveau : **« sans repère »** ; ni classement ni défi, et le dépistage ne s'en sert pas. Aucun repli sur l'ancien seuil en pourcentage.
- Lot B (QB2) : une observation sur un critère n'a **jamais** de niveau. En cumulative et hybride, seules les copies donnent un niveau ; les observations se comptent sans peser.
- QD1-QD3 (16 déc.) : réglées, au § 9.

## 1. Ce que le code fait aujourd'hui (faits mesurés sur de18a13d1)

1. **Le diagnostic** : `diagnostiquerForcesChallenges(moyennes, seuil)` (`js/profil-etudiant-calculs.js:1314`) lit les critères **surveillés de la grille de référence** (`obtenirGrilleReferenceDepistage`, `criteresSurveillesParDepistage`), prend leur moyenne 0-1 et la compare à **un** seuil (`obtenirSeuil('defiSpecifique')`, 0,70 par défaut, `js/interpretation-config.js:44`). Rend `{ forces, defis, principaleForce, principalDefi, moyennesCriteres }` ; chaque entrée porte `nom, cle, score, ponderation, niveauSOLO`. Pas d'état « en progression ». Sans grille de référence : tout vide.
2. **Les moyennes** : `calculerMoyennesCriteres(da)` (`:972`, toutes les copies qui comptent, sans la production diagnostique #1055, sans copie non recevable #1228) et `calculerMoyennesCriteresRecents(da)` (`:1019`, les 6 dernières, utilisé en « Par standards »). Les deux passent par `_moyennesCriteresDepistage` (`:924`) et `scoreCritereEvaluation` (`:615`) : **les points d'abord** (`points / ponderation`), le niveau sinon (#739).
3. **Un critère en points garde aussi un niveau** : quand l'échelle se résout, `niveauDeduitDesPoints` (`js/evaluation-calcul.js:1736`) écrit le code déduit dans `evaluation.criteres[].niveauSelectionne` (lot 3, « le niveau déduit part avec les points »). Sans échelle, pas de niveau déduit (#941 S1). Donc « en points sans niveau » (QC5) = sans échelle résolue, pas « noté en points ».
4. **La zone d'un code existe déjà, c'est Q7** : `zoneDuNiveau(code, echelleId)` (`:354`) et `zoneDuCodeDansNiveaux(code, niveauxRanges, echelle)` (`:286`) rendent `'acquis'` (≥ `seuilMaitrise`), `'signale'` (≥ `seuilSuffisance`), `'priorite'` (dessous) ou `null` (refus : échelle introuvable, code étranger, aucun repère). Exportées sur `window`. **Écart avec QC5 à trancher par le codeur selon § 3.2** : avec un seul repère, elles répondent quand même.
5. **Le niveau retenu en « Par standards »** : `NoteCibles.lireEleve(configuration, da, liste)` (`js/pratiques/note-cibles.js:385`) rend `retenue.lignes[]` par cible (`niveau`, `rang`, `sansDonnee`, `regle`) avec la règle de la pratique (`lireRegleRetenu` : « meilleur » ou « récent ») et l'échelle de la pratique. `retenirDansLHistorique` (`:203`) en est le cœur pur, mais suppose **une** échelle (`ordreDeLEchelle`).
6. **En cumulative, chaque copie a SA propre échelle** (`evaluation.echelleId`, #529). Deux copies d'un même critère peuvent ne pas partager d'ordre : `retenirDansLHistorique` ne s'y applique pas tel quel.
7. **Les critères du cours** : `CriteresDuCours.lister({ productions, grilles, evaluations })` (`js/pratiques/criteres-du-cours.js`, lot B) rend `{ id: cleCritere(nom), etiquette, criteres: [] }`, réunis par `cleCritere`, ordre de la grille la plus employée. `ObserverCriteres.criteres()` (`js/observation-criteres.js:91`) l'appelle avec les données du trimestre.
8. **Les observations du lot B** : clé `inscriptionsCibles`, `ensembleId` = `InscriptionsCibles.ensembleDesCriteres(<groupe-cours>)`, `cibleId` = `cleCritere(nom)`, `niveau: null`. Pour les lire : `ObserverCriteres.ensemblesDuCours()` (`:76`, tous les groupes-cours du cours actif, plus le repli sur le cours).
9. **Les lecteurs du diagnostic** :
   - Forces et défis du profil : `_genererBlocForcesDefisSRPNF(da)` (`js/profil-etudiant-sections-affichage.js:3450`), barres de moyenne par critère de la grille de référence (`criteresDeLaGrillePourAffichage`, `_calculerMoyennesComparativesSRPNF`) ; message « Configuration requise » sans grille de référence. À `:4007-4021`, un `diagnostic` et un `obtenirCouleurBadge` calculés dans `genererSectionPerformance` : **vérifier s'ils sont lus** ; s'ils ne le sont pas, les retirer (code mort).
   - Pattern RàI : `determinerNiveauRaiPedagogique(da, ligneSimulee)` (`:1998`) → `_besoinDesCopies(indices3Derniers, diagnostic, bornes)` (`:2210`) → `identifierPatternActuel(performance, diagnostic.principalDefi !== null, bornes)` (`:1724`). Le champ `defi` du besoin = `principalDefi.nom`.
   - Palier 3 : `_fondationEnDifficulte(moyennes, ligne)` (`:1936`) = un critère **de fondation** de la grille de référence (`criteresSuiviFondations`, `js/profil-etudiant-helpers.js:871`, niveau SOLO `multistructurel` par défaut) dont la moyenne est sous la ligne de réussite. Dans `classerNiveauAuCritere` (`:1832`), il fait passer une note sous la ligne du **niveau 2 au niveau 3**.
   - Cible d'intervention : `determinerCibleIntervention(da)` (`:2428`) nomme `principalDefi` avec `nommerDefiAvecSOLO`.
   - Interventions : le compte « en défi » par critère à cocher (`js/interventions.js:1363-1395`) recalcule `calculerMoyennesCriteres(da) < obtenirSeuil('defiSpecifique')` de son côté.
   - Outil console #1322 : `js/rapprochement-criteres-mesure.js:65-73` (lecture seule).
   - Lecteurs **indirects** (ils passent par `determinerNiveauRaiPedagogique` ou `determinerCibleIntervention`) : `tableau-bord-apercu.js`, `etudiants.js`, `snapshots.js`, `profil-etudiant-actions.js`, `parcours-lire-ta-classe.js`, `entites/signalement-depistage.js`, `pratiques/pratique-pan-specifications.js`.
10. **Ce qui reste sur les moyennes, hors du diagnostic** : la Progression par critère (`profil-etudiant-helpers.js:947`), le bilan avant/après d'une intervention et ses instantanés (`interventions.js:1159`, `:1444`, `:1563`), le suivi des fondations IPB (`diagnostiquerSuiviApprentissage`), le graphique des critères. **Le lot C ne les touche pas** (§ 5).
11. Le réglage du seuil de défi vit dans Préférences (`js/preferences-v2.js:244`, `:441-469`, `defiSpecifiqueChoisi`). Après le lot C, ses seuls lecteurs restants seraient la couleur morte de `:4013` (si elle l'est) et l'outil #1322. Voir QD3.
12. Les `detecterDefis` propres aux pratiques (`pratique-configurable.js`, `pratique-sommative.js`, `pratique-pan-specifications.js`, et `_diagnostiquerForcesChallenges` de `pratique-pan-standards.js:812`, gardé par la sentinelle #824) : **hors du lot** (cadrage, fait 7).
13. Bancs qui appellent le diagnostic ou en tranchent le corps (attentes à revoir, pas à « réparer » à l'aveugle) : `sentinelle-lot-B-739-740-critere-lu-une-seule-fois`, `sentinelle-1117-solo-suit-le-reglage`, `sentinelle-553-cle-de-critere-nom-entier`, `sentinelle-552-cible-independante-du-critere-de-langue`, `sentinelle-lot-C-744-822-905-un-seul-palier`, `en-consolidation-1084`, `audit-onglet-suivi-2026-09-05`, `audit-pratique-de-notation-2026-09-05`, `refactor-profil-etudiant`, `sentinelle-824-chemins-morts-retires`, `sentinelle-lot-A-737-741-718-738-les-memes-copies-partout`, `carte-rai-defi-echappe-1197`, `sentinelle-542-3c3-depistage-sans-seuils`, `sentinelle-542-a2-a3-depistage-non-muet` ; Chromium : `tests/integration/je-regarde-lire-ta-classe-2026-11-22.spec.js`.

## 2. Le choix technique retenu

- **Un module pur neuf**, `js/pratiques/objet-suivi.js` (`window.ObjetSuivi`), sans lecture du stockage : on lui donne ce qu'on a lu, comme `CriteresDuCours`.
- **Le niveau retenu d'un critère (cumulative, hybride, spécifications, sommative)** : la **copie la plus récente** qui porte pour ce critère un code lisible dans **sa propre échelle** (date `dateEvaluation`, puis `dateCreation`, puis l'horodatage). Sa zone se lit **dans cette échelle** (`zoneDuCodeDansNiveaux` avec l'échelle de la copie). Écart nommé au cadrage, qui disait « passe par `retenirDansLHistorique` » : cette fonction suppose une seule échelle (fait 6). En « récent », prendre la dernière trace lue suffit ; le codeur peut réutiliser `retenirDansLHistorique` copie par copie s'il le juge plus sûr, et le dit au rapport.
- **En « Par standards »** : un objet par cible de l'ensemble de la pratique, niveau retenu = `NoteCibles.lireEleve(...).retenue.lignes[]` tel quel (règle de la pratique, « meilleur » ou « récent » ; QC1 ne vaut que pour cumulative et hybride). Zone dans l'échelle de la pratique. Une cible `sansDonnee` = « sans repère ».
- **Les trois états et le refus** : `force` (`acquis`), `progression` (`signale`), `defi` (`priorite`), `sansRepere` (`null`, ou aucun niveau lu).
- **Les observations du lot B** paraissent dans l'historique de l'objet (compte, date de la dernière), jamais dans le niveau retenu.
- `diagnostiquerForcesChallenges` **garde son nom et sa forme de retour** (pour ses huit lecteurs), mais son corps lit l'objet suivi : `forces`, `defis`, `principaleForce`, `principalDefi`, plus `progression` et `sansRepere` (neufs). Sa signature change : elle reçoit `da` (et non plus des moyennes). Recenser tous les appels (`grep`) et les mettre à jour, bancs compris. Si le codeur juge plus propre une fonction neuve (`diagnostiquerObjetSuivi(da)`) et le retrait de l'ancienne, il le peut, à condition qu'**aucun** appel ne reste sur l'ancien calcul ; le dire au rapport.

## 3. Le travail, dans l'ordre

### C1. Le lecteur de l'objet suivi (pur, sans écran)

3.1. `ObjetSuivi.lire({ da, pratique, evaluations, productions, grilles, echelles, inscriptions, ensemblesCriteres, configurationCibles })` → `{ mode: 'criteres'|'cibles', objets: [...] }`. Chaque objet :
`{ id, nom, etat: 'force'|'progression'|'defi'|'sansRepere', raison, retenu: { code, nom, date, source } | null, traces: { copies, observations, conversations }, derniere: date|null, niveauSOLO }`.
- Mode critères : la liste vient de `CriteresDuCours.lister` (QC4). Copies = celles qui comptent, même filtre que `calculerMoyennesCriteres` (`evaluationEntreDansLaNote`, pas `evaluationNonRecevable`, sans production diagnostique). Un critère réglé « Aucun » au menu SOLO reste hors du dépistage (#740) : il garde sa ligne au profil mais `sansRepere` côté dépistage (le dire, banc à l'appui).
- `niveauSOLO` : celui du critère dans la grille de la copie retenue (par `production.grilleId`), défaut `multistructurel` comme aujourd'hui.
- Mode cibles : § 2.
- `raison` dit pourquoi un objet est `sansRepere` : `aucun-niveau`, `echelle-sans-reperes`, `code-hors-echelle`, `echelle-introuvable`. Le texte montré vient de `MOTS`.

3.2. **Un seul repère sur deux** (cas limite, rare) : la lecture fidèle à Q7 est retenue, plus stricte que `zoneDuCodeDansNiveaux` :
- maîtrise seule : `force` au-dessus, `sansRepere` en dessous (on ne sait pas où commence le défi) ;
- suffisance seule : `defi` en dessous, `sansRepere` au-dessus (on ne sait pas où commence la force).
Écrire la règle dans le module, pas dans `zoneDuCodeDansNiveaux` (l'éditeur d'échelle et le bilan l'utilisent). Supposition nommée au rapport.

3.3. **L'ordre** à l'intérieur d'un état (pour `principalDefi`) : le rang du niveau retenu le plus bas d'abord (défis) ou le plus haut (forces), puis la pondération du critère dans la grille de la copie retenue, puis le nom. Supposition nommée.

Bancs (§ 6, B-OS) seulement. Aucun écran ne change à ce pas : pousser un commit à part.

### C2. Forces et défis lit l'objet suivi, « à l'essai »

- `_genererBlocForcesDefisSRPNF` est remplacé (QD2 réglée) : **trois listes**, Forces, En progression, Défis, puis « Sans repère » replié, une ligne par critère (ou cible) : nom, niveau retenu (nom du niveau de l'échelle), date de la dernière trace, compte des traces (copies, observations). Plus de barre de moyenne dans cet onglet (la Progression par critère et le graphique la gardent).
- Une marque « à l'essai » visible en tête de l'onglet, avec une phrase qui dit la règle (dernier niveau, seuils de l'échelle). Texte en `MOTS`, au fichier TEXTES.
- Le message « Configuration requise » (grille de référence) disparaît de cet onglet : QC4 l'a rendue inutile ici. Un cours sans critère, ou sans aucune copie notée : une phrase qui le dit.
- En « Par standards », l'onglet montre les cibles. `profil-cibles.js` ne change pas.
- Couleurs : les jetons existants des zones (chercher ce que le bilan et le tableau des cibles emploient pour `acquis` / `signale` / `priorite`), clair et sombre, jamais une couleur en dur.

### C3. Le dépistage lit l'objet suivi

- `determinerNiveauRaiPedagogique` et `determinerCibleIntervention` : le `diagnostic` vient de l'objet suivi ; `aUnDefi` = au moins un objet `defi`. `identifierPatternActuel` et la performance des N derniers artefacts ne changent pas.
- `_fondationEnDifficulte` : un objet `defi` dont le `niveauSOLO` est une fondation (règle de `criteresSuiviFondations`, réglage `etiquettesSOLOLuesParDepistage` compris). Le paramètre `ligne` ne sert plus (le défi est déjà « sous le seuil minimal ») : **sauf** quand `ligneSimulee` est fournie (sensibilité du réglage) : mesurer qui l'appelle et garder un comportement honnête (le dire au rapport). En « Par standards » (QD1 réglée) : Forces et défis et le « a un défi » du pattern lisent les cibles, mais la fondation en difficulté se lit sur les **critères des copies** (le même lecteur en mode critères), puisqu'une cible n'a pas de niveau SOLO ; sans copie notée, pas de palier 3 par cette voie.
- Interventions (`interventions.js:1363-1395`) : le compte « en défi » par critère lit l'objet suivi, par `cleCritere`. Le bilan avant/après et les instantanés restent sur les moyennes (hors lot).
- `nommerDefiAvecSOLO` reçoit un objet qui porte `nom` et `niveauSOLO` : vérifier la forme.
- L'outil #1322 suit (lecture seule).
- **Mesurer et dire au rapport** l'effet sur la démo : nombre d'élèves dont le pattern ou le palier change, avant et après (un script de console ou un banc qui compare). C'est le chiffre que Grégoire lira en premier.

### C4. Le réglage du seuil de défi

QD3 réglée : retirer le champ de Préférences et sa lecture ; garder la valeur enregistrée intacte (aucune écriture), et `obtenirSeuil('defiSpecifique')` exporté tant qu'un lecteur hors lot (pratiques, § 1 fait 12) le lit. Mesurer d'abord ses lecteurs.

### C5. Textes

Tous les mots neufs dans `MOTS` (aucun texte en dur), regroupés dans `plans de travail/TEXTES-2026-12-<jour>-traces-lot-C.md`, numérotés C-T1, C-T2…, marqués PROPOSÉS. Tutoiement, guillemets français, « étudiant·e ». À prévoir au moins : la marque « à l'essai » et sa phrase, les titres des trois listes et de « Sans repère », les quatre raisons, la phrase d'un cours sans critère, le libellé du compte des traces.

### C6. Aide et Nouvelles

- Chercher l'aide qui décrit Forces et défis, le défi spécifique ou le seuil de défi (`grep` dans les fichiers d'aide et les parcours : « défi spécifique », « seuil de défi », « grille de référence »). Proposer les retouches au fichier TEXTES ; ne pas les fusionner sans validation.
- Une ligne de Nouvelles PROPOSÉE au rapport, pas dans `changelog-data.js` (l'assemblage s'en charge).

## 4. Pièges connus

- **Sentinelle anti-cache** : chaque fichier touché change son jeton `?v=` ; la sentinelle reste rouge jusqu'à `scripts/release.mjs --build-only` à l'assemblage. Ne pas la « corriger » à la main. Un fichier neuf (`objet-suivi.js`) s'ajoute à `index.html` avec son jeton, dans l'ordre de chargement (après `note-cibles.js`, `criteres-du-cours.js`, `profil-etudiant-calculs.js` s'il en dépend ; mesurer).
- **sentinelle-825** (pack démo touché sans release) : rouge attendu si la démo change, levé par la release. Ne pas réparer.
- **Hook pre-push** (sentinelles de release) : s'il bloque, le dire au rapport, ne pas le contourner sans le dire.
- **Cliquet de complexité** (421) : `profil-etudiant-calculs.js` est déjà long ; le module neuf porte la logique, les appelants ne font que lire.
- **Bancs qui tranchent du code par chaînes** (`tranche(calculs, 'function diagnostiquerSuiviApprentissage(', 'function diagnostiquerForcesChallenges(')`) : déplacer ou renommer une fonction les casse. Les mettre à jour sur ce qu'ils protègent, le dire au rapport.
- Le cache de lecture (`jetonCacheLecture`, `_lireLesCopiesDuDepistage`) : le dépistage tourne sur toute la classe. Lire évaluations, grilles, échelles et inscriptions **une fois** par lot, pas par élève ; mesurer le temps du tableau de bord sur la démo avant/après et le dire.
- Mode simulation (`obtenirDonneesSimulationOuNull`) et espace `demo_` : tout passe par `obtenirDonneesSelonMode` et `db`, jamais une clé réelle.
- WebKit ne tourne pas dans le nuage : verdict sur le Mac, au premier plan, à l'assemblage. Chromium dans le nuage peut être refusé (cdn.playwright.dev, 16 déc.) : le dire s'il l'est.
- Sécurité : tout texte par `echapperHtml` ; aucun handler inline.

## 5. Hors du lot

- Les `detecterDefis` et `identifierPattern` propres aux pratiques (fait 12).
- La Progression par critère, le graphique des critères, l'IPB et le suivi des fondations, le bilan avant/après des interventions et leurs instantanés : ils restent sur les moyennes.
- Le profil des cibles (`profil-cibles.js`), le niveau retenu et la note « Par standards » : aucun changement de note.
- Observer dans les services (lot à part, sans version).
- `porteursDeResultats` (`vue-simple.js` ~647, trouvaille du lot B) : ne pas toucher ; le noter s'il gêne.

## 6. Bancs à écrire (Vitest)

- **B-OS** (C1) : un critère avec trois copies de niveaux différents → le plus récent retenu ; deux copies avec deux échelles différentes → zone lue dans l'échelle de chacune ; « Structure » / « structure » réunis, « Structure du texte » à part ; critère en points avec niveau déduit → classé par le niveau ; sans échelle → `sansRepere` `aucun-niveau` ; échelle sans repères → `echelle-sans-reperes` ; un seul repère (§ 3.2, les deux cas) ; observations comptées, sans effet sur le retenu ; copie non recevable, remplacée, diagnostique : ignorées ; « Par standards » : cible au retenu de la pratique (« meilleur » et « récent »), cible sans donnée → `sansRepere`.
- **B-FD** (C2) : HTML de l'onglet, trois listes et « Sans repère », marque « à l'essai », texte échappé, aucun message de grille de référence.
- **B-RAI** (C3) : pattern « Défi spécifique » seulement avec un objet `defi` ; « Stable » quand tous sont `progression` ou `force` ; palier 3 par fondation en défi ; aucun défi quand tout est `sansRepere` (QC5).
- **B-INT** : compte « en défi » des interventions par l'objet suivi.
- Mettre à jour les bancs du § 1 fait 13 sur ce qu'ils protègent ; ne retirer un banc que s'il ne protège plus rien, et le dire.
- Garder vert : toute la suite Vitest ; Chromium comme simple indice sur `je-regarde-lire-ta-classe`.

## 7. Livrables du fil de codage

- Branche `lot/traces-lot-c-1.278`, PR en **brouillon**, ni fusion ni mise en ligne. C1 en commit à part, avant C2 + C3.
- Rapport `plans de travail/RAPPORT-2026-12-<jour>-traces-lot-C.md` : ce qui est fait, règles retenues (§ 3.1-3.3), suppositions nommées, écarts à cette consigne, **effet mesuré sur la démo** (patterns et paliers qui changent), temps du tableau de bord, résultats Vitest.
- Fichier TEXTES (C5). Captures clair et sombre de l'onglet Forces et défis (cumulative et « Par standards »), copiées dans `/mnt/project-files/traces-1.278/`.
- Notifier Grégoire seulement s'il est requis (blocage ou question).

## 8. Questions à Grégoire (une à la fois, dans cet ordre)

- **QD1** : en « Par standards », d'où vient le palier 3 « fondation en difficulté » ? **Réglée** : des critères des copies (§ 9).
- **QD2** : que deviennent les barres de moyenne de l'onglet ? **Réglée** : trois listes à leur place (§ 9).
- **QD3** : le réglage « seuil de défi » des Préférences, devenu sans effet ? **Réglée** : le retirer (§ 9).

Toutes les questions du lot C sont tranchées (16 déc., 5 h 45, Toronto).

## 9. Réponses

- QD1 (16 déc., 5 h 44, Toronto) : **des critères des copies**. En « Par standards », Forces et défis montre les cibles ; le palier 3 se lit sur les critères de fondation des copies (dernier niveau, sous le seuil minimal).
- QD2 (16 déc., 5 h 45, Toronto) : **trois listes à la place des barres** : Forces, En progression, Défis, et « Sans repère » replié ; nom, dernier niveau, date, nombre de traces. La Progression par critère garde les moyennes.
- QD3 (16 déc., 5 h 45, Toronto) : **le retirer**. Le champ quitte les Préférences ; la valeur enregistrée reste intacte (aucune écriture), lue seulement si une pratique hors lot la lit encore.
