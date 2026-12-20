# Rapport – 1.281, lot B : la palette des tampons, un tout à la fusion (#1183)

> Codé par Claude (Fable) le 20 décembre 2026, sur la consigne `plans de travail/CONSIGNE-2026-12-20-lots-1.281.md` (branche `plan/consigne-1.281`, lot B inchangé entre `77a9a2c` et `6e50938`).
> Branche `lot/palette-tampons-fusion-1183`, partie de `main` `a5f8f8c` (1.280.1). PR en brouillon. Ni fusion, ni release, ni mise en ligne.

## 1. La mesure d'abord : le défaut tient

Mesuré au banc (fonctions pures de `js/codex.js`, `main` `a5f8f8c`), deux appareils à la palette différente, chacun son tampon à soi (définition, texte, dessin), un texte de tampon fourni retouché des deux côtés, un ordre, des couleurs, une catégorie retirée là-bas :

- Les définitions (`tamponsPersonnalises`, liste à `id`) s'unissent : les deux tampons à soi sont là après la fusion. Ça, c'est bon.
- `retroactionsObservations` et `personnalisationObservations` sont deux rangées, chacune gardée ou prise **en entier**. Garder les siennes : le tampon venu de l'autre codex arrive **sans texte ni dessin**. Prendre celles de l'autre : c'est son propre tampon à soi qui **perd texte et dessin**. Aucun choix ne garde les deux. C'est plus large que la fiche du 29 oct., qui ne parlait que des tampons fournis ; depuis la 1.280 le dessin d'un tampon à soi vit dans `personnalisationObservations`.
- Les six réglages d'affichage restent à l'appareil : prendre les textes de l'autre ne prend ni son ordre, ni ses couleurs, ni ses tampons retirés (le cas de la fiche).

Le défaut n'est donc pas réglé par les lots des tampons de la 1.278 à la 1.280. J'ai codé.

## 2. Ce qui est codé

