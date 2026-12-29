# Rapport — le moteur relit une cohorte depuis un codex data

28 décembre 2026 · branche `lot/moteur-relit-une-cohorte-d-un-fichier`, partie de `main` (b79da0a) · PR en brouillon, sans version.
Consigne : `plans de travail/CONSIGNE-2026-12-28-moteur-relit-une-cohorte-d-un-fichier.md`.

Aucune règle de calcul n'est touchée. Aucun écran, aucun mot à l'écran. Rien n'est écrit, ni en base, ni dans `localStorage`, ni dans `indicesCP`.

## 1. Ce qui est livré

`RelectureCohorte.simulerCohorteDepuisCodexData(document, dossierDuGroupe, pratiqueId)` (`js/pratiques/relecture-cohorte.js`) rend, pour chaque élève d'un groupe du fichier, en ne lisant que le fichier :

1. l'état des objets suivis (`lireObjetSuivi`, tel quel) ;
2. le jugement propre à la pratique : par critère (type, niveau, donnée brute), par cible (niveau retenu, règle), par production (acceptable ou non, ensemble atteint), ou la note saisie en dénotation ;
3. la note, constructible ou non avec sa cause, et sa position devant les deux seuils de l'échelle.

Elle rend aussi `lecturesAbsentes` (ce que le calcul a demandé et que le fichier ne porte pas) et `champsEcartesLus` (ce que le fichier dit avoir laissé et que le calcul lit).

### Comment

- **Mesuré d'abord** : toutes les lectures du chemin de la note passent par `db.getSync` (treize clés ; la dénotation en ajoute deux). Aucune lecture directe de `localStorage`.
- **Une couture unique** dans `db.getSync` (`_lectureDetournee`, nulle hors simulation). Le contexte de simulation de `js/modes.js` la pose et la lève. Tant qu'un contexte porte `sourceFermee`, une clé que le fichier porte rend ce que dit le fichier ; une clé qu'il ne porte pas rend le défaut de l'appelant, jamais ce que le trimestre ouvert en dit, et elle est comptée.
- Seule `trimestres` traverse (c'est l'appareil, pas le groupe).
- Le cache de lot (`_cacheLecturePipeline`) n'est ni lu ni rempli sous source fermée ; le mode anonymisé de l'écran ne s'applique pas (il écrit un tableau de surnoms).
- `try/finally` : le contexte est effacé même quand le calcul échoue.
- `pratique-pan-specifications.js` gagne une méthode de lecture, `jugerLesTravaux(da)`, qui rend le verdict par production avec les fonctions que le calcul emploie déjà.

## 2. Preuves

