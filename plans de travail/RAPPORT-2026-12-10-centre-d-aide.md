# Rapport : le centre d'aide, lots A, C et D

**10 décembre 2026.** Branche `lot/centre-d-aide-2026-12-10`, partie de `main` 4ef52e3 (1.271.1). Demande de fusion en
brouillon, **non fusionnée**, pour la 1.272. Plan : `PLAN-2026-12-10-centre-d-aide.md`. Textes proposés :
`TEXTES-2026-12-10-centre-d-aide.md`. Schéma : `docs/orthopedagogie/SCHEMA-dossiers-service.md` § 8.

## 1. Ce qui est fait

**Lot A, le type de service.** Un service peut être un « Centre d'aide ». Le type vit sur la fiche du cours
(`typeService: 'centre-aide'`) ; absent, c'est l'orthopédagogie, comme avant. On le choisit à deux endroits : le menu
« Nature » de la fiche (Cadre › Trimestre), qui gagne un troisième choix, et les trois questions (Suivi ›
Orthopédagogie), qui gagnent « Type de service ». Les mots suivent le type par le point unique (`js/mots-nature.js`) :
accompagnateur·rice, « Vue du centre d'aide ».

**Lot C, l'épisode calé sur le trimestre, et le cours de l'élève.** Au centre d'aide, le dossier suit l'élève d'un
trimestre à l'autre et chaque trimestre a son épisode, ouvert et fermé sans geste. Le dossier dit « Ce trimestre » et
« Trimestres précédents » ; les boutons d'épisode n'y paraissent pas. Réglages du service gagne un écran « Cours » (la
courte liste des cours des élèves) ; dans le dossier, un menu pose le cours de l'élève ce trimestre.

**Lot D, les besoins.** Au centre d'aide, les processus s'appellent « besoins ». Une intervention se rattache à un ou
plusieurs besoins par des cases à cocher ; le texte reste, facultatif dès qu'une case est cochée. **Vaut pour les deux
types** (décision du 10 déc.) : en orthopédagogie, les cases s'appellent « Processus auxquels elle répond (facultatif) ».

## 2. Source, stock, ou les deux ?

**Source seulement.** Aucun stock existant n'est réécrit : la version de `dossiersService` reste 2, les quatre champs
neufs sont facultatifs, et un service sans `typeService` reste un service d'orthopédagogie. Un service d'orthopédagogie
déjà créé ne voit qu'un changement : les cases « Processus auxquels elle répond » dans le formulaire d'intervention.

## 3. Ce que j'ai supposé (à corriger au besoin)

1. Le type se choisit dans le menu « Nature », en troisième choix, plutôt que dans un second menu.
2. Un épisode ouvert **sans trimestre** (un service d'orthopédagogie qu'on ferait passer au centre d'aide) prend le
   trimestre de la première écriture, sans se fermer.
3. L'épisode d'un trimestre quitté ne se ferme en base **qu'à la première écriture** du trimestre suivant (lire n'écrit
   rien). D'ici là, il s'affiche déjà sous « Trimestres précédents », sans date de fin (« Depuis le… »).
4. Sa date de fin : la fin du trimestre quitté si le calendrier la connaît et qu'elle est passée, sinon le jour de
   l'écriture ; jamais avant sa dernière séance.
5. Revenir à un trimestre déjà visité **rouvre** son épisode au lieu d'en créer un second.
6. La liste des cours : on ajoute et on renomme, on ne retire pas (comme le reste du magasin).
7. Au centre d'aide, le texte du besoin devient « Précision (facultative) ».

## 4. Ce qui n'est pas fait, et pourquoi

