# Mandat : verdict WebKit de la 1.325.0

Écrit le 2 janv. 2027 (Toronto) par le fil « Assembler la version 1.325 » (Opus). Réunion, release et Vitest faits dans le nuage.

FUSION ET MISE EN LIGNE : approuvées par Grégoire le 2 janv. 2027, 11 h 24, SI SAFARI EST VERT et après la 1.324.0 ; un échec nouveau arrête tout. Elles se font par le fil, pas par la session du Mac. Nouvelles validées par Grégoire le 2 janv. 2027, 10 h 56. Deux lignes venues après (455, 456) : validées à 16 h 21. Sa mise en ligne conditionnelle est antérieure à ces deux demandes ; il les a jointes à 14 h 43.

⚠ NE PAS LANCER avant que Grégoire ait redémarré son Mac. Recalé le 2 janv. 2027, 16 h 30, sur `origin/main` `9b3347a53` (1.324.0 en ligne).

```
Mandat : verdict WebKit de la 1.325.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. La garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

⛔ LE GESTE DE CETTE VERSION DÉTRUIT DES DONNÉES SANS RETOUR. Ne l'essaie JAMAIS dans le Luciole de Grégoire, ni sur une copie de son codex : les bancs seulement, avec leurs données fictives.

Contenu, sur `assemblage/1.325.0-2027-01-02` (sommet : le sha donné au lancement), qui part de la 1.324.0 : « Anonymiser et figer » un trimestre clos (453), les corrections de l'assemblage (voir plus bas), et la pratique de notation ouverte qui reste ouverte d'un onglet à l'autre (`js/pratiques-gestion.js`, signalé par Grégoire le 2 janv.), la pratique préparée sans liste en vue concise (455) et le calendrier sans horaire (456). Ne refais ni la réunion ni la release.

1. Ouverture : comme au point 1 du mandat de la 1.320.0 (`plans de travail/MANDAT-2027-01-01-assemblage-1.320.0.md`), avec les sha de ce lancement, l'arbre `../labo-codex-1.325.0` et un redémarrage du Mac fait depuis le verdict de la 1.324.0. La 1.324.0 doit être dans `origin/main` et le sommet en descendre ; sinon, arrête-toi et dis-le.
   TROUSSEAU : même règle. N'y réponds jamais toi-même.

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait, cette liste COURTE : `anonymiser-et-figer-2027-01-02`, `anonymiser-fusion-et-productions-2027-01-02`, `cloture-trimestre-1293`, `clore-et-alleger-un-trimestre`, `codex-question-avant-de-remplacer-2027-01-02`, `codex-1182-fusion-copie-par-copie`, `trimestre-clos-entete-et-bandeau-2026-12-28`, `pratique-restee-en-denotation-2026-12-04`, `bibliotheques-menu-1147`, `chaines-etapes-1149-lot-3b`, `pratique-sans-liste-2027-01-02`, `calendrier-sans-horaire-2027-01-02`. RIEN D'AUTRE avant le verdict. Un rouge : rejoue-le une fois ; s'il reste rouge, compare l'INSTRUCTION qui échoue contre la 1.324.0 en ligne.

3 bis. BANC ACCORDÉ EN ROUTE : comme au point 3 bis du mandat de la 1.320.0, ajout compris.

4. Verdict complet sous WebKit : même commande et mêmes règles qu'au point 4 du mandat de la 1.320.0. Rouges connus : `scripts/playwright-baseline.json`, et les instructions relevées par le rapport de la 1.324.0 (`plans de travail/RAPPORT-2027-01-02-assemblage-1.324.0.md`) : `je-regarde-recevoir-2026-11-17:106` à 820 × 1180 (#1430, 6 sur 13 en 1.324.0), `parcours-fleches-2026-11-10:315`, `critere-algorithmique-table-de-cas:138`.
   POINTS D'ATTENTION :
   (a) AUCUNE NOTE NE CHANGE, ni avant ni après le geste. Un écart de note est un arrêt.
   (b) UN NOM, UN DA OU UN FICHIER DÉPOSÉ QUI RESTE après le geste, ou qui revient par une fusion, est un arrêt.
   (c) AUCUN TRIMESTRE NE CHANGE à la mise à jour : rien ne s'écrit tant que la personne n'a pas retapé le nom du trimestre.
   (d) UN TRIMESTRE CLOS NON ANONYMISÉ garde « Rouvrir » et « Permission d'écriture ».
   (e) CHANGEMENT VOULU : la pratique de notation ouverte le reste d'un onglet à l'autre ; un banc qui revenait à l'écran pour la refermer passe par « Fermer ».
   (f) CHANGEMENT VOULU : en vue concise, sans groupe, l'écran de la pratique demande le cours (et le trimestre si aucun n'est actif) au lieu de la liste ; un trimestre de 2027 ou d'après sans horaire n'a aucun jour de cours.
   (g) Compare toujours l'INSTRUCTION qui échoue, contre la version EN LIGNE.

5. Rapport `plans de travail/RAPPORT-<date>-assemblage-1.325.0.md`, poussé après le jeton, comme au point 5 du mandat de la 1.320.0.

6. ARRÊT. Ta session ne met rien en ligne et ne fusionne rien. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion.
```

