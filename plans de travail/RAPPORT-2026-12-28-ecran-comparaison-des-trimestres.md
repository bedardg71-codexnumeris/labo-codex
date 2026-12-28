# Rapport : l'écran « Comparaison », mode « Des trimestres » (premier lot)

28 décembre 2026, session du nuage. Consigne : `CONSIGNE-2026-12-28-ecran-comparaison-des-trimestres.md` (même dossier ;
copie de la consigne de Grégoire, une mention d'un prénom retirée parce que le dépôt est public).

Deux PR en brouillon, sans version, empilées :

- **PR A**, branche `lot/comparaison-des-trimestres` : les colonnes, la fiche des six paramètres, le résumé de la
  cohorte. Base : la branche de la PR 336, avec la PR 331 fusionnée dedans.
- **PR B**, branche `lot/comparaison-des-trimestres-ajouts`, sur la PR A : ce que l'enseignant·e ajoute (échelle
  choisie, seuils posés, notes libres, paires confirmées), gardé hors des trimestres.

Aucune règle de calcul n'est touchée. Aucun trimestre n'est écrit. `js/config.js`, `js/navigation.js` et
`noms_stables.json` ne sont pas modifiés.

## 1. Ce qui est fait, face aux sept points de la consigne

| Point | État |
|---|---|
| 1. Colonnes (D3, D4, D11) | Fait. Une à quatre colonnes ; menu unique des trimestres présents et des fichiers anonymisés chargés ; un groupe ou plusieurs réunis ; réunion refusée avec sa raison. |
| 2. Fiche des six paramètres (D1, D8, D12) | Fait. Remplie depuis la pratique réelle de la colonne ; note libre sur les lignes « Non couvert par l'application » (PR B). |
| 3. Échelle et seuils (D6, D9) | Fait. Menu d'échelle par colonne ; seuils posés par l'enseignant·e sur une échelle qui n'en porte pas (PR B) ; avis d'écart de seuils. |
| 4. Résumé en trois étages (D5) | Fait. Objets suivis, zones des seuils, notes (médiane, étendue), la note non constructible comptée à part. |
| 5. Alignement (D7, D10) | Fait. Objets identiques alignés d'office ; même nom et identifiant différent : proposé, aligné seulement après confirmation (PR B). |
| 6. Ajouts gardés (D13) | Fait (PR B). Clé `comparaisonTrimestresAjouts`, hors des trimestres ; chaque ajout daté et marqué « Ajouté après coup ». |
| 7. Phrase fixe en haut | Fait. |

La clé de D13 : inscrite à `CLES_GLOBALES` (`js/trimestres.js`) et à `docs/DATA-OWNERSHIP.md`. **Sauvegarde du codex** :
elle y entre, parce que la sauvegarde prend toutes les clés (lu au code de `js/codex.js`, pas essayé par un banc).
**Réunion de deux codex** : rien n'a été ajouté à `js/codex.js` ; la clé suit la règle générale des données (présente
d'un seul côté, gardée ; différente des deux côtés, le conflit est montré). Lu au code, pas essayé.

## 2. Ce qui est mesuré

