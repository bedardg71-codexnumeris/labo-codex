# Rapport — La fiche d'une pratique se compose selon les choix qu'on y fait

**Lot** : `lot/fiche-composee-2026-12-02`, parti de `main` à la 1.264.0. Rien dans `main`, ni bump ni changelog.
**Inventaire (temps 1)** : `plans de travail/INVENTAIRE-2026-12-02-composition-de-la-fiche.md`, commité et poussé avant le code.
**L'arrêt n'a pas joué.** Réserve déjà écrite à l'inventaire (§ 4) : une lecture stricte du troisième cas (« un même réglage
enregistré à deux endroits que la fiche et le calcul ne lisent pas pareil ») se serait arrêtée. J'ai lu ce cas comme visant
les réglages que le lot déplace ou cache ; aucun de ceux-là n'est dans cette situation. Les doubles lectures trouvées
(l'échelle intégrée, l'affichage de la note) sont décrites plus bas et laissées telles quelles, sauf la pastille (point 5).

Fait, vérifié sous Chromium, à 1180 × 820 et à 820 × 1180, au toucher. **Pas vérifié sous Safari ni sur un iPad réel** :
la session n'en a pas. Voir « Gestes pour Grégoire ».

---

## 1. Ce qui a changé, et où

| # | Changement | Où |
|---|---|---|
| 1 | **L'échelle est cachée pour une cumulative**, en points ou avec une grille (sa méthode n'exige aucune échelle, sa note ne se situe dans aucune). Elle restait cachée pour « Par standards » | `compositionFicheMat`, `composerCartesFicheMat` (`js/pratiques-gestion.js`) |
| 2 | **« Structure des évaluations » est cachée pour une cumulative en points** : la carte n'y portait que le renvoi aux pondérations, aucun réglage | idem |
| 3 | **L'étape « Pondération » de la chaîne part pour une cumulative en points** | `etapesChainePratique` (contexte `enPoints`) |
| 4 | **La fiche se recompose au geste** : « En points », la case des jetons, le menu du type. Sans rechargement ; une description saisie et pas encore enregistrée reste dans son champ | `composerInscriptionMat` appelle `composerCartesFicheMat` |
| 5 | **La page ne saute plus** quand un bloc paraît ou part au-dessus de ce qu'on vient de toucher (trouvaille C) : l'écart de hauteur est rendu au défilement | `garderLaPlaceMat`, `noterChampToucheMat` |
| 6 | **Les réglages de toutes les familles sont posés à l'ouverture**, d'après ce que la pratique porte, que leur section paraisse ou non (trouvaille B). Avant, les champs cachés gardaient les restes de la fiche ouverte juste avant, et changer de type les enregistrait | `poserReglagesDesFamillesMat` et ses trois fonctions |
| 7 | **Après un passage à « Hybride », les deux blocs redisent ce que la pratique enregistrée fait**, avec leurs verrous. Avant, la section révélée montrait deux blocs décochés alors que la note comptait tout | `reposerApresChangementDeTypeMat` |
| 8 | **Point 5** : la pastille « Échelle » lit l'échelle comme le calcul (l'échelle intégrée d'abord, puis une référence). « Hybride (démo) » et ses copies ne disent plus « à choisir » | `echelleChoisieDeLaPratique` |
| 9 | **Point 2** : les deux questions de « L'inscription des résultats » prennent le style de la question par standards (graisse 600, sans capitales). Aucun mot changé, aucune classe neuve | `styles.css` (une règle) |

`index.html` : deux jetons anti-cache, rien d'autre. Aucun fichier d'une autre session touché ; aucune zone protégée touchée.

**Ce qui n'a pas changé, délibérément** : l'intérieur de « Construction de la note » reste grisé et non caché (maquette
acceptée le 28 nov.) ; l'affichage de la note et les jetons restent montrés à toutes les formes ; l'échelle reste montrée
pour les spécifications (aucun calcul ne la lit, mais l'Exploration l'affiche) ; la lecture seule de la démo.

