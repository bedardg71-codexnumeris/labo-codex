# Rapport : les services d'aide (portes d'entrée)

**10 décembre 2026.** Branche `lot/services-d-aide-2026-12-10`, partie de `lot/centre-d-aide-2026-12-10` (PR n° 116).
Demande de fusion en brouillon, **non fusionnée**, pour la 1.273. Textes : `TEXTES-2026-12-10-services-d-aide.md`.

## 1. Ce qui est décidé (Grégoire, 10 déc., 15 h 37 à 15 h 54)

- « Services d'aide » coiffe deux types de service : « Centre d'aide » et « Services adaptés ». Il remplace le parapluie
  « Accompagnement » retenu le matin, parce que ce mot désignait trois choses.
- L'orthopédagogie devient une **spécialité** des services adaptés. Une seconde est prévue, l'accompagnement éducatif,
  à ne pas confondre avec l'accompagnement en centre d'aide.
- L'enseignement reste le troisième niveau, à part de ce parapluie. Les trois niveaux tournent sur les mêmes principes
  (le moteur « Par standards »), et la section « Interventions » de l'enseignant passera à terme à la structure des
  services, en plus simple. **Rien de cela n'est codé ici.**
- `js/config.js` : autorisation donnée pour le libellé du sous-onglet (même ligne que le 2 déc.).

## 2. Ce qui est fait

Les quatre phrases validées (S1 à S4), servies par le point unique : `motsNature('services-aide')` (`js/mots-nature.js`).
Aucun module ne recopie ces mots ; `js/config.js` porte le libellé du sous-onglet, et un essai tient les deux égaux.

La spécialité est un menu à un seul choix, « Orthopédagogie ». Il ne paraît que pour « Services adaptés ».

## 3. Source, stock, ou les deux ?

**Source seulement, et aucune donnée.** Rien ne s'écrit pour la spécialité : un service sans `typeService` reste un
service d'orthopédagogie. Un service existant garde son nom partout (« Orthopédagogie », « Vue d'orthopédagogie »).

## 4. Ce que j'ai supposé

1. Un menu « Spécialité » à un seul choix est acceptable d'ici l'arrivée de la seconde spécialité. Il n'écrit rien :
   le jour où l'accompagnement éducatif arrive, il lui faudra un champ (`cours.specialite`, à décider).
2. Quand le contexte actif est un cours, la ligne du menu dit « Vue des services d'aide », même si un service existe
   déjà dans le trimestre : le type n'est connu que du service actif.
3. Les mots des portes se lisent par `motsNature('services-aide')` plutôt que par une fonction neuve, pour que tout
   module (et tout banc) qui a `motsNature` les ait sans autre branchement.
4. Les deux choix du type, aux trois questions, passent d'un cadre brut à une ligne alignée (retouche de mon lot A).

## 5. Ce qui n'est pas fait

Quatre autres phrases des portes ont été validées à 19 h 50 et codées (S9 à S12 du fichier TEXTES). Reste le parcours
assisté « Ouvrir ton service », écrit en entier pour l'orthopédagogie : **inscrire**, il demande plus qu'une phrase.

## 6. Vérifications

- Vitest : banc neuf `tests/unit/services-d-aide-portes-2026-12-10.test.js` (7 tests). Suite entière, depuis
  `tests/` : 1 047 fichiers, 14 090 tests, verts (relancée après les phrases S9 à S12). Onze bancs existants étaient épinglés aux anciens mots ; chacun est retouché avec une note datée.
- `tests/unit/vue-simple.test.js` : réempreinte de `js/config.js` (une ligne changée, autorisée).
- Chromium (indice) : les bancs d'orthopédagogie, du menu et du centre d'aide, verts. Trois essais de
  `en-tete-epure-2026-11-07.spec.js` sont rouges en Chromium **avant comme après** ce lot (mesuré en retirant le lot) :
  ils ne sont pas de ce lot.
- **Non vu** : WebKit, iPad, Edge. À regarder sur le Mac : la barre de Suivi à 820 et à 390 px, où « Services d'aide »
  remplace « Orthopédagogie » (un caractère de plus).

## 7. « À propos » de la 1.273 : texte PROPOSÉ (à valider par Grégoire à l'assemblage)

Demande de Grégoire (10 déc., 16 h 04) : présenter, dans la description « À propos » de la 1.273, l'enseignement, les
centres d'aide et les services adaptés comme intégrés dans Luciole.

**11 déc., 8 h 55 : le premier paragraphe d'« À propos » (« Ce que fait l'application ») est récrit par Grégoire et
VALIDÉ ; il est codé (`js/accueil.js`).** Il nomme déjà les trois usages : le paragraphe ci-dessous, proposé la veille
et NON validé, ferait en partie doublon. À Grégoire de dire s'il le garde.

Un paragraphe de plus, sur le modèle des cinq qui existent (un titre, quelques phrases, tutoiement) :

> **Trois façons d'aider, un même outil**
> Luciole sert l'enseignement, les centres d'aide et les services adaptés. En classe, tu repères les élèves qui ont
> besoin d'un coup de pouce et tu prévois tes interventions. En centre d'aide, tu accompagnes des élèves d'autres
> groupes dans ta discipline, un trimestre à la fois. Aux services adaptés, tu tiens un dossier qui suit l'élève aussi
> longtemps qu'il en a besoin. Les trois reposent sur la même idée : nommer un besoin, intervenir, puis observer le
> progrès.

Ligne des Nouvelles, proposée : « Services d'aide : Luciole accueille maintenant les centres d'aide, à côté des services
adaptés (orthopédagogie). L'accueil demande "Tu offres un service d'aide ?" et le sous-onglet de Suivi s'appelle
"Services d'aide". »

Ce que ce texte ne doit pas promettre (état du code à la 1.273) : chaque personne travaille sur son appareil, rien ne
circule d'un service à l'autre ; la section « Interventions » de l'enseignant n'a pas encore la structure des services
(besoin, intervention, séances) ; les services adaptés n'ont qu'une spécialité, l'orthopédagogie ; le centre d'aide n'a
pas encore ses bilans (lots F et G).
