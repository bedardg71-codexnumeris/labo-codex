# Rapport : les questions du navigateur (#678), lot A de la 1.301

24 décembre 2026 (Fable), fil « Remplacer les dernières alertes du navigateur ». Consigne : `CONSIGNE-2026-12-24-labo-et-aide.md`, lot A. Suite du lot B de la 1.288 (`RAPPORT-2026-12-23-alertes-du-navigateur-678.md`).

- Branche : `lot/1.301-a-confirm-prompt-678-2026-12-24`.
- Base : la branche de la demande 271 (`correctif/1082-ecarts-evaluation`, sommet `25352a1`), elle-même partie de `essai/reunion-provisoire-1.290-1.293-2026-12-24`, qui contient le lot C de la 1.294. La vérification Safari de la 1.290 peut encore changer le code : ses changements seront à joindre.
- Demande en brouillon ; ni fusion, ni release, ni ligne des Nouvelles.

## 1. Le compte, refait sur cette base

La consigne annonçait 31 `confirm(` et 5 `prompt(`. Mesuré : **29 `confirm(` et 4 `prompt(`**, dans cinq fichiers.

| Fichier | `confirm(` | `prompt(` |
|---|---|---|
| `js/cartouches.js` | 7 | 0 |
| `js/grilles.js` | 10 | 2 |
| `js/echelles.js` | 5 | 2 |
| `js/travaux-ui.js` | 6 | 0 |
| `js/productions-import-export.js` | 1 | 0 |
| `js/travaux-import.js` | 0 | 0 |

L'écart de trois avec la consigne n'est pas expliqué : je n'ai pas cherché quel lot les a retirés entre-temps.

## 2. Ce qui est codé

Les 33 appels passent par les fenêtres de l'application (`uiDialogues`). Après le lot, aucun `confirm(` ni `prompt(` ne reste dans ces six fichiers.