## Corrigé à l'assemblage (le geste laissait ces traces)

Trouvé en relisant les écrivains de `js/`, puis par une vraie fusion ; chaque correctif a son essai.

1. `tableCorrespondance_<trimestre>`, écrite par l'export pour la recherche : elle relie chaque code au DA. Elle restait, et une fusion la ramenait. Elle part, et ne revient plus.
2. `<trimestre>_mapping_anonymisation`, les noms scouts du mode anonymisé : ils sont tirés des initiales du vrai nom, et restaient sous le nouvel identifiant. La table part ; elle se refait sur les surnoms.
3. `etatTirage` (tirage au sort), `presencesSecoursFermeture` et l'ancienne `mapping_anonymisation` : des DA. Ils partent s'ils nomment un·e élève du trimestre. La vraie fusion ramenait le tirage : corrigé.
4. Un appareil qui n'a PAS le trimestre, et qui fusionne un codex où il est anonymisé, le perdait, avec la phrase « Celui d'ici reste tel qu'il est ». Il le reçoit maintenant, figé.

## Éprouvé dans le nuage, données fictives, WebKit de Linux

- Banc neuf `anonymiser-fusion-et-productions-2027-01-02` : deux codex écrits par `Codex.generer` et réunis par le menu, dans les deux sens, puis sur un appareil sans le trimestre ; un PDF déposé et sa vignette ; toutes les bases du navigateur relues après le geste, un rechargement, une fusion et une ouverture annulée.
- Pratiques où recevoir vaut remise : A, C, P et la note identiques, avec le témoin que les dépôts changeaient les indices.
- Les deux bancs du lot : 7 verts. Bancs voisins (clôture, fusion, ouverture d'un codex, archives, anonymisation, fichiers restés) : 100 verts, aucun au second essai.
- Vitest : 18 234 verts sur 18 240 pendant que trois passages WebKit tournaient à côté ; les 6 rouges étaient tous des délais de 5 s dépassés, leurs 5 fichiers rejoués seuls donnent 177 verts.

- Reprise de la 1.324.0 finale (7c1eb1f50, avec la demande 454) : aucun conflit de code ; un essai tient que le niveau choisi à la main survit au geste.

- Demandes 455 et 456 et pratique qui reste ouverte : 270 essais voisins verts (4 sautés), Vitest entier vert.
- Recalage sur la 1.324.0 en ligne : aucun fichier de l'application ne change.

## Pas éprouvé

Safari du Mac, l'iPad, de vraies données, un trimestre de taille réelle. Sous WebKit, le banc range les octets des fichiers par un relais (`harness/fichiers-en-base-webkit.js`).

## Source et stock

Rien ne s'écrit à la mise à jour. Le geste réécrit le stock d'un seul trimestre, à la demande. Restent hors de portée, et dits dans la fenêtre : les codex déjà enregistrés, les archives, les fichiers exportés, le suivi d'un trimestre à l'autre.
