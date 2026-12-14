# Rapport : centre d'aide complet (nuit du 13 au 14 décembre 2026)

Branche `lot/centre-d-aide-complet-2026-12-14`, partie de `main` (1.273.6, 8c38c00 ; le lot de nuit nommait 1.273.5,
main avait avancé d'un correctif d'accueil). Visé : la 1.274. Demande de fusion en BROUILLON : ni fusion, ni release, ni
ligne aux Nouvelles (l'assemblage s'en charge). Fait par Opus, lot 1 de `nuit-2026-12-13/LOT-1.274-NUIT.md`.

## 1. Ce qui était décidé (Grégoire, 11 déc. 2026)

- 9 h 47 : un·e étudiant·e rencontré·e n'a pas forcément de dossier (rencontres ponctuelles, imprévues).
- 12 h 13 : la rencontre ponctuelle porte le nom ; le nom est facultatif ; sans nom, la date et l'horodatage de l'entrée
  en font une rencontre « sans nom », comptée quand même, sur sa propre ligne du bilan, « Rencontres sans nom », hors des
  étudiant·es différent·es.
- 9 h 22-9 h 23 : bilan individuel (lot F) en texte à copier-coller ; supposé pour les deux types, non contesté.
- 12 h 14 : ces trois pièces passent à la version qui suit la 1.273.

## 2. Ce qui est fait

- **Magasin** (`js/orthopedagogie/dossiers-service.js`) : champ neuf facultatif `service.rencontresPonctuelles`
  (`{ id RPO_, date, trimestreId, nom, coursEleveId, besoinsIds?, intervention, horodatage, annulation }`) ;
  `inscrireRencontrePonctuelle` (sans trimestre actif, rien ne s'écrit), `annulerRencontrePonctuelle` (la rencontre
  reste, marquée), lectures `rencontresPonctuellesDe`, `rencontresDuTrimestre`. Schéma : `docs/orthopedagogie/SCHEMA-dossiers-service.md` § 9.
- **Écran « Dossiers » du centre d'aide** : section « Rencontres ponctuelles » (avec un trimestre actif seulement), son
  formulaire (date, nom facultatif, cours, besoins à cocher, intervention avec suggestions de la banque), la liste du
  trimestre, « Annuler » en deux gestes. Elle paraît même quand le service n'a encore aucun·e étudiant·e.
- **Bilan collectif** (`bilan-centre-aide.js`) : ligne B27 « Rencontres sans nom » ; les rencontres ponctuelles comptées
  (§ 3). Sans rencontre ponctuelle, le bilan du 11 déc. est identique (banc B2, et le banc du 11 déc. inchangé, vert).
- **Lot F** (`js/orthopedagogie/bilan-individuel.js`, neuf, lecture seule) : un bilan par épisode (au centre d'aide, par
  trimestre), aux deux types : séances, interventions, dernier niveau de l'épisode par besoin, remarques. Bouton dans la
  tête du dossier (épisode en cours) et dans chaque épisode passé ; presse-papiers, sinon le texte à sélectionner.
- `index.html` : jetons `?v=20261214a` sur les quatre fichiers, et la ligne du fichier neuf.

**Source ou stock ?** Source seulement : un champ neuf, absent du stock existant, écrit au premier geste ; rien n'est
réécrit, la version reste 2.

## 3. Ce que j'ai supposé (à confirmer ou corriger)

