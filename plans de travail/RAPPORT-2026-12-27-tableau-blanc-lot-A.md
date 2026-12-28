# Rapport : tableau blanc, lot A (nom, rangement par trimestre et par groupe, « Reprendre… »)

**Date** : 27 déc. 2026. **Consigne** : `CONSIGNE-2026-12-27-tableau-blanc-lot-A.md` (feu vert de Grégoire, 14 h 02).
**Base** : le sommet de la 1.306 (PR 321, `0229c87a`). **État** : PR en brouillon ; ni fusion, ni numéro de version, ni mise en ligne.

## 1. Ce qui change

1. L'outil « Modélisation » de Labo › Animation s'appelle « Tableau blanc ». « Modélisation » reste le nom de l'étape de l'enseignement explicite (carte d'alignement, guides, glossaire, parcours).
2. Ses documents sont rangés par trimestre (`<trimestre>_fichiersModelisation`, nom inscrit au registre) et par groupe (`groupeCoursId` sur la fiche). Un groupe voit ses documents et les documents communs ; le mode cours, ceux de ses groupes. Un document dont le groupe n'existe plus devient commun.
3. L'ancienne liste commune est répartie (`js/tableau-blanc-rangement.js`) : chaque document va dans chaque trimestre qui porte pour lui une annotation réelle, démo comprise ; sinon dans le trimestre dont les dates contiennent son import ; sinon dans le trimestre réel actif. Écrire, vider la file, relire, puis retirer l'ancienne clé. Pas de drapeau : la reprise rejoue au démarrage, après l'ouverture et la réunion d'un codex, et quand l'outil s'allume.
4. « Reprendre… », à côté de « + Ouvrir », pose dans le groupe affiché une copie sans annotations d'un document d'un autre groupe ou d'un autre trimestre.

## 2. Source et stock (« tarir n'est pas réparer »)

- **Source** : la clé est préfixée, la liste entière est relue avant chaque écriture (`modifierListe`), le groupe est écrit à l'ouverture.
- **Stock** : réparé par la répartition, sur l'appareil et à chaque codex d'avant ouvert ou réuni. Elle ne déplace ni ne réécrit aucun fichier, aucune annotation, aucune vignette : seules les fiches changent de liste. **Elle écrit dans les données de Grégoire** : c'est l'objet du lot, approuvé ; son essai sur une copie de son codex reste dû avant l'assemblage (§ 7).

## 3. Ce que j'ai décidé seul (suppositions à corriger au besoin)

| N° | Supposition |
|---|---|
| S1 | La démo ouverte : la reprise attend. Les documents de la personne restent sous l'ancienne clé tant que la démo est le trimestre actif (même règle que #1289) ; elle rejoue au démarrage suivant ou quand l'outil s'allume hors démo. |
| S2 | Des trimestres réels existent mais aucun n'est actif : le « trimestre réel actif » de la règle 3 est alors le dernier du registre. |
| S3 | Deux trimestres dont les dates contiennent l'import : l'actif s'il en est, sinon le premier du registre. |
| S4 | Réunion de deux codex : quand l'espace d'ici a déjà un trimestre réel, la liste nue n'est pas versée dans le trimestre actif avec « le travail fait avant tout trimestre » ; la répartition la range après la réunion. Sans trimestre ici, elle est versée comme le reste (et annoncée avec ses mots). |
| S5 | « Retirer les productions importées » de la démo emporte aussi les documents ouverts au tableau blanc pendant la démo (ils sont maintenant du démo). Le nombre du bouton ne compte toujours que les productions. Avant ce lot, ces documents restaient. |
| S6 | Supprimer un document retire aussi sa vignette (elle restait avant). Fichier et vignette ne partent que si plus aucune liste ne désigne l'id ; sans la règle du codex chargée, ils restent. |
| S7 | La copie de « Reprendre… » porte `repriseDe` (l'id d'origine), pour la bibliothèque du lot C2. Rien ne le lit aujourd'hui. |
| S8 | Sans groupe actif, seuls les documents communs sont affichés. |
| S9 | Un même document rangé dans deux trimestres n'est offert qu'une fois dans « Reprendre… ». |

## 4. Les mots à valider par Grégoire

Ceux de la consigne (§ 5 bis et 6), posés tels quels : « Tableau blanc » (bouton de la rangée), « Questions flash, tirage au sort, équipes et tableau blanc » (titre de l'Aide et son renvoi), « Chaque document reste avec le groupe et le trimestre où tu l'as ouvert », « Ouvrir / Supprimer un document du tableau blanc » (refus du trimestre clos), « document(s) du tableau blanc » (réunion de codex, travail sans trimestre), « Reprendre… », sa bulle, le titre « Reprendre un document ».

**En plus de la consigne**, à valider aussi :

| N° | Où | Texte |
|---|---|---|
| M1 | Aide, ligne de l'outil, à la suite | « Reprendre… » le pose aussi dans le groupe affiché, sans ses annotations. |
| M2 | Bulle de Labo › Animation (validée le 23 déc. avec « modélisation ») | Questions flash, tirage au sort, formation d'équipes et tableau blanc pour l'animation en classe. |
| M3 | Bulle du bouton inactif | Aucun document à reprendre : les autres groupes et trimestres n'en ont pas. |
| M4 | Fenêtre, phrase du haut | Le document choisi sera repris ici, sans ses annotations. Celui d'origine et ses annotations ne changent pas. |
| M5 | Fenêtre, documents communs | Tous les groupes |
| M6 | Avis, fichier absent | Document introuvable. Le fichier de ce document n'est plus sur cet appareil : rien n'a été repris. |
| M7 | Avis, espace | Espace insuffisant. Le document n'a pas pu être copié : rien n'a été repris. Libère de l'espace, puis réessaie. |
| M8 | Refus du trimestre clos | Reprendre un document au tableau blanc |

Le mot « copie » est évité à l'écran (22 déc. : « copie » devient « production »), sauf en M7 (« copié »).
Ligne des Nouvelles : non écrite, à proposer à l'assemblage.

## 5. Les preuves

- **Vitest entier : 16 733 verts** (1 206 fichiers), dont 40 neufs (`tableau-blanc-rangement`, `tableau-blanc-codex`).
- **Chromium** : `tableau-blanc-rangement.spec.js`, 15 verts ; bancs touchés rejoués verts : `navigation-animation-rythme-1237`, `codex-1014-codex-complet`, `modelisation-jumelle-d-annoter`, `modelisation-annoter-le-document-1380`, `1140-trimestre-clos-au-clavier`, `fichiers-restes-1077`, `deux-temps-modelisation`.
- **Break-test** : sans l'exclusion des trois boucles, les cas mesurés rougissent ; sans la règle « plus aucune liste ne désigne », le banc des deux trimestres rougit ; sans l'exception de la réunion, son banc rougit.
- Captures (clair, sombre, 1180 et 820 px) : `/mnt/project-files/tableau-blanc/lot-a/` (hors dépôt).

| Preuve de la consigne (§ 7) | Où |
|---|---|
| 1. Les quatre cas mesurés | spec, « cas mesuré » (trois cas semés ; le quatrième, `main` d'avant, est le défaut lui-même) |
| 2. Deux trimestres, suppression dans l'un | spec |
| 3. Rejouée, relecture en échec | Vitest (relecture, écriture, file) ; spec (rejeu) |
| 4. Codex d'avant ouvert ; réuni sur un appareil déjà repris ; espace sans trimestre | spec (ouverture par `Codex.charger`) ; Vitest (liste ramenée, versement, mots) |
| 5. Deux groupes, commun, mode cours, groupe supprimé | spec et Vitest |
| 6. Groupe changé, document ouvert | spec |
| 7. Trimestre clos, démo | spec (clos) ; Vitest (démo : plan, part du démo) |
| 8. Reprise d'un document | spec |
| 9. Annoter inchangé | bancs `modelisation-jumelle-d-annoter` et `-1380` verts |

**Pas joué** : WebKit, Safari, iPad (verdict à l'assemblage) ; la réunion de deux codex par l'écran, de bout en bout ; la démo ouverte puis quittée dans le navigateur ; le trimestre supprimé avec un document du tableau blanc dans le navigateur (la règle des listes de fichiers est celle de `fichiers-restes-1077`, déjà préfixée).

## 6. Les attentes de bancs changées

| Banc | Avant | Après |
|---|---|---|
| `codex-1014-codex-complet.spec.js` | « la Modélisation est une clé globale (nue) » | même valeur attendue, autre raison : le banc tourne sans trimestre, où toute clé est nue |
| `navigation-animation-rythme-1237.spec.js` | quatrième bouton « Modélisation » | « Tableau blanc » |
| `sentinelle-aide-2026-10-28-lot-2c-bis` | titre « … équipes et modélisation » | « … équipes et tableau blanc » |
| `sentinelle-aide-2026-10-28-lot-5` | bulle « … formation d'équipes et modélisation… » | « … et tableau blanc… » |
| `sentinelle-audit-aide-lot-D…` | la carte nomme « Modélisation » | « Tableau blanc » |

Les bancs #1140 et #1021 n'ont rien demandé : la règle de l'archive d'un groupe (`exclue`) leur suffit, et le refus du trimestre clos se déclenche enfin pour cet outil (sa clé est maintenant préfixée ; avant, nue, elle n'était jamais refusée).

## 7. À savoir avant l'assemblage

1. **Essai de Grégoire** sur une copie de son codex : passer à l'hiver, revenir à l'automne, retrouver ses annotations.
2. Un codex écrit par cette version, ouvert dans une version plus ancienne, n'y montrera pas les documents du tableau blanc (ils y sont, sous la clé du trimestre).
3. Chaque reprise ajoute le poids du fichier au codex (lot C2 : la bibliothèque).
4. La barre : « Reprendre… » prend environ 105 px à la zone des étiquettes ; à 1180 px, une étiquette longue est coupée plus tôt. La retouche de la barre est hors du lot.
5. La 1.307 (gomme d'Annoter) touche aussi `index.html` (Aide, jetons) : conflit probable sur les jetons, sans plus.

## 8. Trouvailles, et leur issue

- `Supprimer` un document ne retirait pas sa vignette : **corrigé** (la fonction est retouchée, S6).
- Ouvrir un document pose aussitôt une fiche d'annotation vide dans le trimestre : **commenté** dans le banc, sans conséquence (la règle « annotation réelle » l'ignore).
- L'outil garde trois `alert`/`confirm` du navigateur (#678) : **hors du lot**, déjà suivi par #678.

## Ajout du 27 déc., 18 h 50 : le codex d'avant ouvert PAR L'ÉCRAN perdait ses documents (corrigé)

**Trouvé en préparant l'essai de Grégoire** (un petit codex fictif écrit par la 1.304.0, trois documents dont deux
annotés à l'automne, ouvert par Réglages › Données dans la version du lot, sous Chromium).

- **Le défaut.** `chargerCodex` synchronise le cache à son étape 3, ce qui rejoue le gestionnaire du démarrage
  (`auDbReady`), donc la reprise. Elle rangeait la liste dans `a2026_fichiersModelisation` et retirait l'ancienne clé ;
  la purge de l'espace précédent (5 ter) retirait ensuite cette liste rangée, que le fichier ne porte pas. Résultat
  mesuré : plus aucune liste, trois documents invisibles (les fichiers et les annotations restaient).
- **Pourquoi le banc ne le voyait pas.** L'essai « un codex d'avant, ouvert » écrivait son codex sans les fichiers au
  magasin : codex incomplet, donc pas de purge à l'ouverture. Le rapport disait vrai en notant « réunion et ouverture
  par l'écran non jouées » ; l'ouverture complète ne l'était pas non plus.
- **Le correctif.** `TableauBlancRangement.suspendre(true|false)` : l'ouverture d'un codex suspend la reprise avant sa
  première écriture, la rend juste avant l'étape 5 quater (après la purge), et la rend aussi si elle échoue. Suspendue,
  la reprise ne lit ni n'écrit rien.
- **Preuves.** Le banc Chromium, corrigé pour porter ses fichiers : rouge sans le correctif (`a2026: null`), vert avec.
  Deux essais Vitest de plus (la suspension ; la place des trois appels dans `chargerCodex`). Vitest entier : 16 734
  verts. Rejoué par l'écran avec le codex fictif : trois documents à l'automne, liste vide à l'hiver, « Reprendre… »
  offre les trois, la copie se pose à l'hiver, les traits de l'automne sont intacts.
- **Source ou stock ?** Source seulement : rien de ce lot n'a été mis en ligne, aucun espace n'a pu perdre sa liste.
- **Vu au passage, non corrigé (issue 2, inscrit ici, sans numéro au BACKLOG faute de symptôme vécu).** Changer de
  trimestre pendant qu'un document du tableau blanc est ouvert le ferme (voulu), et la fermeture enregistre sa fiche
  d'annotation sous la clé du trimestre d'ARRIVÉE (`desactiverAnnotation`, code d'Annoter). Mesuré : une fiche vide
  de plus à l'automne pour un document de l'hiver, sans effet visible. Un trait posé moins d'un délai de sauvegarde
  avant le changement irait de même au mauvais trimestre : non mesuré.
- **Rouges Chromium qui ne sont pas du lot.** `codex-1011-ouvert-sans-espace.spec.js`, quatre essais : rouges aussi
  sans le correctif, et rouges sur `main` (1.304.0) sous Chromium. WebKit non joué ici.
