# Rapport : 1.306, la suite du ménage (les conteneurs cachés)

27 décembre 2026. Consigne : `plans de travail/CONSIGNE-2026-12-27-menage-du-code.md`, §5. Feu vert de codage de Grégoire le 27 décembre, 13 h 18 (Toronto). **Rien n'est fusionné ni en ligne : une PR en brouillon, posée sur la pile de la 1.305.**

**Dernier relais.** Départ : le sommet de la pile 1.305, `lot/1.305-f-carte-supprimee-et-ses-notes` à `38ff97bd0` (PR 320). Branche : `lot/1.306-conteneurs-caches`. Aucun numéro de version, aucune ligne aux Nouvelles : rien ne change à l'écran.

**Ce qui est établi et ce qui ne l'est pas.** Établi par exécution sous Chromium : ce qui tournait encore avant le retrait, l'égalité des notes de la démo, l'égalité de l'écran des cartouches sur trois gestes. Établi par recherche : l'absence d'appelant de chaque nom retiré. **Non joué : WebKit, Safari, l'iPad.** Le verdict se fait sur le Mac à l'assemblage.

## Ce que c'est

Trois écrans de la Conception (grilles, cartouches de rétroaction, productions) ont été refaits autour d'un menu et d'une fiche. L'ancien écran restait dessous, dans des blocs d'`index.html` marqués `u-hide`, que les scripts continuaient de remplir à chaque geste. La 1.305 (lot E) a retiré celui des grilles. Ce lot retire ceux des rétroactions et des productions, et deux fonctions des grilles que plus rien n'atteignait.

## La preuve au navigateur, avant de retirer

