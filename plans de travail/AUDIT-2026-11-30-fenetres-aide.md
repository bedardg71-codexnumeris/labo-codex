# Audit · les fenêtres d'aide « i » et la présentation de la démo (30 nov. 2026)

**Relais.** Branche `claude/focused-fermat-q75m80`, partie de `origin/main` à `a74ed9865` (1.262.0). **Lecture seule** :
aucun fichier de `js/`, `index.html`, `styles.css` ni des tests n'a changé ; seul ce rapport est ajouté. Rien n'est inscrit
au `BACKLOG.md` : chaque disposition est **proposée**, Cowork les arrêtera. Aucun nom d'élève réel.

> **DISPOSITIONS DU LOT « POINTS I » (2 déc. 2026, branche `lot/points-i-2026-12-02`).** Copie de l'audit du 30 nov.
> (branche `claude/focused-fermat-q75m80`), annotée : le texte de l'audit n'est pas retouché, seules ces lignes et la
> dernière colonne du tableau du § 3 sont ajoutées. Rapport : `plans de travail/RAPPORT-2026-12-02-points-i.md`.
>
> - **§ 3, les 103 constats C01 à C103** : **99 périmés** (74 dont la fiche est retirée, 25 dont la fiche est devenue une
>   infobulle qui ne reprend pas le texte faux) ; **4 non touchés** (C01 à C03, `accueil-donnees-demo` ; C16,
>   `conception-materiel`, fiche suspendue). Aucun n'est « inscrit » ni « refusé » par ce lot : il retire, il ne réécrit
>   pas. Une réserve, à C100.
> - **§ 1.2, les huit fiches sans ouvreur** : **périmé**, les huit sont retirées. `accueil-donnees-demo` reste, ouverte
>   par son lien de l'Aide.
> - **§ 2, les écrans à deux aides** : **périmé pour les « i » de fiche**. Il reste à l'écran les deux « i » de
>   `conception-materiel` (suspendue) et les notes « Conseil » (`.primo-aide`), que ce lot ne touche pas : **non touché**
>   pour elles.
> - **§ 4, les tirets cadratins des fiches** : **périmé** pour les 63 fiches parties ; **non touché** pour les deux qui
>   restent et pour les infobulles déjà en place, que ce lot complète sans les réécrire.
> - **Les deux défauts en ligne, § 5 (la démo), § 6 (le gabarit), § 7 (quinze trouvailles hors périmètre)** : **non
>   touchés**, sauf une trouvaille du § 7 : `formatsAcceptesLibelle` en double, **périmé** (la copie du catalogue est
>   retirée avec sa fiche).


## En tête : les nombres