- **Suite unitaire entière** (Vitest, depuis `tests/`), jouée une fois sur la PR B : 16 833 verts sur 16 836. Les deux
  rouges du lot (date écrite hors de `dateEnLettres`, pause fixe dans un banc) sont corrigés et rejoués seuls, verts.
  Reste un rouge attendu : `sentinelle-anticache-fichiers-modifies` (les jetons `?v=` se posent à l'assemblage).
- **Bancs neufs** : `resume-cohorte` (22 essais), `comparaison-ajouts` (17 essais) ; Chromium du nuage :
  `comparaison-des-trimestres` (6 essais) et `comparaison-des-trimestres-ajouts` (5 essais). Tous verts.
- **Bancs voisins** rejoués en Chromium avec la PR A : `comparateur-pratiques-rendu`, `comparateur-par-standards`,
  `comparateur-synthese`, `relecture-cohorte-depuis-codex-data` : verts.
- **Contre-épreuves** (un banc qui ne peut pas rougir ne prouve rien) : neuf jouées puis défaites, chacune fait rougir
  l'essai visé. Leur journal est en fin de fichier dans trois bancs. Le banc de navigateur de la PR A
  (`comparaison-des-trimestres`) n'a pas eu de contre-épreuve.

Les sept critères de réussite de la consigne :

1. Les deux groupes de la démo en colonnes rendent les comptes de l'application (élèves, notes, objets suivis) : vert.
2. Aucun nom, aucun DA de la démo dans le mode : vert.
3. Échelle sans seuils : zones absentes, puis présentes une fois les seuils posés ; revenus après un rechargement de la
   page ; une seule clé de l'appareil a changé, l'échelle du trimestre est restée sans seuils : vert.
4. Deux groupes de pratiques différentes ne se réunissent pas, la raison est dite : vert.
5. Quatre colonnes à 820 px et à 1 000 px : la page ne déborde pas, les libellés restent fixes : vert.
6. Un trimestre comme colonne : aucune clé de l'appareil ne change : vert. **Limite** : éprouvé sur le trimestre de la
   démo, pas sur un trimestre clos fabriqué à part.
7. Le mode « Des pratiques » rend ce qu'il rendait, au caractère près : vert.

## 3. Ce qui n'est PAS mesuré

- Safari du Mac, WebKit, iPad : rien n'y a été joué. Le défilement de côté à quatre colonnes n'est vu que sous Chromium.
- Les données réelles de Grégoire : rien. L'essai se fera sur le Mac, avec son accord, comptes seulement.
- La suite Playwright entière : seuls les bancs nommés plus haut ont été joués.
- La sauvegarde et la réunion de deux codex avec la clé neuve : lues au code, pas essayées.
- La rapidité de la mise en forme anonymisée d'un vrai trimestre (D3) sur iPad.

## 4. Les mots de l'écran, numérotés

**Choix du mode**
- M1. « Comparer » (libellé), « Des pratiques », « Des trimestres », étiquette « en développement ».

**En-tête du mode**
- M2. « Cet écran montre un écart entre des trimestres. Il ne mesure pas un effet sur l'apprentissage : ses données
  viennent de la pratique elle-même, pas d'une mesure extérieure à la note. »
- M3. « En développement » : « La comparaison des trimestres est en construction. Lis ses résultats avec prudence, et
  signale ce qui te paraît faux avec l'icône « Signaler un bug », en haut à droite de l'en-tête. »

**Colonnes**
- M4. « Trimestre », « Choisir un trimestre », « Fichier : (nom du fichier) », « Retirer la colonne », « Ajouter une
  colonne », « Charger un fichier anonymisé ».
- M5. « Groupes », « (code du cours), groupe (numéro) », « Lecture du trimestre… », « Ce trimestre ne se lit pas. »,
  « Aucun groupe avec des élèves. », « Coche au moins un groupe. »
- M6. « Réunion refusée : ces groupes n'ont pas le même cours. » ; « Réunion refusée : ces groupes n'ont pas la même
  pratique. »
- M7. « Pratique », « Pratique sans nom », « Aucune pratique n'est désignée pour ce groupe : rien n'est calculé. »,
  « La pratique de ce groupe est introuvable : rien n'est calculé. », « Ce groupe n'a aucun élève. », « Ce groupe ne
  se relit pas : rien n'est calculé. »

**Échelle et seuils**
- M8. « Échelle qui situe la note », « Choisir une échelle », « Aucune échelle dans ce trimestre. », « Sans repère tant
  qu'aucune échelle n'est choisie. »
- M9. « Seuil minimal de réussite : (niveau) » ; « Seuil de maîtrise : (niveau) » ; « aucun ».
- M10. « Cette échelle ne porte pas de seuils : la note reste sans repère. » ; « Tu peux les poser ici : le trimestre
  n'est pas modifié. » ; « Choisir un niveau ».
- M11. « Seuils posés ici. Ajouté après coup, le (date). Le trimestre n'est pas modifié. » ; « Retirer ces seuils ».
- M12. « Le seuil de maîtrise ne peut pas être plus bas que le seuil minimal de réussite. »
- M13. « Échelle choisie par toi. Ajouté après coup, le (date). »
- M14. « Écart de seuils. Les colonnes ne situent pas leurs notes devant les mêmes seuils : les zones ne se comparent
  pas directement. »

**Fiche**
- M15. « Construction de la note » ; « s.o. » ; sous une ligne « Non couvert par l'application » : « Ta note », puis
  « Ajouté après coup, le (date). »

**Résumé**
- M16. « Résumé de la cohorte », « Cohorte », « (n) élèves ».
- M17. « État des objets suivis » ; « En défi », « En progression », « En force », « Sans repère » ; « Sans
  vis-à-vis » ; « Aucune donnée ».
- M18. « Même nom, identifiant différent : « (nom) », colonnes (a) et (b). » ; « Sa description a changé. » ; « Sa
  pondération a changé. » ; « Confirmer que c'est le même ».
- M19. « Alignement confirmé par toi. Ajouté après coup, le (date). » ; « Défaire ».
- M20. « Zones des seuils » ; « Note du cours devant les deux seuils ».
- M21. « Notes », avec la mention « le moins comparable » ; « Médiane » ; « Étendue », « (bas) à (haut) » ; « Note non
  constructible », « (à part : ce n'est pas un zéro) ».

**Avis**
- M22. « Fichier refusé » : « Ce codex data n'est pas anonymisé : il ne peut pas servir à la comparaison. » ; « Le
  sceau de ce fichier ne se vérifie pas : il a pu être modifié depuis qu'il a été fait. »
- M23. « Fichier chargé » : « Il s'ajoute au menu des trimestres. » ; « Chargement impossible » : « Ce fichier ne se
  lit pas comme un codex data. »
- M24. « Non gardé » : « Cet ajout n'a pas pu être gardé. » ; « La comparaison des trimestres n'est pas disponible. »

## 5. Les suppositions, numérotées

- S1. **Objet suivi et identifiant.** En mode critères, l'application nomme un objet suivi par le NOM du critère, pas
  par son identifiant de grille. L'écran aligne donc d'office deux objets seulement s'ils ont le même nom ET les mêmes
  identifiants de critères dans les évaluations ; sinon il propose la paire, à confirmer.
- S2. **Échelle prise sans choix.** Dans l'ordre : celle que l'enseignant·e a choisie ; celle de la pratique ; la seule
  du fichier ; la seule que les évaluations des groupes cochés emploient. Sinon, sans repère.
- S3. **Fichier.** Un codex data non anonymisé, ou dont le sceau ne se vérifie pas, est refusé. Le mode a son propre
  bouton de chargement ; les fichiers chargés restent le temps de la visite, pas au-delà.
- S4. **Colonnes de départ.** Deux : le trimestre ouvert et une colonne vide ; le premier groupe est coché d'office.
  Les groupes d'un service (orthopédagogie) n'y paraissent pas.
- S5. **Zones.** Comptées sur les notes constructibles seulement. Un élève qui n'a pas un objet suivi y est compté
  « sans repère ».
- S6. **Écart de seuils.** Deux colonnes sont en écart quand le bas de la plage de leurs deux niveaux de seuil diffère.
- S7. **Seuils posés.** Ils se posent seulement sur une échelle qui n'en porte aucun, par trimestre et par échelle
  (ils valent pour tous les groupes de ce trimestre). Un seuil de maîtrise sous le seuil minimal de réussite est
  refusé. Ils situent aussi les objets suivis quand la pratique lit cette échelle.
- S8. **Note libre.** Une ligne de 280 caractères au plus, par trimestre et par paramètre, seulement sur les lignes
  dont la valeur est exactement « Non couvert par l'application ». Vidée, elle est retirée.
- S9. **Échelle gardée.** Le choix est gardé pour l'ensemble exact des groupes cochés ; changer les cases le remet à
  choisir.
- S10. **Paire confirmée.** Gardée entre deux trimestres (ou fichiers), quels que soient les groupes cochés.
- S11. **Fusion de deux codex.** La clé des ajouts n'est pas un réglage de l'appareil : en cas de différence, le
  conflit est montré plutôt que tranché en silence.
- S12. **Démo.** Un ajout fait dans la démo est gardé dans la même clé ; il nomme le trimestre de la démo et reste
  sans effet ailleurs.
- S13. **Moteur.** Deux ajouts hors du module de l'écran : `pratique.construction` (les six paramètres, lus sous la
  source du fichier) dans `relecture-cohorte.js`, et une option de lecture `avecLaDemo` dans `reserve.js` (lecture en
  mémoire, rien n'est versé aux archives).
- S14. **Mode.** Le mode choisi (« Des pratiques » ou « Des trimestres ») tient le temps de la visite ; l'écran s'ouvre
  sur « Des pratiques ».

## 6. Trouvailles, et leur issue

- Les cibles de la démo « Par standards » sortent toutes « sans repère » : son échelle ne porte pas de seuils. C'est
  identique à l'application. **Commenté, rien à corriger** ; c'est le cas que D9 règle (les seuils se posent).
- Le libellé d'un groupe de la démo se lit « 601-101-MQ, groupe demo ». **Inscrire et continuer** : mot de la démo,
  hors du lot.
- Un trimestre supprimé laisse ses ajouts dans la clé (ils nomment un trimestre qui n'existe plus). Sans effet
  observable. **Écrit à l'inventaire**, rien de plus.

## 7. Hors du lot (rappel de la consigne)

La table critères/cibles, la colonne réglée librement, la sortie CSV du nouveau mode, la saisie de notes pour un
trimestre déjà clos.
