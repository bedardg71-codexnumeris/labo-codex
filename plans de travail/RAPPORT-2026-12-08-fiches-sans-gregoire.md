# Rapport : fiches de la page de tri sans Grégoire, second tour (8 décembre 2026)

Session de Claude Code dans le nuage, sur la consigne `consigne-2026-12-08-fiches-sans-gregoire` (choix de Grégoire, 8 déc., 9 h 39). Branche `lot/fiches-sans-gregoire-2026-12-08`, partie de `main` à `bf22d44fa` (1.268.0). **Rien en ligne** : aucun push sur `main`, ni bump ni changelog ; demande de fusion en brouillon. Ajout en cours de route, sur décision de Grégoire relayée par le fil du relevé : #1263 en partie A, #1250, #1252 et #1262 en partie B.

## En bref

- Faites : #814 (le journal de bord se ferme au doigt), #602 (les fichiers servis hors d'index.html ne passent plus en silence).
- En partie faites : #1128 (quatorze fonctions mortes retirées d'`export-pdf.js`), #616 (trois bancs rebornés par branche).
- Cochées avec leur preuve : 13 fiches (les deux ci-dessus et onze de la partie B).
- Laissées ouvertes avec leur raison : 9 fiches.
- Trouvaille corrigée hors consigne : le journal de bord posait le nom de l'élève sans `echapperHtml` (règle 1).
- Aucun texte d'écran neuf : aucun `MOT PROPOSÉ 2026-12-08`.

## Partie A

| Fiche | Mesuré sur `main` | Fait | Essai (break-test) | Commit |
|---|---|---|---|---|
| #814 | Croix de 34 × 26 px (mesurée à nouveau sous Chromium à 820 px : 34 px de large) ; seul chemin de fermeture. La fenêtre voisine, « Propriétés du fichier » (`js/liste-evaluations.js`), ferme au toucher sur le voile et n'écoute pas Échap. | Croix à 44 × 44 px ; toucher sur le voile ferme. **Échap non ajouté** : la fenêtre voisine ne le fait pas. | `sentinelle-814-journal-se-ferme` (3 mutations rouges) ; banc Chromium `journal-se-ferme-814.spec.js` (vert ; rouge sur `main` d'avant et sous `min-height: 26px`). | `e3d322a9`, `14875097` |
| #1128 | `git grep -w` sur `js/`, `index.html`, `tests/`, `scripts/`, `departs.html`, `design-system.html` (gabarits et `data-action` compris) : quatorze fonctions sans appelant vivant. | Retirées : la modale `exportPDF-*` (6), les entrées depuis une échelle et une cartouche (2), l'ouverture du formulaire caché (2), les exports de grille sans chemin (4) et leurs entrées de `window.ExportPDF`. | `sentinelle-1128-chemins-pdf-morts-retires` (A, B, D rouges sous mutation) ; comptes ajustés : `niveau-sans-seuils` P.c, `sentinelle-834`, `sentinelle-587`, cliquet de complexité 431 → 429. | `10ea64d3`, `c234c056` |
| #602 | Le garde pre-commit lisait déjà `importScripts`, `new Worker`, `workerSrc`, `.src` ; ni la sentinelle Vitest ni `release.mjs` ne les jugeaient. | Option (a) : `trouverChargementsPerimes` (pure, `scripts/verifier-anticache-stage.mjs`) ; la sentinelle refuse, `release.mjs` nomme. Aucun jeton changé. | `sentinelle-602-chargements-hors-index` (4 mutations rouges, dont `libheif-bundle.js` modifié sous `20260830a` et la constante du worker PDF avancée seule). | `856a67a9`, `9c39879b` |
| #616 | Cliquet : 38 lignes dans 25 bancs. | Trois bancs rebornés par branche, un commit chacun : `briqueB` (garde d'archive), `poignee-redimension-noeud` (gestionnaire du double-clic), `retroaction-formative-424` (deux sélecteurs). Cliquet 38 → 33 lignes, 25 → 23 bancs. | Chacun rouge sous mutation ; deux des mutations laissaient l'ancienne borne verte (appel mis en commentaire). | `0c547bcc`, `36de7909`, `01786575` |
| #1263 | Déjà faite sur `main` : `titreInterventionAffiche` rend « Intervention du [date] », « Rencontre du [date] » en vue d'orthopédagogie. | Rien à faire ; cochée (partie B). | `sentinelle-1263-intervention-sans-titre` (vert). | `17dbe243` (sur `main`) |

## Partie B

Cochées (preuve en une ligne au BACKLOG, commit `d85c4f8c`) :

- #1263, #1250, #1252, #1262 : commits `17dbe243`, `951de3f8`, `62114b1d` ; essais verts, sauf #1252 (commit seul, la phrase est dans `index.html`).
- #1227 : `7a2f7a2b`, `281dbce9` ; `habiletes-non-recevable-1226.test.js`.
- #1075 : quatre commits, huit bancs `sentinelle-1075-*`, verdict de relecture accepté, mots validés par Grégoire le 22 oct. ; le reste est #1140.
- #592 : `b861d744`, le fichier n'existe plus.
- #788 : #1048 (décision de Grégoire du 10 oct., case cochée au BACKLOG) et `LOTS-2026-10-15-fiches-a-toi.md` l. 58.
- #582 : décision de Grégoire du 15 oct., 14 h 59 (l. 51) ; vérifié comme elle le demandait : la durée d'une période n'entre pas dans la comparaison.
- #838 : décision de Grégoire du 15 oct., 15 h 17 (l. 52).
- #336 : disposition écrite au BACKLOG (« Retiré le 15 oct. »), sur la règle de Grégoire du 20 sept. ⚠ Close comme abandonnée, pas réglée : les données Safari peuvent toujours doubler.
- #814 et #602 : faites ici.

