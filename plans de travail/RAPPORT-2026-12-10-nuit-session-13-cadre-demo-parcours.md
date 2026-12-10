# Rapport — session 13 de la nuit (lots L6 et L9), 10 déc. 2026

Branche : `lot/L6-L9-cadre-demo-parcours-2026-12-09`, rebasée sur `main` (1.271.0, 21369a0d).
Rien de fusionné, rien en ligne, rien au changelog. Jetons `?v=20261209e` (jour du build de la 1.271.0).

## Codé (sans texte neuf lu par l'utilisateur)

- **#1300** : la démo ouverte, le codex porte le réel. Les clés globales que la démo occupe partent telles que la sortie de la démo les rendrait ; `demo-actif` et `demo-etat-precedent` ne partent plus ; le manifeste nomme le trimestre réel. Vaut aussi à l'ouverture d'un codex écrit avant (stock) ; la base de l'appareil n'est pas touchée. Banc : `sentinelle-1300-codex-demo-ouverte` (6 cas).
- **#1299** : l'étape 6 de « Recevoir » n'avance plus sur les niveaux de la copie précédente (garde `tenu()` : 3 passages après un état vide vu, sinon 12). Bancs : `sentinelle-1299-…`, `nous-faisons-recevoir` (Chromium vert).
- **#1289** : une grille composée sans trimestre ne disparaît plus au rechargement dans la démo (`trimestres.js`). Banc Chromium `demo-residus-nus-1289` ; break-test rouge.
- **#1063** : le Cadre qui réécrit `infoCours` garde le groupe-cours actif. Banc : `sentinelle-1063-…` (5 cas).
- **#848 (b)** : la phrase des éléments obligatoires du groupe-cours suit le cours choisi au champ 2 (mots existants de `motsNature`).
- **#1079 (2.11, 2.21)** : à la bascule de trimestre, les éditeurs de grilles, échelles, cartouches et pratiques ouverts se ferment.

## Mesuré, sans code

- **#1290** : non reproduit ; banc de cohérence des trois menus d'une production de la démo ajouté.
- **#346** : aucune migration d'id n'existe ; avertissement corrigé par #605 ; les doublons restants sont des données de l'utilisateur. Fermeture à proposer.
- **#678** : environ 117 `alert()` restent (grilles 29, échelles 26, cartouches 38, travaux-ui 16, travaux-import 4, productions 4) ; recoupe #286 (point 2, tranché ce matin). Lot laborieux, à faire avec #286.
- **#340** : la confirmation se fait sur le Mac (avec #453, même hypothèse H1).

## Vérifié

- Vitest complet vert (1049 fichiers, 14 070 tests). Cliquet de complexité : `genererCodex` 32 → 31.
- Chromium : 75 verts sur 77 parmi les bancs touchés et voisins. Les 2 rouges (`demo-deja-ouverte-troisieme-groupe:56`, `demo-par-standards:55`, « une flèche va de la bulle à #v2-btnCreerCours ») rougissent aussi sur `main` : hors branche, sans doute les flèches orange retirées le 9 déc. Inscrire et continuer.
- Safari reste dû au Mac.

## Ce qui attend Grégoire (une question par ligne)

1. #1290 : dans la démo, les productions d'exemple restent-elles en lecture seule (comportement mesuré) ?
2. #848 (a) : quels mots neutres pour le menu Cadre › Cours (cours et services) ?
3. #1065 : un cours supprimé alors qu'un groupe-cours y est lié, refuser ou détacher ? (texte à valider selon la réponse)
4. #1079 (2.105/2.106) : les deux « Dupliquer » font le même geste ; on en garde un seul ?
5. #1079 (2.3) : faut-il un bouton « Fermer » dans l'éditeur en mode ajout ?
6. #1079 (2.27, 2.28, 2.33, 2.115) : mots ou gestes à trancher (détail dans la fiche).
7. #346 : d'accord pour fermer ?
8. « Groupe associé » : afficher la ligne seulement quand un groupe est associé, avec un texte neuf à valider ?
