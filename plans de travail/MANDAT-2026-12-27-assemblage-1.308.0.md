# Mandat : verdict WebKit de la 1.308.0 (tableau blanc et onglet Animation)

Écrit le 27 déc. 2026 (Toronto) par le fil « Assembler la version 1.308.0 » (Opus). Réunion, release et Vitest faits dans le nuage.

Mise en ligne : approuvée par Grégoire le 27 déc., 20 h 23, pour cette version seulement, SI le verdict est vert (les mots A1 à A7 de la navigation sont validés : Grégoire, 28 déc., 2 h 32) ; un échec inexpliqué arrête tout. Elle se fait depuis le nuage. Nouvelles validées le 27 déc., 20 h 23. Préalables : la 1.307.0 en ligne, `main` jointe à cette branche, la release refaite.

```
Mandat : verdict WebKit de la 1.308.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.308.0-2026-12-27` (sommet : le sha donné au lancement), parti de `origin/main` (le sha donné au lancement : 1.307.0 en ligne et son relais). Demandes 322, 325 et 328 : le tableau blanc (ex-Modélisation, documents rangés par trimestre et par groupe, « Reprendre… ») et la nouvelle navigation (onglet « Animation », thème dans le menu, « Cheminement »), plus deux correctifs vus quand un trimestre clos est actif (328 : groupe en double dans l'en-tête, bandeau « Lecture seule » illisible en sombre). Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` et le sommet de la branche = les sha du lancement ; `git merge-base --is-ancestor origin/main` ce sommet ; un écart : arrêt, rapport, SAUF si `origin/main` a seulement avancé de documents (`git diff --name-only` du sha donné à `origin/main` ne rend que des `.md`, documents seulement) : continue et note-le. Aucune autre vérification en cours : s'il y en a une, n'arrête rien, dis-le et arrête-toi. Note mémoire libre, secteur, heure du dernier redémarrage. Le Mac doit avoir été redémarré depuis le verdict suspendu du 28 déc. au matin (6 demi-morceaux sur `50235d036`, arrêté sur la mémoire) : sinon, arrêt. Mémoire libre sous 70 % : attends dix minutes, remesure, et arrête-toi en le disant si elle n'est pas remontée. Attends que la charge retombe sous 8. L'arbre `../labo-codex-1.308.0` existe : avance-le par `git merge --ff-only` jusqu'au sommet donné (il change `index.html`, `js/` et un banc, c'est attendu). Le verdict repart DE ZÉRO : mets de côté l'état du passage suspendu (`pw-morceaux` devient `pw-morceaux-1.308.0-50235d036`), rien d'effacé.

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait. Déjà verts sur `50235d036` ce matin : les deux bancs neufs `tableau-blanc-rangement` et `onglet-animation-2026-12-27` et les bancs touchés ci-dessous ; ne les rejoue pas ici, le verdict les contient. Joue le banc neuf `trimestre-clos-entete-et-bandeau-2026-12-28`, puis `1140-trimestre-clos-au-clavier`, `clore-definitivement-2026-12-24`, `detruire-dossier-trimestre-clos-2026-12-25`, `portrait-trimestres-clos-2026-12-24`, `bulle-et-bandeau-2026-11-23`. Bancs touchés par le reste de la version : `accueil-tes-outils-2026-12-27`, `animation-equipes-1039`, `codex-1014-codex-complet`, `depistage-dans-suivi-1381`, `en-tete-epure-2026-11-07`, `menu-demo-2026-11-16`, `modelisation-annoter-le-document-1380`, `modelisation-jumelle-d-annoter`, `navigation-animation-rythme-1237`, `ortho-deux-types-de-codes`, `ortho-lot-1-dossier-seance-niveau`, `ortho-lot-2-episodes-interventions`, `ortho-lot-3-navigation-et-menu`, `ortho-lot-4-codes-sur-copie`, `ortho-menu-vue-orthopedagogie`, `pages-sans-emboitement-2026-11-07`, `parcours-1-et-2-2026-11-08`, `vue-simple`. (`en-tete-epure`, `accueil-epure` « pied de page » : comparer à la base, #1354.) Un rouge : rejoue-le une fois ; encore rouge, et pas à la base des rouges connus POUR LA MÊME INSTRUCTION : ne lance pas le verdict, dis-le, joue les autres bancs du point 3 en reconnaissance, puis applique le point 3 bis.

3 bis. BANC ACCORDÉ EN ROUTE (règle 18, cas 2), autorisé d'avance. Quand le point 3 ou le verdict montre un banc à accorder, décris-le dans ta réponse (essai, instruction, reçu, cause mesurée) et ne modifie rien. Le fil d'assemblage peut pousser un nouveau sommet sur la branche. Refais `git fetch` toutes les dix minutes, au plus une heure. Un nouveau sommet s'accepte sans autre accord SEULEMENT si l'ancien en est l'ancêtre, si `origin/main` n'a pas bougé (hors documents `.md`) et si `git diff --name-only ancien..nouveau` ne rend que des fichiers de `tests/` ou de `plans de travail/`. Avance alors par `git merge --ff-only`, rejoue le banc accordé, puis joue le verdict DE ZÉRO. Tout autre changement, ou rien après une heure : rapport et arrêt.

4. Verdict complet sous WebKit (la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>` pour TOUS les demi-morceaux : le plan compte trois bancs de plus que la 1.307.0, et 10b, 14b, 13b et 4b y ont pris de 7 à 10 minutes), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, puis `juger`. Vérifie que les bancs du point 3 sont bien dans les morceaux. Aucun commit sur la branche avant le jeton. Mémoire libre sous la garde : attends dix minutes, remesure ; si elle ne remonte pas, pousse le rapport depuis un arbre à part et arrête-toi en le disant. Délégation : règle 18.
   POINTS D'ATTENTION :
   (a) CETTE VERSION NE CHANGE AUCUNE NOTE NI AUCUN NIVEAU. Tout écart de note ou de niveau est un arrêt, jamais un cas 2.
   (b) CETTE VERSION RETIRE DES NOMS : `changerOutilAnimation`, `outilAnimationAffiche`, `data-outil-animation`, `labo-animation`, `btn-toggle-theme-nav` hors du menu. Une erreur de page qui en nomme un est un arrêt, jamais un cas 2.
   (c) TABLEAU BLANC. Un document perdu, rangé sous un autre trimestre que celui de ses annotations, une annotation changée, une carte de l'accueil perdue (`labo-animation` se lit « Tableau blanc ») : arrêt.
   (d) Compare toujours l'INSTRUCTION qui échoue, pas le titre de l'essai ni son numéro de ligne, et contre la version EN LIGNE.
   (e) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json. Le TITRE ne suffit pas : un rouge n'est connu que si l'instruction qui échoue est celle de la base ou du verdict de la 1.307.0 (son rapport `plans de travail/RAPPORT-2026-12-27-assemblage-1.307.0.md`) ou de la 1.305.0 (`plans de travail/RAPPORT-2026-12-27-assemblage-1.305.0.md`, § 4 et § 5). Un autre rouge se rejoue sur `main` (aucun arbre de base ne reste : `git worktree add --detach ../labo-codex-base <sha de la 1.307.0 en ligne, donné au lancement>` au besoin, `npm ci` dans `tests/`) avant de conclure (rouge pareil sur main = règle 18 ; vert sur main = arrêt, rapport). Après un rouge neuf, dis-le tout de suite, puis joue le reste en reconnaissance.
   (f) INSTABLES. `bulle-fixe-2026-11-19:28` (ligne 57, hors base) est instable depuis la 1.300.0, cause inconnue. `parcours-5-monter-ton-cours:425` (ligne 123, ou `nous-faisons-evaluer-de-banc.js:373`) et `lot-i-bis-la-case-ouvre-un-codex:252` (ligne 286) sont instables dans la 1.304.0 comme dans la 1.305.0, mesurés : rouge puis vert aux mêmes instructions, note-le sans le remesurer. Rouge puis vert : note-le. Rouge aux DEUX essais, lui ou un autre essai hors base : rejoue-le seul trois fois pour information, finis les autres demi-morceaux, garde les rapports, N'ÉCRIS PAS de verdict vert et arrête-toi en le disant. Aucun second passage d'un demi-morceau sans l'accord de Grégoire, donné dans ta session (aucun accord d'une version précédente ne vaut ici).
   (f bis) RAPPEL DE SAUVEGARDE : `hors-ligne-lot-1-stockage-et-copies-depuis:92` (ligne 143) peut rougir parce que la fenêtre `overlay-backup-reminder` couvre le menu ; mesuré, 1 fois sur 3 en 1.307.0 comme en 1.308.0 sous WebKit de Linux. Note-le ; rouge aux deux essais : point (f).
   (f ter) `nous-faisons-evaluer-2026-11-20:37` (pulsation « décalée de 0, 140 ») et `critere-algorithmique-palette:169` sont instables avant cette version, mesurés sous WebKit de Linux : même règle qu'au point (f).
   (g) #1349 : `bareme-3-evaluer:274` peut rougir deux fois, le processus de rendu tombe pendant l'export ; connu, même instruction (ligne 146). Des instables tombent à `harness/deux-temps-de-banc.js:157` (#1344).
   (h) Sous Safari du Mac, un clic ne donne pas le focus à un bouton. Un banc qui rougit sur `toBeFocused` après un clic est à accorder (point 3 bis), pas un défaut.

5. Rapport `plans de travail/RAPPORT-<date>-assemblage-1.308.0.md` (ouverture, Vitest, bancs du point 3, verdict, mémoire, chaque cas de délégation), poussé après le jeton sur la branche d'assemblage ou, si ta session ne peut pas y pousser, sur la branche `claude/…` de ta session, partie du sommet. Seul ce rapport change.

6. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage, si le verdict est vert ET si Grégoire l'a approuvée. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. Un arbre de base créé au besoin se retire à la fin (`git worktree remove`, jamais `--force`). L'arbre `../labo-codex-1.308.0` se retire (`git worktree remove`, jamais `--force`) seulement après la mise en ligne.
```

## Fait dans le nuage

- Branche partie de `assemblage/1.307.0-2026-12-27` (`ec8be3428`, puis `89fafbc47`) ; demandes 322 (`50ed454f3`) et 325 (`9fcccdfd4`). Conflits : jetons de cache d'`index.html` seulement. Release 1.308.0 refaite (`950b0474d`, build 1227-2115) ; Vitest vert au crochet.
- 28 déc., 0 h 19 : correctif du clic perdu dans les parcours guidés repris de la 1.307.0 (`85e28a4eb` et `adf03d953`, ensemble : le premier seul fait échouer le parcours d'orthopédagogie). Release refaite (build 1228-0019) ; Vitest 16 780 verts.
- 28 déc., 2 h 30 : suite WebKit de GitHub rejouée avec ce correctif (passage 52231243509, sur `6158730bf`, avant la release refaite) : 2 599 verts, 47 rouges, 21 au second essai, 86 sautés. Comparée à 52208358024 et aux passages de la 1.307.0 et de la 1.305.0 :
  - **NEUF, EXPLIQUÉ** : `dissection-ipad-2026-11-12:210` (« P4 · P5 · P6 », deux formats), rouge à chaque fois, en 1.307.0 aussi (52230481219). Le correctif compte avec `Date.now()` ; ce banc fige l'horloge et n'envoie pas de `click`, l'échéance de 300 ms n'arrive donc jamais. Vert avec `performance.now()` : retouche posée sur la branche de la 1.307.0 (`57d4efa28`) et reprise ici.
  - `critere-algorithmique-tables-de-cas-3b:157`, `palette-retroaction-compacte:546`, `reunir-en-une-copie-1231:304` : verts au second essai sur GitHub, puis 16 verts sur 16 ici.
  - `nous-faisons-evaluer-2026-11-20:37`, pulsation « décalée de 0, 140 » : 2 rouges sur 24 ici avec le correctif, 1 de plus avec la retouche ; déjà vu dans les passages 52175397275 et 52153392691, avant le correctif. Intermittent, cause non établie.
- 28 déc., 5 h 50 : `main` jointe (`866ae743a`, 1.307.0 en ligne). Elle n'apporte que des documents par rapport à `57d4efa28`, déjà contenu : la release (build 1228-0019) n'est pas refaite.
- 28 déc., 7 h 35 : demande 328 (`a89787033`) jointe, accord de Grégoire (« Oui, dans la 1.308.0 ») ; `index.html` et un banc neuf, aucun conflit. Release refaite (build 1228-0735).
- Entrée 1.305 des Nouvelles corrigée (accord de Grégoire, 20 h 46) : deux lignes sur la carte d'alignement retirées, nouveau titre. À garder en joignant `main`.
- Mise à jour réelle, reçue par « Recharger », de la 1.307.0 à la 1.308.0, sous Chromium et WebKit de Linux. Codex fictif : seules `fichiersModelisation` (retirée) et `a2026_fichiersModelisation` (créée) changent, les annotations sont identiques. Démo : 78 clés identiques, dix élèves, aucun écart de note. Une carte `labo-animation` rangée en 1.307.0 paraît « Tableau blanc », sans être réécrite. Rouverte serveur arrêté, sans erreur.
- Limite : WebKit de Linux refuse d'enregistrer les fichiers dans un contexte éphémère, en 1.307.0 aussi. Le document annoté rouvert n'est vu que sous Chromium, et par Grégoire sur l'iPad (lot A seul).
- Suite WebKit entière sur GitHub (Linux), passage 52208358024 : 2 600 verts, 48 rouges, 19 verts au second essai. Comparée aux passages de la 1.307.0 (52175397275), de la 1.305.0 et de la 1.304.0. Aucun rouge n'est attribué à cette version. Ce tri ne remplace pas le verdict du Mac.

  | Essai | GitHub | Rejoué côte à côte (WebKit de Linux) | Lecture |
  |---|---|---|---|
  | `hors-ligne-lot-1-stockage-et-copies-depuis:92` | rouge deux fois | 1 sur 3 en 1.307.0, 1 sur 3 en 1.308.0 | instable : le rappel de sauvegarde couvre le menu |
  | `cloture-trimestre-1293:97`, `codex-de-depart:51`, `parcours-je-regarde:448`, `standards-sans-portfolio-lot-4:72`, `tampons-observation-lot-1-regler:212` et `:590` | rouges deux fois | 3 sur 3 des deux côtés | déjà rouges en 1.307.0 dans ce milieu |
  | `bulle-et-bandeau:96` | rouge deux fois | 2 sur 3 en 1.307.0, 3 sur 3 en 1.308.0 | instable avant cette version |
  | `critere-algorithmique-palette:169` | vert au second essai | 1 sur 4 en 1.307.0, 0 sur 4 en 1.308.0 | instable avant cette version |
  | `gel-etape-7:37`, `parcours-fleches` (« sous le zoom »), `tampons-observation-lot-3-production:336` | verts au second essai | 0 sur 4 des deux côtés | cause non établie |
  | `lot-i-bis-la-case-ouvre-un-codex:252` (ligne 286) | vert au second essai | non rejoué | instable connu en 1.304.0 et en 1.305.0 |

- Non joué : Safari, l'iPad, le Pencil réel.

## Essai de Grégoire sur l'iPad, après la mise en ligne

1. « Recharger », puis « 1.308.0 » au bas de la page.
2. Toucher « Animation » : le tableau blanc s'ouvre. Ouvrir un document, tracer au Pencil, aller à Équipes, revenir : le document et ses traits sont là.
3. Changer de groupe : le document de l'autre groupe disparaît. « Reprendre… » le pose ici, sans ses traits.
4. Menu à trois traits : « Mode sombre », puis « Mode clair », aussi en vue simple.
5. iPad en portrait : la barre à sept onglets tient sur une ligne.
6. Un trimestre clos actif, en mode sombre : le nom du groupe paraît une seule fois dans l'en-tête, et le bandeau « Lecture seule » se lit.
