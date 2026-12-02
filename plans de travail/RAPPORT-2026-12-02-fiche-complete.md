# La fiche d'une pratique offre ce que « Ta pratique de notation » sait régler : rapport (2 déc. 2026)

**Branche** : `lot/fiche-complete-2026-12-02`, partie de `lot/retouches-1.262-2026-12-01` (`6a89c89`). Rien dans `main`, ni bump ni changelog. Demande de fusion en brouillon : [bedardg71-codexnumeris/labo-codex#78](https://github.com/bedardg71-codexnumeris/labo-codex/pull/78) ; aperçu `https://deploy-preview-78--codexnumeris-051225.netlify.app` (§ 10).
**Fait** : le correctif du « Non reçu » (commit à part, `dfa3505`) ; l'inventaire (`07abdfe`) ; les deux réglages dans la fiche ; les deux messages du cas vécu par le testeur ; le garde de la règle sous deux blocs à l'écran simple.
**L'arrêt n'a pas joué** (inventaire, § 4).
**Pas fait** : le verdict WebKit (aucun WebKit ici) ; l'iPad ; l'URL de l'aperçu elle-même ; la suite Playwright complète (les bancs voisins seulement, § 5).

---

## 1. Le « Non reçu » d'un résultat inscrit en points (commit `dfa3505`, repris seul jeudi si tu le veux)

- **Cause, revérifiée** : `copiePorteUneEvaluation` (`js/pratiques/pratique-registre.js`) n'admettait une copie sans grille que si elle portait « acceptable » ou un niveau. Un résultat en points porte `niveauFinal: ''` et son chiffre seul.
- **Correctif** : une copie sans grille dont `noteFinale` est un nombre porte une évaluation. Le zéro inscrit est un résultat ; `null` (un jugement par spécifications sans valeur) n'en est pas un ; un chiffre sans la marque « sans grille » ne suffit pas.
- **Source ET stock** : le statut se calcule à l'affichage, rien n'est enregistré. Les résultats déjà inscrits chez les gens sont réparés sans aucune écriture.
- **Les autres lecteurs**, tous par ce seul prédicat, tous dans le sens voulu : la Liste (statut `liste-evaluations.js:48-55`, ligne `:1128`, déplacement `:976`, donc le compteur et les filtres), la pastille d'une copie importée (`travaux-ui.js:3110`), le rythme (`rythme.js:295`).
- **Test** : B4 prolongé (`tests/unit/tableau-notation-1.test.js`), break-testé (rouge sans le correctif). Dans la vraie page : essai A du banc navigateur (§ 5).
- Le commit touche aussi `index.html` : le jeton anti-cache du fichier (`20261129c`), exigé par le crochet de commit.

---

## 2. Ce qui a changé, et où

| Quoi | Où | Source ou stock |
|---|---|---|
| **La carte « L'inscription des résultats »** dans la fiche, après « Structure des évaluations » : (a) l'inscription, (b) « Quel résultat compte après une reprise ? » | `index.html` (`#mat-carte-inscription`) ; `js/pratiques-gestion.js` (`etatInscriptionMat`, `composerInscriptionMat`, `poserInscriptionMat`, `ecrireInscriptionEtRepriseMat`, `suitesInscriptionMat`) | Source. Aucune pratique enregistrée n'est touchée à l'ouverture de sa fiche ; le champ ne s'écrit qu'au geste |
| **Un champ, un écrivain, un verrou** partagés avec l'écran simple | `js/vue-simple-donnees.js` : `ecrireInscription`, `estDeLaPratique`, `aDesResultats`, `cumulativeSansPoints` ; `js/vue-simple.js` les lit (`_estDeLaPratique`) | Source |
| **La suite du réglage (b)** : les cases à deux résultats marquées de nouveau | `js/vue-simple.js` (`remarquerLesReprises`, exposée) : la fonction de l'écran simple, appelée par la fiche | **Stock, au geste** : changer (b) réécrit `remplaceeParId` sur les paires déjà inscrites, comme à l'écran simple. Aucune copie créée ni retirée. Jamais d'office |
| **Les deux messages** du cas d'acceptation | `js/tableau-notation.js` (`cumulativeSansPoints`, `cumulativeSansPointsGeste`, `_cumulativeSansPointsHTML`) ; `js/vue-simple.js` (`pratiqueSansPoints`, `pratiqueSansPointsGeste`, `_motPratiqueAutre`) | Source (affichage) |
| **« En points » ne se lit que pour une pratique qui cumule** | `js/tableau-notation.js` (`_reglagesDeLInscription`) | Source ET stock (lecture) : une pratique en points passée « par spécifications » dans la fiche garde le champ, et son tableau montre ses cases de spécifications |
| **Mesure § 3 I** : sous deux blocs, l'écran simple n'offre plus « Régler » la règle | `js/vue-simple.js` (`_regleReglable`) | Source ET stock (lecture) |
| **Une cumulative mise en points se lit « tout compte »** à l'écran simple | `js/vue-simple-donnees.js` (`regleStd`) | Source (lecture) |

### 2.1 (a) « L'inscription des résultats »

- **Où elle paraît** : pour les types « Cumulative » et « Hybride » du menu « Type de pratique ». Pas pour les spécifications, la dénotation, les standards.
- **Type « Hybride »** : deux choix, « En points » et « En niveaux ». **Type « Cumulative »** : la seule case « En points ».
- **Ce qu'elle écrit** : `configuration.inscription`, le champ de l'écran simple, par sa fonction. **Rien d'autre** : le type reste celui du menu.
- **Le verrou** : celui de l'écran simple, par la même fonction. Dès qu'un résultat existe dans un groupe qui a cette pratique, la case est grisée et la fiche dit « Ce groupe a déjà des résultats : la façon d'inscrire un résultat ne change plus. »
- **La démo** : la carte est grisée avec le reste de la fiche.

### 2.2 (b) « Quel résultat compte après une reprise ? »

- **Où il paraît** : dans la même carte, quand la pratique offre des reprises (la famille déduite, la règle du registre, comme à l'écran simple) ET que le tableau la reçoit (hybride, ou cumulative en points). Il paraît et part en direct quand on coche les jetons ou « En points ».
- **Le verrou** : jetons réglés ailleurs (assistant, import), comme à l'écran simple.
- **Ce qu'il écrit** : `configuration.repriseCompte`, par la fonction de l'écran simple (`poserRepriseCompte`).

### 2.3 Les deux messages

Posés tels que proposés par Cowork, **avec un ajustement que le code impose** : la dernière phrase (« Pour inscrire tes résultats…, ouvre la fiche… et choisis « En points »… ») n'est dite que si le geste est possible. Quand le groupe a déjà des résultats, l'inscription est figée : la phrase serait fausse, elle est omise et les deux premières restent. Les deux titres entre guillemets ne sont pas recopiés : ils sont lus dans `MOTS.inscription`.

- **Au tableau, en vue étendue** : le texte, puis le bouton « Réglages de la pratique » (le mot déjà employé au profil), qui ouvre la fiche. Le bouton ne paraît que si le geste est possible.
- **En vue simple** : le texte paraît à l'écran « Ta pratique », à l'écran « Résultats » et à l'écran « Note finale », pour la même pratique.
- **Les autres cas** gardent leur texte : une dénotation, une pratique introuvable, la cumulative codée en dur (sans fiche), et la phrase du sélecteur de groupe (`groupeMotAutres`).

### 2.4 Mesure § 3 I

Confirmé par un essai dans la vraie page (essai D) : une pratique qui porte `categories.actif` avec une méthode du portfolio restée « meilleurs » montrait « Régler » ; le calcul lit la règle du bloc Sélection. L'écran dit maintenant « La règle de cette pratique se change en vue étendue. », la phrase qu'il emploie déjà. Cas rare : la fiche, en écrivant deux blocs, pose `methodeSelection: 'hybride'`, que l'écran lisait déjà « autre ».

---

## 3. Ce que j'ai supposé

1. **« Mêmes conséquences » = le même champ et le même effet au tableau**, pas le changement de type caché. L'écran simple pose le type avec l'inscription parce qu'il n'a pas de menu du type ; la fiche en a un. Faire comme l'écran aurait fait basculer une pratique à deux blocs vers le calcul cumulatif sans que la fiche le dise.
2. **Type « Cumulative » : une case, pas deux choix.** Pour une cumulative, l'état « pas en points » n'est pas « En niveaux » (le tableau la refuse), c'est « avec une grille ». L'écran simple n'a pas ce mot. Je n'en ai pas inventé (proposition 1, § 6).
3. **(b) est rangé avec l'inscription, pas dans l'accordéon des jetons.** Motif : il ne gouverne que les reprises inscrites au tableau ; posé sous « Jetons de reprise », il aurait laissé croire qu'il gouverne un jeton.
4. **Le verrou tient pour une cumulative déjà évaluée avec des grilles.** Elle ne peut donc pas ouvrir le tableau, et le message ne lui dit pas de le faire. Lu dans le code, non joué : lever le verrou pour ce cas ne changerait aucune note. C'est ta décision.
5. **Le texte de la vue simple sert aussi aux écrans « Résultats » et « Note finale »**, pour ne pas dire deux choses de la même pratique.
6. **Je n'ai pas touché `BACKLOG.md`** : les trouvailles sont inscrites ici (§ 7), à toi et à Cowork de dire lesquelles y entrent.
7. Branche : celle que nomme le mandat, pas celle que la session proposait par défaut.

---

## 4. Mac et iPad : où tombent les deux réglages (mesuré sous Chromium, pas sur l'iPad)

La carte est pleine largeur, entre « Structure des évaluations » et « Système de jetons ». Chaque choix est une cible de 44 px de haut sur toute la largeur de la carte. Aucun débordement horizontal aux deux largeurs. Vérifiée dans les deux thèmes.

| Largeur | Type | Haut de la carte | Haut de (b) | Longueur de la fiche | Écrans à défiler jusqu'à la carte |
|---|---|---|---|---|---|
| 1180 × 820 | Cumulative | 1 488 px | 1 641 px | 2 610 px | environ 2 |
| 1180 × 820 | Hybride | 2 458 px | 2 656 px | 3 624 px | environ 3 |
| 820 × 1180 | Cumulative | 1 569 px | 1 722 px | 2 736 px | environ 1,5 |
| 820 × 1180 | Hybride | 2 981 px | 3 179 px | 4 193 px | environ 2,5 |

- **Cumulative** : la carte suit de près le menu du type ; à 820 px de large elle est à un écran et demi.
- **Hybride** : la « Construction de la note » (1 140 px à 1180, 1 604 px à 820) la repousse loin. C'est le prix de l'emplacement. Le bouton « Réglages de la pratique » du tableau ouvre la fiche en haut, pas sur la carte.
- Ce que l'iPad seul peut dire : le défilement réel sous Safari, la case au doigt, le clavier de la case du tableau.

---

## 5. Les tests

- **Vitest, suite complète, depuis `tests/`** : 1 002 fichiers, 13 429 essais, tous verts.
- **Banc unitaire neuf** `tests/unit/fiche-complete-2026-12-02.test.js` (15 essais) : le champ et son écrivain, le verrou, la composition de la carte, les mots d'une seule source, la règle d'une cumulative en points. Break-tests : quatre mutations (le verrou toujours faux, le défaut de la règle, la reprise offerte sans points, un mot recopié dans la fiche), chacune rougit son essai.
- **Banc navigateur neuf** `tests/integration/fiche-complete-2026-12-02.spec.js` (5 essais, Chromium) : A le chemin du testeur ; A2 la cumulative déjà évaluée avec une grille ; B le réglage (b) jusqu'aux cases à deux résultats ; C la carte selon le type ; D la règle sous deux blocs. Break-tests : six mutations (le prédicat du « Non reçu », l'écriture du champ, l'omission du geste, les suites de (b), le garde du tableau, le garde des deux blocs), chacune rougit son essai.
- **Bancs voisins, Chromium, sur le code final** : `vue-simple`, `vue-simple-points`, `vue-simple-trois-familles`, `retouches-1262`, `calcul-hybride-fiche-deux-blocs`, `pratique-edition-preserve-enveloppe`, `pratiques-762`, `tableau-de-notation-1`, et le banc neuf : 124 verts, 10 sautés par leurs propres conditions, 0 rouge. Au premier passage, un essai de `vue-simple.spec.js` avait rougi : il figeait l'ancien texte pour une cumulative sans points ; son attente suit le texte neuf.
- **Trois sentinelles avaient rougi en chemin**, toutes réglées dans le code et non dans la sentinelle : le compte des fonctions au-dessus de 15 (deux fonctions coupées, le compte reste 431) ; l'ordre des appels après l'enregistrement de la fiche ; la marque « PROPOSÉ » du tableau.
- Le banc navigateur accepte `net::ERR_FAILED` en console : mesuré, c'est le masque CSS d'une icône de l'assistant, que Chromium refuse depuis `file://`.

---

## 6. Mots proposés (aucun n'est posé dans le code)

1. **L'état « pas en points » d'une cumulative.** Aujourd'hui : la case « En points » décochée, sans mot. Proposition : deux choix, « En points » et « Avec une grille ». Mot existant posé à sa place : aucun second choix.
2. **POSÉ le 2 déc. (suite du lot), accepté par Grégoire à 11 h 20, mot pour mot : « Ce réglage vaut pour les reprises inscrites au tableau. »**, sous la question, dans la fiche seulement (`index.html`, `#mat-reprise-compte-portee`) ; l'écran de la vue simple ne change pas. Essais : C1 bis (banc unitaire) et B (banc navigateur), break-testés. Ce qui suit est la proposition d'origine. **La portée de (b).** Aujourd'hui : « Quel résultat compte après une reprise ? », le mot de l'écran simple. En vue étendue, il ne gouverne que les reprises inscrites au tableau de la vue simple ; un jeton de reprise remplace toujours l'original. Proposition, sous la question : « Ce réglage vaut pour les reprises inscrites au tableau. »
3. **Le bouton sous le message du tableau.** Posé : « Réglages de la pratique » (le mot du profil). Si tu préfères un mot propre au geste : « Ouvrir la fiche de la pratique ».
4. **Le formulaire d'une production en vue étendue** dit « Pondération (%) » ; au tableau d'une cumulative en points, la même valeur s'affiche « /20 ». Proposition à trancher avec la trouvaille 4 : rien ici.

---

## 7. Trouvailles et leur issue

| N° | Trouvaille | Issue |
|---|---|---|
| 1 | Le formulaire du groupe-cours dit « La pratique de notation est facultative » (`index.html:7236`, `:7296`), et le tableau en réclame une ensuite | 2, inscrite, non corrigée (demandé par le mandat) |
| 2 | « La règle de cette pratique se change en vue étendue » est **fausse dans trois formes d'import** : des paliers sous `tableBundles` (la fiche écrit `forfaits`, que le calcul ne lit pas alors) ; une échelle embarquée dans la pratique ; l'ancienne forme `.config`. Lu, non joué | 2, inscrite |
| 3 | (b) n'a d'effet qu'en vue simple : « Inscrire une reprise » n'est offert qu'au tableau de la vue simple (mesure C3) | 2, inscrite ; mot proposé (§ 6, 2) |
| 4 | En vue étendue, une production n'entre au tableau que si « Consignes transmises » est cochée dans sa fiche, et sa « Pondération (%) » tient lieu de points. Le message « Aucune production n'entre dans la note de ta pratique. Crée tes productions… » ne le dit pas | 2, inscrite |
| 5 | Le mode lecture seule de la démo, en se retirant, rend TOUS les champs de la fiche, y compris ceux des jetons « réglés ailleurs » (`bibliotheque-ui.js:304-307`). Lu, non joué | 2, inscrite |
| 6 | Revenir dans Conception › Pratiques ferme la fiche : le menu redit « Aucune pratique ouverte » | 3, c'est le comportement de la sous-section ; dit dans les gestes |
| 7 | `docs/DATA-OWNERSHIP.md` : la fiche fait maintenant écrire `evaluationsSauvegardees` par la fonction de la vue simple (réglage (b)). Le registre ne nomme déjà pas la vue simple (trouvaille de la mesure) | 2, à joindre à celle de la mesure |
| 8 | La différence de modèle sur les niveaux (une copie de l'échelle à l'écran, une échelle partagée dans la fiche) | Décrite à l'inventaire, § 2, avec ma recommandation ; ta décision |

Les neuf phrases « se règle en vue étendue » : huit restent vraies ; `regleAutre` est fausse dans les trois formes de la trouvaille 2 (détail à l'inventaire, § 6). Elles l'étaient avant ce lot.

---

## 8. Gestes pour Grégoire

Rejoués par moi de bout en bout, dans l'ordre, sous Chromium (1180 × 820, au doigt), dans un espace vide comme l'est l'aperçu sur l'iPad, sans le drapeau d'automatisation. Aucune de tes données : tout se passe dans un groupe de deux personnes fictives, hors de la démo. Les trois chemins se suivent.

**Chemin 1 : le chemin du testeur, et « En points » dans la fiche**

1. Ouvre l'aperçu. Il s'ouvre en vue simple, sur « La notation alternative, simplifiée ».
2. Touche la carte de ta classe. Dans la zone de la liste, écris deux lignes : `9990001, Albatros, Ada` puis `9990002, Baobab, Boréal`. Touche « Créer ma classe ». Attendu : « Classe créée : 2 étudiant·es. »
3. Touche ☰ (en haut à droite), puis « Vue étendue ».
4. Touche « Conception », puis « Pratiques », puis « + Nouvelle pratique ».
5. Choisis « Partir d'un modèle », « Suivant → », « Modèle cumulatif », « Suivant → », « Créer la pratique ».
6. Dans le menu du haut (« Aucune pratique ouverte »), choisis « Modèle cumulatif ». Attendu : « Type de pratique » dit « Cumulative ».
7. Tout en bas de la fiche, touche « Appliquer au cours actif ».
8. Touche « Évaluation », puis « Tableau de notation ». Attendu, le message neuf : « Le tableau sert aux pratiques dont les résultats s'inscrivent en points ou en niveaux. Dans la pratique de ce groupe-cours, ils viennent de tes évaluations avec une grille : la Liste reste leur vue. Pour inscrire tes résultats au tableau, ouvre la fiche de la pratique et choisis « En points » sous « L'inscription des résultats ». », et dessous le bouton « Réglages de la pratique ».
9. Touche « Réglages de la pratique ». La fiche s'ouvre. Descends jusqu'à la carte « L'inscription des résultats », sous « Structure des évaluations ». Attendu : la question « Comment inscris-tu le résultat d'une production ? » et une seule case, « En points », non cochée.
10. Coche « En points ».
11. Reviens à « Évaluation », « Tableau de notation ». Attendu : « Aucune production n'entre dans la note de ta pratique. Crée tes productions dans Conception › Productions. » Le tableau a reçu le groupe.
12. « Conception », « Productions », « + Nouvelle production ». Nom : `Travail 1`. Type : « Travail écrit ». Pondération : `20`. Coche « Consignes transmises ». Touche « Créer la production ».
13. « Évaluation », « Tableau de notation ». Touche la case d'Ada Albatros, écris `15`, puis Retour. Attendu : la colonne dit « Travail 1 /20 », la case « 15 », la note provisoire « 75 ».

**Chemin 2 : le « Non reçu »** (suite du chemin 1)

1. Dans « Évaluation », touche « Liste ».
2. Attendu, sur la ligne d'Albatros Ada : « ÉVALUÉ » à côté de « 75 % ». Avant le correctif, elle disait « NON REÇU » à côté de la même note.
3. Attendu, au compteur : « 2 résultat(s) (1 évalué(s)) ». La ligne de Baobab Boréal dit « NON REÇU » : elle n'a aucun résultat, c'est juste.

**Chemin 3 : « Quel résultat compte après une reprise ? »** (suite du chemin 2)

1. « Conception », « Pratiques ». Le menu redit « Aucune pratique ouverte » : choisis « Modèle cumulatif (active) ».
2. Descends à « L'inscription des résultats ». Attendu : « En points » cochée et grisée, et la phrase « Ce groupe a déjà des résultats : la façon d'inscrire un résultat ne change plus. » C'est le verrou de l'écran simple.
3. Juste dessous, ouvre « Système de jetons » et coche « Activer le système de jetons ». Attendu : la phrase « Avec des jetons de reprise, ta pratique est hybride : une note peut être révisée. », et, dans la carte du dessus, la question « Quel résultat compte après une reprise ? » avec « Le meilleur des deux résultats » coché.
4. ☰, « Vue simple », puis « Résultats ». Touche la case d'Ada (15), puis « Inscrire une reprise ». Écris `10`, puis Retour. Attendu : la case dit « 15 » avec le signe ↻, la note reste « 75 » (le meilleur des deux).
5. ☰, « Vue étendue », « Conception », « Pratiques », choisis « Modèle cumulatif (active) » au menu. Dans « L'inscription des résultats », choisis « Le résultat de la reprise ».
6. ☰, « Vue simple », « Résultats ». Attendu : la case dit « 10 » avec ↻, la note « 50 ».
7. Touche « Pratique ». Attendu, dans « La reprise » : « Quel résultat compte après une reprise ? Le résultat de la reprise ». Les deux vues lisent le même champ.

Ce que l'iPad seul peut dire : le menu natif de Safari pour le menu des pratiques, le clavier de la case du tableau, le défilement jusqu'à la carte.

---

## 9. Ce qui n'a pas été joué

WebKit et Safari ; l'iPad ; l'URL de l'aperçu elle-même (les chemins ont été rejoués sur le même code, en local) ; la suite Playwright complète ; une pratique dont les jetons sont « réglés ailleurs » dans la vraie page (jugée au banc unitaire seulement) ; la carte dans la fiche d'une pratique de la démo (lue : grisée par le mode lecture seule, puis par la carte elle-même).

---

## 10. Commits, demande de fusion, aperçu

- `dfa3505` : le « Non reçu », seul.
- `07abdfe` : l'inventaire.
- `bc5ca9e` : le lot (les deux réglages, les messages, les bancs, ce rapport).
- **Demande de fusion en brouillon** : [bedardg71-codexnumeris/labo-codex#78](https://github.com/bedardg71-codexnumeris/labo-codex/pull/78), vers `main`. Elle montre aussi les commits des retouches de la 1.262 ([#76](https://github.com/bedardg71-codexnumeris/labo-codex/pull/76)), dont la branche part, tant que celle-ci n'est pas fusionnée.
- **Aperçu** : `https://deploy-preview-78--codexnumeris-051225.netlify.app`. Netlify le dit prêt sur `bc5ca9e`. Je n'ai pas pu l'ouvrir d'ici (le réseau de la session ne l'atteint pas) : les chemins du § 8 ont été rejoués en local sur ce même commit.

---

## 11. Suite du lot (2 déc., après l'essai de Grégoire sur l'iPad, 11 h 08 à 11 h 24 : les trois chemins du § 8 conformes)

- **La phrase de portée** est posée (§ 6, mot n° 2). Les mots n° 1, 3 et 4 ne sont pas décidés : rien n'y a été touché.
- **`lot/retouches-1.262-2026-12-01` réunie à son sommet (`4c3fb7d`)**, commit de fusion `b6b4cf1`. Conflits : `index.html` seulement, deux blocs de jetons anti-cache ; aucun texte en cause. `pratiques-gestion.js` et `tableau-notation.js`, modifiés des deux côtés et réunis sans conflit, reçoivent un jeton jamais servi (`20261129x`).
- **Essais sur les branches réunies** : Vitest complet, 1 003 fichiers, 13 452 essais verts ; bancs navigateur du lot et voisins sous Chromium (dont `retouches-1262`), 125 verts, 10 sautés par leurs propres conditions, 0 rouge.
- **Pas joué** : WebKit, l'iPad sur le code réuni, la suite Playwright complète.