| Vérification | Résultat |
|---|---|
| Banc neuf `tests/integration/relecture-cohorte-depuis-codex-data-2026-12-28.spec.js` (5 essais, dont l'échelle désignée) | vert sous Chromium et sous WebKit du conteneur |
| Avant le lot | la fonction n'existe pas ; la mesure du matin (état des lieux, § 6) donnait le groupe Par standards à 0 partout depuis le fichier |
| Notes, démo, hybride (10 élèves) et Par standards (10 élèves) | identiques à celles de l'application, élève par élève, avec un autre trimestre vide ouvert et sans aucun trimestre ouvert |
| Break-tests (5 ; le cinquième : échelle désignée ignorée, rouge) | couture neutralisée : 4 rouges ; identifiants non prêtés : rouge ; cache de lot relu : rouge ; sans `finally` : rouge. Tout remis. |
| Vitest entier | 16 732 verts sur 16 733 à la dernière passe complète ; la dernière rouge (`sentinelle-642`, un paramètre nommé `cle`) corrigée et rejouée seule, verte |
| Sentinelles de parité de `simulerIndices` | vertes, aucune retouchée |
| Bancs navigateur voisins (Comparateur, construction de la note, Par standards, tableau de notation), Chromium | voir § 6 |

Sentinelles de FORME touchées par mon propre lot (pas des sentinelles de parité) : `sentinelle-555-d` reçoit une ligne pour le fichier neuf (il emploie `seuilMaitrise` au sens du code de niveau, ce que la sentinelle demande d'inscrire) ; `sentinelle-contenir-complexite` n'est pas retouchée, le code a été découpé pour rester sous ses seuils.

**Non couvert** : Safari du Mac, iPad, les données réelles de Grégoire. Les « trois élèves à la main » de la consigne ont été remplacés par une comparaison par la machine des dix élèves de chaque groupe contre les lecteurs de l'application ; personne ne les a regardés à l'écran.

## 3. Suppositions prises (à confirmer)

1. La couture est unique, dans `db.getSync`, plutôt qu'un détournement site par site.
2. La pratique simulée devient, le temps du calcul, la pratique « active » du groupe relu.
3. Le lecteur PRÊTE à chaque élève un identifiant de sept caractères le temps du calcul, et rend ceux du fichier à la sortie (voir constat 5).
4. ~~Échelle déduite des évaluations du groupe.~~ **TRANCHÉ par Grégoire le 28 déc. 2026 (11 h et 11 h 38)** : « c'est l'utilisateur qui doit trancher sur l'échelle, pas Luciole ». La fonction reçoit un quatrième argument, `echelleId`, l'échelle que l'utilisateur désigne. Sans lui : celle que la pratique désigne ; sinon la seule du fichier, prise d'office quand il n'y en a qu'une ; sinon aucune, et la note est rendue « sans repère » (`echelle-non-designee`). Plus rien n'est déduit des évaluations. La sortie rend `echellesDuFichier`, pour qu'un écran puisse poser la question.
5. Une pratique qui n'est pas dans le fichier se lit dans celles que l'application fournit ; la sortie dit laquelle des deux sources a servi.

## 4. Constats — chacun avec son issue

Aucun n'est corrigé ici : la liste blanche de l'anonymisation est une décision de Grégoire, et le moteur n'est pas touché.

| n° | Constat | Mesuré ou lu | Issue |
|---|---|---|---|
| 1 | Les critères rattachés à un objectif de la carte d'alignement sont suivis SOUS l'objectif dans l'application. La carte (`planification_mindmap`) ne part pas dans le fichier : depuis le fichier, ils se lisent critère par critère. | mesuré (démo) | à décider par Grégoire (liste blanche) |
| 2 | Une production non recevable (plagiat, IA) part sans sa note. En cumulative, l'application la compte 0 ; depuis le fichier elle ne compte pas, et la note monte (59,2 devient 63,7 pour un élève de la démo). Hybride et spécifications : pas d'écart en démo. | mesuré | à décider par Grégoire (liste blanche) |
| 3 | Les observations à un critère gardent l'identifiant d'origine du groupe-cours (`criteres:GC_DEMO`) alors que le groupe est renommé `GC-1` : elles se détachent à la relecture (sans effet sur les notes), et l'identifiant d'origine reste dans le fichier. | mesuré | à inscrire (anonymisation) |
| 4 | La liste blanche écarte des champs que le moteur lit quand ils existent : sur la pratique, `config`, `reglesSpeciales`, `structure_evaluations`, `systeme_reprises`, `gestion_criteres`, `seuils`, `portfolio`, `objectifs`, `variante`, `nbEvaluationsPrevues` ; sur l'évaluation, `pointsAnalytiques`. | lu au code ; effet sur une note NON mesuré | à décider par Grégoire ; la sortie les nomme (`champsEcartesLus`) |
| 5 | Le moteur refuse un identifiant d'élève qui n'a pas sept caractères (neuf endroits) ; ceux du fichier en ont dix. Contourné par le prêt d'identifiants. | mesuré | à inscrire |
| 6 | Lectures que le calcul fait et que le fichier ne porte pas (elles reçoivent le défaut) : `fichiersTravaux` (les copies), `planification_mindmap`, `devisMinisteriels`, `preferencesUtilisateur`, et `grilleDepistage` quand le trimestre n'en a pas. | mesuré | assumé ; nommées dans `lecturesAbsentes` |
| 7 | Position devant les deux seuils : le groupe hybride de la démo emploie deux échelles, donc « sans repère » ; l'échelle Par standards de la démo n'a pas de seuils, donc « sans repère » aussi, comme dans l'application. | mesuré | TRANCHÉ le 28 déc. : l'utilisateur la désigne (supposition 4) |
| 8 | `indicesCP` manque au fichier pour un groupe jamais ouvert (vu sur le groupe Par standards de la démo). La relecture ne s'en sert pas : elle recalcule. | vu une fois, non revérifié après ouverture | sans conséquence ici |
| 9 | Dénotation : `ObjetSuivi` ne la nomme pas ; la relecture rend les objets en mode « critères » et, comme jugement, la note saisie et les cibles confirmées. | lu et joué sur une pratique de banc | à confirmer par Grégoire |
| 10 | Une pratique prédéfinie (par exemple `sommative-traditionnelle`) n'est pas résolue par `obtenirPratiqueParId` : la relecture rend « pratique introuvable ». | mesuré | à inscrire |

**Lectures hors du contexte de simulation** (demandé par la consigne) : aucune lecture directe trouvée. Toutes passaient par `db.getSync`, mais HORS de `_CLES_SIMULABLES` : onze clés lisaient donc le trimestre ouvert (pratique, échelles, grilles, groupe-cours, cours, inscriptions aux cibles, modalités…). La source fermée les couvre toutes d'un coup.

## 5. Pour l'assemblage

- Jetons `?v=` de `js/db.js`, `js/modes.js`, `js/pratiques/pratique-pan-specifications.js` non relevés (laissés à la release) : `sentinelle-anticache-fichiers-modifies` peut rougir en local une fois la branche commitée.
- `js/db.js` et `js/modes.js` sont des fichiers centraux : le verdict Safari complet du Mac reste à jouer.
- Rien à annoncer aux Nouvelles : aucun écran ne s'en sert encore.

## 6. Bancs voisins sous Chromium

19 fichiers autour de la simulation, de la construction de la note, du Par standards, du tableau de notation et de l'anonymisation : 81 verts, 10 sautés, 1 rouge. Le rouge (`lot-a-anonymisation-enregistre`, R5, présences par sous-groupe) est rouge AUSSI sans le lot, rejoué seul sur `main` : il n'est pas de ce lot. Inscrit ici, pas corrigé.

