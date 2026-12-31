# Les essais instables qui restent, après la 1.316.0

31 décembre 2026. Branche `essais/instables-qui-restent-2026-12-31`, partie de main 1.316.0 (f34b2d3c9). Rien n'est fusionné.

**Mesuré où** : sur les Mac de GitHub (macOS 26, WebKit de Playwright 1.60.0 et 1.66.1), sans reprise pour les essais répétés. Le Mac de Grégoire n'a servi que pour #1296 et #1344 (voir plus bas) ; Safari et l'iPad n'ont rien dit.

## Trois défauts de Luciole, réparés

Aucun n'a été signalé par Grégoire. Ils ont été vus aux essais répétés.

1. **#1357, parcours de l'orthopédagogie, « Une intervention »** (`suivreContour`, `js/parcours-moteur.js`). Le moteur centrait le bouton et sortait de l'écran le champ où le curseur venait d'être mis. Safari y ramenait la page et le bouton sortait à son tour. Les deux restent maintenant ensemble à l'écran. Avant : 2 rouges sur 40 avec la 1.60.0. Après : 0 sur 80 (quarante par outil) à la seconde vérification.
2. **Parcours « Mettre ta classe en place »** (`defilerVers`, `tenirLaPlace`, même fichier). Sur un appareil occupé, la page défilait pendant que la section s'ouvrait encore et s'arrêtait trop haut : le formulaire restait hors de l'écran. Le moteur attend que la section ait fini de s'ouvrir, puis la tient à sa place environ trois secondes, sauf si la personne défile, touche ou tape. Une première version faisait bouger la page de 2 px sous la bulle (`parcours-je-regarde:448`, rouge) ; corrigée, 0 rouge sur 20.
3. **Annoter, étiquette de la copie ouverte** (`_remarquerCopieOuverte`, `js/travaux-ui.js`). Une copie touchée pendant que la page se construit s'ouvrait, mais son étiquette n'était plus marquée active et ne disait ni « EN COURS » ni « Incomplet ». Essai neuf, rouge 2 sur 2 sans le correctif et vert 2 sur 2 avec. `statut-incomplet` : 9 rouges sur 12 et 2 sur 12 (premier essai, selon l'outil) avant, 0 ensuite.

## Essais accordés, l'application n'y était pour rien

| Essai | Cause |
|---|---|
| #1345, `nous-faisons-evaluer:37` | le banc lisait les points avant qu'ils soient vidés (environ 100 ms) |
| #1352, `evaluation-lot` « Optimisation » | le WebKit d'essai refuse de ranger les fichiers en base ; un clic tombait pendant un redessin |
| `parcours-2:236` | l'outil faisait défiler la page de 244 px avant de cliquer (journal : aucun appel de l'application) ; rouge aussi sur main, 2 sur 16 |
| `parcours-8-commentaires:601` | le banc choisissait la grille avant que la fiche de la production soit chargée ; rouge aussi sur main, 4 sur 16 |
| sous-critères, seuils, gel de l'étape 7, palettes Évaluation et Rétroaction | lecture trop hâtive de l'écran |

Les deux accords `parcours-2` et `parcours-8` n'ont été rejoués que dans le nuage (verts), pas sur Mac.

## #1296 et #1344, mesurés sur le Mac de Grégoire, 31 décembre au matin

WebKit de Playwright 1.60.0, un ouvrier, main 1.316.0 puis cette branche.

- **#1296, « capture 25 » de parcours-5.** La page descend de 63 px dans les 35 ms qui suivent l'arrivée de la bulle (mesuré, 30 passages sur 30). L'essai lisait la place du bouton puis cliquait : le bouton n'y était plus. L'essai attend maintenant que le bouton ne bouge plus. Avant : 3 rouges sur 10. Après : 0 sur 15. Toucher comme une personne (une seconde plus tard, appui de 100 ms) : 10 verts sur 10.
- **#1344, « Créer le cours » sans effet dans la mise en place de plusieurs essais** (sept au premier essai du verdict de la 1.317, tous verts au second). Journal des sept : formulaire complet, bouton libre, aucun avis, aucun cours. Pendant que le bloc s'ouvre, le bouton descend de 34 ou 35 px d'une image à l'autre (mesuré) ; l'essai clique 30 à 83 ms après la dernière saisie. **Très probable, pas prouvé** : le clic tombe à côté. Aucun des 40 passages rapides de la sonde n'a reproduit l'échec. À la vitesse d'une personne, bouton à l'écran : 35 verts sur 35. Rien n'indique donc un défaut de Luciole. L'essai attend maintenant que le bloc soit immobile ; le prochain verdict dira si ça suffit.
  Cinq passages lents de la sonde ont rougi : elle appuyait sous le bord de l'écran, défaut de la sonde.

## Ce qui reste

- **#1349** (plantage du navigateur d'essai) : 2 sur 10 avec la 1.60.0, 0 sur 10 avec la 1.66.1. Tient à l'outil : PR 369. Même chose pour « Exporter pour Léa » (`evaluation-lot:204`), 12 plantages sur 12 avec la 1.60.0 et 0 sur 12 avec la 1.66.1, sur ces machines.
- **#1275** : verte partout ici et du premier coup au verdict de la 1.317.
- **Rares, sans cause trouvée** : `nous-faisons-evaluer:37` à sa fin (l. 160, 1 sur 42), `bulle-fixe` (1 sur 40), `tableau-blanc-objets:793` (1 sur 20), `parcours-5-monter:230` (1 sur 20), `registre-longitudinal-915:231` (1 sur 20), `palette-evaluation:195` (1 sur 12 avec la 1.66.1).
- **Rouges connus, inchangés** : `je-regarde-commentaires`, `je-regarde-lire-ta-classe`, `je-regarde-recevoir`, `nous-faisons-recevoir`, deux essais chacun ; déjà dans `scripts/playwright-baseline.json`.

Les fiches #1345, #1352 et #1357 se ferment après un verdict vert du Mac, pas avant.

Passages GitHub : 52894731504 (avant), 52913977098, 52928919011 (après), 52937536822 (sonde). Branche de mesure `mesure/reserve-795-2026-12-29`, jetable.
