# Rapport — Suivi longitudinal borné, lot C (26 déc. 2026)

Reformulation approuvée par Grégoire le 26 déc. 2026, 9 h 14 (« Oui »). Base : la branche du lot B (PR 304). Données fictives.

## Ce que le lot fait

1. **Réunion de deux codex.** `registreLongitudinal` ne vient plus d'un bloc (« ici » ou « l'autre »). L'écrivain de la clé
   (`registreLongitudinal.fusionner`, fonction pure) réunit : les suivis élève par élève (dossiers par trimestre-cours, la
   copie la plus récente ; résultats ultérieurs sans doublon ; modèles du dossier venu), les règles par cours d'origine, la
   trace des fermetures. `codex.js` l'appelle à l'analyse puis à l'écriture, sur la valeur LUE (comme les dossiers d'aide).
2. **Un suivi fermé reste fermé.** Le registre ne retient pas qui a été fermé (point 24 du lot B). Un·e élève que seul
   l'autre codex porte, inscrit·e au plus tard le jour de la dernière fermeture d'ici, devient donc une RANGÉE de la fenêtre
   de fusion : rien n'est choisi d'office, on dit « Ne pas le reprendre » ou « Le reprendre de l'autre codex ».
3. **Rappel à l'accueil.** Tant qu'un suivi est « à fermer », une ligne le dit en tête de l'accueil (un nombre, aucun nom),
   avec un bouton vers Labo › Suivi longitudinal. Luciole ne ferme rien seule.
4. **Aide** : la ligne « Suivi longitudinal » décrit la borne et la fermeture.

HORS DE CETTE PR, parce que le code vit dans la pile de la 1.303 : le rappel dans « Clore définitivement » et le
paragraphe « À venir » de l'Aide de la clôture. Ils font l'objet d'une PR à part, empilée sur la PR 297.

## Décisions techniques prises seul (dites ici)

- Même élève des deux côtés : la règle propre d'ici tient ; la date d'inscription la plus ancienne est gardée.
- Même règle de cours des deux côtés, différente : celle d'ici tient, et la fenêtre le dit (pas de question).
- « Peut-être fermé » se décide par les dates : inscription au plus tard le jour de la dernière fermeture d'ici. Le jour
  même compte. Un·e élève inscrit·e après vient sans question.
- L'inverse ne retire rien : un suivi d'ici que l'autre codex a peut-être fermé RESTE, et la fenêtre le dit.
- Un registre illisible ou d'une version plus récente retombe sur la règle générale de la fusion (le bloc).
- Le rappel de l'accueil ne paraît pas sur l'écran de premier lancement (aucun trimestre) : il n'y a alors aucun suivi.

## Mots à valider par Grégoire

| N° | Où | Texte |
|---|---|---|
| R1 | Fusion, « Viendront de l'autre codex, sans question : … » | 1 suivi longitudinal / 2 suivis longitudinaux ; 1 dossier de suivi / 2 dossiers de suivi ; 1 résultat ultérieur / 2 résultats ultérieurs ; 1 règle de suivi / 2 règles de suivi |
| R2 | Fusion, bas de la fenêtre | 1 règle de suivi diffère dans l'autre codex : celle d'ici est gardée. (2 règles de suivi diffèrent dans l'autre codex : celles d'ici sont gardées.) |
| R3 | Fusion, bas de la fenêtre | 1 suivi d'ici a peut-être été fermé dans l'autre codex : il reste ici. Ferme-le si c'est le cas. (2 suivis d'ici ont peut-être été fermés dans l'autre codex : ils restent ici. Ferme-les si c'est le cas.) |
| R4 | Rangée, titre | Suivi longitudinal (suivi du prénom et du nom) |
| R5 | Rangée, côté « ici » | Ne pas le reprendre |
| R6 | Rangée, côté « ici », détail | Tu as fermé des suivis le 2026-06-20 : celui-ci en faisait peut-être partie. |
| R7 | Rangée, côté « l'autre » | Le reprendre de l'autre codex |
| R8 | Rangée, côté « l'autre », détail | Inscrit·e le 2026-02-01, sous son nom. |
| R9 | Fusion, « Versions de l'autre codex retenues : … » | 1 suivi longitudinal |
| R10 | Accueil | 1 suivi est à fermer : son dossier est encore gardé sous son nom. (2 suivis sont à fermer : leurs dossiers sont encore gardés sous leur nom.) |
| R11 | Accueil, bouton | Voir les suivis à fermer |
| R12 | Aide, « Suivi longitudinal » (ajout) | Un suivi a une fin : pour chaque cours d'origine, tu dis dans quels cours tu attends une note et combien de trimestres tu attends. Quand les notes sont là, ou que le délai est passé, Luciole te propose de fermer le suivi : tu peux en garder un fichier anonymisé, puis le dossier gardé sous le nom de l'étudiant·e est effacé. |

