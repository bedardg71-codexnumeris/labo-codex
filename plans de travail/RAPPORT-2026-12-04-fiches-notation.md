# Rapport — lot (f) « Fiches de la notation, sans calcul » (4 et 5 déc. 2026)

## Relais

- **Branche** : `lot/fiches-notation-2026-12-04`, partie du sommet final du lot (e) (`eee34a2`). Poussée, sommet de code `b2dc87a` ; `main` n'est pas touchée.
- **Demande de fusion en brouillon : #88**, vers `main`. Aperçu Netlify : https://deploy-preview-88--codexnumeris-051225.netlify.app (statut lu « pending » au moment d'écrire, à relire sur GitHub).
- **Fait** : les six points ont chacun leur commit, leur essai et leurs break-tests. Trois volets ne sont PAS faits et sont décrits plus bas : le volet P du point 3 (il changerait une moyenne affichée), la phrase du glossaire du point 4 (fichier interdit), le nom de la pratique de la démo du point 5 (bloqué par la sentinelle #825, qui exige une release).
- **Reste à Grégoire** : relire les mots proposés (plus bas, par écran) ; trancher les trois volets non faits ; les six gestes sur l'aperçu.
- **Arrêts rencontrés** : un seul, au point 3 (une moyenne affichée aurait bougé). Aucune note ne bouge sur les deux bancs, aucun texte reçu par l'étudiant·e n'est touché, aucune donnée enregistrée n'est réécrite sans geste, rien n'est supprimé.
- **Fichiers interdits** : aucun n'est touché, `js/pack-demo-10.js` compris (voir point 5).
- **WebKit** non passé (convenu). La suite Chromium entière non plus : seuls les bancs concernés (plus bas).

- **Finition du 6 déc.** (section en fin de rapport) : `origin/main` (1.266.1) est réunie dans la branche ; le « moy=0 % » vu par Grégoire est corrigé ; la phrase du glossaire est posée ; le banc #898 juge de nouveau les trois notes ; quatre mots sont validés. Le nom de la pratique de la démo (point 5) reste à l'assemblage.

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

## Finition du 6 déc. 2026

Consigne de Cowork, après l'essai de Grégoire sur l'aperçu n° 88 (6 déc., 2 h 37 à 3 h 05, Chrome sur l'iPad). Branche `lot/fiches-notation-2026-12-04`, partie de `3ad1cc04b`. Rien n'est poussé sur `main`.

### Réunion de `origin/main` (`e874691c2`, la 1.266.1)

Par une fusion (`83ad916ec`). Trois conflits, aucun ne touche au calcul.

- **`index.html`**, jetons `?v=` : le jeton qui a servi le contenu quand le contenu est celui d'un seul côté ; un jeton neuf quand les deux côtés ont changé le fichier, ou quand le même jeton aurait servi deux contenus (`js/guides-pedagogiques.js` et `js/donnees-v2.js` portaient `20261204b` des deux côtés, avec deux contenus). La sentinelle anti-cache exige ensuite un jeton du jour du build (`1205-2040`) pour tout fichier changé depuis la release : les quinze fichiers du lot portent `20261205fn6`.
- **`js/pratiques-bibliotheque.js`** et **`tests/unit/sentinelle-modele-par-standards.test.js`** : la description de « Modèle simple ». `main` dit « Pour débuter avec la pratique Par spécifications » (retouches du 3 déc., en ligne depuis la 1.266.0) ; la branche proposait « Pour débuter avec une pratique par spécifications ». **Gardé : le texte de `main`**, déjà en ligne. Les deux intentions tiennent : plus de « PAN » dans la description, et la forme d'avant (« Pour débuter avec PAN – Spécifications ») reste rangée dans `FORMES_ANTERIEURES_DES_MODELES`, donc une copie rangée avant reste « fournie intacte ». La ligne « description de Modèle simple » du tableau des mots proposés, plus haut, est périmée.
- **Zones protégées et fichiers interdits** (`js/config.js`, `js/navigation.js`, `noms_stables.json`, `js/wizard-pratique-v2.js`, `js/pack-demo-10.js`) : diff vide contre `origin/main`.
- **Un jeton hors du lot a bougé** : `js/wizard-pratique-v2.js` passe de `?v=20261204c` (la ligne de `main`) à `?v=20261205a`. L'anti-cache refusait le commit : `20261204c` a déjà servi un autre contenu de ce fichier sur la branche de l'assistant (`ebccdc07`). Le fichier n'est pas touché, seule sa ligne d'`index.html` l'est. À l'assemblage, cette ligne sera de toute façon en conflit avec la branche de l'assistant.

### Point 1 — « moy=0 % » au-dessus d'une colonne de tirets : corrigé

- **Cause** (mesurée) : sans production assignée, `calculerCompletion` rend `null` ; l'écrivain des indices (`js/portfolio.js`, `_calculerEtStockerIndicesCPInterne`) en fait `C: 0` sans drapeau (`completionConstructible` n'est posé qu'en l'absence de pratique). `calculerTousLesIndices` rend donc le nombre 0. La cellule le cache par sa propre règle (deux tirets tant que ni C ni P ne dépassent 0) ; l'en-tête, lui, comptait ce 0. Le correctif du 5 déc. ne retirait que les `null` (groupe-cours sans pratique).
- **Correctif** : `js/etudiants.js`, `moyenneCompletionDeLaListe` et `aUneEvaluationDansLaListe`. Quand aucune cellule C des actifs ne montre un nombre, l'en-tête écrit « — ». Dès qu'une cellule en montre un, la moyenne est celle d'avant, au chiffre près : un 0 stocké compte toujours. La règle « C ou P dépasse 0 » n'est plus écrite qu'à une place, lue par les cellules, par la moyenne P et par l'en-tête C.
- **Essais** : `tests/unit/fiches-notation-point-3-2026-12-04.test.js`, deux essais neufs (la pratique présente sans production ; l'étudiant·e sans rien compte encore pour 0 à côté des autres). Break-test : la garde retirée, l'essai « une pratique présente, aucune production » rougit (« moy=0 % »). Remis.
- **Le volet P** : inchangé (décidé).
- **Ce qui reste, non corrigé** (supposition nommée) : j'ai lu « la même règle que les cellules » au sens étroit. Au sens large (sortir de la moyenne C tout·e étudiant·e dont la cellule montre un tiret), la moyenne C d'une vraie classe bougerait dès qu'un·e étudiant·e actif·ve n'a encore rien remis : c'est une moyenne affichée qui change, donc une décision de Grégoire, comme le volet P. Aujourd'hui cet·te étudiant·e montre « — » dans sa cellule et compte pour 0 dans l'en-tête. **Recommandation** : laisser jusqu'à la fin de l'automne. Deux détails du même ordre : l'info-bulle de l'en-tête dit encore « Moyenne C sur N actifs (les 0 % comptent) » à côté du tiret ; la source (`js/portfolio.js`) stocke toujours 0 pour une complétion sans objet, ce que lisent aussi le profil et le dépistage. Les corriger à la source toucherait d'autres écrans : hors lot.

### Point 3 — la phrase du glossaire : posée

`js/accompagnement-contenu-terme.js`, entrée « CUM — Cumulative » : la phrase du formatif est remplacée par les deux phrases proposées au point 4, marquées `MOT PROPOSÉ 2026-12-04`. Cette définition est le texte R1 que Grégoire a validé le 28 nov. : `sentinelle-familles-par-reglages-2026-11-28` la gardait mot pour mot et a rougi. Elle suit maintenant : R1 du 28 nov. avec la seule phrase du formatif remplacée ; le fichier validé (`plans de travail/TEXTES-2026-11-28-familles-par-reglages.md`) n'est pas touché.

Le point 5 de (f) (le nom de la pratique de la démo) reste à l'assemblage, comme demandé.

### Mots validés par Grégoire le 6 déc. (texte inchangé)

La marque `MOT PROPOSÉ 2026-12-04` devient « Validé par Grégoire le 6 déc. 2026, texte inchangé » à cinq places : `js/pratiques/fiche-deux-blocs.js` (deux marques, les deux phrases de « Ta note, en clair » quand le bloc Sélection est vide), `js/tableau-notation.js` (« Consignes transmises »), `js/pratiques/pratique-registre.js` (le refus de supprimer une pratique employée), `js/pratiques-gestion.js` (le message de « Retirer de ce trimestre »). `tableau-notation-1.test.js` compte désormais deux marques « proposé » dans le tableau. Les autres marques restent.

### Point 4 — le banc `pratiques-898-echelle-a-l-adoption`

- **D'où vient la troisième entrée** (mesuré) : la question d'adoption offre toutes les échelles du trimestre (`obtenirEchellesOffertesAdoption`), et le pack de la démo en porte trois depuis la 1.261.0 (28 nov., `96cb3b5c7`) : la troisième est l'échelle de sa pratique « Par standards (démo) ». **Voulue** : c'est le matériel de la démo, et ses cinq niveaux portent une valeur. L'application n'est pas touchée ; l'attente du banc suit.
- **La comparaison est jouée jusqu'au bout** : vert sous Chromium, avec les mesures imprimées (61,72 au profil et au Comparateur, 62 à l'export ; 62,62 et 63 pour la seconde pratique). Trouvaille dans mon propre lot : la note écrite à l'écran du profil était lue puis seulement imprimée ; elle est maintenant jugée.
- **Elle peut échouer**, trois break-tests, chacun rouge, chacun remis : le Comparateur plus un point (`js/portfolio.js`) → rouge à « profil = Comparateur » ; la note écrite au profil plus un point → rouge à la ligne neuve ; la note exportée plus un point → rouge à la cellule du fichier.
- **`scripts/playwright-baseline.json`** : le banc sort des échecs connus (19 au lieu de 20) et de la table des familles, avec une note datée. ⚠ Retrait fait depuis une passe Chromium : le vert WebKit reste à constater à l'assemblage, sur le Mac.

### Point 5 — mesuré et décrit, rien de corrigé

Mesures prises au navigateur sur la branche et sur `origin/main` : les deux rendent la même chose, à l'octet.

**(a) Démo, Évaluation › Tableau de notation : « Ni tes productions ni ta pratique n'ont d'échelle… ».** Oui, c'est aussi le cas sur `main`. Cause : la pratique active de la démo, « Hybride (démo) », porte une échelle embarquée dont les quatre niveaux sont écrits dans une forme ancienne (`valeur_pourcentage`, `label`). Le tableau ne retient un niveau que s'il porte `valeurCalcul` ou des bornes (`valeurNumeriqueDuNiveau`) : il n'en trouve aucun. Ses deux replis sont vides aussi : aucune production de la démo ne porte d'`echelleId` (elles ont des grilles), et l'« Échelle de départ (IDME) » n'existe pas dans la démo. Le calcul de la note, lui, lit bien cette échelle (les notes de la démo existent). Inférence : le tableau n'a jamais été jouable dans la démo depuis qu'il existe, faute de banc qui l'ouvre là. **Recommandation** : inscrire ; le correctif le plus court est que le tableau lise l'échelle de la pratique par le même lecteur que le calcul, sans toucher au pack.

**(b) Bibliothèque des pratiques, modèles fournis : deux hors de la démo, cinq dans la démo.** La bibliothèque passe ses lignes par `BibliothequeUI.filtrerParModeDemo`, qui masque hors de la démo tout item dont l'auteur·e est « Demo Labo Codex ». Trois des cinq modèles fournis portent cet auteur (« N plus récentes », « N meilleures évaluations », « Modèle simple ») ; les deux autres disent « Gabarit Labo Codex ». Je n'ai trouvé aucune décision qui demande cet écart, et l'assistant (« Partir d'un modèle ») offre les cinq hors de la démo. Inférence : non voulu, effet de bord d'une étiquette d'auteur lue comme marque de démo ; le même filtre a déjà été retiré de la colonne « Dans ce trimestre » le 9 nov. pour cette raison. **Recommandation** : inscrire ; à trancher par Grégoire, parce que montrer trois modèles de plus change ce qu'un espace neuf propose.

