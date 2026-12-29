# Rapport : tableau blanc, lot B1 (le tableau vide : rangement, menu, fonds, déplacement, stylo, surligneur, gomme)

**Date** : 28 déc. 2026. **Consigne** : `/mnt/project-files/tableau-blanc/CONSIGNE-2026-12-28-lot-B.md` (message de Grégoire du 28 déc., 2 h 35, lu comme un accord de codage en brouillon).
**Base** : le sommet de `assemblage/1.308.0-2026-12-27` (`955893a`). **Branche** : `lot/tableau-blanc-b1`. **État** : PR en brouillon ; ni assemblage, ni numéro de version, ni mise en ligne. Rien n'est poussé sur la branche d'assemblage.
**B1 ne sort pas seul** : il s'arrête ici pour l'essai de Grégoire sur l'iPad, avec un codex fictif. B2 (Sélection, Texte, Formes, Lignes, Tampons, Codes, Aide et Nouvelles) vient après, dans une PR empilée.

## 1. Ce qui change

1. Labo › Animation › Tableau blanc ouvre maintenant un **tableau vide**, sans bord, en plus d'un fichier à annoter. Écran vide : « + Tableau » et « + Ouvrir ».
2. Un menu **« Tableaux »** dans la barre du haut : « + Tableau », puis les tableaux du groupe affiché, chacun avec Renommer, Dupliquer, Supprimer. Un tableau neuf s'appelle « Tableau du 28 décembre », puis « (2) ».
3. Quatre **fonds** : Vierge, Ligné, Quadrillé, Pointillé (menu « Fond », à côté de la couleur du papier).
4. **Déplacement et agrandissement** : deux doigts, la molette, les boutons − / 100 % / +, « Tout voir ». « Écrire au doigt » : allumé, un doigt seul écrit ; éteint, un doigt seul déplace et le stylet écrit. Il s'éteint seul au premier contact du stylet.
5. **Outils** : Position, Stylo, Surligneur, Gomme (avec « Effacer le tableau »), Annuler, Rétablir, couleur, épaisseur. C'est la barre d'Annoter, la même ; les outils que le tableau ne porte pas encore y sont cachés tant qu'un tableau est ouvert.
6. Le tableau est **gardé** : écrit en différé après la dernière touche, et tout de suite en quittant l'onglet, en changeant de groupe, quand la page est cachée et avant l'enregistrement du codex.

## 2. Rangement

- `<trimestre>_tableauxBlancs` : la liste des fiches (`id`, `nom`, `fond`, dates, `groupeCoursId`).
- `<trimestre>_tableauBlanc_<id>` : le contenu d'un tableau (`version: 1`, `objets`). Une clé par tableau : écrire un trait ne réécrit pas les autres tableaux.
- `_codex_appareil_vuesTableauBlanc` : la place et l'agrandissement de chaque tableau, **sur l'appareil seulement** (S4). Le préfixe `_codex_` la tient hors du codex.
- Les trois sont au registre (`docs/DATA-OWNERSHIP.md`) ; les deux premières dans `CLES_NAMESPACEES`.