- **65 fiches** dans `js/accompagnement-contenu-popup.js` (compte confirmé), 8 592 mots affichés, la plus longue à 369.
- **8 fiches sans ouvreur direct** : 1 que rien n'ouvre (`contexte-cours`), 7 joignables seulement par un lien « Voir aussi » ; et la fiche de la démo ne s'ouvre qu'une fois.
- **8 écrans à deux aides ou plus** au même niveau, ou à deux aides qui se doublent (les Échelles, corrigées le 29 nov., n'en sont plus).
- **46 fiches sur 65** portent au moins un constat.
- **103 constats** sur les fiches : 102 vérifiés, 1 non vérifié. Dispositions proposées : **100 à inscrire, 2 à refuser, 1 périmé**.
- Par sorte : 22 noms d'écran ou de bouton périmés, 23 gestes que l'application n'offre plus, 9 chiffres, 2 noms et chiffres, 4 mots d'avant le 27 nov., 1 « Modélisation / Pratique guidée / Autonomie » dans un autre sens, 42 autres (comportement décrit à tort, accords).
- **113 tirets cadratins** dans les textes affichés, répartis dans 37 fiches.
- **Démo** : la fiche et 3 encarts sur 17 donnent des comptes que l'écran contredit (Productions 11 contre 13, Échelles 2 contre 4, Grilles 3 contre 4) ; l'encart Groupe répète la bulle 1 de « Découvrir », à l'écran en même temps qu'elle.

## Deux défauts en ligne, signalés et non corrigés

1. **L'aide dans les pages démarre éteinte chez une personne nouvelle.** Pour elle, **aucun « i » ne paraît**, ni aucune
   infobulle de survol ni aucune flèche, tant qu'elle ne l'allume pas dans le panneau « Assistance ». Mesuré sous Chromium,
   profil vierge : `preferencesUtilisateur` vaut `{"accompagnementActif":false}` après le premier chargement, et la pile
   d'appels désigne la cause. `migrerPreferencesV3` écrit d'abord `{}` (`js/preferences.js:430`) ; `migrerPrefAccompagnement`
   (`js/accompagnement.js:136-158`) prend ensuite ce `{}` pour un ancien profil et calcule `tour && …` avec un `tourGuide`
   absent, donc `false`. Le commentaire de la ligne 141 et le défaut de `js/preferences.js:95` disent pourtant `true`.
   **Source ou stock** : corriger l'ordre tarit la source, mais ne rallume rien chez qui a déjà ce `false`, et ce `false`
   ne se distingue plus d'un vrai choix (inférence). Le profil de Grégoire n'est pas touché : sa migration est faite
   depuis longtemps (inférence). La date d'apparition (peut-être `b8c0feb7d`, 8 août 2026) n'est **pas vérifiée**, ni le
   comportement sous Safari, même si la logique ne dépend pas du navigateur. Disposition proposée : **à inscrire, en
   priorité** (toute personne qui ouvre l'application pour la première fois la trouve éteinte, cohorte 1 comprise).
2. **La fiche « Informations confidentielles » promet ce que le code ne tient pas** (constat C79). Elle dit que ces
   informations ne sont « jamais incluses dans les exports partageables (…, codex data anonymisé) », et le sous-titre de la
   fenêtre dit « ne sont jamais partagées » (`index.html:12311`). Or le codex data n'est jamais anonymisé
   (`anonymise: false`, `js/codex-data.js:337`), et il est bâti sur les archives, qui emportent `confidentielEtudiants`
   (`js/reserve.js:95`). La fenêtre du codex data, elle, avertit (« contient des données personnelles », `index.html:12688`).
   L'application n'envoie rien nulle part : le risque est qu'une personne croie la fiche et partage le fichier « pour la
   recherche ». Lié à #989. Disposition proposée : **à inscrire, en priorité** (le texte).

**Méthode.** Les fiches ont été lues ici en entier. Leur confrontation au code, affirmation par affirmation, a été menée
en quatre lectures par domaine (Évaluation ; Suivi et Cadre ; Conception ; Archives, Codex et fenêtres), et une
cinquième sur le gabarit ; chaque constat porte sa preuve, fichier et ligne. Les preuves marquées « relu » ont été relues
dans le code par cette session ; les autres sont celles des lectures déléguées. Les écrans ont été regardés au navigateur
(Chromium, aux dimensions de l'iPad Air) : icônes, entrée dans la démo, bulle de « Découvrir », emprise de la fenêtre.
Les scripts de mesure sont restés hors du dépôt.

---

## 1. Les 65 fiches, triées par écran

**Les colonnes.** *Ouvreur* : ce qui ouvre la fiche (« i » de fiche, « i » Conseil qui se replie sur la clé, lien,
ouverture automatique, ou seulement un lien « Voir aussi »). *Lignes* : dans `js/accompagnement-contenu-popup.js`.
*Blocs* : sections de la fiche, bouton d'action compris. *Mots* : mots affichés (titres, blocs, éléments de liste,
libellés), sans le HTML. *Tirets* : tirets cadratins affichés. *Dernière retouche* : le commit le plus récent qui touche
une ligne de la fiche (`git blame -w -M -C`, historique complet) ; il peut ne changer qu'un mot.

### 1.1 Le tableau

| Écran | Clé | Titre affiché | Ouvreur | Lignes | Blocs | Mots | Tirets | Dernière retouche |
|---|---|---|---|---|---|---|---|---|
| Entrée dans la démo | `accueil-donnees-demo` | Données démo | auto, 1re entrée par « Explorer » (accueil.js:350-356) | 1232-1281 | 7 | 328 | 0 | 2026-11-16 (`b169b9553`) |
| Cadre › Trimestre | `calendrier-trimestre` | Configurer le trimestre | « i » du titre (index.html:6198) | 317-350 | 4 | 96 | 0 | 2026-05-05 (`041983ac4`) |
| Cadre › Trimestre (bloc Cours) | `cadre-cours-balises` | Comprendre les balises du cours | « i » du champ Pondération (index.html:6498) | 40-86 | 7 | 369 | 1 | 2026-11-14 (`188694510`) |
| Cadre › Trimestre (bloc Cours) | `contexte-cours` | Cours | **aucun** | 822-836 | 2 | 54 | 1 | 2026-06-02 (`3735e3ba4`) |
| Cadre › Trimestre (bloc Groupe) | `contexte-groupe-etudiants` | Groupe d’étudiant·es | « Voir aussi » seulement (de suivi-liste) | 858-890 | 4 | 92 | 2 | 2026-06-02 (`3735e3ba4`) |
| Cadre › Trimestre (bloc Horaire) | `contexte-horaire` | Horaire | « i » de l'accordéon (index.html:7105) | 837-857 | 3 | 77 | 0 | 2026-10-15 (`406d9c2bc`) |
| Cadre › Calendrier | `calendrier-vue` | Le calendrier des présences | « i » du titre (index.html:7348) | 362-390 | 3 | 67 | 0 | 2026-05-05 (`041983ac4`) |
| Conception › Mon matériel | `conception-materiel` | Apporter mon matériel | « i » de l'accueil de l'outil et de l'étiquetage (index.html:4115, 4167) | 153-171 | 3 | 119 | 0 | 2026-11-14 (`4a73f7cf1`) |
| Conception › Mon matériel ; Grilles | `grille-type-critere-detail` | Type de critère d’évaluation | lien « Les trois façons… » (materiel.js:86) ; « i » du type de critère (grilles.js:3571, 6011) | 1161-1179 | 1 | 56 | 0 | 2026-10-21 (`2746afd0d`) |
| Conception › Alignement | `planification-alignement` | Carte d’alignement | « Voir aussi » seulement (de apc-activite, objectif-verbes-actifs) | 911-948 | 6 | 282 | 4 | 2026-09-03 (`c4f3d7f21`) |
| Conception › Productions | `conception-productions` | Productions | « i » du titre (index.html:4594) | 136-152 | 2 | 71 | 1 | 2026-10-19 (`6fb8bb482`) |
| Conception › Productions (fiche) | `apc-activite` | Activité d’apprentissage dans une APC | « i » du champ Activité (index.html:4741) | 968-977 | 1 | 39 | 0 | 2026-06-02 (`3735e3ba4`) |
| Conception › Productions (fiche) | `apc-grille-individuel` | Évaluation individuelle en APC | « i » du champ Grille (index.html:4824) | 978-991 | 2 | 38 | 0 | 2026-06-02 (`3735e3ba4`) |
| Conception › Productions (fiche) | `objectif-verbes-actifs` | Verbes actifs et observables (Anderson & Krathwohl) | « i » du bloc Objectif (productions.js:578, rendu 737) | 992-1010 | 3 | 55 | 0 | 2026-11-07 (`a7870e539`) |
| Conception › Productions (fiche) | `detail-tache-qualite` | Un détail de tâche bien construit | « i » du bloc Détail de la tâche (productions.js:597, rendu 737) | 1011-1035 | 3 | 163 | 5 | 2026-08-15 (`132f6b214`) |
| Conception › Productions (fiche) | `echeance-indices` | Date d’échéance et indices | « i » de la date ou de la case « Consignes transmises » (index.html:4904 ; productions.js:979) | 1036-1049 | 2 | 95 | 0 | 2026-10-15 (`b57f1c869`) |
| Conception › Productions (fiche) | `echeances-multigroupes` | Échéances multi-groupes | « i » des échéances par groupe (index.html:4918) | 1050-1059 | 1 | 24 | 0 | 2026-06-02 (`3735e3ba4`) |
| Conception › Grilles | `construction-grilles` | Grilles de critères | « i » du titre (index.html:4957) | 172-195 | 3 | 110 | 1 | 2026-11-29 (`e6fb8a8ca`) |
| Conception › Grilles (critère analytique) | `grille-bareme` | Le barème d’un critère | « i » « Conseil » repli sur la clé (grilles.js:5542) | 1180-1202 | 4 | 160 | 0 | 2026-10-20 (`7b41fdada`) |
| Conception › Grilles (critère) | `grille-niveau-solo` | Niveau cognitif SOLO | « i » « Conseil » repli sur la clé (grilles.js:3340) | 1203-1231 | 4 | 89 | 0 | 2026-09-04 (`02001e395`) |
| Conception › Grilles ; les six bibliothèques | `bibliotheque-fonctionnement` | Comment fonctionne la bibliothèque | « i » du titre (index.html:4958) ; fenêtre de bibliothèque (bibliotheque-ui.js:1721, 1959) | 391-434 | 4 | 173 | 0 | 2026-10-25 (`b82d2486e`) |
| Fenêtre de bibliothèque (5 écrans) | `import-autre-trimestre` | Importer depuis un autre trimestre | « i » de l'import (grilles.js:2416 et 4 voisins) | 1810-1837 | 5 | 123 | 0 | 2026-10-15 (`cb633a70c`) |
| Conception › Échelles | `construction-echelles` | Les échelles de performance | « i » du titre (index.html:5154) | 196-215 | 3 | 104 | 0 | 2026-11-29 (`e6fb8a8ca`) |
| Conception › Échelles (niveau) | `echelle-plage-notes` | Plage de notes (niveau) | « i » « Conseil » repli sur la clé (echelles.js:1924, 2265) | 1113-1131 | 3 | 117 | 1 | 2026-09-11 (`0fc596768`) |
| Conception › Échelles (niveau) | `echelle-valeur-ponctuelle` | Valeur ponctuelle | « i » « Conseil » repli sur la clé (echelles.js:1944, 2285) | 1132-1160 | 4 | 234 | 4 | 2026-11-28 (`6cff76e63`) |
| Conception › Cartouches | `construction-cartouches` | Cartouches de rétroaction | « i » du titre (index.html:5272) | 216-230 | 2 | 78 | 1 | 2026-06-02 (`3735e3ba4`) |
| Conception › Cartouches | `retroaction-grille-descriptive` | Rétroaction et grille descriptive | « i » « Conseil » repli sur la clé (index.html:5387) | 1060-1088 | 4 | 77 | 0 | 2026-06-02 (`3735e3ba4`) |
| Assistant de pratique (fenêtre) | `modal-wizard-pratique` | Assistant de configuration — Pratique de notation | « i » du titre (index.html:12123) | 1615-1643 | 3 | 142 | 8 | 2026-11-28 (`6cff76e63`) |
| Conception › Pratiques | `construction-pratiques` | Pratiques de notation | « i » du titre (index.html:5479) | 231-260 | 3 | 152 | 6 | 2026-11-28 (`d61df73f6`) |
| Conception › Pratiques (Construction de la note) | `categories-selection-obligatoires` | Catégories Sélection / Obligatoires | « i » « Conseil » repli sur la clé (index.html:5807) | 1089-1112 | 2 | 43 | 2 | 2026-09-11 (`0fc596768`) |
| Évaluation › Préparer | `evaluations-importer` | Préparer et importer des copies | « i » du titre (travaux-ui.js:1016) | 475-515 | 5 | 232 | 0 | 2026-11-11 (`7af3ad8fc`) |
| Évaluation › Liste | `evaluations-liste` | Historique des évaluations | « i » du titre (index.html:8215) | 587-620 | 4 | 84 | 0 | 2026-05-05 (`af6a7c161`) |
| Aperçu PDF (fenêtre) | `modal-apercu-pdf` | Aperçu et options du document PDF | « i » du titre (index.html:12173) | 1644-1666 | 3 | 88 | 4 | 2026-05-11 (`05c0865a3`) |
| Bibliothèque des tampons (fenêtre) | `bibliotheque-tampons-fonctionnement` | Comment fonctionne la bibliothèque des tampons | « i » (tampons-bibliotheque.js:466) | 435-474 | 4 | 111 | 0 | 2026-10-25 (`b82d2486e`) |
| Fenêtre « Plusieurs fichiers par étudiant » | `fichiers-multiples-examiner` | Plusieurs fichiers par étudiant | « i » (index.html:12724) | 1531-1554 | 3 | 132 | 1 | 2026-05-28 (`749b35d05`) |
| Fenêtre « Plusieurs fichiers par étudiant » | `fichiers-multiples-familles` | Familles détectées et tags d'information | « i » (index.html:12728) | 1555-1591 | 4 | 179 | 7 | 2026-05-11 (`05c0865a3`) |
| Évaluation › Annoter | `evaluations-proceder` | Évaluer une production | « i » voisin (index.html:8399) | 121-135 | 2 | 78 | 2 | 2026-06-02 (`3735e3ba4`) |
| Évaluation › Annoter | `evaluations-annoter` | Annoter des travaux | **deux** « i » (index.html:8398 ; travaux-ui.js:1155 ou 3472) | 516-563 | 6 | 268 | 3 | 2026-10-29 (`86f8ec5c4`) |
| Évaluation › Exporter | `archiver-travaux` | Exporter les travaux | « i » du titre (travaux-ui.js:1428) | 564-586 | 3 | 115 | 0 | 2026-11-07 (`a7870e539`) |
| Suivi › Groupe | `tableau-bord-apercu` | Aperçu du groupe (indices A-C-P) | « i » du titre (index.html:7373) | 790-821 | 5 | 93 | 3 | 2026-10-15 (`20f8f09e0`) |
| Suivi › Groupe (RàI) | `tableau-bord-rai` | Le modèle RàI (Réponse à l'Intervention) | « Voir aussi » seulement (de suivi-liste, tableau-bord-apercu, depistage-interpretation) | 261-287 | 4 | 127 | 3 | 2026-11-07 (`a7870e539`) |
| Suivi › Étudiant·es | `suivi-liste` | Liste des étudiant·es | « i » du titre (index.html:7613) | 351-361 | 1 | 27 | 0 | 2026-06-02 (`3735e3ba4`) |
| Suivi › Présences | `suivi-saisie` | Saisir les présences efficacement | « i » du titre (index.html:7817) | 288-316 | 4 | 91 | 0 | 2026-09-29 (`a772fe77a`) |
| Suivi › Profils | `profil-etudiant-indicateurs` | Lire les indicateurs du profil | « i » du titre, 1 sur 2 (index.html:8050) | 621-671 | 6 | 321 | 8 | 2026-10-30 (`afcf97b40`) |
| Suivi › Profils | `profil-etudiant-accompagnement` | Accompagner un étudiant depuis son profil | « i » du titre, 2 sur 2 (index.html:8051) | 672-705 | 4 | 158 | 2 | 2026-10-22 (`781bd57e3`) |
| Suivi › Profils (fondamentaux) | `suivi-apprentissage-fondamentaux` | Structure des apprentissages fondamentaux (SOLO) | « Voir aussi » seulement (de interventions-planification, grille-niveau-solo) | 759-789 | 5 | 132 | 1 | 2026-11-07 (`a7870e539`) |
| Suivi › Interventions | `interventions-planification` | Planifier et documenter les interventions RàI | « i » du titre (index.html:8065) | 706-758 | 7 | 331 | 9 | 2026-11-27 (`528f68a61`) |
| Labo › Observation (seuils) | `depistage-interpretation` | Seuils d’interprétation du dépistage | « Voir aussi » seulement (de tableau-bord-rai, grille-niveau-solo) | 891-910 | 3 | 75 | 1 | 2026-11-27 (`4e1e6972b`) |
| Labo › Exploration | `comparateur-pratiques` | Comprendre l'Exploration des pratiques | « i » (comparateur-pratiques.js:734) | 1778-1809 | 6 | 239 | 0 | 2026-10-29 (`19dee4192`) |
| Labo › Études | `labo-etudes` | Études | « i » du titre (index.html:9186) | 949-967 | 2 | 82 | 1 | 2026-06-02 (`3735e3ba4`) |
| (aucun écran) | `construction-objectifs-reflexion` | Réfléchir à tes objectifs d'apprentissage | « Voir aussi » seulement (de accueil-donnees-demo) | 87-120 | 4 | 164 | 0 | 2026-08-31 (`09fd9d67e`) |
| Réglages › Données (carte Archives) | `reglages-reserve` | Archives stockées | « i » (index.html:9527) | 1485-1530 | 6 | 235 | 1 | 2026-10-04 (`5bc56e75d`) |
| Fenêtre « Importer les données » | `modal-import` | Importer des données dans Labo Codex | « i » du titre (index.html:12077) | 1695-1722 | 4 | 129 | 0 | 2026-10-01 (`771226ae8`) |
| Fenêtre « Informations confidentielles » | `modal-confidentiel` | Informations confidentielles d'un·e étudiant·e | « i » du titre (index.html:12309) | 1667-1694 | 4 | 119 | 4 | 2026-10-01 (`771226ae8`) |
| Fenêtre « Nouveautés » | `modal-nouveautes` | Nouveautés et numéro de version | « i » du titre (index.html:4012) | 1592-1614 | 3 | 110 | 3 | 2026-11-07 (`a7870e539`) |
| Fenêtre « Supprimer une ressource » | `modal-suppression-ressource` | Supprimer une ressource définitivement | « i » du titre (index.html:9797) | 1838-1864 | 4 | 132 | 4 | 2026-05-11 (`05c0865a3`) |
| Fenêtre « Ce que contient le fichier » | `modal-export-preview` | Ce que contient le fichier | « i » du titre (securite-export-preview.js:89) | 1750-1777 | 3 | 105 | 0 | 2026-10-24 (`066771315`) |
| Fenêtre « Extraire un codex data » | `modal-codex-data` | Extraire un codex data | « i » (index.html:12626) | 1723-1749 | 3 | 127 | 4 | 2026-10-24 (`066771315`) |
| Fenêtre « Archiver » | `reserve-versement` | Archiver | « i » (index.html:12454) | 1282-1315 | 5 | 142 | 1 | 2026-09-29 (`a772fe77a`) |
| Fenêtre « Archiver » | `reserve-fsapi` | Mode automatique ou mode manuel ? | « i » (index.html:12462) | 1316-1342 | 3 | 98 | 3 | 2026-05-05 (`9bfa8b092`) |
| Fenêtre « Ouvrir une archive » | `reserve-ouvrir-versement` | Ouvrir une archive | « i » (index.html:12525) | 1343-1373 | 4 | 119 | 1 | 2026-05-08 (`0b0dda65a`) |
| Fenêtre « Ouvrir une archive » | `reserve-types-ressources` | Les six types de ressources réimportables | « i » (index.html:12539) | 1374-1402 | 3 | 104 | 6 | 2026-06-02 (`3735e3ba4`) |
| Fenêtre « Ouvrir une archive » | `reserve-copie-double` | Recopier en double | « i » (index.html:12561) | 1403-1426 | 4 | 161 | 2 | 2026-05-05 (`9bfa8b092`) |
| Fenêtre « Ouvrir une archive » | `reserve-ref-manquante` | Référence manquante | « Voir aussi » seulement (de reserve-types-ressources) | 1427-1449 | 2 | 78 | 0 | 2026-05-05 (`9bfa8b092`) |
| Fenêtre « Ouvrir une archive » (panneau contenu) | `reserve-contenu-versement` | Contenu de l’archive | « i » (reserve-ouvrir.js:872) | 1450-1484 | 4 | 179 | 2 | 2026-09-29 (`a772fe77a`) |

### 1.2 Les fiches sans ouvreur direct

Une fiche est dite **orpheline** quand aucun « i », aucun lien ni aucune ouverture automatique ne l'ouvre (recherche de
la clé dans tout `js/` et `index.html`, hors du catalogue ; puis lecture des `voirAussi` du catalogue).

| Fiche | Seul accès | Ce qui s'est passé |
|---|---|---|
| `contexte-cours` | **aucun** | Rien ne l'ouvre, pas même un « Voir aussi ». Son constat (C07) est donc périmé |
| `contexte-groupe-etudiants` | « Voir aussi » de `suivi-liste` | Le bloc Groupe du Cadre, qu'elle décrit, n'a pas de « i » |
| `tableau-bord-rai` | « Voir aussi » de `suivi-liste`, `tableau-bord-apercu`, `depistage-interpretation` | Aucun « i » RàI sur Suivi › Groupe ; le Conseil `note-apprentissage` y redit ses trois niveaux |
| `suivi-apprentissage-fondamentaux` | « Voir aussi » de `interventions-planification`, `grille-niveau-solo` | Son « i » a quitté le profil le 17 avril 2026 avec l'encadré qu'elle décrit (`6c0e6fcef`, relu) |
| `depistage-interpretation` | « Voir aussi » de `tableau-bord-rai`, `grille-niveau-solo` | Labo › Observation, où vivent ces réglages, n'a aucun « i » (mesuré : 0) |
| `planification-alignement` | « Voir aussi » de `apc-activite`, `objectif-verbes-actifs` | Conception › Alignement n'a aucun « i » (mesuré : 0) |
| `construction-objectifs-reflexion` | « Voir aussi » de `accueil-donnees-demo` | Ce lien vit dans une fiche qui ne s'ouvre qu'une fois : en pratique, une seule chance de la voir |
| `reserve-ref-manquante` | « Voir aussi » de `reserve-types-ressources` | La marque orange « grille manquante » de la fenêtre n'a pas de « i » |

Et une fiche **qui ne s'ouvre qu'une fois** : `accueil-donnees-demo`, à la première entrée par « Explorer »
(`js/accueil.js:350-356`, préférence `aideDemoVue`) ; sa case de l'accueil est partie le 7 nov.

**Disposition proposée : à inscrire**, en un item « rebrancher ou retirer les fiches sans « i » ». Pour `contexte-cours`,
le retrait suit la règle zéro-dette ; pour les sept autres, rebrancher ou retirer est une décision de forme (et, pour
`tableau-bord-rai` et `suivi-apprentissage-fondamentaux`, de contenu) qui revient à Grégoire.

---

## 2. Les écrans à deux aides

**Comment c'est mesuré.** Les icônes ont été comptées au navigateur (Chromium, profil vierge, aide dans les pages allumée,
1180 × 820), écran par écran, hors démo puis dans la démo. Un « i » d'aide est soit une fiche du catalogue
(`.btn-aide-contextuelle`), soit une note « Conseil » (`.primo-aide`), qui recopie un bloc caché de la page dans une
seconde fenêtre (`js/accompagnement.js:987-1065`, titre fixe « Conseil »). Les deux ont la même icône. Script et sortie :
hors du dépôt (rien n'est commité).

**Le cas de départ, corrigé le 29 nov.** Conception › Échelles : un seul « i » au titre, mesuré (commit `e6fb8a8ca`).

**Huit écrans portent encore deux aides ou plus au même niveau, ou deux aides qui disent la même chose :**

| Écran | Ce qu'on voit (mesuré) | Ce qui se double ou se contredit |
|---|---|---|
| Évaluation › Annoter | **3 « i »**, dont **2 ouvrent la même fiche** `evaluations-annoter` : la paire fixe (`index.html:8396-8399`, avec `evaluations-proceder`) et celle du titre rendu par `travaux-ui.js:1155` (liste vide) ou `:3472` (liste pleine) | La même fiche deux fois ; et `evaluations-annoter` décrit surtout Préparer (voir constats) |
| Conception › Grilles | **3 « i »** au titre : `construction-grilles`, `bibliotheque-fonctionnement`, Conseil `note-grilles` (`index.html:4957-4959`) | La fiche et le Conseil décrivent tous deux les types de critères ; le Conseil le fait mieux (`index.html:4964`) |
| Conception › Pratiques | **2 « i »** au titre : `construction-pratiques`, Conseil `note-pratiques` (`index.html:5479-5480`) | Les deux définissent les cinq pratiques, et **se contredisent** : pour le Conseil, « DEN (Dénotation) utilise le comptage des réussites/échecs » et « SPE … selon le nombre de critères réussis » (`index.html:5487` et suiv.) ; pour la fiche, la dénotation « retire la note chiffrée … la note certificative est posée par jugement » (l. 246), comme `comparateur-pratiques` (l. 1800). Les deux donnent « meilleur niveau » pour STD |
| Conception › Productions | **2 « i »** au titre : `conception-productions`, Conseil `note-productions` (`index.html:4594-4595`) | Les deux parlent des portfolios et des « meilleures » productions retenues |
| Conception › Cartouches | **2 « i »** au titre : `construction-cartouches`, Conseil `note-retroactions` (`index.html:5272-5273`) | Les deux disent ce qu'est une cartouche |
| Suivi › Profils | **2 « i »** au titre : `profil-etudiant-indicateurs`, `profil-etudiant-accompagnement` (`index.html:8050-8051`) | Les deux décrivent les niveaux RàI et les directions par critère, et se renvoient l'une à l'autre |
| Suivi › Étudiant·es | **2 « i »** au titre dès qu'il y a des données : `suivi-liste`, Conseil `note-calcul-indices-liste` (`js/etudiants.js:469-489`) | La fiche (27 mots) renvoie au Cadre ; le Conseil explique A, C et P. Deux icônes, deux sujets, aucun indice pour les distinguer |
| Suivi › Groupe | **4 « i »** : la fiche `tableau-bord-apercu` au titre, puis trois Conseils de carte (`note-indicateurs`, `note-apprentissage`, `note-trajectoires`) | La fiche et le Conseil de la première carte expliquent tous deux A, C et P (le Conseil est généré par `genererExplicationCalculIndices`, `js/etudiants.js:368`) ; le Conseil `note-apprentissage` redonne les trois niveaux RàI de la fiche orpheline `tableau-bord-rai` |

**Dispositions proposées.** Les huit écrans : **à inscrire**, en un seul item (« un seul « i » par écran, et les
Conseils de titre fondus dans leur fiche »), à mener avec la forme que Grégoire choisira : la forme décide de ce qu'un
second « i » deviendrait. La contradiction de Conception › Pratiques (le Conseil `note-pratiques` contre la fiche, sur
la dénotation et les spécifications) : **à inscrire, en priorité**, parce qu'elle porte sur ce qu'une note veut dire
(question de pédagogie, à Grégoire). Le doublon d'Annoter (deux « i » vers la même fiche) : **à inscrire** dans le même
item ; il ne demande aucune décision de forme.

**Ne sont pas comptés** (plusieurs « i », mais chacun à son niveau et sur son sujet) : Cadre › Trimestre (titre, champ
Pondération, accordéon Horaire) ; Labo › Études (titre et deux graphiques) ; la fenêtre « Ouvrir une archive » (trois
« i » sur trois sujets) ; « Plusieurs fichiers par étudiant » (deux) ; les « i » de champ de la fiche de production, des
critères et des niveaux d'échelle.

**À savoir pour la forme à venir.** Les titres de ces écrans portent aussi une infobulle au survol (`data-tooltip`,
par ex. `cn-prod-titre`, `index.html:4592`) : le titre de Productions a donc trois aides, survol compris. Hors du
périmètre de ce relevé.

---

## 3. Ce que les fiches disent de faux ou de périmé à la 1.262.0

**Les colonnes.** *L.* : la ligne de la fiche dans `js/accompagnement-contenu-popup.js` à `a74ed9865`. *Cat.* : 1 = nom
d'écran, d'onglet ou de bouton qui n'existe plus ; 2 = geste que l'application n'offre plus ; 3 = mots d'avant le 27 nov.
sur les pratiques de notation ; 4 = « Modélisation », « Pratique guidée », « Autonomie » dans un autre sens que les
parcours ; 5 = chiffre ou valeur qui ne correspond plus ; autre = comportement décrit à tort, accord, omission.
*Statut* : vérifié dans le code (ou mesuré au navigateur) ; non vérifié = soupçon sans preuve décisive, jamais affirmé.

**Ce qui pèse le plus**, à mon avis (critère : ce qu'une personne nouvelle lit d'abord, et ce qui touche le sens d'une
note ou la confidentialité) : C79 (la promesse de confidentialité, en tête) ; C01 à C03 (la première fenêtre de la démo) ;
C29, C30 et le Conseil `note-pratiques` (§ 2), qui disent chacun autre chose de la même pratique ; C66 et C67 (une fiche
qui décrit un encadré disparu en avril).

**Regroupement proposé** (pour que 100 dispositions « à inscrire » ne deviennent pas 100 items) : un item par famille
d'écrans, à mener avec la forme que Grégoire choisira, puisque la réécriture touchera ces textes de toute façon.

| Item proposé | Constats |
|---|---|
| Présentation de la démo | C01 à C03, et § 5 |
| Cadre | C04 à C15 |
| Conception | C16 à C34 |
| Évaluation | C35 à C57 |
| Suivi et Labo › Observation | C58 à C70 |
| Archives, Codex et fenêtres système (dont un sous-lot d'accords restés au masculin après le renommage du 5 mai) | C71 à C103 |
| Fiches sans « i » ; écrans à deux aides | § 1.2 ; § 2 |

Plusieurs textes visés ont été validés mot pour mot par Grégoire (la fiche de la démo, `conception-materiel`,
`bibliotheque-fonctionnement`, `construction-echelles`, les encarts de la démo) : « à inscrire » n'y veut pas dire
« à réécrire d'office », mais « à lui soumettre ».

| N° | Écran | Fiche | L. | Extrait | Constat | Preuve dans le code | Cat. | Statut | Disposition proposée | Disposition (lot « points i », 2 déc. 2026) |
|---|---|---|---|---|---|---|---|---|---|---|
| C01 | Entrée dans la démo | `accueil-donnees-demo` | 1239 | « un cours fictif, « Écriture et littérature (Démo) » : 10 étudiant·es, 11 productions … 3 grilles de critères, 2 échelles de performance » | Vrai du premier groupe seulement. Depuis le 22 nov., la démo porte un second cours et un second groupe de 10 (« Par standards ») ; à l'écran, Productions en liste 13, Échelles 4, Grilles 4. Détail en section 5.1. | `js/pack-demo-10.js:6`, `:38-46`, `:10057` ; `js/demo-namespace.js:153-177` ; mesuré au navigateur | 5 | vérifié (mesuré) | à inscrire | **non touché** (la fiche reste) |
| C02 | Entrée dans la démo | `accueil-donnees-demo` | 1239 | « Touche « Explorer » : elle s'ouvre dans Suivi › Groupe » | La fiche s'ouvre après que la personne a touché « Explorer » : elle demande un geste déjà fait. | `js/accueil.js:349-356` | 2 | vérifié (mesuré) | à inscrire | **non touché** (la fiche reste) |
| C03 | Entrée dans la démo | `accueil-donnees-demo` | 1252 | « Le parcours en trois temps » : Modélisation (activer la démo), Pratique guidée (ouvrir une grille de la démo), Autonomie (dupliquer, copie qui reste dans la démo) ; « t'accompagne vers l'autonomie » | Autre sens que les parcours assistés : le panneau « Assistance » nomme quatre temps, où Modélisation = « Je regarde » un modèle dans la démo et Pratique guidée = « Nous faisons » avec son propre matériel. Ce que la fiche appelle Modélisation est le temps « J'explore ». | `js/assistance.js:474-481`, `:30` | 4 | vérifié | à inscrire (les mots sont ceux de Grégoire, 29 oct.) | **non touché** (la fiche reste) |
| C04 | Cadre › Trimestre (bloc Cours) | `cadre-cours-balises` | 77 | « les heures d'enseignement servent de repère de conformité (ce qui est prévu vs ce que ton horaire couvre) » | Le contrôle de l'horaire compare ses périodes à la pondération hebdomadaire, pas au champ « Heures d'enseignement » (lu par la seule jauge de l'Alignement) : en session intensive, l'horaire signale un écart que la fiche dit sans importance. | `js/trimestre-v2-horaires.js:188-211`, `:248-257` ; `js/planification-carte.js:10010-10022` | autre | vérifié | à inscrire (faible) | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C05 | Cadre › Trimestre | `calendrier-trimestre` | 329 | « Jours de cours : génèrent automatiquement les séances » | Aucun réglage « Jours de cours » (#1253) : les séances naissent de l'accordéon « Horaire » (« Séances par semaine »). | `index.html:6232-6233`, `:7151` | 1 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C06 | Cadre › Trimestre | `calendrier-trimestre` | 341 | « depuis un fichier CSV exporté de Clara ou Omnivox » | « Clara » n'apparaît nulle part ; l'écran dit « Excel ou Omnivox » et le lecteur suppose l'ordre des colonnes d'Omnivox. | `index.html:7059` ; `js/trimestre-v2-etudiants.js:1323-1325` | autre | non vérifié (export Clara non éprouvé) | à inscrire (reprendre le mot de l'écran) | **périmé** : la fiche est retirée, le texte part avec elle |
| C07 | Cadre › Trimestre (bloc Cours) | `contexte-cours` | 831 | « Tu peux dupliquer un cours … et verrouiller un cours terminé » | Ni l'un ni l'autre n'existe. | `js/cours.js:313` ; `index.html:6671-6682` | 2 | vérifié | périmé (rien n'ouvre cette fiche : voir l'item des orphelines) | **périmé** : la fiche est retirée, le texte part avec elle |
| C08 | Cadre › Trimestre (bloc Horaire) | `contexte-horaire` | 852 | « Si tu modifies le format horaire, les séances existantes seront recréées » | Le « format horaire » est retiré (remplacé par « Séances par semaine ») ; changer ce nombre garde les saisies. | `index.html:7822-7826`, `:7151` ; `js/trimestre-v2-horaires.js:1223-1261` | 1 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C09 | Cadre › Trimestre (bloc Groupe) | `contexte-groupe-etudiants` | 874 | 6e colonne « Nom du programme » | L'écran annonce la 6e colonne « (vide) » ; une 6e colonne remplie serait prise pour le SA (inférence). | `index.html:7071` ; `js/trimestre-v2-etudiants.js:1342` | autre | vérifié (l'écart de nom ; la perte du SA est une inférence) | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C10 | Cadre › Trimestre (bloc Groupe) | `contexte-groupe-etudiants` | 880 | « automatiquement disponible dans le tableau de bord » | Ancien nom ; la liste sert à tout le Suivi. | `js/config.js:72-82` | 1 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C11 | Cadre › Trimestre (bloc Groupe) | `contexte-groupe-etudiants` | 885 | « Le bouton « Réinitialiser » supprime tous les étudiant·es » | Le bouton s'appelle « Vider la liste » ; la fiche s'atteint depuis Suivi › Étudiant·es, où « Réinitialiser les filtres » ne supprime rien. | `index.html:6980`, `:7806` | 1 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C12 | Cadre › Calendrier | `calendrier-vue` | 363 | titre « Le calendrier des présences » | La page s'appelle « Calendrier scolaire » et montre le trimestre, pas les présences. | `index.html:7346` ; `js/calendrier-vue.js:531-567` | 1 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C13 | Cadre › Calendrier | `calendrier-vue` | 374 | « Les dates en gras ont des présences enregistrées » | Le calendrier ne lit aucune présence : le gras marque tous les jours de cours. L'encart de la démo du même écran dit l'inverse de la fiche. | `js/calendrier-vue.js:312-333` | 2 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C14 | Cadre › Calendrier | `calendrier-vue` | 375 | « Utilise les flèches pour naviguer entre les mois » | Aucune flèche : tous les mois de la session s'affichent ensemble. | `js/calendrier-vue.js:501-509` (relu) | 2 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C15 | Cadre › Calendrier | `calendrier-vue` | 376 | « La date du jour est encadrée » | La date du jour est une pastille pleine ; c'est le jour de cours qui est encadré. | `js/calendrier-vue.js:339-341` | autre | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C16 | Conception › Mon matériel | `conception-materiel` | 158 | « Cet outil range dans Labo Codex une grille d'évaluation » | Omission : l'accueil de Mon matériel offre aussi « Composer ma grille » et « Tes devis ministériels » (28 nov.). | `index.html:4144`, `:4150-4152` | autre | vérifié | à inscrire (texte validé par Grégoire le 19 oct. : la retouche lui revient) | **non touché** (la fiche reste) |
| C17 | Conception › Alignement | `planification-alignement` | 925 | « un objectif sans production liée, une connaissance sans évaluation prévue » | Aucun des deux exemples n'est un signal de la carte (elle signale un objectif sans activité ou sans évaluation, une connaissance hors leçon ou sans activité…). | `js/planification-carte.js:2624`, `:2667`, `:2737`, `:2754`, `:2769`, `:2772` | autre | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C18 | Conception › Productions | `conception-productions` | 141 | « Pour les portfolios, définis d'abord le nombre d'artefacts à retenir (ex. : les 3 meilleurs sur 9) » | Le formulaire de production n'a plus ce champ (bloc portfolio caché) ; le nombre se règle dans Pratiques (carte « Sélection ») ; « les N meilleures » n'est qu'une règle sur trois. | `index.html:4936`, `:5826-5833` ; `js/pratiques/fiche-deux-blocs.js:26` | 2 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C19 | Conception › Productions | `conception-productions` | 145 | « Pense à verrouiller les productions une fois finalisées » | Le verrou d'une production a été retiré le 15 oct. 2026 (#489). | `js/productions-liste.js:307` (relu) ; `js/productions.js:2217-2218` | 2 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C20 | Conception › Productions (fiche) | `objectif-verbes-actifs` | 1006 | « La carte d'alignement (Conception → Alignement) propose une banque de verbes classés par niveau cognitif » | Aucune banque de verbes : la carte offre six niveaux cognitifs par nœud, sans verbes ; aucune « banque de verbes » dans `js/` ni `index.html`. | `js/planification-carte.js:1715-1722` ; recherche sans résultat | 2 | vérifié (absence mesurée) | à inscrire | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C21 | Conception › Grilles ; les six bibliothèques | `bibliotheque-fonctionnement` | 419 | « « Retirer de ce trimestre » : l'élément quitte le menu de l'écran » | La fenêtre des cartes d'alignement (une des six) n'offre pas ce geste ; le commentaire de la fiche (« vrai des six fenêtres ») est faux pour elle. | `js/planification-bibliotheque.js:165-170` | 2 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C22 | Conception › Grilles ; les six bibliothèques | `bibliotheque-fonctionnement` | 428 | « le menu « Tous les dossiers » … « Gérer les dossiers… » … « Classer dans » » | Deux des six fenêtres n'ont pas de dossiers : Cartouches (« Filtrer par grille ») et cartes d'alignement. | `js/cartouches.js:3996-4010` ; `js/planification-bibliotheque.js:220-227` | 2 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C23 | Fenêtre de bibliothèque (5 écrans) | `import-autre-trimestre` | 1815 | « c'est la copie, dans ton trimestre actif, que tu modifies ensuite » | Faux pour deux des cinq fenêtres : échelles et productions importées vont dans la bibliothèque. | `js/echelles.js:1226-1228` ; `js/productions-bibliotheque-ui.js:322-325` | autre | vérifié | à inscrire | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C24 | Fenêtre de bibliothèque (5 écrans) | `import-autre-trimestre` | 1828 | « Une pratique copiée garde le nom de son échelle et de sa grille » | Elle garde l'identifiant (`echelleId`, `grilleId`), pas le nom ; le contrôle compare des identifiants. | `js/pratiques-gestion.js:593-599`, `:609-610` | autre | vérifié (l'identifiant) | à inscrire | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C25 | Conception › Échelles | `construction-echelles` | 201 | « Incomplet (moins de 60 %), Développement (de 60 à 74 %), Maîtrise (de 75 à 84 %) et Étendu » | L'échelle de départ semée a cinq niveaux : « 0 – Aucun » précède Incomplet ; sa propre description dit « Cinq niveaux ». | `js/echelles.js:113-120` (relu), `:424`, `:429` | 5 | vérifié | à inscrire, en question à Grégoire (texte accepté au mot près le 29 nov.) | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C26 | Conception › Échelles | `construction-echelles` | 201 | « Développement (de 60 à 74 %) » | Vrai d'une échelle semée depuis le 29 nov. ; une échelle de départ déjà installée garde D à 65 % (stock). | `js/echelles.js:104-111` ; `RAPPORT-2026-11-29-echelle-de-depart-reussite-60.md` § 7 | 5 | vérifié | à refuser (stock assumé et écrit au rapport du 29 nov.) | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C27 | Conception › Échelles (niveau) | `echelle-plage-notes` | 1122 | « Maîtrise, de 75 % à 89 % » (et « Avec une plage de 75 à 89, le milieu serait 82 », `echelle-valeur-ponctuelle`) | Sur le même écran, `construction-echelles` donne Maîtrise de 75 à 84 %, la borne de l'échelle de départ ; l'exemple (#528, commun aux deux fiches) suit encore l'ancienne. Exemple, pas défaut : c'est la cohérence qui manque. | `js/echelles.js:148-152` ; `js/accompagnement-contenu-popup.js:201` | 5 | vérifié | à inscrire, en question à Grégoire (exemple voulu le 26 août, #528) | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C28 | Conception › Cartouches | `construction-cartouches` | 225 | « Tu peux utiliser les codes de ta grille (ex. : I, D, M, E) » | I, D, M, E sont les codes des niveaux de l'échelle, pas de la grille : la grille donne les lignes, l'échelle les colonnes. | `js/cartouches.js:422-423`, `:445-452` ; `index.html:5386`, `:5395` | autre | vérifié | à inscrire | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C29 | Conception › Pratiques | `construction-pratiques` | 244 | « PAN par standards (STD) … la note vient du meilleur niveau démontré pour chaque cible » | Vocabulaire d'avant le 29 nov. (texte 29 amendé : « d'après les niveaux que l'étudiant·e a démontrés »). Le moteur retient bien le meilleur niveau : c'est un choix de mots, pas une erreur de calcul. Même phrase dans le Conseil du même écran (`index.html:5487` et suiv.). | `RAPPORT-2026-11-29-vue-simple-trois-familles.md:197` ; `js/pratiques/note-cibles.js:13` | 3 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C30 | Conception › Pratiques | `construction-pratiques` | 245 | « PAN par spécifications (SPE) … c'est l'ensemble des cibles atteintes qui détermine la note » | Les spécifications ne comptent pas des cibles : la note vient du nombre de travaux acceptables. Même définition dans le glossaire (`accompagnement-contenu-terme.js:493`). | `js/pratiques/pratique-pan-specifications.js:9`, `:328` ; `js/vue-simple.js:173` | autre | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C31 | Conception › Pratiques (Construction de la note) | `categories-selection-obligatoires` | 1100 | « Sélection — les N meilleures sont retenues pour la note » | Le bloc Sélection a trois règles : les meilleures, les plus récentes, les plus récentes parmi la meilleure moitié (textes du 29 nov.). | `js/pratiques/fiche-deux-blocs.js:26`, `:389-391` | 3 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C32 | Assistant de pratique (fenêtre) | `modal-wizard-pratique` | 1620 | « L'assistant te guide en 8 étapes » | Le total dépend du chemin : 3 depuis un modèle, 5 à 7 ailleurs ; 8 seulement pour une Hybride décrite. | `js/wizard-pratique-v2.js:1257-1271` | 5 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C33 | Assistant de pratique (fenêtre) | `modal-wizard-pratique` | 1620 | « cumulative ou portfolio » ; « cumulative habituelle, portfolio de progression, ou variante » | Vocabulaire d'avant le 27 nov. : le choix se fait entre cinq familles ; « Portfolio de progression » a quitté l'assistant le 28 oct. | `js/wizard-pratique-v2.js:99-100`, `:226-240` | 3 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C34 | Assistant de pratique (fenêtre) | `modal-wizard-pratique` | 1626 | liste « Les 8 étapes » (1. Informations de base … 7. Rétroaction) | Ne correspond plus aux étapes : l'entrée est « Comment veux-tu créer ta pratique ? » ; « Informations de base » vient en avant-dernier ; plus de règle de remplacement (#903) ni d'étape de cartouche. | `js/wizard-pratique-v2.js:91-98`, `:166-168`, `:382-401`, `:786-788` | 1 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C35 | Évaluation › Préparer | `evaluations-importer` | 506 | « Uniformisation DPI : 250 dpi par défaut, ajustable (200, 250 ou 300) » | Le défaut 250 est juste ; à l'écran le réglage s'appelle « Rés. max. » et offre aussi « désactivée ». | `js/travaux-ui.js:42`, `:2341-2344` | 1, 5 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C36 | Évaluation › Préparer | `evaluations-importer` | 509 | « Les PDF sont importés tels quels, sans modification » | Faux pour un PDF qui fait partie d'une remise en plusieurs fichiers : il est refondu page par page en images (#880) ; vrai pour un PDF seul. | `js/travaux-ui.js:5336` ; `js/travaux-import.js:1718`, `:1724` | autre | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C37 | Évaluation › Liste | `evaluations-liste` | 588 | titre « Historique des évaluations » | L'écran s'appelle « Liste des évaluations », sous-onglet « Liste ». | `index.html:8216` ; `js/config.js:85` | 1 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C38 | Évaluation › Liste | `evaluations-liste` | 592 | « liste toutes les évaluations effectuées… consulter, modifier ou supprimer » | La Liste montre toutes les remises attendues (Non reçu, Non évalué…) ; son « Supprimer » met le fichier à la corbeille ; son « Modifier » ouvre l'éditeur de pages. | `index.html:8241-8256` ; `js/liste-evaluations.js:1799-1802`, `:1835-1843`, `:1880-1881` | 2 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C39 | Évaluation › Liste | `evaluations-liste` | 598 | « Par groupe : voir un seul groupe à la fois » | Pas de filtre de groupe : Production, Statut, Recherche, Réinitialiser. | `index.html:8232-8264` (relu) | 2 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C40 | Évaluation › Liste | `evaluations-liste` | 600 | « Par statut : complétées, en cours, à faire » ; « statut « Complété » » | Aucun de ces statuts n'existe : Non reçu, Reçu, Importé, Annoté, Évalué, Non verrouillée, Non évalué, Non associé, trois jetons, Tous les jetons, Remplacée. | `index.html:8239-8256` (relu) | 1 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C41 | Évaluation › Liste | `evaluations-liste` | 611 | « Exporte les résultats filtrés en CSV » | La Liste n'a aucun export CSV ; le seul CSV de notes est « Exporter la synthèse (CSV) », sans les filtres. | `js/export-resultats-finaux.js:199-212` ; `index.html:7599-7600` | 2 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C42 | Évaluation › Annoter | `evaluations-proceder` | 126 | « déjà configurées dans Structure » | L'onglet s'appelle Conception depuis le 5 mai 2026. | `js/config.js:105` ; `index.html:3777` | 1 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C43 | Évaluation › Annoter | `evaluations-annoter` | 521 | « autocollants de rétroaction pédagogique » ; « Utilise les autocollants » | À l'écran, l'outil s'appelle « Tampons ». | `js/travaux-outils.js:530` ; `js/tampons-bibliotheque.js:466` | 1 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C44 | Évaluation › Annoter | `evaluations-annoter` | 528 | « Importe les copies (PDF, JPEG, PNG) par glisser-déposer » | Annoter n'a pas de zone de dépôt : on importe dans Préparer. Les blocs suivants (conseil DA, formats, traitements) décrivent eux aussi Préparer, et doublent `evaluations-importer`. | `js/travaux-ui.js:1153` ; zone de dépôt : `:1045`, `:1097` | 2 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C45 | Évaluation › Annoter | `evaluations-annoter` | 530 | « Clique sur « Annoter » pour activer la palette d'outils » | Un seul geste : le bouton « Annoter » de la rangée ouvre la copie et la palette s'active d'elle-même. | `js/travaux-ui.js:3536`, `:3996`, `:1313-1314` | 2 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C46 | Évaluation › Annoter | `evaluations-annoter` | 532 | « Exporte le PDF annoté ou passe directement à l'évaluation » | Annoter n'offre aucun export ; le PDF annoté sort par Exporter ou par Liste › Actions. | `js/travaux-ui.js:1311-1336`, `:1480-1507` ; `js/liste-evaluations.js:1796` | 2 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C47 | Évaluation › Annoter | `evaluations-annoter` | 537 | « Le DA de l'étudiant (7 chiffres) … format LEA complet » | Jumeau du conseil de `evaluations-importer` (l. 494), déjà divergé : « LEA » contre « Léa », « étudiant » contre « étudiant·e ». | `js/travaux-ui.js:2401` (« LEA »), `:1480` (« Léa ») | autre | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C48 | Évaluation › Annoter | `evaluations-annoter` | 553 | « 250 dpi par défaut, ajustable dans le pipeline (200, 250 ou 300) » | Même constat qu'à la fiche `evaluations-importer`. | `js/travaux-ui.js:42`, `:2341-2344` | 1, 5 | vérifié | à inscrire (avec son jumeau) | **périmé** : la fiche est retirée, le texte part avec elle |
| C49 | Évaluation › Annoter | `evaluations-annoter` | 556 | « Les PDF sont importés tels quels, sans modification » (seconde copie) | Même constat qu'à la fiche `evaluations-importer`. | `js/travaux-ui.js:5336` | autre | vérifié | à inscrire (avec son jumeau) | **périmé** : la fiche est retirée, le texte part avec elle |
| C50 | Fenêtre « Plusieurs fichiers par étudiant » | `fichiers-multiples-familles` | 1566 | « 🟢 Reprise via jeton », « 🔵 Plusieurs fichiers », 📄 🔁 ⏱ 📝 | Ces pastilles n'existent pas dans la fenêtre : badge et tags sont du texte seul. | `js/travaux-doublons-ui.js:122-135`, `:255` | autre | vérifié | à inscrire | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C51 | Fenêtre « Plusieurs fichiers par étudiant » | `fichiers-multiples-familles` | 1575 | « noms identiques mais tailles différentes » | Le tag ne compare que les noms ; deux fichiers identiques à l'octet le reçoivent aussi. | `js/travaux-resolution.js:354-356` | autre | vérifié | à inscrire | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C52 | Fenêtre « Plusieurs fichiers par étudiant » | `fichiers-multiples-familles` | 1582 | « l'action « Réassocier » du sélect Actions » | Le mot est « Réassigner » (« Assigner » sans production) depuis #932. | `js/liste-evaluations.js:1830-1831` (relu) | 1 | vérifié | à inscrire | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C53 | Aperçu PDF (fenêtre) | `modal-apercu-pdf` | 1653 | liste « Options de mise en page » | Elle tait trois des cinq rangées réelles (Contenu, Disposition, Pied de page). | `index.html:12180-12273` | autre | vérifié | à inscrire (avec les trois précédents) | **périmé** : la fiche est retirée, le texte part avec elle |
| C54 | Aperçu PDF (fenêtre) | `modal-apercu-pdf` | 1656 | « Entête … (logo, nom, date) » | L'entête offre trois cases : Code cours, Nom cours, Trimestre. Ni logo ni date. | `index.html:12212-12226` (relu) | 2 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C55 | Aperçu PDF (fenêtre) | `modal-apercu-pdf` | 1657 | « Marges — sur certains documents seulement » | Aucun réglage de marges ; elles sont fixes à 13 mm. | `index.html:12175-12276` ; `js/export-pdf.js:31-36` | 2 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C56 | Aperçu PDF (fenêtre) | `modal-apercu-pdf` | 1662 | « Pour une image annotée trop dense, choisis paysage » | Cette fenêtre ne montre jamais une copie annotée : elle rend consignes, évaluation et rétroaction depuis Conception. | `index.html:5065` ; `js/export-pdf.js:3921` | 2 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C57 | Évaluation › Exporter | `archiver-travaux` | 581 | « Si tu ne vois aucun fichier ici, c'est qu'aucune copie… » | Cas limite : les copies d'élèves retiré·es comptent dans « N fichiers en stock » sans s'afficher. | `js/travaux-ui.js:1418-1422`, `:1431-1433` | autre | vérifié | à refuser (cas limite ; le compte affiché le montre déjà) | **périmé** : la fiche est retirée, le texte part avec elle |
| C58 | Suivi › Groupe (RàI) | `tableau-bord-rai` | 279 | « L'application te laisse définir les seuils dans Labo › Observation » | Ce qui sépare les niveaux 2 et 3 du niveau 1 est le seuil minimal de réussite de l'échelle (Conception › Échelles) ; Labo › Observation ne règle que fenêtre, progression, flèches et défi. | `js/contexte-qualification.js:305-308`, `:315` ; `index.html:11098` | autre | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C59 | Suivi › Groupe | `tableau-bord-apercu` | 791 | titre « Aperçu du groupe (indices A-C-P) » | Ancien nom : l'onglet est « Groupe », la page « Suivi du groupe ». Ce titre sert aussi de lien « Voir aussi » dans trois fiches. | `js/config.js:73` ; `index.html:7371` | 1 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C60 | Suivi › Présences | `suivi-saisie` | 293 | « alimente l'indice d'Assiduité de l'aperçu » | « Aperçu » est l'ancien nom de Suivi › Groupe. | `js/config.js:73` ; `index.html:7371` | 1 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C61 | Suivi › Profils | `profil-etudiant-indicateurs` | 641 | « Une barre par critère de TA grille, dans ton ordre à toi » | Les barres suivent la grille de dépistage choisie dans Labo › Observation, sans les critères SOLO « Aucun ». | `js/profil-etudiant-helpers.js:956-963` | autre | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C62 | Suivi › Profils | `profil-etudiant-indicateurs` | 642 | « La longueur de la barre est la moyenne » ; « La flèche à droite » | Aucune longueur : la barre est un dégradé pleine largeur et la moyenne un point posé dessus ; la flèche est au-dessus du point. | `js/profil-etudiant-sections-affichage.js:3427-3429` | autre | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C63 | Suivi › Profils | `profil-etudiant-indicateurs` | 655 | « Niveau 1 (vert) », « Niveau 2 (jaune) », « Niveau 3 (rouge) » | Les badges RàI sont bleu sarcelle, indigo et violet. | `styles.css:4125-4159` ; `js/tableau-bord-apercu.js:2745` | autre | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C64 | Suivi › Profils | `profil-etudiant-accompagnement` | 683 | « (↗ amélioration, ← détérioration, — plateau) » | Le symbole de l'amélioration est « → » ; « ↗ » appartient au suivi des fondations et au bilan d'intervention. | `js/profil-etudiant-sections-affichage.js:2151-2157` ; `index.html:8834` | autre | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C65 | Suivi › Profils | `profil-etudiant-accompagnement` | 686 | « Exporter un rapport PDF pour un suivi institutionnel ou une rencontre » | Le profil n'exporte aucun PDF : sa section « Rapport » produit un texte avec un bouton « Copier ». | `js/profil-etudiant-rapport.js:240-242` | 2 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C66 | Suivi › Profils (fondamentaux) | `suivi-apprentissage-fondamentaux` | 764 | « Cet encadré surveille la progression… » ; « Chaque pastille représente un artefact évalué » | L'encadré et ses pastilles ont quitté le profil le 17 avril 2026, avec le « i » qui ouvrait cette fiche ; le calcul survit dans Suivi › Groupe. | `git show 6c0e6fcef` (retire `data-aide="suivi-apprentissage-fondamentaux"`, relu) | 2 | vérifié | à inscrire (réécrire pour Suivi › Groupe, ou retirer la fiche et ses deux liens) | **périmé** : la fiche est retirée, le texte part avec elle |
| C67 | Suivi › Profils (fondamentaux) | `suivi-apprentissage-fondamentaux` | 771 | « niveau IDME du score multistructurel : I (insuffisant), D (développement), M (maîtrisé), E (étendu) » | IDME donné comme définition, avec des noms faux : l'échelle de départ dit Incomplet, Développement, Maîtrise, Étendu. | `js/echelles.js:113-167` | 3 | vérifié | à inscrire (avec le précédent) | **périmé** : la fiche est retirée, le texte part avec elle |
| C68 | Labo › Observation (seuils) | `depistage-interpretation` | 892 | titre « Seuils d'interprétation du dépistage » | Dans Labo › Observation, « Seuils d'interprétation » désigne autre chose (les paliers de A et C) ; les valeurs décrites sont sous « Paramètres d'analyse ». | `index.html:8794`, `:8920-8927` | 1 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C69 | Labo › Observation (seuils) | `depistage-interpretation` | 896 | « les couleurs et les alertes dans tout le tableau de bord » | Ancien nom ; l'écran nomme lui-même où ces réglages agissent. | `index.html:8795` (relu) | 1 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C70 | Labo › Observation (seuils) | `depistage-interpretation` | 905 | « le bouton « Restaurer les valeurs par défaut » » | Le bouton s'appelle « Remettre les valeurs par défaut (3 · 10 · 5 · 70) ». | `index.html:8796-8797` (relu) | 1 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C71 | Réglages › Données (carte Archives) | `reglages-reserve` | 1496 | « une nouvelle ligne s'ajoute automatiquement » | Réarchiver un groupe remplace sa ligne ; sous Safari, la ligne n'entre qu'après le « Il y est » de la personne. | `js/reserve.js:719-721`, `:1262`, `:1508-1513` | autre | vérifié | à inscrire | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C72 | Réglages › Données (carte Archives) | `reglages-reserve` | 1497 | « l'archive est ajouté à l'index s'il » ; « l'archive a été produit » | Accords. | (le texte lui-même) | autre | vérifié | à inscrire (langue) | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C73 | Réglages › Données (carte Archives) | `reglages-reserve` | 1507 | « supprime le ZIP toi-même dans le Finder » | Sous Chrome ou Edge, l'archive est un dossier ; le Finder n'existe que sur Mac (sur iPad, l'app Fichiers). | `js/reserve.js:1130-1131`, `:1189-1225` | autre | vérifié (partie iPad : inférence) | à inscrire | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C74 | Réglages › Données (carte Archives) | `reglages-reserve` | 1512 | « change le trimestre actif dans le sélecteur du haut » | Le haut de l'écran ne propose que le groupe-cours ; le trimestre actif se change dans Cadre › Trimestre. | `index.html:3919-3923`, `:6195-6226` | 1 | vérifié | à inscrire | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C75 | Fenêtre « Nouveautés » | `modal-nouveautes` | 1597 | « regroupés par version majeure » | Une entrée par version mineure (1.262, 1.261…). | `js/changelog-data.js:4`, `:27`, `:47` | 5 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C76 | Fenêtre « Nouveautés » | `modal-nouveautes` | 1603 | « Beta 99.41 — version majeure » | Ancien schéma : SemVer depuis le 3 juin 2026 ; l'application affiche « Bêta publique 1.262.0 ». | `js/changelog-data.js:4-6` ; `js/init-inline.js:103`, `:249` | 5 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C77 | Fenêtre « Nouveautés » | `modal-nouveautes` | 1604 | « Change à chaque commit, même pour un correctif mineur » | Le build change à chaque release (`scripts/release.mjs`), pas à chaque commit. | `scripts/release.mjs:98-101`, `:323-325` | 5 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C78 | Fenêtre « Nouveautés » | `modal-nouveautes` | 1610 | « il faut atteindre le bouton « Fermer » pour marquer le build comme vu » | C'est l'ouverture de la fenêtre qui marque version et build comme vus ; « Fermer » n'écrit rien. | `js/init-inline.js:189-209`, `:241-246` | 2 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C79 | Fenêtre « Informations confidentielles » | `modal-confidentiel` | 1672 | « jamais incluses dans les exports partageables (matériel pédagogique, codex data anonymisé) » | Le codex data anonymisé n'existe pas : `anonymise: false` toujours ; le codex data, construit des archives, garde `confidentielEtudiants`. Voir l'en-tête. | `js/codex-data.js:337` (relu) ; `js/reserve.js:95` (relu) ; `index.html:12688-12689` | autre | vérifié | à inscrire, en priorité (confidentialité ; lié à #989) | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C80 | Fenêtre « Informations confidentielles » | `modal-confidentiel` | 1678 | « Parcours — EPGC, redoublement, plan d'accommodement » | La rubrique porte ÉPGC et « Cours antérieur » ; ni redoublement ni plan d'accommodement. | `index.html:12326-12352` (relu) | 1 | vérifié | à inscrire | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C81 | Fenêtre « Informations confidentielles » | `modal-confidentiel` | 1679 | « Notes ponctuelles » | La rubrique s'appelle « Notes personnelles ». | `index.html:12358-12361` (relu) | 1 | vérifié | à inscrire | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C82 | Fenêtre « Informations confidentielles » | `modal-confidentiel` | 1680 | « Portrait — éléments contextuels (langue maternelle, situation particulière, contacts) » | Pas de rubrique Portrait (retirée le 11 sept.) ni de contacts ; les rubriques réelles (Défis particuliers, Diagnostic) ne sont pas nommées. | `index.html:12355`, `:12363-12409` (relu) | 1 | vérifié | à inscrire | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C83 | Fenêtre « Importer les données » | `modal-import` | 1705 | « Pour une fusion intelligente (3-way merge), passe par le Codex » | La fusion 3-way a été retirée le 29 oct. (#1182) ; reste « Fusionner avec un codex… ». | `js/codex.js:48-50` (relu), `:3292-3293` | 2 | vérifié | à inscrire | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C84 | Fenêtre « Importer les données » | `modal-import` | 1705 | « (Réglages > Données > Ouvrir un codex) » ; « passer plutôt par Réglages > Données » | Le bouton « Ouvrir un Codex… » de Réglages › Données ouvre cette même fenêtre : le renvoi tourne en rond. | `index.html:9513` ; `js/import-export.js:1567-1579` | 1 | vérifié | à inscrire | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C85 | Fenêtre « Importer les données » | `modal-import` | 1712 | « .zip : configuration partagée » | « Exporter ma config » produit un .json et un LISEZMOI.txt, pas un .zip. | `index.html:9495` ; `js/import-export.js:4145-4167` | autre | vérifié | à inscrire | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C86 | Fenêtre « Supprimer une ressource » | `modal-suppression-ressource` | 1847 | « Trois cas possibles » | Deux issues ne sont pas dites : remplacer une échelle utilisée (#648) ; retirer une cartouche de la bibliothèque seulement (#647). | `index.html:9818-9826` ; `js/donnees-v2.js:1408-1420`, `:1489-1493` | 2 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C87 | Fenêtre « Supprimer une ressource » | `modal-suppression-ressource` | 1850 | « une grille présente dans la bibliothèque sera retirée de la liste partageable » | Cet avertissement n'existe pas. | `js/donnees-v2.js:1044`, `:1092`, `:1094`, `:1106`, `:1151` | autre | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C88 | Fenêtre « Supprimer une ressource » | `modal-suppression-ressource` | 1851 | « Aucune dépendance (vert) — suppression sécuritaire » | La fenêtre n'a pas d'état vert : sans dépendance, aucun encadré. | `index.html:9804-9816` ; `js/donnees-v2.js:1435-1456` | autre | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C89 | Fenêtre « Extraire un codex data » | `modal-codex-data` | 1736 | « fichiers .reserve.zip » | Les archives s'appellent `archive-<dossier>-<date>.zip` depuis #262 ; l'ancien nom est lu, plus produit. | `js/reserve.js:44-48`, `:1501` | autre | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C90 | Fenêtre « Archiver » | `reserve-versement` | 1287 | « tes archives personnelle locale » ; « Tes archives vit … Elle n'est jamais purgée » ; « l'archive précédent est remplacé » ; « re-verses » | Accords restés au singulier ou au masculin après le renommage du 5 mai (#259) ; « re-verses » est l'ancien verbe. | `index.html:3846` (« Archiver… ») | autre | vérifié | à inscrire (langue) | **périmé** : la fiche est retirée, le texte part avec elle |
| C91 | Fenêtre « Archiver » | `reserve-versement` | 1295 | « Les bibliothèques actives au moment de l'archive (…, tampons) » | Les tampons ne partent pas dans l'archive (`tamponsPersonnalises` est global et hors de la liste). | `js/reserve.js:57-64` (relu), `:888-911` | autre | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C92 | Fenêtre « Archiver » | `reserve-versement` | 1301 | « Si tu re-verses le même groupe-cours, l'archive précédent est remplacé » | Seule la ligne de l'index est remplacée : sous Safari, chaque archivage télécharge un nouveau fichier daté ; sous Chrome ou Edge, les copies précédentes restent dans `travaux/`. | `js/reserve.js:1117-1118`, `:1262`, `:1501` | autre | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C93 | Fenêtre « Archiver » | `reserve-fsapi` | 1321 | « Le mode dépend de ton navigateur, pas de ton appareil » | Le code dit le contraire : l'écriture directe exige `showDirectoryPicker`, absent sur iPad ; l'écran dit « Disponible dans Chrome ou Edge sur Mac ». La fiche se contredit à sa dernière ligne. | `js/reserve.js:281`, `:295`, `:312-314` ; `js/reserve-reglages.js:164` | autre | vérifié (Chrome sur iPad non essayé) | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C94 | Fenêtre « Archiver » | `reserve-fsapi` | 1327 | « tu choisis ton dossier d'archives une seule fois » | Par défaut, le dossier n'est retenu que jusqu'à la fermeture de la page (préférence de mémorisation décochée par défaut). | `js/securite-prefs.js:38-41` ; `js/reserve.js:330-338` ; `index.html:9458-9462` | 5 | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C95 | Fenêtre « Archiver » | `reserve-fsapi` | 1333 | « les archives est compatible avec les deux flux » | Accord. | (le texte lui-même) | autre | vérifié | à inscrire (langue) | **périmé** : la fiche est retirée, le texte part avec elle |
| C96 | Fenêtre « Ouvrir une archive » | `reserve-ouvrir-versement` | 1348 | « consulter un archive archivée » ; « tu en choisis un » ; « L'archive original n'est jamais modifié » | Accords. | (le texte lui-même) | autre | vérifié | à inscrire (langue) | **périmé** : la fiche est retirée, le texte part avec elle |
| C97 | Fenêtre « Ouvrir une archive » | `reserve-ouvrir-versement` | 1354 | « … pratiques de notation, tampons personnalisés » | La section des tampons existe à l'ouverture mais restera vide : aucune archive actuelle n'en contient. | `js/reserve-ouvrir.js:299-301`, `:770` ; `js/reserve.js:57-64` | autre | vérifié | à inscrire (avec les tampons ci-dessus) | **périmé** : la fiche est retirée, le texte part avec elle |
| C98 | Fenêtre « Ouvrir une archive » | `reserve-types-ressources` | 1375 | titre « Les six types de ressources réimportables » | Le sixième type, les tampons, n'arrive jamais (même cause). | idem | autre | vérifié | à inscrire (même item) | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C99 | Fenêtre « Ouvrir une archive » | `reserve-types-ressources` | 1396 | « l'item est marqué « référence manquante » en orange » | Ce libellé n'existe pas : l'item porte « grille manquante » ou « échelle manquante ». | `js/reserve-ouvrir.js:899`, `:938-943` | 1 | vérifié | à inscrire | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte |
| C100 | Fenêtre « Ouvrir une archive » | `reserve-copie-double` | 1412 | « recopiés avec un nouvel identifiant et le suffixe « — copie » dans le nom » | Le suffixe n'est posé que sur un champ `nom` : une production (qui porte un `titre`) garde son titre, d'où deux productions de même nom. L'étiquette de la case promet la même chose. | `js/reserve-ouvrir.js:1052`, `:313` ; `index.html:12573-12575` | autre | vérifié (suppose qu'une production n'a pas de `nom`) | à inscrire | **périmé** : la fiche est devenue une infobulle, qui ne reprend pas ce texte ; ⚠ l'infobulle déjà en place sur la case (`reserve-ouvrir-toggle-copie`) dit encore « le suffixe « — copie » » : **inscrit** au rapport du lot |
| C101 | Fenêtre « Ouvrir une archive » | `reserve-ref-manquante` | 1438 | « puis reviens ouvrir celui-ci » | Accord (« celle-ci »). | (le texte lui-même) | autre | vérifié | à inscrire (langue) | **périmé** : la fiche est retirée, le texte part avec elle |
| C102 | Fenêtre « Ouvrir une archive » (panneau contenu) | `reserve-contenu-versement` | 1455 | « en mémoire seulement — rien n'est ajouté à ton application » | Ouvrir un fichier ZIP inscrit déjà l'archive dans l'index local, avant tout réimport (la fiche `reglages-reserve` le dit, l. 1497). | `js/reserve-ouvrir.js:165-167`, `:180-229` ; `js/reserve.js:1260-1266` | autre | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |
| C103 | Fenêtre « Ouvrir une archive » (panneau contenu) | `reserve-contenu-versement` | 1470 | « L'archive est figé … pas répercutées dans le ZIP » | Accord ; et une archive faite sous Chrome ou Edge est un dossier, pas un ZIP. | `js/reserve.js:1130-1131` | autre | vérifié | à inscrire | **périmé** : la fiche est retirée, le texte part avec elle |

**Pistes infirmées** (soupçonnées au départ, le code les dit justes ; elles ne sont pas des constats) :
`evaluations-proceder`, prévisualiser avant de copier (`js/travaux-ui.js:5963`, `:5985-5996`) ; `archiver-travaux`, les deux
modes d'export (`:1435-1508`) ; `fichiers-multiples-examiner`, « restaurable 30 jours » (`js/travaux-stockage.js:1013`) ;
`construction-grilles`, la page d'Aide « Les critères algorithmiques » (`index.html:10520`) et les couleurs du total
(`js/grilles.js:1262`, `:1517`) ; `construction-echelles`, les bornes 60, 75 et 85 (`js/echelles.js:120-170`, relu) ;
`construction-pratiques`, « Cinq pratiques », « commence par CUM », « évaluations sommatives » (texte R13 accepté le 28 nov.) ;
`planification-alignement`, « Décloner », « Inspecteur », la visée formative ou certificative ; `suivi-saisie`, le bouton
qui marque tout le monde présent et les trois états ; `calendrier-trimestre`, la pratique de notation comme réglage du
Cadre ; `suivi-liste`, l'onglet Cadre ; `interventions-planification`, ses neuf affirmations ; `depistage-interpretation`,
les défauts 10 et 5 ; `cadre-cours-balises`, (2 + 2) × 15 et les unités ; `reserve-contenu-versement`, « Anonymiser les
noms » ; `modal-codex-data`, l'empreinte SHA-256 en fin de fichier ; `modal-export-preview`, ses cinq affirmations ; et
les chiffres du premier groupe de la démo.

---

## 4. La typographie : les tirets cadratins

**Compté en chargeant le catalogue tel que l'application le charge** (Node, objet `window` minimal, puis lecture de
chaque titre, titre de bloc, contenu, élément de liste et libellé de bouton) :

- **113 tirets cadratins dans les textes affichés**, répartis dans **110 chaînes** et **37 fiches sur 65** ;
- 17 autres dans les commentaires ; 130 au total dans le fichier, sur les 127 lignes que donnait le mandat (trois
  lignes en portent deux) ;
- l'usage : **67** séparent un terme de sa définition en tête d'un élément de liste (« Niveau 1 — Universel »,
  « Chrome ou Edge — tu choisis… ») ; **45** ouvrent une incise ou une reprise dans une phrase (« … travail personnel
  inclus », « … pas simplement d'améliorer une note ») ; **1** est dans un titre de fiche
  (« Assistant de configuration — Pratique de notation », l. 1616) ;
- les plus chargées : `interventions-planification` (9), `profil-etudiant-indicateurs` (8), `modal-wizard-pratique`
  (8), `fichiers-multiples-familles` (7), `construction-pratiques` et `reserve-types-ressources` (6 chacune).

Hors des fiches, même convention : chaque encart de la démo s'affiche « **Titre** — texte », le tiret étant posé par le
gabarit lui-même (`js/guidage-demo.js:115`, `'\u2014'`), soit 17 encarts.

Rien n'est corrigé. Le compte se refait par `node` sur le fichier (le script tient en vingt lignes).

---

## 5. La présentation de la démo, en trois couches (et une quatrième)

**Ce qui a été mesuré au navigateur** (Chromium, profil vierge, entrée par la fonction du bouton « Explorer »,
`explorerDonneesDemo`, `js/accueil.js:346-358`) :

- la démo s'ouvre sur **Suivi › Groupe**, et la fiche « Données démo » **s'ouvre par-dessus** (première entrée
  seulement, préférence `aideDemoVue`) ;
- en **portrait (820 × 1180)**, la fenêtre fait 500 × 768 px, couvre **40 %** de l'écran, et son texte (1 296 px de
  haut) défile dans une zone de 708 px : on en voit un peu plus de la moitié sans défiler ;
- **couché (1180 × 820)** : 500 × 552 px, 29 % de l'écran, zone de texte de 492 px (38 % du texte visible) ;
- le sélecteur de l'en-tête offre **deux groupes de démonstration** : « 601-101 · gr. demo » et
  « 601-998-DM · gr. 00003 » (le troisième groupe, « Par standards », versé par `js/demo-namespace.js:153-177` et
  `:307-345`) ; l'écran ouvert est le premier (« 10 personnes ») ;
- sous la fiche, l'encart « Groupe » est déjà en place, et **une notification** s'affiche en bas de l'écran (voir la
  quatrième couche).

### 5.1 La fiche `accueil-donnees-demo` (l. 1232-1276)

| Ce que dit la fiche | État à la 1.262.0 | Preuve |
|---|---|---|---|
| « un cours fictif, « Écriture et littérature (Démo) » : 10 étudiant·es, 11 productions (1 portfolio, 9 artefacts et une évaluation terminale), 101 évaluations, 32 dates de présences (du 25 août au 10 décembre), 3 grilles de critères, 2 échelles de performance, 9 cartouches et une carte d'alignement » (l. 1239) | **Vrai du premier groupe seulement.** Le pack en porte un second depuis le 22 nov. : un **second cours** (« Lire et écrire par cibles (Démo) »), **10 autres étudiant·es**, 2 productions, une échelle, une pratique « Par standards », 5 cibles, 49 inscriptions. À l'écran, Productions liste **13** productions, Échelles **4** (dont l'échelle de départ de l'application), Grilles **4** (dont la grille de départ) | `js/pack-demo-10.js:6`, `:38-46`, `:10057` ; mesuré au navigateur ; chiffres du premier groupe vérifiés un à un dans le pack (10 ; 11 ; 101 ; 32 dates du 2025-08-25 au 2025-12-10 ; 3 ; 2 ; 4+4+1 cartouches ; carte à 17 nœuds et 12 liens, `js/demo-namespace.js:40`) |
| « Touche « Explorer » : elle s'ouvre dans Suivi › Groupe » (l. 1239) | La fiche s'ouvre **après** que la personne a touché « Explorer » : elle lui demande un geste déjà fait | `js/accueil.js:349-356` |
| « Le parcours en trois temps » : **Modélisation** = activer la démo ; **Pratique guidée** = ouvrir une grille de la démo, en lecture seule ; **Autonomie** = dupliquer une grille, copie qui « reste dans la démo » (l. 1251-1257) | **Autre sens que les parcours assistés.** Le panneau « Assistance » présente « Apprendre l'application, en quatre temps » : 1. J'explore (la démo, seul), 2. Je regarde (= Modélisation : un modèle avec le matériel de la démo), 3. Nous faisons (= Pratique guidée : **avec mon propre matériel**), 4. Je fais (en autonomie). Ce que la fiche appelle Modélisation est le temps 1 ; sa Pratique guidée et son Autonomie se passent dans la démo, ce que le panneau réserve aux vraies données | `js/assistance.js:474-481` ; `js/assistance.js:30` (« Modélisation » et « Pratique guidée » écrits sous les boutons) |
| « Ce matériel … t'accompagne vers l'autonomie, selon l'enseignement explicite » (l. 1248) | Même vocabulaire, même écart | idem |
| « Dupliquer pour créer ma grille » ; « Inspiré de Grille-5 FR-HOLIS-20 H26 par Labo Codex » ; « Quitter la démo » dans le bandeau vert ou dans le menu en haut à droite | Vrais (libellés présents) | `js/grilles.js:5939` ; `js/pack-demo-10.js` (grille « Grille-5 FR-HOLIS-20 H26 ») ; `js/demo-activation.js:12` |
| `voirAussi` : `construction-objectifs-reflexion` | Ce lien est le **seul** accès à cette fiche | § 1.2 |
| (aucun « i ») | La fiche **ne se rouvre plus** après la première entrée : son seul ouvreur est l'ouverture automatique, sa case de l'accueil est partie le 7 nov. | `js/accueil.js:350-356` ; recherche de la clé dans tout `js/` et `index.html` |

### 5.2 Les encarts de `js/guidage-demo.js` (`GUIDAGE_TEXTES`, 17 encarts)

Les encarts s'insèrent en tête de chaque sous-section tant que la démo est active (`afficherGuidageDemo`,
`js/navigation.js:679-680`). Mesuré au navigateur : les 17 paraissent. N'en ont pas : Cadre › Trimestre, Conception ›
Mon matériel et Pratiques, Évaluation › Tableau de notation, Suivi › Rencontres, et le Labo hors Modélisation.

| Encart | Encore vrai | Plus vrai, ou à préciser | Double une bulle de « Découvrir » ? |
|---|---|---|---|---|
| Groupe | les indices A, C, P ; « Détails » ; le clic vers le profil | « des 10 étudiant·es de la démo » : vrai du groupe affiché, mais la démo en compte deux groupes de 10 | **Oui, mot pour mot ou presque** : bulles 1 et 2 (« La classe est fictive : dix étudiant·es » ; « Touche « Détails » » ; « son profil rassemble… »). **Mesuré : l'encart et la bulle sont à l'écran en même temps** (`js/parcours-decouvrir.js:228-248`) |
| Étudiant·es | rangée, filtres, recherche | (sans objet) | non |
| Profils | « Productions », « Engagement ACP », « Progression temporelle ACP », « Développement des habiletés », « Accompagnement », « + Nouvelle intervention » existent | (sans objet) | **en partie** : bulles 3 et 4 font ouvrir « Accompagnement » |
| Interventions | « Planifier une intervention » | « La démo n'en contient aucune » : non vérifié pour le troisième groupe | non |
| Calendrier | (sans objet) | **Contredit la fiche du même écran** : l'encart dit « tous les mois du trimestre d'un coup » et « les couleurs disent le type de journée et les échéances, pas les présences » ; la fiche `calendrier-vue` dit « les dates en gras ont des présences enregistrées » et « utilise les flèches pour naviguer entre les mois » (l. 373-376 ; voir constats) | non |
| Présences | « Date du cours », « Confirmer la séance », 32 dates du 25 août au 10 décembre ; concorde avec la fiche `suivi-saisie` (son bouton « tout le monde présent » existe, lecture déléguée) | (sans objet) | non |
| Liste | filtres « Production » et « Statut », recherche, « 101 évaluations » (premier groupe) | (sans objet) | non |
| Préparer | « Retirer les copies » (bandeau vert) | (sans objet) | **en partie** : bulle « Évaluer » posée sur Préparer |
| Annoter | « Actions ▾ », « Annoter », « Évaluer », « tampons » | (sans objet) | non |
| Exporter | « Export Léa » | (sans objet) | non |
| Grilles | « La démo en a 3 » : vrai du pack ; « deux toutes holistiques, une avec un critère algorithmique (« Français écrit ») » : vrai | à l'écran, le menu en liste **4** (la « Grille de départ » de l'application s'y ajoute) | non |
| Échelles | niveaux I, D, M, E ; niveau 0 « Aucun » | « **La démo en a 2** » : le menu en liste **4** (« Échelle de départ – Par standards », du troisième groupe, et « Échelle de départ (IDME) », de l'application) | non |
| Cartouches | « La démo en a 9, liées à ses 3 grilles » : vrai | (sans objet) | non |
| Productions | portfolio, 9 artefacts, évaluation terminale | « **La démo en a 11** » : l'écran en liste **13** ; les deux du troisième groupe y sont « rangées sous 601-998-DM » | non |
| Animation | « Questions flash », « Tirage au sort », « Équipes » | (sans objet) | non |
| Alignement | « Écriture et littérature (démo) », 17 nœuds, 12 liens, bouton « Guide » : vrais | (sans objet) | non |
| Modélisation (Labo) | « + Ouvrir » | Le **titre** emploie « Modélisation » pour l'outil de projection du Labo, troisième sens du mot dans l'application (avec le temps des parcours et le premier temps de la fiche) | non |

### 5.3 Le parcours « Découvrir » (`js/parcours-decouvrir.js`)

Huit bulles, textes du 16 nov. réécrits avec Grégoire. Il ouvre la démo par `activerModeDemo` (`:16-19`), pas par
`explorerDonneesDemo` : **la fiche « Données démo » ne s'ouvre donc pas pendant ce parcours** (lu dans le code ; mesuré :
aucune fiche ouverte à la première bulle). En revanche, **les encarts restent affichés sous les bulles** : rien ne les retire
pendant un parcours (seuls appelants : `js/navigation.js:679-680` et la sortie de démo, `js/demo-activation.js:637-638`).
Les chiffres de ses bulles (« dix étudiant·es », « 84 % », « 93 % ou plus ») sont jugés par un banc
(`tests/integration/parcours-1-et-2-2026-11-08.spec.js`, d'après l'en-tête du fichier ; non relancé ici).

### 5.4 Une quatrième couche, que le mandat ne nommait pas

À l'entrée dans la démo, Suivi affiche en bas de l'écran le jalon « croisement-observation » de `js/transitions.js`
(l. 96-104) : « **Tes premières évaluations sont enregistrées. Le tableau de bord commence à se remplir.** Les indices A-C-P
et les premiers patterns d'apprentissage apparaissent. Tu peux maintenant observer la progression de ton groupe. »
Mesuré (capture). Dans la démo, la personne n'a rien enregistré, et « tableau de bord » est l'ancien nom de Suivi › Groupe.
Le jalon voisin (`espace-pret`) a un `messageDemo` ; celui-ci n'en a pas. **Disposition proposée : à inscrire** (hors des
fiches, mais c'est le premier texte que lit quelqu'un qui découvre la démo, avec la fiche).

### 5.5 Dispositions proposées pour la présentation de la démo

- **Les chiffres** (fiche, encarts Productions, Échelles, Grilles, Groupe) et **les trois temps de la fiche** : **à
  inscrire**, en un item « présentation de la démo » (constats C01 à C03 du tableau). Les mots de la fiche
  et des encarts sont ceux de Grégoire (29 oct.) : la réécriture lui revient.
- **L'encart Groupe sous la bulle 1 de « Découvrir »** : **à inscrire** dans le même item (deux voix disent la même chose
  au même endroit ; laquelle se tait est une décision de forme).
