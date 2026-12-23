# Rapport — Clore un trimestre, lots C et D (1.293)

**Date** : 23 décembre 2026 · **Session** : Fable, dans le nuage, données fictives seulement
**Consigne** : `CONSIGNE-2026-12-23-clore-un-trimestre.md`
**Base** : `assemblage/1.287.0-2026-12-23` (31f59b7), sans rien y pousser

> **Validé par Grégoire le 23 déc. 2026, 18 h 06 (Toronto)** : tous les textes et toutes les
> suppositions des deux lots, tels que soumis (« Validés »).

---

## Lot C — le codex data anonymisé

Branche `lot/1.293-c-codex-data-anonymise-2026-12-23`.

### Ce qui est fait

- `js/codex-data-anonyme.js` (neuf) : un moteur pur, sans écran ni stockage.
  `construire(lectures, options)` rend une session ; `appliquerRelecture` y
  porte les choix sur les passages douteux ; `sceller` rend le fichier.
- Le fichier garde la forme d'un codex data (`format`, `version`, `groupes`,
  `bibliotheques`, `integrite`) : le Labo le charge sans rien changer.
- Aucun écran ne l'appelle encore. C'est le lot D qui le branche.
- `docs/architecture/ECOSYSTEME-DONNEES.md` §3 mis à jour.

### Les règles tenues

1. **Liste blanche.** Une clé part seulement si elle est nommée, un champ
   seulement s'il est nommé dans le schéma de sa clé. Le reste est écarté et
   compté dans le rapport de la session, avec son motif.
2. **Identifiant et surnom tirés au hasard** (`crypto.getRandomValues`) : `E-`
   suivi de huit lettres, et un surnom « Animal Qualité ». Ni hachage du DA
   (l'export recherche fait cela : non repris), ni rang dans la liste.
3. **Aucune table de correspondance.** Elle vit le temps de la session, dans
   une propriété non énumérable, et n'est écrite nulle part. Deux fichiers
   tirés du même trimestre ne se relient pas entre eux.
4. **Le DA est remplacé partout** : valeur, clé d'objet, identifiant composé,
   nombre, texte libre. L'ordre des élèves est mélangé.
5. **Textes libres** : noms d'élèves, de l'enseignant·e, des collègues et de
   l'établissement remplacés mot entier, sans égard aux accents ; courriels,
   liens et téléphones masqués. Un passage douteux va à la relecture.
6. **Garde finale** : `sceller` refuse le fichier s'il y reste un DA ou un nom
   que l'enseignant·e n'a pas laissé exprès.

### Ce qui est vérifié, et comment

| Quoi | Résultat |
|---|---|
| Banc unitaire neuf (`tests/unit/codex-data-anonyme.test.js`) | 32 essais verts |
| Suite Vitest complète, rejouée après les corrections | 15 429 verts, aucun rouge |
| Essai navigateur neuf, Chromium | vert |
| Essai navigateur neuf, WebKit Linux | vert |

Les témoins du banc unitaire mutent la source (une règle retirée fait rougir
l'essai qui la garde). Une première passe de la suite complète rendait cinq
rouges, décrits plus bas ; la passe finale est verte.

**Non vérifié** : Safari du Mac, iPad, bancs Playwright existants. Le lot C
n'ajoute qu'un script chargé et ne touche aucun écran : le risque est faible,
mais il n'est pas mesuré.

### Les cinq rouges de la suite complète, et leur sort

- `promesse-anonymisation-2026-11-30` : cette sentinelle interdisait les mots
  « codex data anonymisé » tant que rien ne l'était. **Révisée** : le fichier
  qui anonymise est nommé dans une liste d'exemption, et un essai neuf exige
  qu'il écrive `anonymise: true`, jamais `false`.
- `sentinelle-555-d-seuil-maitrise` : un emploi de `seuilMaitrise` de plus,
  inscrit à la liste des emplois connus (le champ est copié, pas interprété).
- Complexité : `_appliquer` à 35. Découpée, maximum 12 dans le fichier.
- Mot réservé « copie de secours » dans un commentaire : reformulé.

### Décisions prises seul

- Moteur de remplacement propre au module au lieu d'appeler celui du mode
  anonymisé (`modes.js`) : même frontière de mot, mais sans le mapping de
  l'écran, qui garde les initiales.
- `da` porte l'identifiant, `prenom` et `nom` portent le surnom : le Labo
  affiche le fichier sans retouche.
- Un sous-arbre de forme libre (réglages d'une pratique) est nettoyé chaîne
  par chaîne plutôt que champ par champ.
- La planification et les horaires ne partent pas dans cette version.
- Aucune fiche inscrite au BACKLOG : le numéro s'attribue à l'assemblage.
- Les jetons `?v=` ne sont pas refaits (`release.mjs` s'en charge).

### Trouvailles

Aucune hors du lot.

### Suppositions à confirmer

- **SC1** — aucun dossier des services d'aide ne part dans le codex data.
- **SC2** — le programme d'études d'un élève n'y part pas.
- **SC3** (neuve) — les informations confidentielles (`confidentielEtudiants`)
  et la date d'arrivée n'y partent pas non plus.
- **SC4** (neuve) — les dates et heures des évaluations restent celles
  d'origine. La limite est écrite dans le fichier.

### Textes à valider (lot C)

Lecteur : la personne qui ouvre le fichier (chercheur·e, collègue), sauf
mention contraire.

- **C-T1 — masques posés dans les textes** : « [élève] », « [collègue] »,
  « [établissement] », « [courriel retiré] », « [lien retiré] »,
  « [numéro retiré] », « [retiré] ».
- **C-T2 — méthode** (`metadata.anonymisation.methode`) : « Liste blanche de
  champs. Identifiant et surnom de chaque élève tirés au hasard, sans lien
  avec le DA ni le nom ; aucune table de correspondance. Noms connus
  remplacés dans les textes, puis relecture des passages douteux par
  l'enseignant·e avant de sceller. »
- **C-T3 — limites** (`metadata.anonymisation.limites`) :
  - « Les textes libres ont été relus par une personne : un nom que les
    listes ne connaissaient pas peut y rester. »
  - « Dans un petit groupe, une combinaison rare (services adaptés, mesure
    d'aide, absences, statut) peut désigner quelqu'un pour qui connaît le
    groupe. »
  - « Les dates et les heures des évaluations sont celles d'origine. »
- **C-T4 — ce qui ne part pas** (`ne_part_pas`) : « nom, prénom et DA des
  élèves », « programme d'études », « date d'arrivée », « informations
  confidentielles », « copies, fiches des copies et tracé à la main des
  annotations », « résultats ultérieurs », « dossiers des services d'aide »,
  « horaires et locaux », « planification des séances », « nom, courriel et
  établissement de l'enseignant·e ».
- **C-T5 — surnoms** : 70 animaux et 50 qualités épicènes, listés dans
  `js/codex-data-anonyme.js` sous « LES SURNOMS ». Exemples : « Loutre
  Tenace », « Harfang Lucide ». Aucun rapport avec le nom de l'élève, à la
  différence du nom scout de l'écran.

---

## Lot D — le geste de clôture

*À venir sur une branche empilée sur le lot C.*