| Voyage | Ce que fait le lot |
|---|---|
| Codex enregistré puis ouvert | Fiches et contenus voyagent ; le tableau ouvert est écrit avant. La place à l'écran ne voyage pas. |
| Réunion de deux codex | Un tableau = une rangée : fiche et contenu viennent ou restent ensemble. Deux contenus différents sous deux fiches identiques : la différence est montrée. Une fiche sans contenu ne vient pas, un contenu sans fiche non plus. Le contenu est écrit avant la liste. |
| Archive d'un groupe | Les tableaux du groupe partent avec lui (S1), fiche et contenu ensemble ; ceux des autres groupes et les tableaux communs restent. |
| Fichier anonymisé | Rien ne part : les deux clés sont dans `CLES_LAISSEES` / `PREFIXES_LAISSES`, avec leur motif. Le rapport ne cite aucun identifiant de tableau. |
| Trimestre clos | Le tableau s'ouvre et se déplace ; écrire, créer, renommer, dupliquer, supprimer sont refusés à voix haute. |
| Trimestre détruit | Ses clés partent avec lui (lu dans `supprimerTrimestre` : toute clé préfixée ; pas joué). |
| Démo | Un tableau fait dans la démo est rangé sous `demo_` ; il ne se voit pas hors de la démo et y est retrouvé en y revenant (joué à l'écran). |

## 3. Source et stock

Lot neuf : aucun stock chez personne. Les deux clés n'existaient pas avant. Rien n'est migré, rien n'est réparé.

## 4. Ce que j'ai décidé seul (à corriger au besoin)

| N° | Décision |
|---|---|
| D1 | Le surligneur du tableau est un trait à main levée (dans Annoter, il suit une ligne de texte). Il a sa couche, sous l'encre. |
| D2 | La gomme efface le stylo et le surligneur, trait entier par trait entier. |
| D3 | Sans trimestre, pas de tableau : « + Tableau » est inactif et dit « Crée d'abord un trimestre : un tableau se range avec son trimestre. » |
| D4 | Le papier du tableau est blanc au départ et suit la couleur de papier déjà choisie pour les documents (même préférence). |
| D5 | Dans un trimestre clos, « + Tableau » reste actif et le geste est refusé à voix haute, comme les autres gestes d'écriture, plutôt que grisé. |
| D6 | La place à l'écran vit sous une clé `_codex_…` : ouvrir un autre codex ne la remplace pas ; un tableau sans place connue s'ouvre sur « Tout voir ». |
| D7 | Les outils de B2 sont cachés par une règle CSS (`.tableau-ouvert`), pas retirés de la barre : B2 retire la règle. |
| D8 | Un outil ou un objet que ce lot ne connaît pas est gardé tel quel dans le contenu (un lot suivant l'aura écrit). |
| D9 | À 820 px, tableau ouvert, le nom du tableau est abrégé dans le bouton pour que la barre du haut tienne sur une rangée. |

## 5. Défauts trouvés en chemin

| Trouvaille | Issue |
|---|---|
| Tableau ouvert, la liste des tableaux s'ouvrait **sous** la deuxième barre (vu sur une capture ; le banc cliquait quand même). | **Corrigée** (c'est le lot) ; banc à 820 et 1180 px ajouté. |
| La place à l'écran serait partie dans le codex (toute clé y part, sauf `_codex_…`). | **Corrigée** (c'est le lot). |
| Le fichier anonymisé citait les identifiants des tableaux dans son rapport. | **Corrigée** (c'est le lot). |
| L'archive d'un groupe n'est relue nulle part comme données de groupe : « reprise d'un groupe » n'a pas de chemin pour les tableaux (ni pour le reste). | **Inscrire et continuer** : à dire à Grégoire, hors du lot. |
| Huit essais rouges sur 512 aux bancs d'Annoter sous Chromium (486 verts, 18 sautés). | Six sont déjà rouges sur `955893a`, rejoués là (formes-fermées:108, tampon-1209:31, barre-compacte:285, tampons-1216:273 et :325, tampons-observation-lot-1:504). Deux (`je-regarde-recevoir`:106) sont verts rejoués seuls, sur le lot comme sur la base : rouges de charge. **Aucun n'est du lot.** |

## 6. Les preuves

- **Vitest entier** : 16 833 verts, 0 rouge (1 208 fichiers). 38 essais neufs (contenu, annuler/rétablir, noms, rangement, échec d'écriture, réunion de codex, archive d'un groupe, fichier anonymisé).
- **Banc au navigateur** (`tests/integration/tableau-blanc-tableau-vide.spec.js`, 17 essais) : 17 verts sous Chromium ; sous WebKit de Playwright, 16 verts et l'essai tactile sauté (les touchers sont envoyés par le protocole de Chromium).
- **Annoter inchangé** : son dessin n'est pas touché (le tableau a son moteur ; six fonctions publiques d'Annoter passent la main au moteur quand il est posé, sinon rien ne change). Ses 71 fichiers de bancs rejoués sous Chromium : voir § 5.
- **Chaque protection retirée fait rougir un essai** : 11 en Vitest, 10 au navigateur, toutes jouées le 28 déc. (liste à la fin du banc).
- **Captures** : 16, à 820 et 1180 px, en clair et en sombre (`/mnt/project-files/tableau-blanc/lot-b/captures/`, script `captures-lot-b1.mjs`).

**Pas joué** : iPad et Pencil réels, Safari du Mac ; réunion de codex par l'écran (jugée en Vitest, fonction pure) ; trimestre archivé puis repris ; trimestre détruit ; rejet de paume réel.

## 7. Mesures (`mesure-lot-b1.mjs`, données fictives, traits de 60 points avec pression)

40 tableaux de 650 traits et un de 3 000 : 28,7 Mo de données.