### Preuves

- **Vitest entier**, lancé depuis `tests/`, au sommet final du code : 1 022 fichiers, 13 810 essais, tous verts. Deux sentinelles ont rougi après la fusion et sont réglées : l'anti-cache (jetons du jour du build) et le cliquet de complexité (`afficherListeEtudiantsConsultation` descend de 41 à 40, la moyenne C étant sortie dans sa fonction ; la liste figée suit). Une troisième a rougi au point 3 (les textes du 28 nov.) et suit.
- **Bancs d'équivalence, au chiffre près** : hybride, 221 essais verts (les 213 cas et leurs garde-fous) ; cumulative, 109 essais verts (les 96 cas et leurs garde-fous). Les deux fichiers sont identiques à ceux de `origin/main` et à ceux du sommet d'avant : aucune constante touchée.
- **Bancs Chromium**, 32 fichiers en une passe (ceux des deux rapports, `pratiques-898-echelle-a-l-adoption`, ceux qui touchent la Liste et la bibliothèque des pratiques) : 158 essais, 148 verts, 6 sautés, 4 rouges dans la passe.
  - `pratique-std-voyage`, trois rouges dans la passe : rejoué seul, 10 verts sur 10, sur la branche comme sur `main`. La passe tournait pendant que je jouais d'autres bancs en parallèle sur la même machine : inférence, un effet de charge. À rejouer sur le Mac.
  - `bibliotheque-deux-colonnes-1156`, « Tout garder dans ma bibliothèque » (ligne 218) : **intermittent**. Rejoué seul sur la branche : 1 rouge puis 2 verts, et un rouge de plus pendant la passe ; vert sur `main` (3 fois), au sommet d'avant la fusion (2 fois) et à chacun des trois commits de cette session dans un arbre propre. Le rouge dit « 0 rangée lue, 13 attendues » : l'essai attend « aucun bouton de passage » puis lit les rangées sans attendre, et passe quand la liste est vide le temps d'un rendu. Inférence : une course dans l'essai, que rien de ce lot ne touche ; je n'ai pas prouvé qu'elle existe aussi sur `main`. Non corrigé, non inscrit : à surveiller au verdict du Mac.
