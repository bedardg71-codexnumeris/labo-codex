# Rapport — lot (f) « Fiches de la notation, sans calcul » (4 et 5 déc. 2026)

## Relais

- **Branche** : `lot/fiches-notation-2026-12-04`, partie du sommet final du lot (e) (`eee34a2`). Poussée, sommet de code `b2dc87a` ; `main` n'est pas touchée.
- **Demande de fusion en brouillon : #88**, vers `main`. Aperçu Netlify : https://deploy-preview-88--codexnumeris-051225.netlify.app (statut lu « pending » au moment d'écrire, à relire sur GitHub).
- **Fait** : les six points ont chacun leur commit, leur essai et leurs break-tests. Trois volets ne sont PAS faits et sont décrits plus bas : le volet P du point 3 (il changerait une moyenne affichée), la phrase du glossaire du point 4 (fichier interdit), le nom de la pratique de la démo du point 5 (bloqué par la sentinelle #825, qui exige une release).
- **Reste à Grégoire** : relire les mots proposés (plus bas, par écran) ; trancher les trois volets non faits ; les six gestes sur l'aperçu.
- **Arrêts rencontrés** : un seul, au point 3 (une moyenne affichée aurait bougé). Aucune note ne bouge sur les deux bancs, aucun texte reçu par l'étudiant·e n'est touché, aucune donnée enregistrée n'est réécrite sans geste, rien n'est supprimé.
- **Fichiers interdits** : aucun n'est touché, `js/pack-demo-10.js` compris (voir point 5).
- **WebKit** non passé (convenu). La suite Chromium entière non plus : seuls les bancs concernés (plus bas).

## Point 1 — une pratique qu'un groupe-cours emploie ne se supprime pas (#1057)

| Fait | Fichier et ligne | Commit | Essai |
|---|---|---|---|
| Le refus, avant le codex et avant la question, sur les deux gestes de la fiche | `js/pratiques-gestion.js:1094` (`refuserSuppressionSiEmployeeMat`), appelé en `:1111` et `:3379` | `7811dd9` | `tests/integration/fiches-notation-pratique-employee-2026-12-04.spec.js` (4) |
| La règle et son message, en un seul point | `js/pratiques/pratique-registre.js:1995` (`groupesCoursEmployantLaPratique`), `:2015` (`messageRefusSuppressionPratiqueEmployee`) | `7811dd9` | `tests/unit/fiches-notation-point-1-2026-12-04.test.js` (10) |
| Le chemin du gestionnaire de pratiques refuse aussi | `js/pratiques/pratique-manager.js` | `7811dd9` | même essai unitaire |
| L'écran Données compare les identifiants normalisés | `js/donnees-v2.js:1000` | `7811dd9` | même essai unitaire |
| `nomAfficheGroupeCours` exposé pour nommer les groupes | `js/trimestre-v2-groupes-cours.js` | `7811dd9` | — |

Break-tests : 3 joués, rouges, remis. BACKLOG #1057 coché.

**Supposé** : le message envoie à « Cadre › Trimestre » pour changer la pratique d'un groupe-cours. **Trouvaille inscrite, non corrigée** : « Supprimer définitivement » du menu ⋮ reste offert sur un exemple de la démo.

## Point 2 — « Retirer de ce trimestre » garde la pratique (#1066)

| Fait | Fichier et ligne | Commit | Essai |
|---|---|---|---|
| Une pratique sans exemplaire en bibliothèque y est copiée d'abord, puis retirée ; si la copie échoue, alerte et rien n'est retiré | `js/pratiques-gestion.js:1026` (`copierPratiqueDansBibliothequeMat`), `retirerPratiqueDeLaSelection` | `60c05e2` | `tests/integration/fiches-notation-retirer-garde-en-bibliotheque-2026-12-04.spec.js` (3) |
| Le message dit où la pratique est allée | `js/pratiques-gestion.js:1033` (`motRetireeDuTrimestreMat`) | `60c05e2` | même banc |

Le stock n'est pas touché : une pratique déjà retirée avant ce lot et absente de la bibliothèque reste absente. BACKLOG #1066 coché.

**Supposé** : dans la démo, « Retirer » copie aussi une pratique de la démo dans la bibliothèque, comme le fait déjà « Garder dans ma bibliothèque ».

## Point 3 — la Liste n'écrit plus « 0 % » sur du vide (#1067)

| Fait | Fichier et ligne | Commit | Essai |
|---|---|---|---|
| Moyenne C : un tiret quand aucune complétion n'est connue ; les 0 enregistrés (#394) restent des 0 | `js/etudiants.js:807` (`estUnNombreDeLaListe`), `:812` (`celluleCompletionDeLaListe`) | `f6d21d0` | `tests/unit/fiches-notation-point-3-2026-12-04.test.js` (4), 2 break-tests |

**Volet P : NON FAIT (arrêt).** Faire lire `noteConstructible` au P hors « Par standards » défait la borne du 21 nov. (décision de Grégoire du 20 nov. : sa pratique de l'automne ne change pas, ni ses calculs ni ce que ses écrans en disent). La sentinelle `sentinelle-par-standards-lots-3-4` (R13b) le garde, et la moyenne affichée de son relevé de base passerait de 47 % à 70 %. **Recommandation** : laisser tel quel jusqu'à la fin du trimestre d'automne ; si le tiret est voulu avant, c'est une décision sur ce que la moyenne P veut dire, pas un correctif d'affichage. BACKLOG #1067 coché avec ce motif.

## Point 4 — pondération vide ou 0 (#483)

| Fait | Fichier et ligne | Commit | Essai |
|---|---|---|---|
| Une seule lecture de « pondération sans valeur » (vide, illisible ; 0 a une valeur) | `js/pratiques/pratique-registre.js:1274` (`ponderationSansValeur`) | `f120f35` | `tests/integration/fiches-notation-ponderation-vide-2026-12-04.spec.js` |
| Le tableau le dit sous le titre de la colonne, en cumulative seulement | `js/tableau-notation.js:79` (mot), `:593` (mention) | `f120f35` | même banc |

Aucune règle de calcul ne change. BACKLOG #483 coché.

**Glossaire : NON FAIT.** La phrase vit dans `js/accompagnement-contenu-terme.js:466` (fichier interdit). Texte proposé, à poser par la session qui tient ce fichier : « Dans une pratique cumulative, un travail formatif reçoit une pondération de 0 : ce travail reste hors de la note et la pratique reste cumulative. Dans une pratique hybride, la pondération ne décide pas : c'est le bloc où la production est rangée qui décide si la production entre dans la note. »

## Point 5 — plus de « PAN » dans un nom de pratique affiché

| Fait | Fichier et ligne | Commit | Essai |
|---|---|---|---|
| Quatre pratiques offertes renommées | `js/pratiques/pratiques-predefines.js:24`, `:265`, `:361`, `:590` | `957172f` | `tests/unit/fiches-notation-point-5-2026-12-04.test.js` (10), 3 break-tests |
| Description de « Modèle simple », et sa forme d'avant rangée | `js/pratiques-bibliotheque.js:71` ; `FORMES_ANTERIEURES_DES_MODELES`, `:232` | `957172f` | même essai ; `sentinelle-modele-par-standards` (empreinte) |
| Trois titres du guide « Modalités » | `js/guides-pedagogiques.js:291`, `:308`, `:322` | `957172f` | même essai |

Ce qui est mesuré et qui tempère la portée du point :

- **Les quatre noms de `pratiques-predefines.js` ne s'affichent nulle part aujourd'hui** (inférence par recherche : le seul lecteur de `PRATIQUES_PREDEFINES` est une migration qui lit les identifiants). Ils n'ont pas de champ `type` : la famille est déduite de leur méthode de calcul et de leurs reprises, pas lue au registre.
- **Le guide « Modalités » n'a plus de bouton** depuis le 21 nov. (`index.html:5499`, décision de Grégoire, le temps de sa révision). Ses trois titres ne s'affichent donc pas non plus. Son corps dit encore « Labo Codex implémente actuellement deux PAN » et décrit la famille STD par niveaux de maîtrise : le titre « Hybride (code STD…) » ne s'accorde pas avec cette prose. **Trouvaille inscrite, non corrigée** : elle relève de la révision du guide.
- **Seul changement visible aujourd'hui** : la description de « Modèle simple » dans la bibliothèque et dans l'assistant.

**Pratique de la démo : NON FAIT.** La sentinelle #825 refuse au pre-push tout changement de `js/pack-demo-10.js` sans release dans le même push (son adresse ne change qu'avec le build). Une release engage publiquement : elle n'est pas du ressort de ce lot. Ligne à changer à l'assemblage de la release, `js/pack-demo-10.js:7448` : `"nom": "Par spécifications (démo)"`. Deux bancs citent l'ancien nom et suivront alors : `retouches-1262-2026-12-01.spec.js:84-85`, `bibliotheque-deux-colonnes-1156.spec.js:606, 646, 655`. Les démos déjà entrées gardent l'ancien nom (stock).

Vérifications demandées : « Modèle sommatif » → « Modèle cumulatif » est déjà fait (28 nov., avec sa forme d'avant). #690 : la sentinelle `sentinelle-690-aucun-prenom-dans-le-code` existe et passe.

## Point 6 — « Revenir au modèle d'origine »

| Fait | Fichier et ligne | Commit | Essai |
|---|---|---|---|
| Sur la copie modifiée d'un modèle fourni, le geste du menu ⋮ change de nom | `js/pratiques-gestion.js:263` (`modeleDOrigineDeLaCopieModifiee`), `:272` (mots) | `b2dc87a` | `tests/integration/modele-fourni-non-supprimable.spec.js` (2 essais neufs), 3 break-tests |
| Sa question dit ce qui est perdu et ce qui revient ; le codex est proposé avant (#1007) | `js/pratiques-gestion.js:283` (`questionRevenirAuModele`) | `b2dc87a` | même banc ; `sentinelle-1007-propose-codex` réancrée |

Vérifié au banc : après le geste, la fenêtre reste ouverte et la ligne montre le modèle « fourni avec l'application » tout de suite, sans son ⋮. Le mécanisme est inchangé.

**Trouvaille inscrite, non corrigée** : dans le bloc « Homonymes », le bouton de la même copie s'appelle encore « Supprimer » (libellé partagé par toutes les bibliothèques) ; il pose bien la nouvelle question.

## Mots proposés

Tous sont lus par l'enseignant·e. Marqués `MOT PROPOSÉ 2026-12-04` dans le code.

| Écran | Texte actuel (avant le lot) | Texte proposé |
|---|---|---|
| Conception › Pratiques, suppression d'une pratique employée | aucun : la suppression passait | « Impossible de supprimer la pratique « X ». Le groupe-cours « G » emploie la pratique « X ». Choisis d'abord une autre pratique pour ce groupe-cours, dans Cadre › Trimestre. Ensuite, la pratique « X » pourra être supprimée. » (au pluriel : « Les groupes-cours « A », « B » et « C » emploient… ») |
| Données, dépendances d'une pratique | formulation d'avant, sans consigne | « Le groupe-cours « G » emploie cette pratique. Choisis d'abord une autre pratique pour ce groupe-cours. » |
| Bibliothèque des pratiques, après « Retirer de ce trimestre » | « Pratique retirée de ce trimestre » | « La pratique « X » est retirée de ce trimestre. La pratique « X » reste dans ta bibliothèque : le geste « Utiliser dans ce trimestre » ramène la pratique « X » dans ce trimestre. » |
| Tableau de notation, sous le titre d'une colonne (cumulative) | rien | « compte pour 1 tant que la pondération est vide » |
| Glossaire (non posé, fichier interdit) | phrase actuelle du formatif | voir point 4 |
| Pratiques offertes (non affichées aujourd'hui) | « PAN-Standards (5 niveaux) » | « Hybride (5 niveaux) » |
| idem | « PAN-Standards (IDME + SRPNF) » | « Hybride (IDME + SRPNF) » |
| idem | « PAN-Spécifications (notes fixes) » | « Par spécifications (notes fixes) » |
| idem | « PAN-Jugement global » | « Dénotation (jugement global) » |
| Démo (non posé, attend la release) | « PAN – Spécifications (démo) » | « Par spécifications (démo) » |
| Bibliothèque et assistant, description de « Modèle simple » | « Pour débuter avec PAN – Spécifications » | « Pour débuter avec une pratique par spécifications » |
| Guide « Modalités », titre (sans bouton aujourd'hui) | « Modalités d'évaluation (PAN et sommative) » | « Modalités d'évaluation (pratiques alternatives et pratique cumulative) » |
| Guide, intertitre | « Les PAN – renouveler la note » | « Les pratiques alternatives de notation : renouveler la note » |
| Guide, intertitre | « PAN-Standards (code STD, aussi appelée Maîtrise) » | « Hybride (code STD, aussi appelée Maîtrise) » |
| Bibliothèque des pratiques, menu ⋮ d'une copie modifiée d'un modèle | « Supprimer de ma bibliothèque » | « Revenir au modèle d'origine » (survol : « Effacer les modifications de cette pratique et retrouver le modèle fourni avec l'application ») |
| Même geste, la question | « Supprimer définitivement la pratique « X » de la bibliothèque ? Cette action est irréversible. » | « Revenir au modèle d'origine « M » ? Les modifications apportées à la pratique « X » dans ta bibliothèque seront perdues. Le modèle « M » revient dans ta bibliothèque tel qu'il est fourni avec l'application. Cette action est irréversible. » |

## Lignes touchées dans `index.html` et `js/guides-pedagogiques.js`

`index.html` : dix jetons `?v=`, aucun texte. `js/trimestre-v2-groupes-cours.js` (`20261204fn1`), `js/pratiques-bibliotheque.js` (`20261204a`), `js/pratiques-gestion.js` (`20261204i`), `js/donnees-v2.js` (`20261204b`), `js/etudiants.js` (`20261204a`), `js/pratiques/pratique-registre.js` (`20261204d`), `js/pratiques/pratiques-predefines.js` (`20261204a`), `js/pratiques/pratique-manager.js` (`20261204a`), `js/tableau-notation.js` (`20261204e`), `js/guides-pedagogiques.js` (`20261204b`).

`js/guides-pedagogiques.js` : un commentaire de deux lignes (`:289-290`) et les trois titres (`:291`, `:308`, `:322`). Rien d'autre.

## Vitest et bancs

- **Vitest entier** (avant le dernier push) : 1 021 fichiers, 13 789 essais, tous verts.
- **Banc d'équivalence de l'hybride** : 221 essais verts (les 213 cas et leurs garde-fous). **Banc de la cumulative** : 109 essais verts (les 96 cas et leurs garde-fous). Aucune constante touchée.
- **Bancs Chromium rejoués après le point 6** : bibliothèque à deux colonnes, modèle fourni, renommer une pratique, fiche complète, fermer la notation, fiches de la notation : 106 passés, 5 sautés, aucun rouge. `retouches-1262` rejoué vert au point 5.
- Sentinelles ajustées parce qu'elles lisent la source : `sentinelle-modele-par-standards` (empreinte et description), `sentinelle-1007-propose-codex` (ancre), `sentinelle-pratique-std-voyage` (ancre), `tableau-notation-1` (compte des mots proposés).

## Gestes pour Grégoire (Chrome sur iPad, démo ou espace vide, jamais tes vraies données)

1. **Démo, Conception › Pratiques.** Ouvre la pratique qu'un groupe-cours emploie et demande sa suppression. ⮕ Un refus qui nomme le groupe-cours et dit quoi faire ; aucune fenêtre du codex avant.
2. **Démo, bibliothèque des pratiques.** « Retirer de ce trimestre » sur une pratique qu'aucun groupe-cours n'emploie. ⮕ Le message dit qu'elle reste dans ta bibliothèque ; elle y est, et « Utiliser dans ce trimestre » la ramène.
3. **Espace vide, Suivi › Liste.** Une classe de deux noms fictifs, aucune évaluation. ⮕ La moyenne de la complétion montre un tiret, pas « 0 % ».
4. **Espace vide, pratique cumulative, tableau de notation.** Une production sans pondération. ⮕ Sous son titre : « compte pour 1 tant que la pondération est vide » ; la mention part dès qu'une pondération est saisie, 0 compris.
5. **Démo, bibliothèque des pratiques.** Lis la description de « Modèle simple ». ⮕ Elle ne dit plus « PAN ».
6. **Démo, bibliothèque des pratiques.** Mets un modèle fourni dans le trimestre, modifie-le, garde-le dans ta bibliothèque, puis ouvre son ⋮ du côté bibliothèque. ⮕ « Revenir au modèle d'origine » ; après la question, la ligne redevient le modèle « fourni avec l'application » sans recharger. (Le chemin exact pour obtenir une copie modifiée sous l'identifiant du modèle n'a pas été rejoué à la main : le banc sème la copie directement.)