- **L'encart Calendrier contre la fiche `calendrier-vue`** : l'encart est juste, c'est la fiche qui se trompe (constats
  du tableau) ; pour l'encart, **à refuser** (rien à changer).
- **La fiche qui ne se rouvre plus** : **à inscrire**, en question à Grégoire (la rendre joignable, ou la laisser à la
  seule première entrée).
- **Le jalon de `js/transitions.js`** : **à inscrire** (§ 5.4).
- **« Modélisation », titre de l'outil du Labo** : **à refuser** (motif : c'est un libellé d'onglet de `js/config.js`,
  zone protégée, hors des aides ; le signaler suffit).

---

## 6. Le gabarit : la fenêtre d'aujourd'hui, et ce que le moteur des parcours sait déjà faire

Légende : **(F)** lu dans le code ou mesuré ; **(I)** inférence ; **(S)** supposition. Étude, pas proposition : la forme se
décidera avec Grégoire.

### 6.1 La fenêtre d'aujourd'hui

- **Module (F).** `afficherAideContextuelle`, `js/accompagnement.js:925-970`. Les blocs sont rendus en HTML par
  `rendreSectionAide` (`:837-859`), les termes du glossaire soulignés par `enrichirTermesGlossaire` (`:872-876`), les liens
  « Voir aussi » ajoutés en pied (`:878-891`) ; un lien « Voir aussi » remplace le contenu sur place (`:1095-1100`).