Laissées ouvertes, et pourquoi :

- #1142 : source tarie ; la réparation du stock et les PDF à refaire attendent l'accord et le geste de Grégoire.
- #1128, #616 : en partie faites, le reste décrit au BACKLOG.
- #469 : des fonctions mortes qu'un banc exerce, les outils de console, `previsualiserConfigComplete`.
- #992 : le codex est loin de la borne depuis le 14 oct., mais le défaut n'est pas traité.
- #463 : la décision du 15 oct. ne couvre que les suppressions gardées.
- #580 : **fermée telle quelle** par Grégoire le 8 déc., 10 h 33 (les anciennes évaluations gardent « -- » dans leurs trimestres clos) ; cochée au BACKLOG.
- #548 : **fermée telle quelle** par Grégoire le 8 déc., 10 h 34 (la garde reste inactive, à rouvrir sur un cas réel) ; cochée au BACKLOG.
- #854 : **fermée** par Grégoire le 8 déc., 10 h 34 (depuis les versions 1.267.0 et 1.268.0, l'assistant écrit le bloc plat ; seules les pratiques de l'ancien assistant gardent `configuration.jetons`, et rien n'est réécrit) ; cochée au BACKLOG.

Écart avec la consigne : elle disait #992, #838 et #336 « pas trouvées sous forme de case ». Elles ont une case (l. 999, 1395 et 10223 du BACKLOG de `main`).

## Vérifié, et pas vérifié

- **Vitest entier**, depuis `tests/` : 1 029 fichiers, 13 908 essais verts (après #616). Les bancs touchés ensuite ont été rejoués un à un.
- **Chromium** : les bancs PDF (`autoevaluation-consignes`, `bareme-3-pdf-grille`, `fiche-production-apres-pdf`, `niveau-sans-seuils`) donnent 11 verts et 4 rouges. Les mêmes 4 rouges paraissent sur `main` (`bf22d44fa`, worktree), dans `autoevaluation-consignes` (l. 428, 436, 446 ×2). Ils ne bloquent pas. Le banc du journal est vert.
- **Rien sous WebKit.** Le verdict du Mac reste dû avant toute fusion.

## Relecture croisée

Un sous-agent neuf a relu le diff entier contre la consigne, sans voir mon travail. Il n'a trouvé rien de bloquant. Ses constats :

- **À corriger : #602 laissait passer le vrai chemin du worker PDF**, `fetch(CHEMIN_WORKER_PDF)`, une constante que le filet ne lit pas. Fait : l'essai E exige le même jeton dans la constante et dans l'affectation littérale (`9c39879b`).
- **À corriger : le compte du cliquet #616 était faux au BACKLOG.** Corrigé : 38 → 33.
- **Remarques, suivies** :
  - `sentinelle-1128` A lit maintenant les sous-dossiers de `js/`.
  - Un commentaire périmé de `sentinelle-lot-I-bis` est corrigé.
  - #336 est dite close comme abandonnée.
- **Remarques gardées telles quelles** :
  - `sentinelle-587` passe de « exactement une pose » à « au plus une ». Le retour d'un nom retiré est tenu par 1128 A.
  - Le commit `0c547bcc` traite deux bornes du même banc.
  - Les jetons portent le jour du build (`20261207`), comme l'exige la sentinelle anti-cache, et non le 8.
  - La correction d'échappement du journal déborde de la consigne : elle est dite plus haut.

## Suppositions nommées

- « La fenêtre voisine » de #814, c'est « Propriétés du fichier » (même écran, même voile). Les dialogues de `ui-dialogues.js` écoutent Échap, mais ce ne sont pas les voisins du journal.
- La consigne ne touche `index.html` que par ses jetons. J'en ai déduit que le HTML du formulaire caché `#formulairePreparationPDF` reste, et avec lui ses deux fonctions branchées. `fermerFormulairePreparationPDF` reste aussi : l'export vivant l'appelle, et elle réaffiche `#accueilGrilles`.
- Une décision écrite dans `plans de travail/`, datée et attribuée à Grégoire, vaut preuve, et j'en ai posé la ligne au BACKLOG. Une décision de Cowork sur une fiche « À Grégoire » ne vaut pas preuve.
- Le stock : rien n'est écrit dans les données de personne. #814, #1128 et #602 ne touchent ni note ni donnée enregistrée.

## Gestes pour Grégoire (aperçu de la demande de fusion, Chrome sur l'iPad)

Chacun a été joué d'abord sous Chromium, à 820 × 1180.

1. **Le journal de bord.**
   - Où : Évaluation › Liste des évaluations ; dans le menu d'actions d'une évaluation, « Journal ».
   - Toucher le fond bleu, au-dessus de la fenêtre : elle se ferme.
   - Rouvrir, puis toucher la croix : elle se ferme du premier coup.
   - Joué par `journal-se-ferme-814.spec.js`.
2. **Le PDF d'une production, toujours là.**
   - Où : Conception › Productions › une production › « Préparer le PDF ».
   - Choisir une grille, ouvrir l'aperçu, exporter : le PDF sort comme avant.
   - Joué par `fiche-production-apres-pdf.spec.js`, vert.
