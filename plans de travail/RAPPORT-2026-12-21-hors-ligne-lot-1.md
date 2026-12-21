# Rapport – version hors ligne, lot 1 (21 décembre 2026)

> Codé par Claude (Fable), fil « Coder le hors ligne, lot 1 », sur `main` `a54904a9b` (1.282.0).
> Consigne : `plans de travail/CONSIGNE-2026-12-20-hors-ligne-lot-1.md` (jointe à cette PR : elle n'était pas dans le dépôt).
> Branche `lot/hors-ligne-lot-1`, PR en brouillon. Ni fusion, ni release, ni mise en ligne. Visé : 1.283.
> « Mesuré » = joué dans le nuage (Vitest, Chromium). Rien n'a été vu sous WebKit ni sur un vrai appareil.

## Ce qui est codé

### Partie A – le codex plus récent que l'application
- `js/codex.js` : `_codexPlusRecentQueLApp(versionCodex, versionApp)`, cœur pur. Il appelle `versionPlusRecente` de `js/init-inline.js` (celle du bandeau de mise à jour) : la comparaison n'est pas recopiée. Version absente, `'inconnue'`, texte libre ou à moitié numérique (« 1.282.0-beta »), d'un côté ou de l'autre : « non ».
- **Ouvrir** (`chargerCodex`, donc le menu et la case de Réglages › Données) : la question vient juste après `validerCodex`, avant le pré-vol de stockage, la demande `persist()`, la garde « Ce fichier ne parle pas des mêmes cours » et la sortie de la démo. « Annuler » : « Import annulé : ton espace de travail n'a pas été modifié. », rien d'écrit, démo intacte, fichier d'origine gardé. « Ouvrir quand même » : l'ouverture continue.
- **Fusionner** (`actionFusionner`) : même question après `lireCodexExterne`, avant la garde des cours. « Annuler » : « Fusion annulée ».
- **Comparer** : aucune question. ADR-003 et le refus de `formatVersion` : non touchés.

### Partie B
- **Q8** – `js/travaux-stockage.js` : `lireStockageProtege()` lit `navigator.storage.persisted()` et n'appelle jamais `persist()` ; `direStockageProtege()` donne les mots. `js/travaux-ui.js` : la ligne paraît sous « Rangement » dans l'encadré « Espace de stockage » ; API absente, pas de ligne.
- **Q9** – `js/codex.js` : `_compterEvaluationsDepuis(evaluations, date)`, cœur pur ; la mention paraît dans le menu du codex, sous la phrase d'état, seulement quand le codex n'est pas à jour, dans les deux vues. `js/vue-simple.js` n'est pas modifié (l'autre fil y travaille) : la mention est ajoutée par `codex.js` après l'en-tête que la vue simple fournit.
- `index.html` : trois jetons anti-cache (`codex.js` 20261220g, `travaux-stockage.js` 20261220a, `travaux-ui.js` 20261220g). Aucune règle CSS neuve (la mention reprend `.codex-statut-fichier`).

## Textes d'écran neufs, à valider

- **HL1**, titre : « Ce codex vient d'une version plus récente »
- **HL2**, message (ouvrir) : « Ce codex a été fait avec Luciole 1.282.1. Tu utilises Luciole 1.282.0. / Une version plus ancienne peut mal lire ce qu'une version plus récente a ajouté. Mets Luciole à jour avant d'ouvrir ce codex, si tu le peux. / « Annuler » ne touche à rien. »
- **HL3**, boutons : « Ouvrir quand même » ; à la fusion, « Fusionner quand même ». Fenêtre en variante `danger`, comme la garde des cours.
- **HL4**, message (fusion) : le même, avec « avant de fusionner ce codex ».
- **HL5**, encadré « Espace de stockage » : « Stockage protégé : oui » / « Stockage protégé : non, le navigateur peut effacer ces données s'il manque de place. »
- **HL6**, menu du codex : « 1 copie évaluée depuis ton dernier codex » / « N copies évaluées depuis ton dernier codex ».

Tous sont ceux de la consigne, mot pour mot.

## Suppositions à valider

Celles de la consigne, appliquées telles quelles :
- **S1.** Version du codex absente ou illisible : aucune question.
- **S2.** « Comparer » n'avertit pas.
- **S3.** La question de version précède la garde des cours ; chacune garde son « Annuler ».
- **S4.** La question vient avant le pré-vol de stockage.
- **S5.** `persisted()` absent : la ligne ne paraît pas.
- **S6.** Pas de mention sans codex actif, sans date de dernier codex, ou à 0.
- **S7.** Le compte vaut pour tout l'espace (tous les trimestres, tous les groupes).
- **S8.** Les évaluations de la démo (`demo_…`) ne comptent pas.