### Ce que chaque forme montre (identique à 1180 et à 820 : seule la mise en page change, aucun débordement horizontal)

| Forme | Cartes | Réglages propres | Chaîne |
|---|---|---|---|
| Cumulative avec une grille | Informations, Structure, Inscription, Jetons | la case « En points » | Méthode · Pondération · Groupe-cours |
| Cumulative en points | Informations, Inscription, Jetons | la case « En points » | Méthode · Groupe-cours |
| … avec jetons de reprise | idem | + « Quel résultat compte après une reprise ? » ; « Évaluation originale » dans les jetons | idem |
| Hybride | Informations, Échelle, Structure, Inscription, Jetons | l'échelle, les deux blocs, le minimum, « En points / En niveaux » | Méthode · Échelle · Groupe-cours |
| Spécifications | Informations, Échelle, Structure, Jetons | l'échelle, le seuil, types et forfaits | Méthode · Groupe-cours |
| Dénotation | Informations, Échelle, Structure, Jetons | l'échelle, les cibles, la suggestion, la grille | Méthode · Groupe-cours |
| Par standards | Informations, Structure, Jetons | le niveau retenu, le double seuil (verrouillé sans cible terminale) ; type verrouillé | Méthode · Groupe-cours |

---

## 2. Source ou stock

