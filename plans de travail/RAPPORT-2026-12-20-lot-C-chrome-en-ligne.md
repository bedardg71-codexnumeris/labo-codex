# Rapport – 1.281, lot C : deux défauts de Chrome visibles en ligne

> 20 décembre 2026. Codé par Claude (Fable), dans le nuage, fil « Corriger les défauts de Chrome en ligne (1.281, lot C) ».
> Consigne : `plans de travail/CONSIGNE-2026-12-20-lots-1.281.md`, section « Lot C » (branche `plan/consigne-1.281`).
> Q10 du cadrage hors-ligne acceptée par Grégoire le 20 déc. (9 h 32, Toronto).
> Branche : `correctif/chrome-en-ligne-1.281-lot-c`, partie de `main` `a5f8f8c` (1.280.1). PR en brouillon vers `main`. Ni fusion, ni release.

## Ce qui est fait

### 1. L'aperçu du PDF ne s'ouvre plus sur « Consignes » seulement (#512 revenu sous Chrome)

`accorderSelecteurCran` (`js/export-pdf.js`) lit la demande du menu « Contenu » **avant** de désactiver les options
impossibles, plus après. Sous Chromium, un menu sans sélection resélectionne sa première option active dès qu'une option
devient désactivée ; lue après coup, cette valeur passait pour un choix. Sous Safari, rien ne change : la valeur lue est
la même avant et après la boucle.

- Établi : `autoevaluation-consignes` :428, :436, :446 (4 essais) rouges sur `main`, verts sur la branche, sous Chromium.
- Sentinelle Vitest neuve (`sentinelle-512-513-apercu-document`) : un faux menu qui se comporte comme celui de Chromium.
  Contre-épreuve : rouge sans le correctif (« consignes » au lieu de « evaluation »).
- Non joué : l'application servie en ligne (le banc ouvre `file://`). Le mécanisme ne dépend pas de l'origine (inférence).

### 2. La flèche vers « Créer le cours » est tracée quand la bulle est à quelques pixels du bouton

**La cause mesurée n'est pas celle que la consigne supposait.** Le moteur ne mesure pas mal la gouttière : avec de
vraies barres de défilement, `clientWidth` vaut 1170 px, comme la mise en page. C'est la page qui est plus étroite de
10 px. À l'étape « Un cours » de « Mettre ta classe en place », à 1170 px de page, la bulle se pose à 6 px à gauche du
bouton (10 px à 1180). L'arrivée par le dessus du bouton est alors à 22 px du bord de la bulle, sous la longueur
minimale d'une flèche (24 px, `FLECHE_MIN`) : aucune flèche. À 1180 px, 26 px : la flèche y est.

Correctif (`js/parcours-moteur.js`, `parUnDepartRecule`) : quand aucun bord de la cible n'offre 24 px depuis le point le
plus proche de la bulle, le départ recule le long du bord de la bulle, juste assez pour atteindre cette longueur. Deux
gardes : seulement là où **aucune flèche n'était tracée** (aucun tracé existant ne change, donc rien ne change à
1180 px sous Safari ni sur l'iPad) ; seulement si l'arrivée est à 12 px au moins du bord de la bulle (sinon la flèche
longerait la bulle dans l'interstice : toujours aucune flèche, et la sentinelle du 11 nov. qui l'exige reste verte).

- Établi : `demo-par-standards`:55 (1180 × 900), `demo-deja-ouverte-troisieme-groupe`:60, `deux-temps-modelisation`:153,
  `parcours-2-ma-classe`:540, rouges sur `main`, verts sur la branche, sous Chromium.
- Sentinelle Vitest neuve (`sentinelle-parcours-fleches`, break-test B15) : les rectangles mesurés. Contre-épreuve :
  rouge sans le correctif.
- Inférence, non jouée : le même manque existe dans tout navigateur dont la page mesure environ 1170 px (une fenêtre de
  Safari de cette largeur sur Mac). Ce n'est pas propre à Chrome ; Chrome y tombe à 1180 px de fenêtre.