- **Une question** (29) passe par `confirmerAction`. Les mots de la question sont ceux d'avant. Le bouton porte le verbe du geste, jamais « Confirmer ». Un bouton qui détruit est rouge, et le focus s'ouvre alors sur « Annuler » (comportement de la fenêtre depuis #945).
- **Un nom à donner** (2 : dupliquer une grille, dupliquer une échelle) passe par `demanderSaisie`. Le nom proposé est dans le champ.
- **Un numéro à taper dans une liste** (2 : la grille d'accueil des cartouches, l'échelle de remplacement) passe par `demanderChoix`. On coche une ligne. Rien n'est coché d'avance et le bouton reste inerte tant que rien n'est coché.
- **« Veuillez re-déposer le fichier. »** (`js/travaux-import.js`) devient « Re-dépose le fichier. ».
- `js/ui-dialogues.js` : la fenêtre de choix garde les paragraphes de sa question (`preformate`), comme les trois autres. Quatre lignes.

### Les appelants et l'ordre des effets

Relevé avant de toucher : 32 des 33 appels étaient déjà dans une fonction `async` qui attendait autre chose juste avant (la proposition du codex, une lecture en base). Leurs appelants ne changent pas. Chaque appel est attendu (`await`) : rien ne s'exécute avant la réponse. La sentinelle le vérifie pour chacun.

Un seul appelant change : `retirerFichierPipeline` (`js/travaux-ui.js`) devient `async`. Son seul appelant est un bouton de la file d'import, par le répartiteur de `main.js`, qui n'attend rien. Comme la file peut bouger pendant que la question est ouverte, la fonction relit la file après la réponse et ne retire rien si un autre fichier occupe cet index.

Source ou stock : le lot ne change aucune donnée, ni ce qui s'écrit, ni ce qui est déjà écrit.

## 3. Mesures

- **Sentinelle** `sentinelle-678-conception-et-productions-sans-alert` étendue : 19 essais neufs (34 en tout). Aucun `confirm(` ni `prompt(` dans les six fichiers ; chaque question est attendue et son bouton dit le geste ; le rouge là où le geste détruit ; quatre essais joués (supprimer un critère refusé puis accepté, retirer un fichier de la file refusé puis accepté, la file qui bouge pendant la question). Quatre retours arrière vus rouges, puis annulés : un `confirm(` remis dans `echelles.js` ; un `await` retiré dans `grilles.js` ; la relecture de la file retirée ; le rouge retiré de « Supprimer les deux ».
- **Vitest entier**, depuis `tests/` : 15 902 essais, 15 900 verts. Les deux rouges sont ceux que la réunion provisoire annonce jusqu'à la release (`sentinelle-anticache-fichiers-modifies`, `sentinelle-825-ouverture-immuable`).
- **21 bancs Vitest** imitaient `confirm` et `prompt` pour ces fichiers (70 essais rouges après le codage). Ils gardent leur journal et leurs réponses par un pont, `tests/unit/_helpers/dialogues-du-banc.js`. `sentinelle-1007-propose-codex` a ses marqueurs de code réancrés (15 lignes).
- **Essai Chromium neuf** `questions-de-l-application-678.spec.js` : supprimer une grille, remplacer une échelle employée, nommer la copie d'une grille, chacun refusé puis accepté. Une fenêtre du navigateur qui s'ouvrirait fait échouer l'essai. Retour arrière vu rouge (`confirm(` remis dans la suppression d'une grille).
- **Essais Chromium existants** : une sonde temporaire, jamais commise, a noté quels fichiers atteignent une de ces questions. 334 fichiers joués (ceux qui écoutent une fenêtre du navigateur, plus ceux qui nomment un de ces gestes). **18 fichiers touchés**, réaccordés par un harnais, `tests/integration/harness/questions-de-l-application.js` : le gestionnaire que la spec donnait à `page.on('dialog')` reçoit aussi ces questions, et sa réponse devient un clic sur le vrai bouton. Cinq specs qui remplaçaient `window.prompt` dans la page y branchent aussi la saisie de l'application.
- Rejoués d'un trait, les 19 fichiers (le neuf et les 18) : 128 essais, 126 verts, 2 rouges. Le premier, `bibliotheque-deux-colonnes-1154` (« les passages »), lisait les états au vol juste après « Tout garder » ; la réponse à la question arrive maintenant un instant plus tard. L'essai attend les états ; rejoué seul trois fois, vert. Le second, `lot4-gabarit-algo-cartes`, rougit à son étape 3, avant d'atteindre une question du lot : rejoué sur la base sans le lot, il y rougit aussi (1 fois sur 8), au même endroit. Il est intermittent sous Chromium, avec ou sans le lot.
- Limites de la sonde : chaque fichier était arrêté après 200 secondes ; un essai placé après ce délai dans un long fichier n'a pas été vu. Sous Chromium, environ la moitié des specs rougissent pour d'autres raisons (formulations de WebKit) : un essai rouge avant d'atteindre une question n'a pas été vu non plus.
- Non joués : le reste de Playwright, WebKit, Safari, iPad.

## 4. Ce qui se croise avec les autres lots

