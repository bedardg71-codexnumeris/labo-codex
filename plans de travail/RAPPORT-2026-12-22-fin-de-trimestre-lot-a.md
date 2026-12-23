# Rapport : la fin d'un trimestre, lot A (1.286)

Session Fable dans le nuage, 22 et 23 déc. 2026. Consigne : `CONSIGNE-2026-12-22-fin-de-trimestre.md` (lot A).
Branche `lot/1.286-a-fin-de-trimestre-2026-12-22`, partie de `assemblage/1.285.0-2026-12-22` (31d5bd904).
PR en brouillon. Ni fusion, ni release, ni ligne dans `js/changelog-data.js`, ni case cochée au BACKLOG.

## 1. Ce qui est fait

| Fiche | Ce qui change | Où |
|---|---|---|
| #1077, #1019 (A1) | Supprimer un trimestre retire aussi les fichiers de ses productions et leurs vignettes. Les ids sont relevés AVANT le retrait des clés, tout fichier qu'un autre trimestre ou la démo désigne encore est gardé, les clés partent d'abord, les fichiers ensuite. Un fichier qui résiste ne fait pas échouer la suppression : le message final le dit. | `js/trimestres.js` (`supprimerTrimestre`), `js/fichiers-restes.js`, `js/trimestre-v2-liste.js` |
| #1077 (A2, le stock) | Réglages › Données › Maintenance, bloc « Fichiers restés d'un trimestre supprimé » : « Chercher ces fichiers » ne modifie rien ; « Retirer ces fichiers… » est un second geste, qui propose d'abord le codex puis demande une confirmation de danger. | `js/fichiers-restes.js` (neuf), `index.html`, `js/codex.js` |
| #1341 (A3) | La fenêtre « Archiver le trimestre » ajoute une phrase sur les dossiers de service, seulement si au moins un dossier existe. Aucune donnée de plus dans l'archive. | `js/reserve-trimestre.js` |
| #1020 (A4) | Le codex à part porte dans son manifeste le nom habituel du codex (`nomHabituel`). Rouvert, l'application reprend ce nom, dit un avis, et ne tient pas le fichier mis à part : la mise à jour suivante demande où écrire. Un codex à part écrit avant la 1.286 : le suffixe exact « avant-suppression » est retiré du nom. La fenêtre d'avant la suppression (mots du 15 oct.) n'est pas touchée. | `js/codex.js` |
| #1074 (A5) | L'export de recherche passe au format 1.7 : `observations.evaluations[].diagnostique` vaut `true`, `false`, ou `null` si la production n'existe plus. Règle lue par `ProductionDiagnostique.estDiagnostique`. | `js/trimestres.js` |
| #1257 | La phrase qui nommait Chrome et Edge est remplacée par la phrase tranchée le 22 déc. | `index.html` |
| #1258 | Échap ferme la fenêtre du dessus seulement : l'aide ouverte par-dessus l'aperçu du codex se ferme seule, l'aperçu reste. | `js/accompagnement.js`, `js/securite-export-preview.js` |

La règle « quels fichiers une liste désigne » n'est pas recopiée : `_idsReferencesParLesListes` est extraite de `_planifierPurgeEspace` (js/codex.js) et les deux gestes la lisent, avec `LISTES_DE_FICHIERS`.

**Source et stock** (« tarir n'est pas réparer ») : A1 tarit la source ; A2 propose le retrait du stock, sans rien faire d'office. A4 : les codex à part déjà écrits sont couverts par le retrait du suffixe.

## 2. Suppositions

**Les dix sont GARDÉES telles quelles par Grégoire (23 déc. 2026, 7 h 16).** Le lot A n'attend plus rien de lui avant l'assemblage.

1. **Fichier sans date de rangement** (`dateStored` absent) : compté comme resté. Une date illisible ou dans le futur : épargné. Motif : les fichiers anciens n'ont pas tous la date, et la garde d'une heure vise un import en cours.
2. **A2 ne cherche que dans la base du navigateur** (IndexedDB). Un dossier de travaux choisi sur le disque (Chrome) n'est pas balayé. A1, lui, passe par `travauxStockage.supprimerBlob` et couvre les deux.
3. **A2 refuse de chercher** si la démo est ouverte, si la base n'est pas prête, ou si une lecture échoue (y compris une liste de clés vide) : l'écran le dit, rien n'est proposé.
4. **Au retrait**, la liste est recalculée : ne part que ce qui a été montré ET qui est encore resté.
5. **A3, archive d'un groupe** (`js/reserve.js`) : elle n'a aucune fenêtre de confirmation. Aucune n'a été créée, comme le dit la consigne.
6. **A4, le fichier mis à part n'est pas tenu** après sa réouverture (sinon « Mettre à jour le codex » l'aurait réécrit, lui qui doit rester intact). Constat : la poignée est de toute façon perdue au rechargement de la page ; la garde ne joue que si l'on répond « Annuler » au rechargement.
7. **A4, la notification** « Codex ouvert : … » dit le nom habituel, pas « … avant-suppression ».
8. **A5** : `diagnostique` est lu sur la production telle qu'elle est au moment de l'export.
9. **#1258** : depuis le 2 déc., l'aperçu du codex n'a plus de « i » à lui (une infobulle le remplace). Le défaut reste possible dès qu'une aide s'ouvre par-dessus ; le banc ouvre l'aide par `afficherAideContextuelle`.
10. **L'aide** (« Avant une suppression », dans l'entrée Codex) est un texte validé mot pour mot, gardé par une sentinelle : retouchée seulement après l'accord de Grégoire (23 déc., texte 9).