- **Second système (F).** Le « Conseil » (`afficherPopupPrimo`, `:987-1028`) recopie le `innerHTML` d'un bloc caché de la
  page, titre fixe « Conseil ». Une icône `.primo-aide` dont la cible n'existe pas mais qui nomme une clé du catalogue ouvre
  la fiche à la place (`:1046-1065`, relecture de Cowork du 17 oct.).
- **Position et taille (F).** Fixe, centrée, 90 % de large plafonné à 500 px (`css/accompagnement.css:340-355`) ; hauteur
  plafonnée à 80vh avec défilement, et corps plafonné à 60vh qui défile aussi (`:587-605`) : deux conteneurs qui défilent
  l'un dans l'autre (I). Le « Conseil » n'a pas de plafond de hauteur.
- **Le voile (F).** Noir à 50 % sur tout l'écran (`css/accompagnement.css:461-471`) ; aide à 10001/10002, « Conseil » à
  9999/10000 ; l'étage monte à 100010-100012 quand le « i » vit dans une couche plus haute (`placerLEtageDeLAide`,
  `:917-923`).
- **Ce qui la ferme (F).** Le ×, un toucher sur le voile, Échap, la désactivation de l'aide dans les pages.
- **Ce qu'elle bloque (F).** `body.style.overflow = 'hidden'` (`:965`), `aria-modal="true"` (`:950`), piège du Tab (aide
  seulement, pas « Conseil », `:1118-1130`). L'écran dont elle parle reste visible sous le voile mais ne se touche plus, et
  la page ne défile plus (I, cohérent avec la mesure : `overflow: hidden` relevé sur `body`).