- **Demande 271** (lot C de la 1.300), la base : `js/travaux-ui.js` est touché par les deux lots, sans conflit (reprise de ses trois commits jusqu'à `25352a1`). Sa phrase de la corbeille (5.49) vit dans `js/liste-evaluations.js`, que ce lot ne touche pas.
- **Lot C de la 1.294** (demande 231), dans la base : `js/travaux-ui.js`, `js/travaux-import.js`. Rien à reprendre.
- **Lots A et B de la 1.300** : ce lot change une ligne à 33 endroits de `cartouches.js`, `grilles.js`, `echelles.js`. Si le lot B (noms de critères) touche `grilles.js`, le conflit sera de lignes voisines, pas de sens.
- **Lots A et B de la 1.294** (démarrage) : ce lot ne touche ni `index.html` ni l'ordre de chargement. `ui-dialogues.js` doit rester chargé avant ces cinq fichiers, comme aujourd'hui.
- **Lot B de la 1.301** (demande 270, encadré du PDF) : aucun fichier commun.
- **Lot E de la 1.301** (demande 267) : sa sentinelle des chemins (#1189) lit les textes d'écran. Les questions de ce lot gardent leurs mots ; aucune ne porte de chemin.
- **Jetons anticache** à refaire à l'assemblage (`scripts/release.mjs`) : `cartouches.js`, `grilles.js`, `echelles.js`, `travaux-ui.js`, `travaux-import.js`, `productions-import-export.js`, `ui-dialogues.js`.
- `BACKLOG.md` : une ligne ajoutée sous #678. La fiche n'est pas cochée : elle se coche à la mise en ligne.

## 5. Trouvailles, avec leur issue

- `dupliquerEchelle` (`js/echelles.js`) n'a plus de bouton à l'écran (dit dans le code depuis août). Convertie quand même : des bancs la tiennent. Issue : dite ici, non inscrite.
- La fenêtre de remplacement d'une échelle écrit « 1 production suivront » (`decrirePorteursEchelle`, accord du verbe). Code d'avant le lot. Issue : dite ici, non inscrite.
- Hors de ces six fichiers, il reste des fenêtres du navigateur : 167 `alert(`, 63 `confirm(` et 10 `prompt(` dans 53 autres fichiers (compte brut hors commentaires, pas trié par parcours). La fiche #678 ne couvre que les trois parcours de la première chronique. Issue : dite ici, non inscrite ; à Grégoire de dire si une suite l'intéresse.
- `lot4-gabarit-algo-cartes.spec.js` est intermittent sous Chromium à son étape 3 (la carte « Note » pas encore ouverte quand l'essai la lit), sur la base comme avec le lot (voir § 3). Je n'ai pas mesuré si le lot le rend plus fréquent : mes séries sont trop courtes pour le dire. Issue : dite ici, non inscrite.

## 6. À valider par Grégoire, en un lot

### Les boutons (T1)

1. **« Supprimer »**, rouge, pour treize questions : une cartouche (trois chemins), un critère (deux), un sous-critère, un niveau, une grille (deux), une échelle (deux), une collection, un fichier importé.
2. **« Supprimer les deux »**, rouge : le fichier importé et son évaluation.
3. **« Retirer »**, rouge : une tranche du barème ; une cartouche de la Bibliothèque quand elle reste dans sa grille (la question dit déjà « Retirer »).
4. **« Retirer »**, pas rouge : un fichier de la file d'import (rien n'est détruit, le fichier se re-dépose).
5. **« Remplacer »**, rouge : la porte de la réassignation (le fichier existant part à la corbeille).
6. **« Remplacer »**, pas rouge : la liste des échelles de remplacement (la fenêtre de choix n'a pas de bouton rouge aujourd'hui).
7. **« Continuer »** pour cinq questions qui finissent par « Continuer ? » ou « Continuer quand même ? ».
8. **« Importer »** pour quatre questions (les grilles, les cartouches et les échelles d'un autre trimestre ; les fichiers en attente). **« Ajouter »** pour deux (mes grilles, mes échelles vers la Bibliothèque).
9. **« Déplacer »** pour les cartouches d'une grille qu'on supprime : sur la question, puis sur la liste des grilles d'accueil.
10. **« Dupliquer »**, avec les titres **« Dupliquer la grille »** et **« Dupliquer l'échelle »** au-dessus du champ du nom.
11. Le titre des 29 questions est celui que la fenêtre met par défaut : **« Confirmer »**. Veux-tu un titre propre à chaque famille, ou celui-là suffit ?

### Les mots changés

12. La parenthèse « (OK = supprimer les deux, Annuler = ne rien supprimer) » est retirée : elle nommait les boutons du navigateur.
13. « Entre le numéro de la grille : » et « Entre le numéro, ou Annuler pour ne rien changer : » sont retirées : on coche une ligne.
14. « Le fichier original n'est plus disponible (session expirée). **Re-dépose le fichier.** »

### Les suppositions

15. **S4**, comme codée aux points 1 à 6 : le bouton qui détruit porte le verbe du geste, l'autre « Annuler ».
16. Un nom laissé vide à la duplication n'écrit rien, comme avant.
17. La grille d'accueil et l'échelle de remplacement se cochent, sans présélection, même quand une seule est offerte.

Captures (1180 × 820 et 820 × 1180, clair et sombre) : `/mnt/project-files/alertes-678/lot-a-1.301/`.
