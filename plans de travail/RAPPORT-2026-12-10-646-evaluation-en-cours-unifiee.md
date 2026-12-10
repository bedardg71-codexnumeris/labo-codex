# Rapport – #646, `evaluationEnCours` n'a plus qu'un emplacement (10 déc. 2026)

Session 4 du plan de la nuit du 9 au 10 déc. (`PLAN-sessions-de-la-nuit.md`), mise en pause le 9 à 21 h 02, reprise le 10 à 8 h 46 (Toronto).
Branche `correctif/646-evaluation-en-cours-unifiee`, partie de `3e79f2d5` (sommet de la 1.270 au moment du plan). Rien de fusionné, rien au changelog, PR en brouillon. Le Mac n'a pas été sollicité : Vitest et Chromium dans le nuage, **WebKit non vu**.

Décision de départ : Grégoire, 9 déc., 18 h 07, « Prouver puis corriger cette nuit » (`js/config.js`, zone protégée, pour ce seul défaut).

## 1 · Ce qui change pour l'usager

- Sans copie ouverte, « Verrouiller » puis « Déverrouiller » aussitôt déverrouille. Avant : « Impossible de modifier une évaluation verrouillée » (#1064, point 1).
- Sans copie ouverte, une évaluation déjà enregistrée s'ouvre comme avec une copie : le bouton du verrou montre son état, une évaluation verrouillée arrive en lecture seule, les jetons appliqués s'affichent. Avant, le formulaire paraissait modifiable et c'est l'enregistrement qui refusait.
- Trois effets sur une note AFFICHÉE, dans des cas précis : partie 4. Ils reviennent à Grégoire avant toute fusion.

## 2 · La preuve, puis la correction

**Le rouge d'abord** (commit `c68da03`, sur le code de `3e79f2d5`, Chromium) : `tests/integration/evaluation-646-un-seul-emplacement.spec.js`, 3 essais rouges sur 3.

1. Fait de langage : `'evaluationEnCours' in window` rend faux ; écrire `window.evaluationEnCours` ne se lit pas par le nom nu, et l'inverse non plus.
2. Sans copie, « Évaluer » depuis la Liste : le nom nu porte l'élève, `window.evaluationEnCours` est absent.
3. #1064 (1) : verrouiller, déverrouiller aussitôt → « Évaluation verrouillée | Impossible de modifier une évaluation verrouillée », et l'évaluation reste verrouillée.

**La correction** (commit `a8d13db`) :

- `js/config.js` : `let evaluationEnCours = null` devient `var evaluationEnCours = null`, et son commentaire dit pourquoi. C'est le seul changement de la zone protégée (une ligne de code, cinq de commentaire).
- Ce que l'unification exige autour d'elle, trouvé à la lecture ou par un banc qui a rougi :
  - `verifierEtChargerEvaluationExistante` (`js/evaluation.js`) : la garde « ne pas recharger l'évaluation que Modifier a déjà ouverte » comparait les champs du pivot au menu. Sur un seul objet, `chargerProduction` écrit la production choisie dans ce même objet : la comparaison aurait toujours été vraie. Elle lit maintenant l'élève et la production sur l'évaluation ENREGISTRÉE que `idModification` désigne.
  - `chargerProduction` (`js/evaluation-chargement.js`) : retire `idModification` quand la production change. Sans cela, « Enregistrer » dans les 400 ms suivantes aurait écrit le formulaire dans l'évaluation de la production d'avant.
  - `demarrerEvaluationDepuisFichier` (même fichier) : l'écriture automatique en attente part AVANT que la copie change, et le pivot n'est plus vidé en place. Trouvé par le banc #1142 (essai 1), rouge sur ma première ébauche : en passant de la copie A à la copie B, l'évaluation de A était réécrite avec une note de 0. Cause : l'enregistrement automatique lit la note au moment d'écrire, et ce moment tombait après que l'objet unique fut refait pour B.
  - `_basculerEnModificationActiveSauv` (`js/evaluation-sauvegarde.js`) : le pivot « prêté le temps de l'enregistrement » (#919) ne subsiste que si aucun objet n'existe ; sinon l'id reste, et c'est lui que « Déverrouiller » lit.
- Bancs : un 4e essai au banc #646 (même élève, autre production : c'est l'évaluation de cette production qui s'ouvre et qui est écrite ; **break-test fait**, il rougit quand on remet l'ancienne garde) ; `tests/unit/sentinelle-646-evaluation-en-cours-un-emplacement.test.js` (la déclaration reste un `var`, personne ne la redéclare) ; deux prémisses de bancs qui affirmaient l'ancien état (`evaluation-919`, `evaluation-chargement` : « `window.evaluationEnCours` est absent ») sont revues ; `tests/unit/vue-simple.test.js` : `config.js` réempreinte, autorisation notée.

## 3 · Mesures

- Vitest complet : 14 017 essais, verts après la réempreinte de `config.js` (1 rouge attendu avant elle, cette empreinte).
- Chromium, comparaison avant (`3e79f2d5`) et après, mêmes fichiers : voir « Comparaison » ci-dessous.
- **Non vu** : WebKit (Safari), iPad. La suite complète Playwright n'a pas été lancée (468 fichiers) : seuls les bancs qui nomment l'évaluation, les copies ou l'annotation.

### Comparaison

Bancs choisis par leur contenu : ceux qui nomment l'évaluation, les copies ou l'annotation (230 fichiers sur 468), lancés sous Chromium sur le code d'avant (`3e79f2d5`) et d'après.

| | essais | verts | rouges | sautés |
|---|---|---|---|---|
| avant | 1 243 | 1 132 | 61 | 50 |
| après | 1 247 (les 4 du banc #646 en plus) | 1 137 | 60 | 50 |

- Les 61 rouges d'avant sont ceux que la config Chromium annonce (motifs d'erreurs rédigés pour WebKit, mises en page) : ils ne disent rien de ce lot.
- **Une vraie régression trouvée par cette comparaison, sur la première ébauche, et corrigée** : banc #1142, essai 1 (partie 2).
- Deux bancs rouges par construction, revus : ils affirmaient que `window.evaluationEnCours` est absent (`evaluation-919`, `evaluation-chargement`).
- Dans le passage final, 9 essais passent du vert au rouge et 10 du rouge au vert. Rejoués seuls : 7 des 9 sont verts ou étaient déjà rouges avant ; les 2 restants (`comptes-erreurs-stock-1142` « la mesure rend… », `parcours-8-commentaires` « sans fichier, sur une grille déjà employée ») sont verts deux fois sur deux, avant comme après. Lecture : instabilité sous charge (deux passages lancés en même temps), pas une régression. **C'est une inférence tirée de rejeux, pas une preuve d'absence.**
- Un vert Chromium est un indice, pas un verdict Safari.

## 4 · Ce qui revient à Grégoire (une question par ligne)

Les trois points sont MESURÉS par une sonde Chromium sur des données fictives (`/tmp`, non versionnée ; montage décrit à chaque ligne). Aucune donnée en base n'est touchée par le correctif : ce sont des notes calculées à l'écran, qui ne s'écrivent que si l'on enregistre.

1. **Le plafond d'une reprise ciblée se réveille.** `calculerNote` lit `evaluationEnCours.plafondNoteCiblee`, que seul le pivot `window` portait : le plafond n'était donc jamais appliqué à l'écran. Mesuré : une évaluation du stock avec `plafondNoteCiblee: 'M'`, ouverte par « Consulter », un critère passé à E → **95 % avant, 89 % après** (le maximum de M). Le geste qui crée ces reprises est retiré depuis #563 ; il reste le stock (la démo en porte une). Le recalcul de `comptes-erreurs-stock.js` applique déjà ce plafond. Question : le plafond doit-il s'appliquer de nouveau à l'écran pour ces évaluations, ou être neutralisé ? ↻ **Tranché par Grégoire le 10 déc. 2026, 10 h 41 (Toronto) : « Oui, le plafond s'applique ».** Rien à retoucher dans le code.
2. **L'échelle de l'évaluation enregistrée sert au calcul.** `calculerNote` lit `evaluationEnCours.echelleId` avant le menu. Sans copie, quand deux évaluations d'une même production portent deux échelles, passer de l'élève A à l'élève B laissait dans le nom nu l'échelle de A. Mesuré : B enregistrée sous une échelle où M vaut 70 ; le menu montrait cette échelle, et la note affichée était **80 % avant** (calculée avec l'échelle de A), **70 % après**. Question : confirmes-tu que c'est le comportement voulu (ce qui est enregistré avec l'évaluation fait foi, #939) ? ↻ **Tranché par Grégoire le 10 déc. 2026, 10 h 52 (Toronto) : « Oui, l'échelle de l'évaluation ».** Rien à retoucher dans le code.
3. **Sans copie, l'objet garde les niveaux enregistrés même quand leurs menus ne sont pas dessinés.** Même montage, élève A : les critères ne se dessinent pas (la production ne nomme pas d'échelle, cas déjà décrit le 9 nov.), la note affichée était **0 % avant, 80 % après** (celle de l'évaluation enregistrée). Question : préfères-tu la note enregistrée ou rien tant que les critères ne sont pas à l'écran ? ↻ **Tranché par Grégoire le 10 déc. 2026, 10 h 59 (Toronto) : « Oui, la note enregistrée ».** Rien à retoucher dans le code.

Inférence, non mesurée : tout autre endroit où l'un des deux emplacements portait une valeur que l'autre n'avait pas peut changer de la même façon. La lecture des 260 usages n'en a pas trouvé d'autre, mais elle ne vaut pas une mesure.

## 5 · Ce que j'ai supposé ou décidé seul

- Les ponts écrits pour contourner #646 restent en place, commentaires mis à jour : `etatVivantEvaluationEnCours`, `copieEstCelleDeLEvaluationEnCours`, les replis de `_critereEnoncesPour` et de la détection des codes (#1034). Sur un seul objet, ils rendent ce qu'ils rendaient ; les retirer demanderait de récrire leurs bancs (`audit-moteur-evaluation`, `sentinelle-699`), qui simulent deux objets. **Issue : inscrire** (un lot à part, après relecture de celui-ci), pas dans ce défaut.
- Les 130 écritures `window.evaluationEnCours` ne sont pas ramenées au nom nu : pur style, et un diff qui heurterait les autres branches de la nuit.
- Source seulement, pas de stock : rien n'est écrit chez l'utilisateur par ce correctif.
- #1064, points 2 et 3 : non couverts (hors décision).
- La branche part de `3e79f2d5` ; `main` est maintenant à la 1.271. Le portage se fera à la réunion des branches.

## 6 · Trouvaille en chemin

- Critères non dessinés quand la production ne nomme pas d'échelle et que l'évaluation enregistrée en nomme une (sonde, élève A). Vu sur un montage fictif seulement, pas vécu : **commenté ici, non inscrit** au BACKLOG.