- **iPad (F pour le CSS, mesuré sous Chromium aux dimensions de l'iPad Air).** Aucune media query ne touche la fenêtre
  entre 600 et 1180 px (la seule est `max-width: 600px`, `css/accompagnement.css:735-747`). Largeur 500 px dans les deux
  orientations. Portrait : 40 % de l'écran pour la fiche de la démo, texte visible à 55 % ; couché : 29 %, texte visible à
  38 % (section 5). Le clavier virtuel n'est pas géré (pas de `visualViewport`) (F) ; son effet réel sur Safari : **non
  vérifié**.
- **Défaut relevé en passant (F pour l'ordre, I pour l'effet).** `afficherAideContextuelle` met le focus sur le ×, **puis**
  retient `document.activeElement` comme déclencheur (`:967-969`) : à la fermeture, le focus revient au × caché, pas au « i ».
  Le « Conseil » le fait dans le bon ordre (`:1021`). Disposition proposée : **commenter et oublier** tant que la forme
  n'est pas décidée, puis le régler dans le lot qui la change (aucun symptôme vécu).
- **Les icônes sont cachées quand l'aide dans les pages est éteinte (F)** : `display: none !important` hors de
  `body.tour-guide-actif` ou `aide-contextuelle-active` (`css/accompagnement.css:330-337`, `:552-566`). Voir le premier défaut en
  tête du rapport.
- **Pendant un parcours (F).** Le « i » reste offert (`js/accompagnement.js:211-213`) et sa fenêtre (10002) couvre la bulle
  du parcours (9002, `css/parcours.css:112`).

### 6.2 Ce que le moteur des parcours sait déjà faire (`js/parcours-moteur.js`)

- **Non bloquant (F).** Le voile percé de trous a été retiré le 10 nov. : « la page reste lisible et touchable partout »
  (`:5-8`). La bulle est un `role="dialog"` avec `aria-modal="false"` (`:705-711`) ; flèches et contour en
  `pointer-events: none` (`css/parcours.css:45`, `:72`).
- **Ancrage (F).** La bulle se pose **loin** de ce dont elle parle, au bord de l'écran, et une flèche fait le lien
  (`:13-15`, `placerBulleLoin` `:2739`, `placerBulle` `:2072`) ; sans cible, au centre (`:2123-2131`).
- **Rester dans l'écran (F).** Hauteur limitée à l'écran utile (`poserFilet` `:2141`, `cadreUtile` `:1916`), largeur portée
  à 520 px au besoin (`:2091`), pagination « 1/3 » au-delà de dix lignes (`:241`, `:795-811`), flèche vers le bord quand la
  cible est hors écran (`:1775`), aucune flèche vers ce qui est caché ou couvert (`visible` `:266`, `seVoit` `:2336`),
  défilement vers la cible (`amenerDansLaVue` `:675`).
- **Rotation, redimensionnement, clavier (F).** Écoute `resize`, `scroll` et `visualViewport` (`:2940-2946`), sonde la page
  toutes les 120 ms (`:2949`), bascule en forme téléphone sous 500 px (`:2472`), tient compte du clavier (`basVisible`
  `:654-659`), ne bouge pas pendant un pincement (`:600-604`).
- **Hors parcours (F).** Un usage existe déjà sans parcours : la carte de `js/materiel-aide.js:195-210` (options `sansRang`,
  `sansEchap`, `verifier`), sans liste d'étapes ni appel à `Assistance`. Le moteur n'écrit rien dans le stockage (recherche).
- **Une bulle ancrée plus légère existe aussi (F).** `basculerBulleAncree` (`js/accompagnement.js:389-414`) : se pose sous
  son ancre, se retourne au-dessus faute de place, texte seul, `pointer-events: none`, 270 px ; un seul appelant
  (`js/evaluation-chargement.js:1082`).

**Ce qui se réemploie tel quel :** la bulle du moteur en mode `sansRang` (hauteur, pages, déplacement, rotation, clavier) ;
`basculerBulleAncree` pour un texte court sans lien ; `niveauDEmpilement` et `placerLEtageDeLAide`, indépendants de la
forme ; le catalogue lui-même, ses « Voir aussi » et l'enrichissement du glossaire, tant que le rendu reste du HTML.

**Ce qui demanderait du code :**
- le **contenu riche** : le moteur n'écrit que du texte (`textContent`, `:784`, `:818`) ; encadrés, listes, termes du glossaire
  et boutons d'action (5 fiches en portent un) ne passent pas tels quels ;
- une bulle **collée au « i »** : le moteur éloigne sa bulle de la cible par principe, et `basculerBulleAncree` ne prend ni ×
  ni lien ;
- l'**ouverture hors parcours** sans que `ParcoursMoteur.actif()` devienne vrai, et le **retour du focus** au « i » ;
- un **niveau d'empilement** au-dessus des fenêtres de bibliothèque (10000) et de l'aperçu (99999) : la bulle est à 9002 ;
- **aucun défilement imposé** à l'ouverture (le moteur amène la cible dans la vue, `:2837`).

**Ce qui paraît risqué (I) :**
- **la collision avec un parcours** : passer par `lancer` fermerait un parcours en cours sans `surQuitter` (`:2926`) ; et tant
  que `actif()` est vrai, plusieurs écrans changent de comportement (survol et flèches muets, avis des cartouches retenu,
  `js/cartouches.js:1081` ; notifications déplacées, `js/utils-notifications.js:191` ; éléments cachés, `css/parcours.css:322`,
  `:514-520`) ;
- **l'accessibilité** : sans `aria-modal` ni piège du focus, l'ordre de tabulation est à écrire ; les `.primo-aide` sont des
  `<span>` sans `tabindex` ni rôle (`index.html:4595` et suiv.), déjà hors d'atteinte au clavier (F) ;
- **la longueur** : 10 fiches dépassent 200 mots, 4 dépassent 300, la plus longue 369 (`cadre-cours-balises`) ; à 380 px de
  large, plus de trois pages de dix lignes ;
- **le coût** de la sonde à 120 ms tant que la bulle reste ouverte ;
- **le z-index** : un « i » logé dans une bibliothèque ou l'aperçu ouvrirait une bulle dessous.

---

## 7. Trouvailles hors du périmètre

Relevées en chemin, aucune corrigée. Chacune porte l'issue que je propose parmi les trois de `CLAUDE.md` (corriger
maintenant, inscrire et continuer, commenter et oublier) ; aucune n'est « corriger maintenant », ce mandat étant en
lecture seule. Les deux défauts en ligne sont en tête.