Un seul fichier de code : `js/codex.js` (plus le jeton anti-cache d'`index.html`).

- **Une seule rangée**, « Ta palette de tampons », dans « Différent des deux côtés ». Elle emporte ensemble huit clés : `categoriesMasquees`, `elementsMasques`, `ordreCategories`, `couleursCategories`, `raccourcisAnnotation`, `categoriesTamponsRepliees` (l'affichage), `retroactionsObservations` (les textes), `personnalisationObservations` (noms et dessins retouchés).
- Les six réglages d'affichage ont quitté `REGLAGES_DE_L_APPAREIL`, liste qui ne sert qu'à la fusion (`_familleDeLaCle` n'a aucun autre appelant). **À l'ouverture d'un codex, rien ne change** (S-B1) : aucun code de l'ouverture n'est touché.
- **Rien n'est perdu.** Quel que soit le côté retenu, la phrase et la retouche d'un tampon **à soi** que ce côté ne connaît pas sont gardées de l'autre côté. Un tampon fourni suit le côté retenu (son entrée absente veut dire « le défaut »).
- **Sans question** quand le choix ne changerait rien : palettes pareilles (un tampon à soi de plus d'un côté vient avec son texte et son dessin) ; rien de réglé dans l'autre codex (la mienne est gardée) ; rien de réglé ici (celle de l'autre vient entière, nommée dans « Viendront de l'autre codex »).
- Les définitions (`tamponsPersonnalises`) restent fusionnées tampon par tampon, comme le lot T de la 1.279 l'a décidé (le retrait voyage, conflit montré si les deux appareils divergent).
- Retiré : les libellés de rangée de `retroactionsObservations` et de `personnalisationObservations`, devenus sans lecteur.

## 3. Textes d'écran neufs (VALIDÉS)

> Validés par Grégoire le 20 déc. 2026 (10 h 20, Toronto, chat du projet) : B-1 à B-5 (« Oui »). B-6 reprend des mots déjà validés.

| N° | Où | Texte |
|---|---|---|
| B-1 | Titre de la rangée | **Ta palette de tampons** (S-B2) |
| B-2 | Sous le titre | Les catégories et les tampons montrés, leur ordre, leurs couleurs, leurs raccourcis, leurs textes et leurs dessins : le tout ensemble. |
| B-3 | Côté « Ici » | La palette de cet appareil |
| B-4 | Côté « L'autre codex » | La palette de l'autre codex |
| B-5 | Détail des deux côtés | Diffère par : *(selon le cas)* les tampons montrés, l'ordre des catégories, les couleurs, les raccourcis, les catégories repliées, les textes, les noms et les dessins retouchés |
| B-6 | Fin de la fusion et haut de la fenêtre | « … ta palette de tampons » (dans « Versions de l'autre codex retenues : » et « Viendront de l'autre codex, sans question : ») ; et **« tes tampons personnalisés (N) »** pour les définitions venues, dites « « tamponsPersonnalises » (N) » jusque-là (un nom technique à l'écran, corrigé au passage avec des mots déjà validés) |

Captures : `/mnt/project-files/plan-1.281/lot-B-palette-a-la-fusion-1280.png` et `-820.png` (Chromium).

## 4. Suppositions

> Confirmées par Grégoire le 20 déc. 2026 (10 h 20 à 10 h 22, Toronto) : S-B3 (« On garde les raccourcis » : ils suivent la palette), S-B4 et S-B5 (« Oui »). S-B1 et S-B2 viennent de la consigne. S-B6 reste un choix de Claude, sans objection.

- **S-B1** (consigne). À l'ouverture (« Remplacer »), les réglages d'affichage restent ceux de l'appareil.
- **S-B2** (consigne). Le mot de la rangée et sa phrase : B-1 et B-2.
- **S-B3** (de Claude). Les raccourcis (`raccourcisAnnotation`) et les catégories repliées (`categoriesTamponsRepliees`) suivent la palette, comme la fiche les nomme. Conséquence : prendre la palette de l'iPad sur le Mac prend aussi ses raccourcis de clavier.
- **S-B4** (de Claude). Un tampon **fourni** suit le côté retenu, texte compris ; seuls les tampons à soi sont protégés des deux côtés.
- **S-B5** (de Claude). Un côté sans rien de réglé ne pose pas de question : l'autre palette est gardée, ou vient entière. Avant, les réglages d'affichage ne venaient jamais ; un iPad neuf qui fusionne le codex du Mac reçoit maintenant sa palette complète.
- **S-B6** (de Claude). Pas de « La plus récente » sur cette rangée : une palette ne porte pas de date.

## 5. Source et stock

Le correctif tarit la source (les fusions à venir). Le stock n'est pas touché : un tampon à soi qui a déjà perdu son texte ou son dessin dans une fusion passée ne les retrouve pas. Aucune écriture d'office dans les données.

## 6. Essais

- Vitest : `tests/unit/sentinelle-1183-palette-des-tampons-a-la-fusion.test.js`, 16 essais. Contre-épreuve sur le `js/codex.js` de `main` : 12 rouges, 4 verts (des témoins d'un comportement gardé). Suite entière : 14 789 verts après le correctif de complexité (un seul essai rouge en route, `sentinelle-contenir-complexite`, `_analyserFusion` à 31 ; extrait en `_poserLaPalette`, rejoué seul).
- Trois bancs existants adaptés, parce qu'ils prenaient une clé de la palette comme exemple de réglage de l'appareil ou de rangée : `sentinelle-1182-fusion-copie-par-copie`, `sentinelle-1186-fenetre-de-fusion`, `sentinelle-tampons-observation-lot-1-regler`. Ce qu'ils jugent est gardé, sur une autre clé.
- Playwright Chromium (nuage) : `tests/integration/codex-1183-palette-des-tampons.spec.js`, 2 essais par le vrai geste (menu Codex › Fusionner), verts ; contre-épreuve sur `main` : 2 rouges. Les bancs `codex-1182` et `codex-1186` restent verts.
- **Non joué** : WebKit et l'iPad (verdict du Mac) ; le reste de la suite Playwright.

## 7. À l'assemblage

- `index.html` : jeton de `js/codex.js` passé à `20261220b`. Le lot A touche aussi `js/codex.js` et ce jeton : conflit attendu sur cette ligne, à départager.
- `BACKLOG.md` : #1183 coché sur la branche.
- `docs/DATA-OWNERSHIP.md` non touché : les propriétaires des clés ne changent pas.
