# Rapport — session 1 de la nuit du 9 au 10 déc. 2026 : flèches orange, cumulative, #1347

Branche `nuit/fleches-cumulative-1347-1176`, ramenée sur `main` (1.271.0, 21369a0) le 10 déc. Aucune fusion, aucune
version, rien au changelog. #1176 vit sur une branche à part (`nuit/1176-copie-non-recevable-sur-1.270`), avec son rapport.

## 1. Les six flèches orange de premier usage : retirées, avec leur mécanisme

Décision de Grégoire (9 déc., 17 h 23) : toutes.

- `js/accompagnement.js` : le bloc entier (les six entrées, l'affichage, le masquage, l'initialisation, « déjà vue »,
  la migration de persistance, la préférence, le positionnement, l'API `afficherFleche` / `masquerFleche`,
  `window.masquerFlecheDidactique`). L'infobulle au survol ne retombe plus sur le message d'une flèche.
- Appelants retirés : `js/accueil.js`, `js/parcours-moteur.js`. CSS retirée : `.fleche-didactique*`.
- Sentinelle du 4 déc. remplacée par `tests/unit/sentinelle-fleches-orange-retirees-2026-12-09.test.js`
  (rouge si une flèche ou son mécanisme revient ; break-test : 4 rouges sur le code d'avant).
- **Source ou stock** : la source est tarie. Le stock reste : les clés `accompagnement-vu__*` déjà écrites dans les
  navigateurs ne sont plus lues ; elles ne sont pas effacées (écrire dans les données de quelqu'un remonte à Grégoire).
- Les flèches des parcours (contour bleu, `harness/fleches-de-banc.js`) ne sont pas touchées.

## 2. La cumulative classe selon les seuils de l'échelle

Décision de Grégoire (9 déc., 17 h 22).

**Constat (fait, lu dans le code)** : `identifierPattern` de `js/pratiques/pratique-sommative.js` (bornes fixes
60 / 65 / 70 / 80 / 85 et engagement) n'a plus de consommateur à l'écran depuis #551. Le profil affiché passe par
`identifierPatternActuel` (`js/profil-etudiant-calculs.js`), qui lit déjà les seuils de l'échelle.

**Arrangement proposé et codé** : la méthode délègue à `identifierPatternActuel`. Les cinq bornes fixes deviennent deux,
celles de l'échelle (seuil minimal de réussite, seuil de maîtrise), et quatre profils : difficulté persistante,
difficulté émergente, défi spécifique, stable. « Progression » et la lecture de l'engagement disparaissent de cette méthode.

**Mesure sur la démo** (pratique active « Hybride (démo) », bornes 65 et 75 de l'échelle ; 20 élèves, dont 10 ont des
données sous la méthode cumulative) : 3 élèves sur 10 changent de profil.

| P | Avant | Après |
|---|---|---|
| 86,5 | progression | stable |
| 66,4 (2 défis) | stable | difficulté émergente |
| 72,6 | défi spécifique | difficulté émergente |

À l'écran, rien ne bouge (la méthode n'y est pas branchée). Le texte « Conseil » décrit déjà le classement selon
l'échelle : rien à changer. Sentinelle : `tests/unit/sentinelle-cumulative-classe-selon-l-echelle-2026-12-09.test.js`
(break-test : 4 rouges sur le code d'avant).

Recoupe la décision #551 du 10 déc. (8 h 55) : les bornes 64 et 75 % suivent l'échelle. Non touché ici :
`detecterDefis` de la cumulative garde son seuil fixe de 60.

## 3. #1347 : « Dénotation » choisie sans cible

**Constat (mesuré sous Chromium)** : la prémisse de la fiche est fausse sur la 1.270 comme sur la 1.271. Dès le choix,
l'écran affiche « Aucune cible / Ajoute au moins une cible : sans cible, aucune note ne peut dépasser 59. » (mots
validés le 23 sept.), rien n'est enregistré, et le type s'enregistre avec la première cible. Aucun code ni aucun mot
changé ; un banc fixe ce comportement : `tests/integration/denotation-sans-cible-1347.spec.js` (deux break-tests rouges).

## Vérifications

- Vitest complet, depuis `tests/` : 1 046 fichiers, 14 056 tests verts (10 déc., sur main 1.271.0).
- Chromium : `parcours-8-commentaires`, `vue-simple` (61), `denotation-sans-cible-1347` verts.
- `parcours-2-ma-classe`, « les formulaires du Cadre » (étape 2 : 3 flèches au lieu de 4) : **rouge aussi sur main
  21369a0** sous Chromium, mesuré dans un arbre de travail à part. Hors du lot ; disposition : signalé ici, non inscrit
  (je n'écris pas au BACKLOG hors de mes fiches).
- WebKit : non joué (le Mac n'est pas sollicité).
- Jetons anti-cache des six fichiers touchés : `20261209x` (jour du build de version.json).
- `sentinelle-contenir-complexite` : compte figé 428 → 427.

## Ce qui attend Grégoire

1. L'arrangement des bornes de la cumulative (quatre profils, « Progression » retiré de cette méthode) : accepté ?
2. #1347 : le message reste tel quel, ou il ajoute que le type s'enregistre avec la première cible ?
3. `detecterDefis` de la cumulative garde un seuil fixe de 60 : le fait-on suivre l'échelle, avec #551 ?