| Quoi | Issue |
|---|---|
| Renommer « Orthopédagogie » en « Services adaptés », avec l'orthopédagogie comme spécialité | **Inscrire.** Touche `js/config.js` (zone protégée) et des textes déjà validés : demande l'autorisation de Grégoire. |
| Les portes d'entrée restent en mots d'orthopédagogie : la carte « Tu es orthopédagogue ? » de l'accueil, le sous-onglet Suivi › « Orthopédagogie », la ligne du menu avant qu'un centre d'aide soit actif, le parcours assisté | **Inscrire.** Proposition : une porte « Accompagnement ». Même raison. Aujourd'hui, une accompagnatrice entre donc par une porte qui dit « orthopédagogue ». |
| Lot B (masquer au centre d'aide les outils de codes du lot 4) | **Inscrire.** Dépend de la PR n° 103, pas encore sur `main`. ⚠ Si les deux entrent dans la 1.272, l'onglet « Codes » paraîtra au centre d'aide tant que le lot B n'est pas fait. |
| Rattacher des besoins à une intervention **déjà créée** | **Inscrire.** Les cases n'existent qu'à l'ajout. |
| Lots E (échelle commune), F (bilan individuel), G (bilan collectif), H (aide, démo) | Prévus pour la 1.273. La forme du bilan collectif reste à trancher. |
| Deux étiquettes fixes de la fiche du cours et du groupe-cours disent encore « service » sans dire « centre d'aide » | **Commenter et oublier** : elles lisent `objet`, le même mot pour les deux types. |

**Conflit prévisible** avec la PR n° 103 dans `js/orthopedagogie/vue-orthopedagogie.js` : ce lot y remplace `MOTS.x` par
`M().x` partout (161 endroits), pour que les mots suivent le type. À l'assemblage, les lignes neuves du lot 4 devront
faire de même.

## 5. Vérifications

- **Vitest**, banc neuf `tests/unit/centre-d-aide-lots-a-c-d-2026-12-10.test.js` : 30 tests verts.
- **Break-test** : 16 mutations du code, une à la fois, toutes détectées par le banc (voir § 6).
- **Vitest, suite complète** (depuis `tests/`) : 14 083 tests, 3 rouges au premier passage, tous dus à ce lot et corrigés :
  deux à la sentinelle de complexité (`construireHTML` passait de 14 à 17, `creerMonService` de 38 à 39 : le corps de
  l'écran et le type sortent en fonctions, les deux reviennent à 14 et 38), un à la sentinelle de l'Aide (l'entrée
  « Cours » doit nommer chaque choix du menu « Nature » : texte C18). Après correction, les bancs touchés (13 fichiers,
  217 tests), puis la suite entière sur le commit poussé (6e2973a) : **1 046 fichiers, 14 083 tests, tous verts**.
- **Chromium** (indice, pas un verdict) : les 20 essais des six bancs d'orthopédagogie existants, verts ; un banc neuf,
  `tests/integration/centre-d-aide-lots-a-c-d.spec.js`, joue le chemin entier à 1180 et à 820 px : vert, aucune erreur en
  console, aucun débordement, boutons d'au moins 44 px.
- **Non vu** : WebKit, l'iPad, Edge. Le verdict se fait sur le Mac.

Deux bancs existants retouchés, et pourquoi : `ortho-lot-1-dossiers-service-2026-12-02.test.js` (le bouchon de l'hôte
reçoit `nature` et `nomVue`, que l'hôte lit maintenant au point unique) ; `sentinelle-aide-2026-10-27-lot-2a.test.js` (le
menu « Nature » a trois mots).

## 6. Break-test (journal)

Chaque ligne : la mutation, puis le nombre de tests du banc neuf qui rougissent.

| | Mutation | Rouges |
|---|---|---|
| B1 | `typeServiceDe` rend toujours « services adaptés » | 1 |
| B2 | l'entité ne retire plus `typeService` | 1 |
| B3 | les mots ignorent le type | 2 |
| B4 | l'épisode quitté ne se ferme plus | 3 |
| B5 | l'épisode d'un trimestre revisité ne se rouvre plus | 1 |
| B6 | l'épisode sans trimestre n'est plus estampillé | 1 |
| B7 | un besoin d'un autre service est accepté | 1 |
| B8 | le texte du besoin redevient obligatoire | 3 |
| B9 | deux cours du même nom sont acceptés | 1 |
| B10 | `poserCoursEleve` accepte l'absence de calage | 1 |
| B11 | la relecture ignore le trimestre | 1 |
| B12 | la fin du trimestre n'est plus lue | 1 |
| B13 | la fin peut précéder la dernière séance | 1 |
| B14 | la vue se croit toujours en orthopédagogie | 3 |
| B15 | la vue se croit toujours au centre d'aide | 1 |
| B16 | l'étiquette d'un besoin n'est plus échappée | 1 |

## 7. Questions pour Grégoire

1. Les 72 textes de `TEXTES-2026-12-10-centre-d-aide.md` : aucun n'est validé.
2. La porte d'entrée : accepter pour la 1.272 qu'une accompagnatrice entre par « Tu es orthopédagogue ? », ou attendre
   la porte « Accompagnement » ?
3. Les suppositions 2 à 5 du § 3 (le sort d'un épisode quand le trimestre change).

## 8. Gestes pour Grégoire (quand la branche sera sur un aperçu)

Depuis un espace vide : accueil › « Tu es orthopédagogue ? » › Commencer ; choisir « Centre d'aide » ; créer le service
avec deux élèves fictifs ; Réglages du service › Besoins, en ajouter un ; › Cours, en ajouter deux ; Dossiers, ouvrir un
dossier ; choisir le cours de l'élève ; ajouter une intervention en cochant un besoin, sans précision ; inscrire une
séance. Puis créer un second trimestre au Cadre, y inscrire l'élève au service, revenir au dossier : le premier
trimestre doit se lire sous « Trimestres précédents ».