## 3. Textes à valider

Les textes 1 à 4 et 7 viennent de la consigne, tels quels. Les autres sont des propositions de cette session.

**Textes 1, 2 et 3 : VALIDÉS tels quels par Grégoire le 23 déc. 2026, 7 h 13.**

1. Bloc de Maintenance, titre : « Fichiers restés d'un trimestre supprimé ». Texte : « Avant la version 1.286, supprimer un trimestre laissait les fichiers de ses productions dans ce navigateur. Cette vérification les cherche. Elle ne retire rien. » Boutons : « Chercher ces fichiers », « Retirer ces fichiers… ».
2. Résultat : « N fichiers, environ X Mo, ne sont plus rattachés à aucun trimestre. » ou « Aucun fichier resté. »
3. Confirmation de danger : « Retirer ces N fichiers ? » « Ils ne sont dans aucun trimestre, et ton codex ne les contient pas : les retirer est définitif. »
4. Fenêtre d'archivage : **VALIDÉ par Grégoire le 23 déc. 2026, 7 h 12** : « Les dossiers de tes services d'aide ne sont pas dans l'archive : ils restent dans Luciole et partent avec ton codex. » (La phrase de la consigne disait « d'orthopédagogie » ; les dossiers peuvent aussi être ceux d'un centre d'aide.)
5. Fenêtre du codex proposé avant le retrait (neuf), **VALIDÉ par Grégoire le 23 déc. 2026, 7 h 14** : « Retirer ces fichiers les efface pour de bon. Ton codex ne les contient pas, même à jour : le mettre à jour protège le reste de tes données, pas ces fichiers. »
6. Après une suppression de trimestre, si la vérification des fichiers n'a pas pu se faire (neuf), **VALIDÉ par Grégoire le 23 déc. 2026, 7 h 15** : « Les fichiers de ses productions n'ont pas pu être vérifiés : ils sont restés dans ce navigateur. Réglages › Données › Maintenance › « Fichiers restés d'un trimestre supprimé » les retrouve. » Et si des fichiers ont résisté, une phrase qui en dit le nombre (`FichiersRestes.direLesEchecs`).
7. Codex à part rouvert, **VALIDÉ par Grégoire le 23 déc. 2026, 7 h 14** : « Ton espace est revenu à son état du {date}. Tes prochaines mises à jour s'écriront dans « {nom habituel} » ; le fichier mis à part reste intact. » Sans date lisible : « … à son état d'avant la suppression. »
8. Refus de chercher (neuf), **VALIDÉ par Grégoire le 23 déc. 2026, 7 h 15, avec une retouche** (la virgule devant « et » retirée de la troisième phrase) : démo ouverte, « La démonstration est ouverte : la recherche ne se fait pas ici. Quitte la démonstration, puis reviens. » ; base pas prête, « Le stockage de ce navigateur n'est pas prêt : aucune recherche n'a été faite. Recharge la page, puis réessaie. » ; lecture en échec, « Une partie des données n'a pas pu être lue : aucune recherche n'a été faite et rien n'a été retiré. » Fichiers qui ont résisté : « N fichiers n'ont pas pu être retirés : Réglages › Données › Maintenance › « Fichiers restés d'un trimestre supprimé » les retrouve. »
9. Aide, entrée Codex, paragraphe « Avant une suppression », **deux ajouts APPROUVÉS par Grégoire le 23 déc. 2026, 7 h 15, et codés** : après « … que tes prochaines mises à jour ne touchent pas. », « Si tu le rouvres un jour, tes mises à jour suivantes reprennent le nom habituel de ton codex. » ; et la phrase du trimestre finit par « ; les fichiers de ses productions partent avec lui. » Le fichier TEXTES du 28 oct. reste intact ; la sentinelle `sentinelle-aide-2026-10-28-lot-4` porte les deux retouches.

