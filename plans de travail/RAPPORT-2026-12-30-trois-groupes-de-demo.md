# Rapport : trois groupes de démo, une même classe (dépistage, lot 6)

30 déc. 2026. Consigne : `CONSIGNE-2026-12-30-lot-6-trois-groupes-de-demo.md`. Branche `lot/demo-trois-groupes`, partie de `lot/page-depistage`
(PR 393, #1424). Version visée : 1.315. Fusion et mise en ligne non approuvées. Fiche #1425.

## Ce qui change

- Constat « En hausse » (F5), du côté des forces : les derniers résultats, en nombre égal à la fenêtre d'analyse, chacun plus haut que le précédent.
  En « Par standards », cible par cible : « Appuyer par des preuves : en hausse depuis 3 niveaux. »
- Un bouton du bandeau de la démo ajoute trois groupes fictifs de six élèves et les retire. Un fichier à part (`js/pack-demo-trois-groupes.js`), chargé
  au premier geste ; un seul tableau de résultats, d'où les trois groupes sont tirés.
- Dans la démo, une grille qui porte le cours du groupe ouvert est celle du dépistage. Les grilles actuelles n'en portent pas : rien ne change pour elles.

## Obtenu et attendu

Relevé dans l'application, démo, au 30 déc. 2026. Note du cours, niveau RàI, constats. Le banc de navigateur tient ce tableau.

| Portrait (élève) | Attendu | Cumulative | Hybride | Par standards |
| --- | --- | --- | --- | --- |
| Travaux non remis (Pinson Rêveur) | D1 partout | 75,4 · RàI 1 · D1 | 73,3 · RàI 1 · D1 | 80 · RàI 1 · D1, D3, F2 |
| Difficulté qui revient (Héron Tranquille) | rien ; preuves en défi au profil ; D2 | 68,3 · RàI 1 · F1 | 68,3 · RàI 1 · F1 | 72,5 · RàI 2 · D2, D3, F1, F2 |
| Baisse soudaine (Blaireau Généreux) | D3 partout | 77,3 · RàI 1 · D3, F1 | 76,3 · RàI 1 · D3, F1, F2 | 80 · RàI 1 · D3, F1, F2 |
| Progression lente (Lynx Attentif) | D2 et F5 | 50,4 · RàI 2 · D2, F1, F5 | 51,9 · RàI 3 · D2, F1, F3 | 61,3 · RàI 2 · D2, F1, F3 |
| Réussite solide (Dauphin Rieur) | F1, F2, F4 | 88,5 · RàI 1 · F1, F5, F4 | 94,1 · RàI 1 · F1, F2, F4 | 95 · RàI 1 · F1, F2, F4 |
| Présence sans trace (Cerf Paisible) | D1, D5, F4 | 70,4 · RàI 1 · D1, D5, F4 | 65 · RàI 1 · D1, D5, F4 | 65 · RàI 1 · D1, D5, F4 |

Légende : D1 non remis, D2 sous le seuil minimal, D3 dernier résultat plus bas, D5 aucune trace ; F1 tout remis, F2 au seuil de maîtrise, F3 dernier résultat
plus haut, F4 présence, F5 en hausse.

**Écarts, laissés tels quels**

1. « En hausse » paraît en cumulative seulement. En hybride et en « Par standards », la progression du Lynx devient un saut de niveau, donc F3.
2. **En « Par standards », F5 l'emporte sur F3**, cible par cible. S2 de la consigne disait l'inverse, mais trois niveaux montants sont toujours aussi un
   F3 : F5 n'aurait jamais paru. Renversé par Grégoire le 30 déc. à 11 h 54 (cmsg_01RKzinztM57Dr587zTUePXbW9Ho4HGDqHrcJkdv3YLyrB) ; hors des cibles, F3 l'emporte toujours. Le tableau ne change pas :
   aucun des six portraits n'y monte trois niveaux de suite à une même cible.
3. F2 manque en cumulative : une note en points sans échelle n'a pas de seuil de maîtrise.
4. « Par standards » montre des D3 que la prévision n'avait pas. Celui du Héron sur « Dégager une idée » vient d'un point : 74 après 76 et 75, et 75 est la
   limite du niveau M. C'est l'effet d'une frontière d'échelle, à dire si on présente ce cas.
5. En hybride, la difficulté du Héron n'est pas un constat ; elle paraît dans la cible d'intervention (« Appuyer par des preuves »).
6. La note du Cerf reste entre 65 et 70 avec deux travaux sur huit : aucune pratique n'y compte un travail absent pour zéro. RàI 1 dans les trois.
7. Le Lynx est au niveau 3 de la RàI en hybride, au niveau 2 ailleurs, pour les mêmes résultats.

## Validé par Grégoire

Textes D1 à D6, le 30 déc. à 11 h 54 (« Je suis d'accord. Textes validés. »).

## Décisions prises au codage

1. Tous les travaux remis comptent dans les trois groupes (hybride : 8 à retenir, note dès le premier), pour que l'écart vienne de la notation seule.
2. Retirer ne demande pas de confirmation : la démo est provisoire. Ce qu'on a saisi dans ces groupes part avec eux ; les productions importées restent et
   gardent leur propre bouton.
3. Sous 640 px de large, le bouton n'est pas offert ; à 820 px, « Mode démonstration » s'efface quand le bandeau porte aussi le bouton des productions
   importées. Le bandeau garde ses 30 px à 1180, 820 et 744 px.
4. Les travaux non remis du premier portrait sont les 2e, 5e et 7e.
5. La phrase D4 suit le mot réglé dans l'application : « productions » dans la démo.
6. L'ajout laisse la personne dans son groupe ; le retrait la ramène au premier groupe si elle est dans l'un des trois.

## Source et stock

L'ensemble n'existe que dans la démo et au geste. Aucune donnée réelle n'est lue ni écrite ; la démo installée ne change pas de version.

## Preuves

- Groupes actuels de la démo, avant le lot, après, et avec l'ensemble ajouté : notes, indices, niveaux et cibles de RàI identiques octet pour octet ; moyennes
  et corrélations de la liste identiques avant et après. Après le retrait, aucune clé ni aucun élément `TROIS_` ne reste.
- Vitest : bancs `constats-2026-12-30` et `demo-trois-groupes-2026-12-30`, 47 essais verts. Suite complète (17 391 essais) : un seul rouge attendu, l'anti-cache,
  jusqu'au changement de version. Sept autres rouges de la première passe : deux bancs de la sortie de démo, accordés au nouveau module,
  et cinq autres, verts rejoués seuls (des essais temporaires étaient alors dans le dossier et la machine était chargée ; cause non établie un par un).
- Dix-neuf défauts introduits exprès, dix-neuf rouges : quinze en Vitest, quatre (un point du tableau, la conversion, une séance, la grille suivie) dans le
  navigateur. Six autres sur la règle par cible, six rouges.
- Navigateur : banc neuf de six essais, vert sous Chromium et WebKit Linux. Bancs de la démo, des parcours, des constats et de la page Dépistage : verts sous
  Chromium, sauf les trois nommés plus bas. WebKit Linux, bancs de la démo et des constats : quatre rouges de `entree-demo-2026-11-30`, les mêmes sans ce lot ;
  l'essai au clavier de `constats` a rougi une fois sur trois ici, vert sans le lot (une passe) : intermittence supposée, cause non établie.
- Largeur de la liste : en « Par standards », F3 et F5 peuvent paraître sur deux cibles différentes, donc cinq symboles au plus du côté des forces, le pire cas
  déjà mesuré au lot 7 (tient à 1180 px avec un groupe, déborde de 42 px avec deux).
- Captures : 36 profils, trois listes, deux bandeaux, `/mnt/project-files/depistage/lot-6/captures/`.

## Trouvé en chemin

- **Corrigé** (vient de la pile). `notes-demo-inchangees-1.286-lot-b` rougissait depuis #1420 : l'indice C de neuf élèves du groupe « Par standards » passe de 0 à
  100, effet de la règle de complétion acceptée le 29 déc. Référence relevée de nouveau ; aucune note ni aucun P n'y change.
- **Inscrit ici, non corrigé.** Trois bancs déjà rouges sous Chromium sur `main` (9a0da52), sans la pile : `copie-demo-bibliotheque-31-oct`,
  `ortho-parcours-ouvrir-ton-service` à 1093 px, `parcours-2-ma-classe` (deux essais, la bulle couvre `#v2-nomCours`).

Proposé, pas codé : un constat « En baisse », jumeau de « En hausse ».

Non essayé : iPad, Safari sur le Mac, données réelles.