| Changement | Source | Stock |
|---|---|---|
| 1 à 5, 8, 9 (ce que l'écran montre) | oui | **aucun effet** : rien n'est écrit, aucun champ ne change de nom, de place ni de valeur. Le champ caché reste dans la page avec sa valeur, et l'enregistrement d'un voisin la récrit telle quelle |
| 6 (les restes) | oui : un changement de type n'écrit plus les réglages d'une autre pratique | **le stock reste.** Une pratique qui a déjà reçu les restes d'une autre fiche (ou perdu sa sélection au retour vers « Hybride ») les garde. Je ne sais pas combien il y en a : la condition est d'avoir ouvert deux fiches de suite puis changé le type de la seconde. Aucune réparation d'office ; rien à proposer sans une mesure sur des données réelles |
| 7 (les deux blocs redits) | oui | aucun effet à l'ouverture. Au premier enregistrement qui suit, la fiche écrit ce qu'elle montre (« tout compte », non-remise ignorée), c'est-à-dire ce que le calcul lisait déjà |

**Aucune note ne bouge** : aucun calcul touché (`js/pratiques/` intact), le banc d'équivalence
(`banc-equivalence-calcul-hybride-2026-11-28`) est vert et non modifié.

**Une cumulative qui n'a jamais réglé de sélection et passe à « Hybride »** reçoit ce que ce geste écrivait depuis une page
fraîche : `methodeSelection: 'tous'`. Je n'ai pas changé ce défaut. Avant le lot, il dépendait de la fiche ouverte juste avant.

---

## 3. Tests

- **Vitest, suite complète, depuis `tests/`** : 1012 fichiers, 13 572 essais, tous verts.
- **Banc unitaire neuf** `tests/unit/fiche-composee-2026-12-02.test.js` (20 essais) : la composition par forme, la chaîne,
  l'échelle lue comme le calcul, l'état des deux blocs à poser.
- **Banc navigateur neuf** `tests/integration/fiche-composee-2026-12-02.spec.js` (6 essais, Chromium, toucher émulé) :
  A la liste exacte des réglages visibles des sept formes, à 1180 × 820 et à 820 × 1180 ; B le chemin vécu ; C les restes ;
  D le saut de page (l'ancrage du navigateur retiré, pour ne juger que le code) ; E la pastille et le style des questions.
- **Break-tests, neuf mutations du code, toutes rouges** : un sans-objet qui reparaît (échelle ; structure ; pondération),
  un utile qui disparaît (l'échelle des spécifications), les restes, le saut, la pastille, les blocs non redits, l'état vierge.
- **Bancs voisins sous Chromium** : 24 fichiers. Seize d'abord (la fiche du lot d'avant, les deux blocs, les
  chaînes, #762, le tableau de notation, la vue simple, la dénotation, les standards, la démo, la reprise) : 163 verts,
  13 sautés (des captures à la demande). Huit ensuite : 40 verts, 1 sauté, **3 rouges**, lus un par un :
  - `pratiques-898-echelle-a-l-adoption` : **rouge aussi sans mes changements** (rejoué sur l'arbre remisé). Trouvaille G.
  - `pratique-std-voyage`, deux essais : rouges dans la passe groupée, **verts rejoués seuls** (10 sur 10). Je ne sais pas
    pourquoi ils ont rougi la première fois ; je n'ai pas cherché plus loin qu'une reprise. À surveiller au verdict de GitHub.

**Deux fichiers de test existants modifiés, à relire** :
1. `sentinelle-phase-D-variante-calcul-434.test.js` : elle cherchait la pose des deux blocs dans `remplirFormulairePratique` ;
   la pose a déménagé dans `poserFamilleHybrideMat`. Même exigence (une hybride sans portfolio voit ses blocs posés), autre adresse.
2. `fixtures/cliquets/complexite-fonctions-30.json` : `remplirFormulairePratique` passe de 44 sous 31 ; le cliquet demande de le reporter.

Aucun autre : le banc du lot d'avant (`fiche-complete-2026-12-02`) est vert sans retouche.

---

## 4. Ce que j'ai supposé

1. L'échelle est sans objet pour une cumulative **avec une grille** aussi. Le mandat ne nommait que la pratique en points.
2. « Sans objet » se juge sur les **cartes**, pas à l'intérieur de « Construction de la note ».
3. Aucun des deux réglages de reprise n'est caché de plus (point 3) : chacun paraît déjà là où un lecteur existe.
4. Garder la place vaut pour tout ce qui bouge après un geste : la carte, l'en-tête (le sigle change de famille), la chaîne.
5. Poser à l'ouverture les cibles qu'une pratique porte encore sans être en dénotation est sûr : seule la dénotation écrit `configuration.objectifs` (mesuré par `grep`).
6. Le jeton anti-cache porte la date du build (`20261202fc1`), comme la sentinelle l'exige, et non la date du jour.

**Limite connue du garde-place** : tout en bas d'une page trop courte pour défiler de l'écart, la compensation est partielle.
Vu une fois, pendant que l'accordéon des jetons glissait encore.

---

## 5. Mots proposés (aucun n'est posé)

| N° | Où | Proposé | Ce qui est à sa place aujourd'hui |
|---|---|---|---|
| 1 | Jetons, sous « Évaluation originale : » (point 3) | « Ce réglage vaut pour les reprises accordées par un jeton, sur une évaluation avec une grille. » | rien ; le pendant existe déjà sous l'autre réglage : « Ce réglage vaut pour les reprises inscrites au tableau. » |
| 2 | Menu « Échelle à utiliser », pratique à échelle intégrée (trouvaille E) | une option « Échelle intégrée à la pratique » | « — Sélectionner une échelle — » |
| 3 | Les noms des familles, une seule liste (point 6) | Cumulative · Hybride · Par spécifications · Dénotation · Par standards | quatre listes : la fiche dit « PAN-Spécifications », « PAN-Dénotation » ; l'assistant « PAN – Spécifications » ; le registre « PAN par spécifications », « PAN par standards » ; la vue simple « Par spécifications » |
| 4 | Carte « Structure », cumulative avec une grille | « Cumulative » | « Évaluations habituelles » |

Sur le n° 3 : mon critère est la liste la plus courte déjà à l'écran (celle de la vue simple) et la cohérence avec ta décision
du 21 nov. de ne pas afficher « PAN » pour la sélection. C'est un biais vers le moins de mots ; la recherche, elle, classe
la dénotation hors des PAN, ce qui plaide dans le même sens pour ce nom-là seulement.

**Point 4, décrit sans rien renommer** : « Modèle cumulatif » avec des jetons de reprise porte le sigle HYB. Le sigle dit la
famille déduite des réglages (voulu depuis le 28 nov.), le nom est celui du modèle. Le désaccord est entre le nom et la
pratique, pas un défaut de lecture. La phrase « Avec des jetons de reprise, ta pratique est hybride… » le dit déjà sous la case.

---

## 6. Trouvailles, et leur issue

| Lettre | Trouvaille | Issue |
|---|---|---|
| A | « Affichage de la note » : la fiche écrit `pratique.affichageNote`, le PDF de rétroaction lit `configuration.affichageNote`. Lu, non joué | 2, inscrite ici |
| B | Les restes d'une autre fiche à un changement de type | 1, **corrigée** (source ; stock assumé, § 2) |
| C | La page saute sous le doigt | 1, **corrigée** |
| D | Passer à « PAN-Dénotation » sans cible n'enregistre rien : le menu dit Dénotation, la pratique garde l'ancien type | 2, inscrite ici |
| E | Échelle intégrée : le menu reste muet, et y choisir écrit un champ que le calcul ne lit pas | 2, inscrite ici ; mot n° 2 |
| **F** | **Une pratique passée par « PAN-Dénotation » garde `calcul_note: { methode: 'jugement_global' }` quand on lui rend un autre type.** Observé : revenue à « Cumulative », sa chaîne dit toujours « Méthode PAN-Dénotation ». La fonction qui le dit (`methodeDeCalculDeLaPratique`) annonce lire comme le calcul. **Je n'ai pas joué de note dessus** : que le calcul suive est une inférence, pas une mesure | 2, inscrite ici. **Elle remonte à toi** : elle touche ce qu'une note fait et des données déjà écrites. Ancienne, hors du chemin d'essai ci-dessous |
| G | `pratiques-898-echelle-a-l-adoption.spec.js` est rouge sur la base du lot (1.264.0), sous Chromium : la fenêtre d'adoption offre une troisième échelle, « Échelle de départ – Par standards », que le banc n'attend pas. Sans rapport avec la fiche | 2, inscrite ici |

Rien n'est entré au `BACKLOG.md`.

---

## 7. Gestes pour Grégoire

Un seul chemin, sur iPad, hors démo, depuis un espace vide. Rejoué de bout en bout sous Chromium à 820 × 1180, au toucher
(essai B du banc navigateur). Ce que Chromium ne dit pas : Safari n'ancre pas le défilement, et c'est là que le saut de page se jugera.

1. Espace vide : crée une classe en vue simple (deux noms suffisent), puis passe en vue étendue.
2. Conception › Pratiques › « + Nouvelle pratique » › « Partir d'un modèle » › « Modèle cumulatif » ; ouvre-la par le menu.
   **Attendu** : ni « Échelle de performance », ni sigle en trop ; « Structure des évaluations » et la case « En points ».
3. Touche « En points ». **Attendu** : « Structure des évaluations » part, l'étape « Pondération » aussi, et la case reste sous ton doigt.
4. Ouvre « Système de jetons », coche-le, puis choisis « Le résultat de la reprise ». **Attendu** : la question paraît au-dessus, la case ne bouge pas.
5. Change le type pour « Hybride ». **Attendu** : l'échelle et les deux blocs paraissent ; « Obligatoires » est coché (tout compte).
   Coche « Sélection », inscris 3.
6. Change pour « PAN-Spécifications », inscris 80 au seuil. **Attendu** : les deux blocs et l'inscription partent.
7. Reviens à « Hybride » : **attendu** les deux blocs cochés, 3. Reviens à « Cumulative » : **attendu** « En points » coché,
   « Le résultat de la reprise » choisi. Reviens à « PAN-Spécifications » : **attendu** 80.

Si un « i » de la fiche gêne en chemin : je n'en ai touché aucun, et je n'en ai vu aucun gêner sous Chromium.