Une copie du départ où chaque fonction visée écrit une trace à son entrée a joué les 110 bancs Chromium qui touchent ces écrans (742 essais : 698 verts, 14 rouges, 30 sautés ; ces rouges sont ceux du départ sous Chromium, le lot n'y est pas).

| Fonction | Entrées | Ce qu'elle faisait |
|---|---|---|
| `afficherTableauProductions` | 1 043 | dessinait le tableau dans le bloc caché ; seule partie vue : la zone « À vérifier » |
| `chargerSelectGrillesRetroaction` | 974 | remplissait le menu caché des grilles |
| `mettreAJourResumeTypes` | 126 | écrivait dans le bloc caché |
| `mettreAJourPonderationTotale` | 117 | écrivait le total et son statut dans le bloc caché |
| `chargerCartouchesRetroaction` | 13 | remplissait le menu caché des cartouches |
| `afficherToutesLesProductionsParType` | 5 | dessinait la vue par type dans le bloc caché |
| `monterEvaluation`, `descendreEvaluation`, `ajouterProductionAuType` | 0 | boutons du tableau caché seulement |
| `afficherListeCriteres`, `supprimerCritere` | 0 | sans appelant depuis la 1.305 |

La trace a aussi montré le défaut que l'état caché portait : après « Créer la cartouche », le menu caché valait parfois une AUTRE grille que celle de la cartouche (3 fois), ou rien (7 fois). La fiche se relisait alors sur une valeur périmée.

## Ce qui est retiré, dans l'ordre de la consigne

1. **L'état déplacé.** La grille de la cartouche ouverte vit dans la cartouche (`cartoucheActuel.grilleId`). L'appelant la passe : `rouvrirCartoucheEnregistree(cartoucheId, grilleId)` après l'enregistrement, `initialiserNouveauCartouche(grilleId)` après une suppression.
2. **Les lectures redirigées.** `chargerMatriceRetroaction` et l'export PDF de la cartouche (`exporterCartoucheSelectionneeEnPDF`) n'ont plus de repli sur les menus cachés. Côté productions, la zone « À vérifier » a sa fonction, `rafraichirAvertissementsProductions`, appelée par les huit endroits qui passaient par l'ancien tableau.
3. **Le dessin caché retiré.** `js/cartouches.js` : `chargerSelectGrillesRetroaction`, `chargerCartouchesRetroaction`. `js/productions.js` : `afficherTableauProductions`, `mettreAJourPonderationTotale`, `mettreAJourResumeTypes`, `afficherToutesLesProductionsParType`, `monterEvaluation`, `descendreEvaluation`, `ajouterProductionAuType`. `js/grilles.js` : `afficherListeCriteres`, `supprimerCritere`.
4. **Le HTML.** `selectGrilleRetroaction`, `selectCartouche`, `aucuneEvalRetroaction`, `listeCartouchesExistants` ; `champsPortfolio`, `vueProductionsParType`, `tableauEvaluationsContainer`, `nombreEvaluations`, `ponderationTotale`, `statutPonderation`, `typesEvaluations`.

Environ 800 lignes de `js/` en moins.

### Le registre des noms protégés

Sept lignes sortent de `noms_stables.json` : `afficherListeCriteres` et `supprimerCritere` (accordé le 27 décembre, 12 h 03), et cinq noms des productions (`afficherTableauProductions`, `monterEvaluation`, `descendreEvaluation`, `mettreAJourPonderationTotale`, `mettreAJourResumeTypes`), accordés par Grégoire dans le fil de la 1.306 le même jour, 14 h 01.

## Ce qui reste en place, et pourquoi

- **Le bloc caché des grilles** (`formAjoutCritere`, `totalPonderationCriteres`, `statutPonderationCriteres`) et quatre fonctions de `js/grilles.js` que plus rien n'atteint à l'écran : `afficherFormCritere`, `modifierCritere`, `calculerTotalPonderationCriteres`, et peut-être `afficherChampFormule` (non mesurée). Ce sont des noms protégés : leur retrait demande l'accord de Grégoire. *Disposition : inscrit, #628.*
- **`supprimerProduction`** (`js/productions.js`), nom protégé : ses boutons n'existaient que dans les vues cachées. Le geste de l'écran est `supprimerProductionActive`. *Disposition : inscrit, #628.*
- **`totalPonderationProductions`** : vivante, lue par la chaîne d'étapes de la pratique.

## Trouvailles

1. **La phrase de l'Aide sur la pondération n'est pas tenue par l'écran.** « Conception › Productions affiche le total et dit ce qui manque ou ce qui est en trop, sans bloquer. » Ce total et ces mots ne s'écrivaient que dans le bloc caché, donc jamais à l'écran, avant ce lot comme après. Le total se lit à l'étape « Pondération » de la chaîne de la pratique, sans les mots « manquant » ni « en trop ». *Disposition : corrigé. Grégoire a choisi de corriger la phrase (27 déc., 14 h 05) et a validé ses mots (15 h 44) : « Dans Conception › Pratiques, l'étape « Pondération » de ta pratique affiche le total de tes productions. Elle reste à régler tant que le total n'est pas 100 %, et se signale en couleur s'il le dépasse. Rien n'est bloqué. » Le banc `sentinelle-aide-2026-10-28-lot-2d` lit la phrase et le code de l'étape.*
2. **L'ordre des productions ne se change plus à l'écran.** Les flèches monter et descendre n'existaient que dans le tableau caché. *Disposition : inscrit, sans symptôme vécu connu ; à Grégoire de dire s'il en a besoin.*
3. **Après la suppression d'une production, la zone « À vérifier » n'est pas redessinée.** Comportement inchangé (l'ancien appel visait une autre fonction). *Disposition : commenté ici, non touché.*
4. **Après la suppression d'une cartouche, la fiche montre une cartouche neuve et vide, bouton « Supprimer » compris.** Comportement inchangé, vu à la comparaison d'écran. *Disposition : inscrit.*

## Ce qui change dans un cas rare

Quand le menu caché était périmé, la fiche se fermait un court instant après « Créer la cartouche », ou restait cachée après une suppression si la grille avait été créée depuis le chargement de la page. La grille vient maintenant toujours de la cartouche : la fiche reste ouverte. C'est le seul écart de comportement connu.

## Aucune note ne change

Relevé de la démo (tous les indices, le détail de la note, la cible et le niveau RàI de chaque élève des trois groupes-cours) : identique, octet pour octet, à celui de la 1.304.0. Aucune erreur de page.

## Les essais

| Essai | Résultat |
|---|---|
| Sentinelle neuve `sentinelle-menage-1.306-conteneurs-caches` (6 essais) | verte ; **vue rouge, les six, sur le départ `38ff97bd0`** |
| Vitest entier, depuis `tests/` | 1 204 fichiers, 16 690 essais, tous verts |
| Bancs Chromium retouchés (`cartouche-enregistrer-reste-ouverte`, `lot-f-gestes-hors-temoin`, `standards-sans-portfolio-lot-3`) | verts |
| Écran des cartouches, avant et après (ouvrir, créer pour une autre grille, supprimer ; zone « À vérifier ») | identique |
| WebKit, Safari, iPad | **non joués** |

Essais accordés, parce qu'ils exerçaient ce qui est retiré : `sentinelle-522-lot3a` et `lot3b`, `refactor-productions`, `sentinelle-573`, `578`, `678`, `524`, `509`, `1007`, `1055`, `1075`, `sentinelle-noms-des-champs-1.297`, `sentinelle-menage-1.305-lot-a`, `sentinelle-bibliotheque-ia` (réancrée). Cliquets descendus : `sentinelle-467` (productions.js 11 → 8), `sentinelle-contenir-complexite` (415 → 412), `sentinelle-lot-F-gestes-hors-temoin` (productions.js 4 → 2).

## Suppositions

1. Le lot ne porte ni numéro ni ligne aux Nouvelles : rien ne change à l'écran.
2. Les neuf fichiers de `js/` touchés reçoivent un jeton de cache du jour ; `scripts/release.mjs` les reposera à l'assemblage.
3. Aucune ligne aux Nouvelles pour la phrase de l'Aide corrigée.