- **Non corrigé, assumé : la bulle reste à 6 px du bouton** à cette largeur (10 px à 1180). Elle ne le couvre pas. La
  déplacer changerait le placement de toutes les bulles, sous Safari aussi.

## Ce que la mesure a déplacé dans le tri du 19 déc.

Les six essais de la consigne ne relèvent pas tous du même fait. Rejoués avec les barres de défilement réelles
(Playwright sans son `--hide-scrollbars`) :

| Essai | Barres cachées (banc) | Barres réelles | Lecture |
|---|---|---|---|
| `bulle-fixe`:28 (2 tailles) | rouge | **vert** | artefact du banc |
| `bulle-et-bandeau`:193 (1180 × 820, 2 thèmes) | rouge | **vert** | artefact du banc |
| les quatre essais de la flèche | rouge | rouge sur `main`, vert sur la branche | défaut réel, corrigé |

L'artefact : barres cachées, Chromium garde la gouttière de `scrollbar-gutter: stable` (mise en page à 1170 px) mais rend
`clientWidth` à 1180. Le moteur croit alors l'écran plus large qu'il ne l'est. Mesuré dans l'application : barres cachées
`clientWidth` 1180, bloc fixe 1170 ; barres réelles, 1170 et 1170. Un Chrome à barres classiques est dans le second cas.

## Trouvailles, et leur issue

1. **Inscrire** : la config `tests/playwright.chromium.config.js` gagnerait à lancer Chromium avec
   `ignoreDefaultArgs: ['--hide-scrollbars']`, pour juger comme un Chrome réel. Non fait : le verdict complet n'a pas été
   rejoué avec ce réglage, et il déplacerait d'autres mesures. `bulle-fixe`:28 et `bulle-et-bandeau`:193 restent donc
   rouges au banc Chromium tel qu'il est.
2. **Inscrire** : course dans le banc partagé de la Modélisation (`harness/deux-temps-de-banc.js`, `lireGeo`, l. 435).
   Les points marqués `data-banc` sont parfois redessinés avant la lecture (« Cannot read properties of null »). À
   820 × 1180 : 2 échecs sur 8 sur `main`, 3 sur 8 sur la branche. Existe sans ce lot.
3. **Commenter et oublier** : `bulle-sur-telephone`:129, rouge connu du tri (mesure à 10 px), inchangé.

## Source ou stock

Source seulement. Aucune donnée écrite. Pour le menu « Contenu » : un cran déjà mémorisé à « Consignes » par ce défaut
(il faut avoir enregistré l'aperçu dans cet état) reste mémorisé ; le menu le montre et se change d'un geste.

## Textes d'écran

Aucun mot neuf.

## Essais joués

- Vitest, en entier, depuis `tests/` : 1 099 fichiers, 14 775 essais verts.
- Playwright sous Chromium (nuage, `LANG=C.UTF-8`), 18 fichiers : `autoevaluation-consignes`, `bareme-3-pdf-grille`,
  `fiche-production-apres-pdf`, `demo-par-standards`, `demo-deja-ouverte-troisieme-groupe`, `deux-temps-modelisation`,
  `deux-temps-modeles`, `parcours-1-et-2`, `parcours-2-ma-classe`, `parcours-5-monter-ton-cours`,
  `parcours-5-nous-faisons`, `parcours-6-donnees-a-l-abri`, `parcours-8-commentaires`, `parcours-fleches`,
  `bulles-en-pages`, `bulle-largeur-ipad`, `bouton-de-bulle-ne-saute-pas`, `fin-des-parcours`. Rouges : les deux
  connus ci-dessus (course du banc, `bulle-sur-telephone`:129, celui-ci joué à part).
- Non joués : `parcours-4` et `parcours-7` (plus de 170 s chacun), le verdict Chromium complet, WebKit (dû au Mac).

## À juger sur Safari et l'iPad (verdict du Mac)

Le tracé des flèches là où il existait déjà ne change pas (garde du correctif, sentinelle). Ce qui peut apparaître :
une flèche courte, en biais, là où une cible à 12-24 px de la bulle n'en avait aucune.