1. **Une rencontre ponctuelle compte comme une séance** dans « Séances » (« elles s'ajoutent au nombre de rencontres »).
2. **Deux rencontres au même nom sont la même personne** (sans égard à la casse ni aux espaces) ; **une rencontre au nom
   d'un dossier du service** (« Prénom Nom » ou « Nom Prénom ») **est celle de cet·te étudiant·e** : elle ne s'ajoute pas
   aux étudiant·es, sa séance s'ajoute à son compte. Un homonyme serait confondu ; une faute de frappe ferait deux personnes.
3. **Les rencontres sans nom** n'entrent ni dans « Étudiant·es selon le nombre de séances » ni dans « par cours » (des
   colonnes d'étudiant·es) ; elles comptent dans « Interventions » et « Fois » des besoins et des interventions.
4. Pour une personne nommée, **le cours de son dossier ce trimestre prime** sur celui d'une rencontre ponctuelle.
5. **Rien n'est obligatoire sauf la date** : une rencontre sans besoin ni intervention compte quand même.
6. L'intervention d'une rencontre est **un nom libre** (avec les suggestions de la banque) ; elle **n'entre pas dans la
   banque** ni dans « Corriger le nom » de l'écran « Interventions ». Le bilan la réunit aux autres par le nom, sans égard
   à la casse.
7. **Pas de modification** d'une rencontre : on l'annule et on la réinscrit. **Pas de passage** d'une rencontre nommée
   vers un dossier.
8. La section est **sur l'écran « Dossiers »**, sous les listes ; elle ne paraît pas à l'accueil (son agenda ne montre que
   les séances des dossiers).
9. **Bilan individuel** : le dernier niveau est celui **de l'épisode** (une trace d'un autre trimestre n'y entre pas) ;
   une simple remarque n'est pas un niveau ; les remarques et les descriptions de séances sont recopiées telles quelles
   (un nom écrit dedans s'y lit, comme à l'écran). Le nom en tête est celui de l'écran : « Dossier N » en anonymisation.
10. Un nom écrit dans une rencontre se montre **« Nom masqué »** en anonymisation (une rencontre n'a pas de rang de dossier).

## 4. Vérifié, et comment

- **Vitest entier : 14 371 verts** (départ : 14 348 sur main ; + 23, dont les 21 essais du banc neuf).
- Banc neuf `tests/unit/centre-d-aide-complet-2026-12-14.test.js`, 21 essais, sur les modules réels. **Break-tests**,
  code remis après chacun, témoin vert :

  | Mutation | Rouges |
  |---|---|
  | M1 une rencontre sans nom comptée parmi les étudiant·es | 2 |
  | M2 une rencontre annulée comptée | 3 |
  | M3 le nom d'un dossier non reconnu | 1 |
  | M4 une observation annulée gardée au bilan individuel | 1 |
  | M5 une simple remarque prise pour un niveau | 2 |
  | M6 un cours inconnu accepté | 1 |
  | M7 le nom montré en anonymisation | 1 |
  | M8 la tabulation gardée dans une cellule (individuel) | 1 |
  | M9 le nom de la rencontre non échappé | 1 |
  | M10 la ligne « Rencontres sans nom » absente | 2 |
  | M11 les rencontres sans nom hors des séances | 2 |
  | M12 l'échec de la copie tu (individuel) | 1 |

- **Indice Chromium** (Chrome du conteneur, pas le verdict) : banc neuf `tests/integration/centre-d-aide-complet.spec.js`
  (1180 et 820 px) vert, avec les bancs voisins du centre d'aide : 7 sur 7. Aucune erreur en console, aucun débordement,
  boutons d'au moins 44 px. Captures : `/mnt/project-files/accompagnement/complet-*.png` (hors dépôt).
- **Non vu** : WebKit (à jouer sur le Mac), l'iPad (presse-papiers ; la liste de suggestions `datalist` du champ
  « Intervention »), le collage réel dans Word ou Pages.

## 5. Ce qui reste

- Relire les textes : `TEXTES-2026-12-14-centre-d-aide-complet.md` (R1 à R22, F1 à F24) et les suppositions du § 3.
- **« élève » et « étudiant·e » côte à côte** sur l'écran « Dossiers » du centre d'aide (anciens textes C35, C45, C46,
  T6) : inscrit, pas corrigé (issue 2 : hors du lot).
- À l'assemblage : jetons `?v=` au jour du build, ligne des Nouvelles (la 1.273 disait que le bilan ne comptait que les
  séances des dossiers : cette limite tombe), verdict WebKit du banc neuf.
- Démo de centre d'aide (lot H) : toujours reportée.


## Décisions de Grégoire avant l'assemblage (14 déc. 2026, 6 h 01-6 h 02, Toronto)

- Les dix suppositions du § 3 : acceptées en bloc.
- Les 46 textes (R1-R22, B27, F1-F24) : acceptés tels quels.
- « étudiant·e » partout sur l'écran « Dossiers » du centre d'aide : C35, C37, C38, C39, C45, C46 réécrits ; T4 et T6 redits pour le centre d'aide seulement (« aucun·e étudiant·e », « Étudiant·es sans dossier ») ; l'orthopédagogie garde « élève ». Non touchés (autre écran, Réglages › Cours) : C26 « Cours des élèves », C27.