### Seconde moitié, PR 310 (pile de la 1.303) : « Clore définitivement »

| N° | Où | Texte |
|---|---|---|
| D1 | Fenêtre, pluriel | 2 élèves de ce trimestre sont inscrits au suivi d'un trimestre à l'autre : (noms). La copie de leur dossier reste dans Luciole, sous leur nom, jusqu'à la fermeture de leur suivi. |
| D2 | Fenêtre, singulier | 1 élève de ce trimestre est inscrit au suivi d'un trimestre à l'autre : (nom). La copie de son dossier reste dans Luciole, sous son nom, jusqu'à la fermeture de son suivi. |
| D3 | Mot de la fin | Trimestre « (nom) » clos définitivement. Il reste dans Luciole, sous son nom, la copie du dossier de 1 élève inscrit au suivi d'un trimestre à l'autre. (Pluriel : sous leur nom, de 2 élèves inscrits.) |
| D4 | Aide de la clôture, à la place du « À venir » | Ce suivi a une fin : quand les notes attendues sont là, ou que le délai que tu as fixé est passé, Luciole te propose de le fermer. Tu peux alors en garder un fichier anonymisé, puis le dossier gardé sous son nom est effacé. La fenêtre « Clore définitivement » nomme les élèves du trimestre qui sont suivis. |

Trouvaille corrigée dans la PR 310 (elle casse la vérité du parcours livré) : le mot de la fin validé le 24 déc. disait
« Il ne reste aucun nom de ce trimestre dans Luciole », ce qui est faux quand un élève du trimestre est suivi.

## Suppositions à valider par Grégoire

| N° | Supposition |
|---|---|
| S1 | Un suivi peut-être fermé ici est une QUESTION à la fusion, jamais repris ni écarté d'office. |
| S2 | Un suivi d'ici que l'autre codex a peut-être fermé RESTE ici : la fusion ne ferme rien, elle le signale. |
| S3 | Quand la même règle de cours diffère, celle de l'appareil où se fait la fusion tient, sans question. |
| S4 | Le rappel de l'accueil ne nomme personne : il donne un nombre. |

## Vérifié

- Vitest complet : 1 157 fichiers, 15 959 essais verts (26 déc.).
- Banc neuf `tests/unit/suivi-longitudinal-borne-lot-c-2026-12-26.test.js` : 14 essais, dont un témoin (sans l'écrivain de
  la clé, la fusion retombe sur le bloc).
- Chromium : `tests/integration/suivi-longitudinal-lot-c-rappel-2026-12-26.spec.js`, vert ; le bouton, par un vrai toucher,
  mène au geste. Capture : `/mnt/project-files/loi-25/captures/suivi-borne-lot-c-rappel-accueil.png`.
- NON VU : la fenêtre de fusion avec la rangée d'un suivi (aucun navigateur) ; Safari, WebKit, iPad ; mode sombre.

## Source ou stock

Source seulement. Rien n'est écrit dans un registre existant hors d'une fusion demandée. Un codex fusionné AVANT ce lot a
pu perdre les suivis d'un des deux côtés (le bloc) : ce lot ne les retrouve pas.

## Validation

Grégoire, 26 déc. 2026, 9 h 29 : « Validé » = les 20 points (R1 à R12, D1 à D4, S1 à S4). Les dates des points R6 et R8 restent sous la forme AAAA-MM-JJ (question posée, non relevée).
