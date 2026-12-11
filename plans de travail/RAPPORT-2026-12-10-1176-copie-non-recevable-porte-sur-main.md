# Rapport — #1176 « copie non recevable : le choix », porté sur main (1.271.0)

Branche `nuit/1176-copie-non-recevable-sur-1.270`, partie de 3e79f2d5 puis ramenée sur `main` (21369a0, 1.271.0) le
10 déc. 2026. Source : `origin/lot/copie-non-recevable-choix` (14 commits, partie de la 1.238, rapport du 9 nov. :
`RAPPORT-2026-11-09-copie-non-recevable-choix.md`, repris tel quel avec ses captures). Aucune fusion, aucune version,
rien au changelog. WebKit non joué (le Mac n'est pas sollicité).

## Ce qui est porté

Le diff du lot (158ff5d..891b2e7) appliqué en trois voies : 45 conflits dans 17 fichiers, résolus à la main.

- **Calcul** : la règle de la pratique (« l'écarter » / « lui mettre 0 ») traverse le calcul unique à deux blocs du
  29 nov. et du 4 déc. (`calculerNoteDeuxBlocs`, entrée `regleNonRecevable`) ; la cumulative, la configurable, les
  spécifications, l'hybride (profil et instance) la lisent. « Par standards » (moteur par cibles, 21 nov.) ne lit pas la
  règle : la carte des réglages et l'étape de l'assistant ne s'y montrent pas, comme en dénotation.
- **Assistant** (refait le 4 déc.) : l'étape « Une copie non recevable » est reposée avant « Informations ».
- **Réglages de la pratique**, **formulaire d'évaluation**, **profil**, **PDF** : repris du lot.
- **Glossaire**, terme « Notes finales » : la phrase acceptée le 9 déc. (18 h 06) est posée telle quelle :
  « En standards, une terminale non remise ou écartée compte alors pour zéro. »

## Quatre écarts avec le lot du 9 nov., à trancher par Grégoire

1. **Deux changements de note, décidés le 8 nov. (décision 4), que le banc d'équivalence du 28 nov. interdisait.**
   Le banc (`banc-equivalence-calcul-hybride-2026-11-28`) dit : « si un cas rougit, c'est une note qui change : on ne
   retouche pas la constante, on s'arrête ». 200 signatures sur 1 704 rougissaient. Classées une à une avant toute
   réécriture, elles tiennent toutes à deux faits, et à eux seuls :
   - une terminale non recevable est écartée par la règle par défaut de l'hybride : la note reste provisoire (avant : la
     terminale valait 0). Élève fictif 2000004, 92 cas provisoires ; exemple : 47,8 devient 79,7 provisoire ;
   - une terminale manquante vaut 0 une fois les notes finales cochées (avant : la note restait provisoire). Élèves
     fictifs 2000002 et 2000006, 108 cas finaux ; exemple : 75,2 provisoire devient 45,1 finale.
   Les 200 lignes sont réécrites dans `tests/fixtures/equivalence-calcul-hybride-2026-11-28/constantes.json`, avec une
   note dans le fichier et dans le banc. **Source ou stock** : la source change ; le stock aussi, sans rien écrire : toute
   pratique hybride existante, notes finales cochées, dont un élève n'a pas de terminale, verra sa note baisser à la
   mise en ligne. Le relevé du 9 nov. sur les données de Grégoire disait « 0 note changée » ; il n'a pas été rejoué
   (le Mac n'est pas sollicité) et ne dit rien des testeurs.
2. **Les noms des familles dans les textes validés le 9 nov.** Ces textes disaient « sommative », « standards »,
   « en mode hybride ». Le renommage du 28 nov. (accepté par Grégoire) est appliqué : « cumulative », « hybride »,
   « à deux blocs ». Les autres mots sont ceux du 9 nov. Reste une incohérence : la phrase du glossaire acceptée le
   9 déc. dit « En standards », alors qu'aujourd'hui « Par standards » désigne l'autre famille (par cibles), qui ne lit
   pas la règle ; la même idée, dans les réglages, dit « En hybride, une terminale non remise ou écartée vaut alors 0. »
3. **L'adoption d'un modèle.** Le lot posait la question aussi à qui adopte un modèle. Depuis, le parcours « Évaluer
   une première production » (15 au 18 nov.) et la promesse du 21 nov. (« un modèle saute toujours au récapitulatif »)
   ont été livrés sans elle : la question cassait le parcours (trois essais rouges sous Chromium). Le port ne la pose
   pas à l'adoption : le modèle adopté n'a aucune règle écrite et se lit comme une pratique d'avant le choix (0 en
   cumulative, non satisfaisant en spécifications, écartée en hybride) ; la règle se choisit dans Conception › Pratiques.
4. **« Par standards »** : la règle n'y est pas offerte (son moteur ne la lit pas). Le lot ne pouvait pas le prévoir.

## Défauts de mon port trouvés par les bancs, corrigés

- Rouvrir une pratique par l'assistant puis la réenregistrer sans rien changer écrivait la règle lue (la lecture se
  posait dans un objet écrasé ensuite). Trouvé par `assistant-pratique-2026-12-04.spec.js` ; corrigé.
- `evaluation-sauvegarde.js` comparait la catégorie d'une production à un bloc : passé par le lecteur unique du
  registre (`blocDeLaProduction`).
- `calculerPerformance` de l'hybride passait à 16 de complexité : la recherche de la terminale et le filtre du pool
  sortent en deux méthodes ; le compte figé reste 428.

## Vérifications

- Vitest complet, depuis `tests/` : 1 047 fichiers, 14 114 tests verts.
- Chromium, verts : `copie-non-recevable-choix-1176` (3), `copie-non-recevable-note-28-oct` (3),
  `assistant-pratique-2026-12-04` (9), `audit-parcours-sommatif`, `audit-pratiques-notation-parcours` (5),
  `pratiques-898`, `pratiques-909-903`, `wizard-577`, `wizard-910`, `je-regarde-evaluer` et `modele-par-standards`,
  et huit autres bancs qui pilotent l'assistant (48 essais).
- Valeurs des bancs du lot passées au dixième (#1076) : 67 → 67,4 ; 81 → 81,4 ; 64 → 63,8 ; 87 → 86,7.
- Jetons anti-cache des fichiers touchés : `20261209y` et `20261209z` (jour du build de version.json).

## Non touché, signalé

- Le récit du profil inscrit une terminale manquante aux notes finales comme « comptée » à 0, sans mot neuf (relevé par
  le lot le 9 nov.).
- Un brouillon de terminale, un « travail en cours » ou une copie de portée nulle ne « manquent » pas : la note reste
  provisoire pour eux, même notes finales cochées (question déjà remontée le 9 nov.).

## Décisions de Grégoire, 10 déc. 2026 (fil de la session 1)

- 10 h 33 : « Oui, les deux ». Les deux changements de note de l'écart 1 sont confirmés ; le banc réécrit reste tel quel.
- 10 h 33 : la phrase du glossaire dit « En hybride » : « En hybride, une terminale non remise ou écartée compte alors
  pour zéro. » Les noms des familles de l'écart 2 sont donc ceux du 28 nov. partout.