- **WebKit** : non joué (convenu), à l'assemblage sur le Mac.
- **Hooks** : aucun contourné. La barrière des identités a tourné sans sa liste privée (absente du conteneur) : les noms n'ont pas été comparés ; les seuls noms ajoutés sont ceux des essais, fictifs.

### Suppositions nommées

- « La même règle que les cellules » lue au sens étroit (voir point 1).
- La description de « Modèle simple » gardée est celle de `main`, parce qu'elle est en ligne et que celle de la branche n'a pas été relue (geste 5 sauté).
- Les jetons : `20261205fn6` pour les fichiers du lot ; `js/wizard-pratique-v2.js` à `20261205a` sur le refus de l'anti-cache.
- La troisième échelle offerte à l'adoption est jugée voulue parce qu'elle est le matériel de la démo et qu'elle est utilisable ; si Grégoire veut qu'une échelle « Par standards » ne soit pas offerte à un modèle hybride, c'est une règle neuve.
- Le banc #898 sort des rouges connus sur un vert Chromium.
- Les trouvailles du point 5 ne sont pas inscrites au BACKLOG par cette session : la consigne dit « décrire seulement ».

### Ajout de 3 h 10 (décision de Grégoire) : deux textes posés, tous les autres mots validés

- **Fiche d'une pratique, bloc Obligatoires vide** (`js/pratiques/fiche-deux-blocs.js`, `_phraseDuBlocVide`) : « Le bloc Obligatoires ne contient encore aucune production. Dès que le bloc Obligatoires contiendra une production, le bloc Obligatoires comptera pour 35 %. », le pourcentage restant calculé. Elle remplace la phrase acceptée le 2 déc. et devient symétrique de celle du bloc Sélection.
- **Vue simple, sous un réglage non offert** (`js/vue-simple.js`, `regleAutre`) : retour à « La règle de cette pratique se change en vue étendue. ». `pratiqueAutre` garde « Les réglages de cette pratique ne se changent pas dans la vue simple. », validée.
- **Toutes les marques `MOT PROPOSÉ 2026-12-04` restantes** deviennent « Validé par Grégoire le 6 déc. 2026, texte inchangé » : onze marques dans `js/tableau-notation.js`, `js/pratiques-gestion.js`, `js/donnees-v2.js`, `js/accompagnement-contenu-terme.js` (la phrase du glossaire), `js/pratiques/fiche-deux-blocs.js` et `js/pratiques/pratiques-predefines.js`. Il ne reste aucune marque du 4 déc. dans `js/`. Les tableaux « Mots proposés » des rapports de (e) et de (f) se lisent donc comme validés, sauf `regleAutre` (revenu à l'ancien texte) et la description de « Modèle simple » (celle de `main`).
- **Non posées**, comme demandé : les trois phrases « facultative » du formulaire du groupe-cours et de l'Aide.
- **Essais mis à jour** : `tests/unit/fermer-la-notation-point-4-2026-12-04.test.js`, `tests/unit/textes-retouches-1262-2026-12-02.test.js` et `tests/integration/retouches-1262-2026-12-01.spec.js` (la phrase du bloc Obligatoires) ; `tests/integration/fiche-complete-2026-12-02.spec.js` (`regleAutre`) ; `tests/unit/tableau-notation-1.test.js` (une seule marque « proposé » reste au tableau, celle du lot « points » du 29 nov.) ; `sentinelle-familles-par-reglages-2026-11-28` (commentaire). Chacun attendait l'ancien texte mot pour mot : c'est en changeant le texte qu'ils ont rougi, puis suivi.
- **Preuves de l'ajout** : Vitest entier, 1 022 fichiers, 13 810 essais, verts. Chromium : `fiche-complete-2026-12-02`, `retouches-1262-2026-12-01`, `fermer-la-notation-fiche-lecture-seule`, `fiches-notation-ponderation-vide`, 15 verts sur 15. Jetons des sept fichiers touchés : `20261205fn7`.
- **Supposé** : la marque écrite est « Validé par Grégoire le 6 déc. 2026, texte inchangé (mot du 4 déc.) » ; pour les deux textes posés à 3 h 10, « Validé par Grégoire le 6 déc. 2026 (3 h 10) ». Le geste 2 ci-dessous n'est plus une relecture : la phrase du glossaire est validée.

### Deux gestes pour Grégoire (aperçu n° 88, Chrome sur l'iPad, espace vide)

1. **Suivi › Étudiant·es.** Un groupe-cours avec une pratique hybride créée en vue simple, deux étudiant·es fictifs, aucune production. ⮕ L'en-tête de la colonne C montre « — », comme chaque cellule.
2. **Glossaire, « CUM — Cumulative ».** ⮕ Les deux phrases du formatif y sont (« Dans une pratique cumulative, un travail formatif reçoit une pondération de 0… »), validées à 3 h 10. Puis, dans la fiche d'une pratique hybride dont le bloc Obligatoires est vide : « Dès que le bloc Obligatoires contiendra une production, le bloc Obligatoires comptera pour … ».
