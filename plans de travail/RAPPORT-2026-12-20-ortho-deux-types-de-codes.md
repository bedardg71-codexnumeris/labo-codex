# Rapport : deux types de codes en orthopédagogie (20 déc. 2026)

Branche `lot/ortho-deux-types-de-codes-2026-12-20`, partie de `main` a5f8f8c (1.280.1). Demande de fusion en brouillon,
ni fusion ni mise en ligne ; aucune version inscrite (l'assemblage décide).

## Décision appliquée (Grégoire, 20 déc. 2026)

L'orthopédagogue pose deux sortes de codes : des **erreurs de langue**, qui entrent dans le rapport erreurs-mots, et des
**processus observés**, comptés à part. Le type d'un code se lit dans la grille du moment, il n'est pas figé dans chaque
copie (confirmé : « c'est bon », 9 h 45). Les codes existants sont des erreurs par défaut. Aucun relevé n'est réécrit.

## Ce qui est fait

1. **Grille (« Codes »)** : un menu « Type » par ligne (« Erreur de langue » d'office, « Processus observé »). Le champ
   `type` n'est écrit QUE pour un processus : une erreur garde la forme d'avant, une grille d'avant réenregistrée sans
   changement se range à l'identique. Refus d'un type inconnu.
2. **Diagnostic** : `diagnostic(releve, seuil, codes)` lit le type dans la grille, par `codeId`. `erreurs`,
   `motsParErreur`, `parCode`, `parFamille` : erreurs seulement. `processus` : les processus, comptés, sans rapport.
3. **« Copies relevées »** : sous le tableau, « Processus observés », chaque code et son nombre, sans rapport aux mots.
   Rien ne paraît si la grille n'a aucun processus. « 450 mots, 12 erreurs » ne compte que les erreurs.
4. **« Relever une copie »** : deux groupes titrés si la grille porte les deux types ; sinon l'écran d'avant.
5. **Mots** : `TEXTES-2026-12-20-ortho-deux-types-de-codes.md` (T250 à T254, T215 et T205 retouchés, Nouvelles 1.272).

## Source ou stock

Source seulement. Le stock `dossiersService` reste en version 2 ; aucune lecture n'écrit ; aucun relevé, aucune grille
n'est touché tant que l'intervenant·e n'enregistre pas sa grille, et même alors une grille sans processus se range
comme avant. Une version antérieure de l'app qui relit un stock portant `type` le garde tel quel (elle réécrit le
service entier sans trier ses champs, banc C7 du lot 4) mais compte tout comme des erreurs.

## Suppositions

**Toutes confirmées par Grégoire le 20 déc. 2026 (10 h 25 à 10 h 28, heure de Toronto).** S2, S3, S5 et S6 telles
quelles. S4 : « On laisse ainsi pour l'instant. L'usage de l'ortho confirmera les besoins. » Les textes T250 à T254,
T215 et T205 sont validés aussi, de même que la ligne des Nouvelles (10 h 29). Le lot entre dans la 1.281 (Grégoire,
10 h 29) ; l'assemblage écrira la ligne.

- **S1 (confirmée)** : type lu en direct dans la grille.
- **S2** : le seuil reste en mots par erreur et ne s'applique qu'aux erreurs.
- **S3** : un code déjà compté peut changer de type, pas de lettres. T205 retouché en conséquence (« son nom, son type
  ou sa famille »).
- **S4 (neuve)** : un processus garde le champ « Famille » dans la grille, mais sa famille n'entre pas dans « Par
  famille » (qui porte un rapport aux mots). Elle ne s'affiche donc nulle part pour un processus.
- **S5 (neuve)** : un processus compté 0 fois paraît quand même sous « Processus observés » (« aucune »), comme un code
  d'erreur à 0 paraît dans « Par code ».
- **S6 (neuve)** : de 641 à 1000 px de large, la ligne d'un code passe sur deux rangées (type et famille dessous), pour
  que le menu dise « Processus observé » en entier.

## Questions ouvertes (ne bloquent pas)

- **Q1** (pour l'orthopédagogue) : un code de processus doit-il se rattacher à un des processus suivis du service ?
- **Q2** (pour Grégoire) : faut-il un ou deux codes de processus fictifs dans la démo ? Rien n'y a été changé.

## Trouvailles

- **Corrigée (sur l'écran du lot)** : à 390 px, « 4 fois » se coupait « foi / s » dans le tableau d'une copie relevée
  (défaut du lot 4, jamais vu à cette largeur). La cellule ne se coupe plus.
- **Hors du lot, non touché** : le côté enseignement (« codes d'erreurs » de la grille algorithmique) ; l'exemple de
  besoin du parcours ortho.

## Bancs

- Vitest : `tests/unit/ortho-deux-types-de-codes-2026-12-20.test.js` (12 essais, D1 à D5) ; le banc du lot 4 ajusté
  (une ligne : la liste des champs du diagnostic).
- Chromium : `tests/integration/ortho-deux-types-de-codes.spec.js` à 1180, 820 et 390 px ; le banc du lot 4 rejoué.
- Vitest complet : 1 100 fichiers, 14 785 essais verts (20 déc.).
- Les 14 bancs Chromium d'ortho rejoués : 26 verts, 4 rouges (`ortho-lot-3-navigation-et-menu`, `ortho-menu-vue-orthopedagogie`,
  à 1180 et 820 px). Les 4 sont rouges à l'identique sur `main` sans le lot (« Failed to load resource: net::ERR_FAILED »,
  une ressource que le conteneur du nuage ne joint pas) : ils ne viennent pas de ce lot.
- **Non vu : WebKit, Safari, iPad, Edge.**

### Break-test

Trois mutations posées ensemble dans `dossiers-service.js`, puis retirées : `estProcessus` toujours faux ; le refus du
type inconnu retiré ; `type` écrit pour toute ligne. Résultat : 7 essais rouges sur 12 (D1 × 2, D3 × 2, D4 × 2, D5 × 1).
Les 5 restés verts ne dépendent pas de ces trois lignes (grille d'avant, stock sans type, menu, écran sans processus,
groupes du formulaire).
