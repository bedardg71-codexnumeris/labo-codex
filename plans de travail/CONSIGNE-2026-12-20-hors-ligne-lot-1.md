# Consigne de codage – version hors ligne, lot 1 (20 décembre 2026)

> Écrite par Claude (Opus), fil « Écrire la consigne du lot 1 hors ligne », sur main `a5f8f8c` (1.280.1 + relais).
> Codage : **Fable** (règle du projet). Une PR en **brouillon** vers `main`. Ni fusion, ni release, ni mise en ligne.
> Référence unique : `/mnt/project-files/hors-ligne/CADRAGE-2026-12-19-luciole-en-cas-de-cyberattaque.md` (branche `plan/cadrage-hors-ligne-cyberattaque`), section « Préalable » et Q4, Q7.
> **Quand coder.** La version hors ligne sort après la 1.281 (en assemblage) et après la version « Photographier » (en codage). Le lot part de `main` **à jour, une fois ces deux versions fusionnées** : le lot A de la 1.281 change `chargerCodex` (sortie de la démo #1312, fenêtre « Ce fichier ne parle pas des mêmes cours » #1314). Les numéros de ligne ci-dessous sont ceux de `a5f8f8c` : les relire avant de coder.
> Faits « lus » = lus dans le code de `a5f8f8c`, pas vus à l'écran.

## Le lot dans la version hors ligne

Ordre tranché par Grégoire (Q4, 20 déc.) : (1) **ce lot**, l'avertissement devant un codex plus récent que l'app ; (2) le service worker, cache d'abord ; (3) la copie locale à télécharger, avec sa page d'aide.

Joints à ce lot (partie B) : **Q8** (ligne « Stockage protégé » dans l'encadré « Espace de stockage ») et **Q9** (mention « N copies évaluées depuis ton dernier codex »). Tranchés par Grégoire le 20 déc. sur le fond ; leur place dans ce lot a été choisie le 20 déc. (10 h 36, Toronto) par le coordinateur, à qui Grégoire a confié la coordination pour la journée. Grégoire peut la revoir à la relecture de la PR.

Le lot se fait donc en deux parties, une seule PR : **A**, l'avertissement de version ; **B**, Q8 et Q9.

## Règles communes

- Banc Vitest pour le cœur pur, banc Playwright pour le geste (Chromium dans le nuage, avec `export LANG=C.UTF-8 LC_ALL=C.UTF-8` ; WebKit au verdict du Mac).
- Contre-épreuve : chaque essai neuf doit rougir sur `main` d'aujourd'hui.
- Tout texte d'écran neuf est listé dans le rapport, numéroté (HL1, HL2…), pour validation par Grégoire. Aucun emoji (règle du 16 déc.). Guillemets français, tutoiement.
- Jetons anti-cache : `node scripts/verifier-anticache-stage.mjs` à la main avant chaque commit (le crochet pre-commit n'est pas installé dans un clone du nuage).
- Aucune écriture dans les données de l'utilisateur : ce lot ajoute une question avant l'ouverture, rien d'autre.
- Rapport dans `plans de travail/RAPPORT-AAAA-MM-JJ-hors-ligne-lot-1.md`, copie dans `/mnt/project-files/hors-ligne/`.

## Décisions de Grégoire

- **Q7 (20 déc.)** : devant un codex plus récent que l'app, **avertir sans refuser**. Un refus laisserait la personne sans ses données sur un appareil hors ligne.
- **Finesse de la comparaison (20 déc., 10 h 35, Toronto)** : **au patch près**. 1.281.2 est plus récent que 1.281.1 et déclenche l'avertissement.

## Faits lus (`a5f8f8c`)

- `js/codex.js` l. 28 : `FORMAT_VERSION = 1`, inchangé depuis le 14 mars 2026. `validerCodex` (l. 1485) refuse si `manifeste.formatVersion > FORMAT_VERSION` (l. 1541) : ce refus ne s'est jamais déclenché. **Il reste tel quel** (il protège d'un changement de format, pas de version).
- Le manifeste porte `appVersion`, écrit par `_obtenirVersionApp()` (l. 3278 ; lit `window.VERSION_MAJEURE`, sinon `'inconnue'`), aux l. 712 et 4867. Il n'est qu'affiché, dans « Détails du codex » (l. 4215). Rien ne le compare à la version qui ouvre.
- `window.VERSION_MAJEURE` est posé par `js/init-inline.js` (l. 102, puis l. 298 depuis `version.js`, l. 301 et 529). Forme : `'1.280.1'`.
- `versionPlusRecente(a, b)` existe déjà (`js/init-inline.js` l. 482) : comparaison numérique champ par champ, au patch près. Le bandeau de mise à jour s'en sert (l. 506). Elle est globale (script classique).
- Trois chemins lisent un codex externe :
  1. **Ouvrir** : `chargerCodex` (l. 863) ← `_ouvrirLeFichierChoisi` (l. 3542, l. 3544), qui sert aussi la case de Réglages › Données. Après `validerCodex`, le pré-vol de stockage, puis la garde « Modèle antérieur » (l. 958), puis le repère #1012 « à partir d'ici, l'espace change » (l. 973), avant la première écriture.
  2. **Fusionner** : `actionFusionner` (l. 4335) → `lireCodexExterne` (l. 1634) ; garde « Modèle antérieur » à l. 4380, avant l'analyse et toute écriture.
  3. **Comparer** : l. 4491, `lireCodexExterne` pour un rapport ; n'écrit rien.
- Les codex d'avant mars 2026, ou faits hors de l'app, peuvent porter un `appVersion` absent, `'inconnue'` ou non numérique (inférence, non mesuré).

**Non mesuré (cadrage)** : ce que devient, dans une version ancienne, une donnée qu'elle ne connaît pas (ignorée sans dommage, ou perdue au prochain enregistrement). Ce lot n'a pas à le mesurer ; l'avertissement vaut dans les deux cas.

## Partie A – à coder

1. **Un cœur pur, testé au banc Vitest** : une fonction qui reçoit la version du codex et celle de l'app et dit si le codex est plus récent. Elle reprend la règle de `versionPlusRecente` (sans la dupliquer si on peut l'appeler proprement ; sinon dire au rapport pourquoi). Elle répond « non » quand l'une des deux versions est absente, vaut `'inconnue'` ou n'est pas faite de nombres séparés par des points : on n'avertit jamais sur une version illisible (supposition S1).
2. **Ouvrir** : dans `chargerCodex`, juste après `validerCodex` réussi et **avant** le pré-vol de stockage, la garde « Modèle antérieur » et la sortie de la démo (#1312, 1.281), si le codex est plus récent que l'app : masquer la progression et poser la question ci-dessous (`uiDialogues.confirmerAction`). « Annuler » : même sortie que la garde de modèle antérieur (« Import annulé : ton espace de travail n'a pas été modifié. »), aucune écriture, démo intacte, fichier d'origine gardé (`_fileHandle` non touché). « Ouvrir quand même » : l'ouverture continue comme aujourd'hui.
3. **Fusionner** : dans `actionFusionner`, après `lireCodexExterne` et avant la garde de modèle antérieur, même question avec le bouton « Fusionner quand même ». « Annuler » : même sortie que la garde (« Fusion annulée »).
4. **Comparer** : pas de question (rien n'est écrit) (supposition S2).
5. **Ordre des fenêtres** : si les deux gardes se déclenchent, la version passe d'abord (elle concerne l'app, l'autre concerne le contenu) (supposition S3). Chacune garde son « Annuler ».
6. **ADR-003** (`docs/adr/003-mode-hors-ligne.md`) : ne pas le réviser dans ce lot (il le sera avec le service worker, lot 2).

## Texte proposé (à faire valider, au rapport sous HL1-HL4)

- HL1, titre : **Ce codex vient d'une version plus récente**
- HL2, message (ouvrir) :
  > Ce codex a été fait avec Luciole [1.282.0]. Tu utilises Luciole [1.281.1].
  >
  > Une version plus ancienne peut mal lire ce qu'une version plus récente a ajouté. Mets Luciole à jour avant d'ouvrir ce codex, si tu le peux.
  >
  > « Annuler » ne touche à rien.
- HL3, bouton : **Ouvrir quand même** (fusion : **Fusionner quand même**). Variante de la fenêtre : la même que la garde de modèle antérieur (`danger`), sauf avis contraire au rapport.
- HL4, message (fusion) : même texte, « avant d'ouvrir ce codex » devient « avant de fusionner ce codex ».

Comment « mettre à jour » hors ligne : le texte ne le dit pas (recharger demande le réseau ; avec le service worker du lot 2, le bandeau s'en chargera). À rediscuter au lot 2, pas ici.

## Suppositions à faire valider (dire au rapport ; S5-S8 dans la partie B)

- S1. Version du codex absente ou illisible : aucune question.
- S2. « Comparer » n'avertit pas.
- S3. La question de version précède la garde de modèle antérieur.
- S4. La question vient avant le pré-vol de stockage : on ne vérifie pas l'espace d'un fichier que la personne renoncera peut-être à ouvrir.

## Bancs attendus

- Vitest : plus récent au patch, à la mineure, à la majeure ; égal ; plus ancien ; « 1.10.0 » contre « 1.9.0 » ; absent, `'inconnue'`, texte libre.
- Playwright, ouvrir : codex dont le manifeste porte une version plus récente → la fenêtre paraît, avec les deux numéros ; « Annuler » → aucune clé changée, démo intacte si elle était active ; « Ouvrir quand même » → l'ouverture va au bout. Codex de même version et codex plus ancien → aucune fenêtre (non-régression). Codex sans `appVersion` → aucune fenêtre.
- Playwright, fusion : version plus récente → fenêtre ; « Annuler » → rien d'écrit.
- Contre-épreuve : les essais « fenêtre paraît » rougissent sur `main`.
- Fabriquer le codex de banc en réécrivant `appVersion` dans `manifest` d'un codex produit par l'app, pas en le tapant à la main.

## Partie B – Q8 et Q9

### Faits lus (`a5f8f8c`)
- L'encadré « Espace de stockage » est dessiné par `travaux-ui.js` (l. 1591, `#travaux-quota-info`) et rempli par `chargerQuota` (l. 4397) : barre, « X utilisés sur Y », nombre de fichiers, « Rangement : … ».
- `navigator.storage.persist()` est demandé au démarrage (`js/travaux-stockage.js` l. 1395, résultat ignoré) et à l'ouverture d'un codex (`js/codex.js` ~911-915, refus noté en console seulement). `navigator.storage.persisted()` répond sans rien demander.
- `_etat.derniereSauvegarde` (date du dernier codex écrit ou ouvert, `js/codex.js` l. 61, l. 1213) et `_etat.modificationsDepuis` existent. Le menu Sauvegarder dit déjà « Ton codex n'a pas tes derniers changements » (l. ~3392) ; en vue simple, ses mots viennent de `VueSimple.enteteDuMenuSauvegarder`.
- Chaque évaluation modifiée porte `dateModification` (ISO, `js/evaluation.js` l. 1881). À vérifier : que les autres chemins d'écriture d'une évaluation (création, Annoter, Évaluer) la posent aussi.

### Q8 – à coder
Une ligne de plus dans l'encadré, sous « Rangement » : l'état lu par `navigator.storage.persisted()`, **sans appeler `persist()`** (lire n'est pas demander). API absente : la ligne ne paraît pas (supposition S5). Elle sert d'abord de mesure sur les appareils de Grégoire ; aucun remède proposé à ce stade.
- HL5 : « Stockage protégé : oui » / « Stockage protégé : non, le navigateur peut effacer ces données s'il manque de place. »

### Q9 – à coder
Dans le menu Sauvegarder, sous la phrase « Ton codex n'a pas tes derniers changements » (vue étendue et vue simple), une mention discrète : le nombre d'évaluations dont `dateModification` est postérieure à `_etat.derniereSauvegarde`. Le rappel au calendrier (`js/modal-backup-reminder.js`) reste tel quel. Aucune fenêtre de plus.
- Pas de mention si aucun codex n'est actif, si la date du dernier codex manque, ou si le compte est 0 (supposition S6).
- Le compte vaut pour tous les groupes et trimestres de l'espace, pas seulement le groupe affiché (supposition S7).
- Cœur pur testé au banc Vitest (liste d'évaluations + date → nombre). Démo : ne pas compter les évaluations de la démo (supposition S8).
- HL6 : « 1 copie évaluée depuis ton dernier codex » / « N copies évaluées depuis ton dernier codex ».

### Bancs attendus
Q8 : `persisted()` doublé à vrai, à faux, absent → la ligne dit oui, non, rien. Q9 : 0, 1 et 12 évaluations modifiées après la date du codex ; évaluation modifiée avant → non comptée ; aucun codex actif → rien ; mise à jour du codex → la mention disparaît.

## Hors de ce lot

Service worker (lot 2), copie locale et page d'aide (lot 3), affichage plus visible ou remède pour Q8 (après la mesure), révision d'ADR-003, mesure de ce qu'une version ancienne fait des données inconnues.