| Trouvaille | Statut | Issue proposée |
|---|---|---|---|
| Le jalon « croisement-observation » parle d'évaluations enregistrées et de « tableau de bord » à l'entrée dans la démo (`js/transitions.js:96-104`, § 5.4) | vérifié, mesuré | inscrire (avec la démo) |
| Les noms de familles hors du vocabulaire arrêté, à l'écran : menu « Type de pratique » (« PAN-Spécifications », « PAN-Dénotation », `index.html:5561-5566`) ; assistant (« PAN – Spécifications (SPE) », « PAN – Dénotation (DEN) », `js/wizard-pratique-v2.js:232-237`, `:453`) | vérifié (lecture déléguée) | inscrire |
| Le glossaire porte la même définition fausse des spécifications que C30 (`js/accompagnement-contenu-terme.js:493`) | vérifié (lecture déléguée) | inscrire (avec C30) |
| Le bouton de Labo › Observation promet « (3 · 10 · 5 · 70) » ; depuis le 27 nov., le défi suit le seuil de maîtrise (75 sur l'échelle de départ) (`index.html:8797`, relu ; `js/preferences-v2.js:519-521`). Le libellé est figé dans le titre d'un banc (`tests/unit/sentinelle-823-fenetre-analyse-rebranchee.test.js:253`) | vérifié | inscrire |
| Anciens noms hors des fiches : « Aide : format horaire » (`index.html:7105`) ; « Aperçu » (`index.html:8978`, `:11079`, `:11572`) ; « tableau de bord » (`js/accompagnement-contenu-hover.js:174`) ; « Telecharger » sans accent (`js/profil-etudiant-sections-affichage.js:4382`) | vérifié (lecture déléguée) | inscrire |
| Les mêmes accords au masculin hors des fiches : « Choisir le dossier de ma archives… », « Chargement de les archives… », « Aucune archive détecté » (`js/reserve-ouvrir.js:601`, `:616`, `:647`) ; « Les archives sont téléchargés » (`js/reserve-reglages.js:161`) | vérifié (lecture déléguée) | inscrire (avec le sous-lot d'accords) |
| L'import des élèves ignorerait la 7e colonne (SA) dès que la 6e n'est pas vide (`js/trimestre-v2-etudiants.js:1342`) : un fichier fait selon la fiche (C09) entrerait sans SA | inférence, non exécutée | inscrire après mesure ; pour le stock, mesurer sans réparer d'office |
| Le codex data ne lirait les bibliothèques que sous leurs anciennes clés sans trimestre : `bibliotheques` sortirait vide (`js/codex-data.js:191-206`) ; même défaut corrigé ailleurs par #953 | inférence, non éprouvée | inscrire après mesure |
| Sous Chrome ou Edge, la préférence de mémorisation décochée (défaut), « Ouvrir une archive » redemanderait le dossier même juste après un archivage (`js/reserve.js:510-513` ; `js/reserve-ouvrir.js:534-541`) | inférence, non éprouvée | inscrire après mesure |
| Une reprise importée par « Jeton de reprise » ne recevrait jamais le suffixe `_-_Jeton_` que la famille « Reprise via jeton » lit dans le nom (`js/travaux-ui.js:2316` ; `js/travaux-doublons-ui.js:116`) | inférence, non éprouvée | inscrire après mesure |
| Le focus revient au × caché à la fermeture d'une fiche, pas au « i » (`js/accompagnement.js:967-969`, relu) | vérifié (ordre), effet inféré | commenter et oublier, puis régler avec la forme |
| « Autocollants : » dans `afficherRevisionExport`, que rien n'appelle (`js/travaux-export-pdf.js:1132`) | vérifié (lecture déléguée) | commenter et oublier (ou retrait sous la règle zéro-dette) |
| `prod.regles.nombreARetenir` affiché (`js/productions.js:309`, `:3209`) mais écrit par aucun écran | vérifié (lecture déléguée) | commenter et oublier |
| `formatsAcceptesLibelle` existe en double (`js/accompagnement-contenu-popup.js:28-32` ; `js/travaux-ui.js:923-927`) et la fiche l'évalue une seule fois, au chargement | vérifié | commenter et oublier |
| Le sélecteur de l'en-tête affiche « 601-101 · gr. 0demo » dans la démo, là où la carte dit « gr. demo » (capture) | vu à l'écran, cause non cherchée | inscrire après mesure |

**À préserver lors d'une réécriture** : des sentinelles relisent certains textes du catalogue mot pour mot
(`tests/unit/sentinelle-1002-mots-clos.test.js:155-163` pour deux phrases de `reglages-reserve` ;
`tests/unit/sentinelle-aide-2026-10-28-lot-2d.test.js:240` pour le titre de `modal-export-preview` ;
`tests/unit/sentinelle-guidage-demo-2026-10-29.test.js` pour les encarts de la démo). En tout, **38 fichiers de
`tests/unit/`** lisent `js/accompagnement-contenu-popup.js` (recherche) : à passer en revue avant le lot qui réécrira.

---

## 8. Ce que j'ai supposé, et ce que je n'ai pas pu vérifier

**Supposé :**
- « Orpheline » = aucun « i », lien ni ouverture automatique ; un lien « Voir aussi » compte comme un accès indirect.
- « Écran à deux aides » = deux icônes ou plus au même niveau (le titre), ou deux aides sur le même sujet ; les « i » de
  champ ne comptent pas.
- La « dernière retouche » est celle d'une ligne quelconque de la fiche ; elle ne dit pas que la fiche a été relue.
- Les mots sont comptés dans les textes affichés, HTML retiré ; un nombre compte pour un mot.
- Les comptes d'icônes et les mesures de la démo valent pour un profil vierge, aide dans les pages **allumée à la main**
  (voir le premier défaut), sous Chromium aux dimensions de l'iPad Air (820 × 1180 et 1180 × 820) : ni Safari, ni un
  appareil.
- La numérotation des sections suit celle du mandat ; l'ordre suit sa demande (tableau, constats, puis 5 et 6), les
  sections 2 et 4 prenant leur place numérique.
- Les dispositions sont des propositions ; le regroupement en sept items aussi.

**Pas pu vérifier :**
- Le comportement réel sous Safari et sur l'iPad : la valeur de `vh`, le défilement du fond malgré `overflow: hidden`, le
  toucher d'un `<span class="primo-aide">`, le clavier virtuel.
- La date d'apparition du premier défaut, et son comportement sous Safari.
- Un export de Clara (C06, le seul constat non vérifié).
- Ce que la date d'échéance fait aux instantanés (« suivis longitudinaux », `echeance-indices`, l. 1041) : l'indice C
  affiché ne la lit pas (`js/pratiques/pratique-configurable.js:705-747`, relu), les instantanés la lisent
  (`js/snapshots.js:218-265`) ; je n'ai pas établi si la phrase est juste pour eux, et n'en ai pas fait un constat.
- « 5–30 Mo » du codex data (une estimation, sans borne dans le code) ; « restaurer la ressource depuis un codex récent »
  (`modal-suppression-ressource`, l. 1861) ; l'affichage « format 24h » (dépend du réglage de l'appareil).
- « La démo n'en contient aucune » (encart Interventions) pour le troisième groupe ; et ce qu'ajoute aux comptes le
  deuxième groupe qu'installe la Modélisation de « Mettre ta classe en place », quand elle a été jouée.
- Les bancs n'ont pas été relancés (mandat en lecture seule) ; le banc des chiffres de « Découvrir » est cité d'après
  l'en-tête de `js/parcours-decouvrir.js`.
- Les preuves non marquées « relu » viennent des lectures déléguées : relues par échantillon (une quinzaine, toutes
  conformes), pas une à une.