| | Chromium | WebKit (Playwright, Linux) |
|---|---|---|
| Démarrage, sans tableau | 750 ms | 925 ms |
| Démarrage, avec les 41 tableaux | 1 214 ms | 1 610 ms |
| Mémoire, sans / avec | 61 Mo / 468 Mo (FAUX par la méthode : voir § 7 ter) | non mesurable |
| Enregistrement du codex, sans / avec | 0,8 s / 7,3 s (10,9 Mo) | 2,9 s / 11,1 s (10,9 Mo) |
| Ouverture d'un tableau de 650 traits | 245 ms | 191 ms |
| Ouverture d'un tableau de 3 000 traits | 63 ms | 112 ms |
| Redessin à 100 %, 650 / 3 000 traits | 52 ms / 23 ms | 23 ms / 11 ms |
| Un pas de déplacement | 0 à 1 ms (l'encre glisse) | 0 à 1 ms |

**Lecture.** Écrire et se déplacer ne coûtent rien de visible. **Le coût est ailleurs : `db` charge tous les tableaux au démarrage.** Avec ce stock (gros : quarante tableaux pleins), la mémoire passe de 61 à 468 Mo et l'enregistrement du codex de moins d'une seconde à sept. La consigne (§ 4) le prévoyait : **je propose un chargement à la demande avant B2** (les contenus hors de la mémoire tant que le tableau n'est pas ouvert ; le codex les lit un à un). Ce n'est pas codé. Les 0 à 1 ms du redessin « Tout voir » ne sont pas fiables (la mesure tombe hors du tracé) : ne pas les citer.

## 7 bis. Retour de l'essai iPad (28 déc., 7 h 34) : éclats blancs dans le trait

Grégoire, au Pencil : des éclats blancs dans les traits du stylo, surtout épais et agrandis. **Cause** : le contour d'un trait était une seule forme (côté gauche, puis côté droit) ; dans une courbe plus serrée que l'épaisseur, elle se recoupait et la zone tournée à l'envers n'était pas remplie. **Correction** (`contourDuStylo`) : un quadrilatère par segment et un disque par jointure, tous tournés dans le même sens ; le remplissage en fait l'union. Essai neuf (« un trait épais… est plein »), rouge sur l'ancien dessin (10 points blancs), vert sur le nouveau. Banc du lot : 18 verts sous Chromium ; Vitest entier 16 833 verts.

**Prix** (Chromium sans carte graphique) : le redessin à 100 % passe de 52 à 66 ms pour 650 traits et de 23 à 110 ms pour 3 000 ; un pas de déplacement reste à 0-3 ms (l'encre glisse).

**Pas vérifié sous WebKit** : depuis le redémarrage de la machine du nuage, le WebKit de Playwright plante à toute lecture d'un canevas, y compris sur le commit qui y passait le matin. La preuve sous WebKit est l'essai de Grégoire sur l'iPad.

**Suite (8 h 25 et 8 h 51).** Deux autres captures de Grégoire montrent encore des éclats, surtout aux bouts : l'union de quadrilatères et de disques, pleine sous Chromium, reste trouée sous Safari de l'iPad (cause dans WebKit non établie ; le jeton `?v=` du moteur avait aussi été oublié à la première correction). **Méthode changée** (`morceauxDuStylo`) : le trait n'est plus rempli, il est TRACÉ par morceaux d'une même épaisseur (au quart de pixel), bouts et jointures ronds. Un tracé ne dépend d'aucune règle de remplissage. Redessin à 100 % : 24 ms pour 650 traits, 25 ms pour 3 000 (Chromium) ; un pas de déplacement dans « Tout voir » sur 3 000 traits : 109 ms. Les chiffres du premier paragraphe de cette section ne valent plus.

## 7 ter. Chargement à la demande (28 déc., décidé par Grégoire à 9 h 21 : « Oui, avant B2 »)

**Ce qui change.** Le contenu d'un tableau (`<trimestre>_tableauBlanc_<id>`) ne vit plus que dans IndexedDB. Au démarrage, `db` ne le lit pas ; sa clé reste connue (`keysSync`), donc supprimer un trimestre l'emporte toujours. Il est lu quand on ouvre le tableau, un seul à la fois, et la mémoire de `db` le relâche dès que son écriture est faite. Le codex, la réunion de deux codex et l'archive d'un groupe le lisaient déjà un à un (`await db.get`) : rien à y changer.

**Où.** `js/db.js` (`CLE_A_LA_DEMANDE`, `_getAllIndexedDB` lit par tranches sans ces clés, `_trackWrite` relâche après le commit) ; `js/tableau-blanc-tableaux.js` (`lireContenu` et `dupliquer` attendent la base) ; `js/modelisation.js` (`lireLeTableauAOuvrir`).

**Deux protections ajoutées, parce que la lecture attend maintenant la base.**
- Une lecture qui échoue n'ouvre PAS un tableau vide à la place du vrai (le premier trait l'aurait écrasé) : rien ne s'ouvre, et c'est dit.
- Deux ouvertures demandées coup sur coup : la dernière gagne, l'autre ne monte rien ; l'écriture du tableau qu'on quitte est attendue avant de lire.

**Mesure corrigée.** Les 61 et 468 Mo du § 7 étaient FAUX par la méthode : mémoire lue sans ramasse-miettes, sur la page qui venait de semer les données (elle en gardait ~80 Mo). Le script mesure maintenant sur une page neuve, après ramasse-miettes forcé. Même stock (41 tableaux, 28,7 Mo), Chromium du nuage, avant (884485b) et après :

| | Sans tableau | Avant | Après |
|---|---|---|---|
| Mémoire au démarrage | 38 à 42 Mo | 89 Mo | 38 Mo |
| Mémoire après codex et deux tableaux ouverts | | 109 Mo | 49 Mo |
| Démarrage (médiane de 3) | 820 à 1 050 ms | 1 365 ms | 933 ms |
| Enregistrer le codex | 0,8 s | 9,0 s | 8,9 s |
| Ouvrir 650 traits / 3 000 traits | | 124 / 80 ms | 150 / 140 ms |

**Lecture.** Le démarrage et la mémoire reviennent à ceux d'un espace sans tableau. L'enregistrement du codex ne change pas : il doit porter tous les tableaux. Ouvrir un tableau coûte une lecture du disque (quelques dizaines de ms de plus). Le gain réel de mémoire est de ~50 Mo sur ce stock, pas de 400 : l'alerte du § 7 était grossie par la mesure. PAS mesuré : Safari de l'iPad (WebKit du nuage en panne).

**Source et stock.** Un petit tableau écrit par l'aperçu d'avant avait une copie dans localStorage : au démarrage elle est retirée, IndexedDB fait foi (il a toujours reçu la même écriture). Sans IndexedDB, rien ne change : la clé se range comme les autres.

**Preuves.** Vitest entier : 16 834 verts. Banc du lot sous Chromium : 22 essais verts (5 neufs), plus les 5 du banc des documents. Six protections retirées, chacune rougit un essai (liste au pied du banc). WebKit : pas joué.

**Mot neuf à valider** : « Tableau non ouvert » / « Ce tableau n'a pas pu être lu sur cet appareil. Il n'a pas été changé : essaie de l'ouvrir de nouveau. »

## 8. À valider par Grégoire, un point à la fois

**Mots** : « + Tableau », « Tableaux », « Tableau du [date] », « Tout voir », « Écrire au doigt » et sa bulle, Vierge, Ligné, Quadrillé, Pointillé, « Effacer le tableau » et sa fenêtre, « Renommer le tableau », la fenêtre de suppression (« Tout ce qui y est écrit sera effacé pour de bon. »), l'échec (« Tableau non enregistré. Ce tableau n'a pas pu être enregistré sur cet appareil. Il reste à l'écran : Luciole réessaie toute seule. »), « Aucun tableau pour ce groupe. », la phrase sans trimestre (D3), l'écran vide (« Ouvre un tableau vide, ou un fichier à annoter. »), et au compte rendu de réunion : « tableau(x) du tableau blanc », « Modifié le ». Motif au fichier anonymisé : « les tableaux du tableau blanc portent des noms et de l'écriture à la main ; ils ne partent pas ».

**Suppositions de la consigne** : S1 (les tableaux d'un groupe partent dans son archive), S2 (un tableau neuf est au groupe affiché ; sans groupe, il est commun), S3 (un tableau neuf prend le fond du dernier créé), S4 (la place et l'agrandissement restent sur l'appareil).

**Décisions du § 4**, surtout D1, D2 et D5.

## 9. Découpage du code

Modules neufs : `js/tableau-blanc-contenu.js` (forme, annuler, pur), `js/tableau-blanc-tableaux.js` (liste et clés), `js/tableau-blanc-moteur.js` (canevas, gestes, vue), `js/tableau-blanc-menu.js` (menu et mots). `js/modelisation.js` passe de l'un à l'autre. Touchés : `travaux-annotation.js`, `travaux-outils.js`, `travaux-ui.js`, `trimestres.js`, `reserve.js`, `codex.js`, `codex-data-anonyme.js`, `index.html`, `styles.css`. Aucune zone protégée touchée (`config.js`, `navigation.js`, `noms_stables.json`).