**Tous les textes du lot A sont validés (23 déc.).** Restent les suppositions de la section 2.

## 4. Ce qui a été vérifié

- **Vitest complet** : 1 119 fichiers, 15 250 essais verts (23 déc.).
- **Aucune note ne change** : `calculerDetailsNoteFinale` des 24 élèves fictifs de la démo, lu sur la base puis sur la branche (Chromium), sorties identiques à l'octet (63 165 octets).
- **Bancs neufs**, chacun éprouvé par un essai de casse (le code abîmé, le banc rougit, le code remis) :
  - `fichiers-restes-1077.spec.js` (9 essais) et `fichiers-restes-1077.test.js` (19) ;
  - `echap-fenetre-du-dessus-1258.spec.js` (4) ;
  - `codex-a-part-rouvert-1020.spec.js` (3) et `codex-a-part-rouvert-1020.test.js` (10) ;
  - #1341 et #1074 : essais ajoutés aux sentinelles existantes (`sentinelle-e1-archiver-trimestre`, `sentinelle-export-recherche-format-1-4`).
- **Bancs touchés, 18 fichiers, Chromium** : 64 verts, 4 rouges. Les 4 rouges sont identiques sur la base sans le lot (tailles « 193,0 Ko » dites « 188,5 Ko » par Chromium dans e1 et e3 ; deux essais de codex-1012) : aucun ne vient du lot.
- **Bancs touchés, WebKit Linux** : voir la section 6.
- Sentinelles ajustées parce que le code a changé de forme, pas de sens : #1007 (une porte de plus au registre), #614 (la règle extraite), fermer l'onglet sur iPad (un argument de plus), format de l'export (1.6 devient 1.7 dans cinq fichiers).

## 5. Ce qui n'a PAS été vérifié

- **Safari du Mac et l'iPad** : rien. Tout a tourné sous Linux. Le verdict WebKit du Mac reste à faire à l'assemblage.
- **Une vraie poignée de Chrome** (permission d'écrire) : imitée dans le banc de #1020.
- **Le stock réel** : A2 n'a jamais tourné sur un vrai espace. Sur ton navigateur, « Chercher ces fichiers » dira ce qui est resté ; rien ne part sans ton geste.
- **Un dossier de travaux sur le disque** (Chrome) : A2 ne le balaie pas (supposition 2).
- **Jetons de cache** (`?v=`) des scripts modifiés dans `index.html` : non changés, `scripts/release.mjs` les refait à la release.

## 6. WebKit Linux

Passage du 23 déc., WebKit de Playwright sous Linux (pas Safari), les 18 fichiers touchés.

- **Bancs neufs** : 16 essais verts (fichiers restés 9, Échap 4, codex à part rouvert 3).
- **Bancs existants** : verts, sauf 5 essais dans trois fichiers : `1007-codex-a-part-avant-suppression` (X1, la fenêtre de choix de Chrome), `1007-propose-codex-avant-suppression` (trois essais), `codex-1012-fichier-d-origine` (essai 1, `StorageManager` introuvable). Rejoués sur la base sans le lot, dans le même navigateur : les 5 y rougissent aussi. Aucun ne vient du lot. Je n'ai pas vérifié s'ils sont à la liste des rouges connus du Mac.
- Le premier passage, lancé en même temps que Chromium, a été coupé à 25 minutes : les fichiers qu'il n'avait pas joués ont été rejoués seuls.
- **Le banc des fichiers restés sous WebKit** : le contexte éphémère de WebKit refuse un Blob dans IndexedDB. Le banc sonde le vrai magasin, et s'il refuse, un magasin en mémoire tient sa place (même parade que `codex-1012-fichier-d-origine`). Sous Chromium, c'est le vrai magasin `fichiers` qui est éprouvé ; sous WebKit, seulement la règle, les clés, les vignettes et les fenêtres.

## 7. Trouvailles, et leur issue

- La phrase de #1341 disait « orthopédagogie » pour des dossiers qui peuvent être ceux d'un centre d'aide : **remontée à Grégoire, tranchée le 23 déc.** (texte 4).
- L'archive d'un groupe n'a pas de confirmation : **rien à faire** (consigne).
- Quatre bancs rouges sous Chromium sur la base : **commenté ici et oublié** (Chromium n'est pas la cible ; WebKit fait foi).