Ajoutées en codant :
- **S9. La date qui compte est la plus tardive de `dateEvaluation` et de `dateModification`.** Mesuré dans le code : la création d'une évaluation pose `dateEvaluation` seule (`evaluation-sauvegarde.js` l. 267, `evaluation-chargement.js` l. 2423, `evaluation-jetons.js` l. 722) ; `dateModification` n'est posée qu'à la reprise dans « Évaluer » (`evaluation.js` l. 1881) et à la retouche de la rétroaction (`evaluation-chargement.js` l. 2356). Lire `dateModification` seule, comme la consigne l'écrivait, aurait ignoré toute copie évaluée pour la première fois.
- **S10. La mention ne paraît que sous « Ton codex n'a pas tes derniers changements ».** Codex à jour : rien, même si une date dit le contraire.
- **S11. Une évaluation en brouillon compte comme les autres** (aucun champ ne les distingue simplement). Le mot « évaluée » est alors un peu fort.
- **S12. En vue simple, la mention garde le mot « codex »**, alors que la phrase d'état au-dessus dit « Ton fichier n'a pas tes derniers changements. ». À toi de dire si elle doit devenir « depuis ton dernier fichier » dans cette vue.
  **Tranché par Grégoire le 21 déc. 2026 : « depuis ton dernier fichier » en vue simple** ; la vue complète garde « codex ». Retouché à l'assemblage de la 1.283 (`_direCopiesEvalueesDepuis(nombre, mot)`).

**Validation (21 déc. 2026, fil « Assembler la version 1.283.0 ») :** textes HL1 à HL6 et suppositions S1 à S13 validés par Grégoire.
- **S13. Après « Ouvrir quand même », la fenêtre de progression est remise** (la garde des cours, elle, ne la remet pas : comportement d'avant, non touché).

## Limites mesurées (inscrites, non corrigées)

1. **Q9 sous-compte certains gestes.** Le tableau de notation (`tableau-notation.js`), la mise à jour et la reprise en vue simple (`vue-simple.js` l. 1878, 1900), les jetons et la liste des évaluations réécrivent des évaluations existantes sans poser de date (mesuré par recherche des champs dans ces fichiers, pas par essai à l'écran). Une copie dont la note change par ces chemins n'entre pas dans le compte. Le corriger demande de dater ces écritures, donc de toucher aux données d'évaluation : hors du lot, à décider. Issue : inscrire et continuer.
2. **Ouvrir un codex pose la date du dernier codex à l'heure de l'ouverture**, pas à celle du fichier (`chargerCodex`, comportement d'avant). Le compte part donc de l'ouverture : c'est le bon point de départ, puisque l'espace vaut alors le fichier.
3. **Q8 est une mesure, pas un remède.** Au démarrage du rangement des copies, `persist()` est toujours demandé une fois (`travaux-stockage.js`, d'avant ce lot) ; l'encadré, lui, ne demande rien.

## Bancs

- **Vitest** : `tests/unit/hors-ligne-lot-1-version-du-codex.test.js` (24 essais) et `tests/unit/hors-ligne-lot-1-copies-depuis-le-codex.test.js` (12 essais). Suite complète : 14 893 verts, 0 rouge.
- **Chromium** (nuage) : `tests/integration/hors-ligne-lot-1-codex-plus-recent.spec.js` (6 essais) et `tests/integration/hors-ligne-lot-1-stockage-et-copies-depuis.spec.js` (2 essais), tous verts. Le codex de banc est écrit par le vrai `Codex.generer`, puis seul `appVersion` du manifeste est réécrit.
- **Contre-épreuve** (code de `main`, bancs neufs) : Vitest, 32 rouges sur 33 dans le premier jet des bancs ; Chromium, 6 rouges sur 8. Les verts sont les essais de non-régression (même version, version plus ancienne ou absente : aucune fenêtre), qui doivent l'être.
- **Bancs voisins sous Chromium** (ouverture et fusion de codex, encadré d'espace, menu du codex, vue simple, parcours 6) : 121 verts, 2 rouges. Les deux sont déjà rouges sur `main` sous Chromium, vérifié en retirant le lot : `nettoyage-sans-perte-892` (« 2,0 Mo » au lieu de « 2,1 Mo », la base des tailles sous Linux) et `lot-j0-bis-partage-apres-preparation` (essai « réel » propre à WebKit).
- **Sentinelle retouchée** : `tests/unit/sentinelle-modele-anterieur-335A.test.js` interdisait « Fusionner quand même » dans tout `codex.js` (anciens mots de la garde de modèle antérieur). C'est maintenant le bouton validé d'une autre fenêtre : la sentinelle le cherche dans les mots de la garde seulement, où il reste interdit.

## Non joué

- WebKit (verdict du Mac) : rien. Les deux bancs d'intégration neufs sont à ajouter au verdict de la 1.283.
- Vrai appareil : la fenêtre sur iPad, et surtout **la réponse réelle de `persisted()`** sur ton Mac et ton iPad, qui est la mesure que Q8 sert à prendre.

## Source, stock

Ce lot n'écrit dans aucune donnée : une question avant l'ouverture, une ligne lue, un compte lu. Rien à réparer dans le stock.
