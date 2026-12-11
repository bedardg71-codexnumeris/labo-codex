# Plan : le type de service « Centre d'aide », tiré de l'orthopédagogie

**Écrit le 10 décembre 2026**, à la suite de la discussion avec Grégoire (fil « Repenser les interventions des enseignants »). Les lots A, C et D sont codés depuis (rapport : `RAPPORT-2026-12-10-centre-d-aide.md`). Base lue : `main` au 10 déc. (21369a0), `docs/orthopedagogie/SCHEMA-dossiers-service.md`, `js/orthopedagogie/`, `js/rencontres.js`, `js/mots-nature.js`, `js/interventions.js`. Le lot 4 de l'ortho (codes, relevé d'une copie) est sur la PR n° 103, pas encore dans `main`.

Légende : **[décidé]** par Grégoire le 10 déc. ; **[proposé]** par Claude, à valider ; **[question]** à trancher.

## 1. Le but

Offrir à une enseignante qui accompagne des élèves dans un centre d'aide (le cas réel : une enseignante accompagnatrice, en lecture et analyse littéraire) un service tiré de l'ortho, dans n'importe quelle discipline. Son rapport A26 sert de cahier des charges : une cinquantaine d'élèves de 101, 102 et 103, jusqu'à six rencontres chacun, cinq difficultés récurrentes, cinq domaines d'intervention, un bilan collectif pour le département.

## 2. Le cadre décidé

- **[décidé]** Un même moteur de gestion et de suivi des élèves, trois niveaux de complexité : l'enseignant en classe (le plus simple), le centre d'aide (intermédiaire), l'ortho (le plus complexe). Les niveaux simple et intermédiaire s'élaborent à partir de l'ortho.
- **[décidé]** Noms : « Accompagnement » pour l'ensemble ; « Centre d'aide » pour le type intermédiaire ; chaque service porte son nom local (ex. « Aide en lecture et écriture »). « Assistance » reste le mot des parcours assistés.
- **[décidé]** L'ortho garde sa propre branche et s'enrichit des retours d'orthopédagogues ; le centre d'aide prendra sa propre couleur à l'usage.
- **[décidé]** Centre d'aide : épisode calé sur le trimestre ; le dossier suit l'élève d'une session à l'autre.
- **[décidé]** Chaque service définit sa courte liste de besoins ; le texte libre reste à côté. Pour la première accompagnatrice, la liste s'induit de son rapport.
- **[décidé]** Centre d'aide : une échelle commune de 4 ou 5 niveaux, inspirée de celle de l'ortho.
- **[décidé]** Bilan collectif : l'app fournit les chiffres, l'intervenante fait la lecture. Il justifie une allocation et va au département puis à la direction des études.
- **[décidé]** Hors de ce plan : la section « Interventions » de l'enseignant (plan suivant), le support de la rencontre (texte court, œuvre, copie).

## 3. Ce que l'ortho offre déjà et qui se reprend tel quel

| Pièce | Où | Pour le centre d'aide |
|---|---|---|
| Un service est un cours de nature « service », avec sa liste d'élèves du trimestre (Cadre) | `modes.js`, `rencontres.js` | Tel quel : l'accompagnatrice inscrit ses élèves au service chaque trimestre. |
| Dossier global, hors trimestre, identité propre (le DA n'est qu'un attribut) | `dossiers-service.js` | Tel quel. |
| Intervention (nom, besoin, début, fin) et banque d'interventions par l'usage, avec `usagesBanque` | idem, lots 2 et 3 | Tel quel ; ses cinq domaines y entrent. |
| Séance (date, description, intervention facultative) | idem | Tel quel : ses rencontres de 45 à 60 min. |
| Processus (forme d'une cible de « Par standards »), échelle du service, observations datées | idem | Tel quel ; voir le lot D pour leur rôle de « besoins ». |
| Échelle de départ à 5 niveaux (0 Données insuffisantes à 4 Avancé), modifiable | `EnsemblesCibles.echelleDeDepart` | Répond déjà à « 4 ou 5 niveaux ». |
| Vue dédiée, navigation « Dossiers » et « Réglages du service » | `vue-orthopedagogie.js`, lot 3 | Tel quel, avec ses mots. |
| Anonymisation à l'écran, aucune note | partout | Tel quel. |

## 4. Les lots

### Lot A : Le type de service

- **[proposé]** Un champ `typeService` sur un cours de nature « service » : `'services-adaptes'` ou `'centre-aide'`. **Absent = services adaptés, spécialité orthopédagogie** : aucun service existant n'est réécrit, aucune migration.
- **[décidé]** Le troisième type s'appelle « Services adaptés » ; l'orthopédagogie y est une **spécialité**, à côté d'autres intervenant·es possibles (travail social, psychoéducation). **[proposé]** Un champ `specialite` (`'orthopedagogie'` d'office), qui seul ouvre les outils propres à l'ortho.
- La création d'un service (les trois questions, `rencontres.js`, et le Cadre) demande le type.
- `js/mots-nature.js` reste le point unique des mots, mais par type : « Vue du centre d'aide », « Crée ton centre d'aide », etc. Le banc sentinelle `sentinelle-etiquettes-nature-un-point-unique` suit.
- **[décidé]** Le mot pour la personne, un par type : « enseignant·e » pour l'enseignement, « accompagnateur·rice » pour le centre d'aide, « intervenant·e » pour les services adaptés (ortho). **[décidé]** « Intervenant·e » reste pour les services adaptés, parce que d'autres intervenant·es pourraient se servir de Luciole (travailleur·euses sociaux, psychoéducateur·rices). 

### Lot B : Ce qu'on retire au centre d'aide

- Les outils propres à la spécialité orthopédagogie (lot 4 : onglet « Codes », « Relever une copie », rapport erreurs-mots) ne paraissent pas. Dépend de la fusion de la PR n° 103.
- Les gestes d'épisode à la main (« Fermer l'épisode », « Rouvrir », en ouvrir un nouveau) ne paraissent pas : voir le lot C.

### Lot C : L'épisode calé sur le trimestre, et le cours de l'élève

- **[proposé]** Au centre d'aide, l'épisode s'ouvre à la première séance d'un trimestre et se ferme à la fin du trimestre, sans geste. Le dossier reste ; un nouveau trimestre ouvre un nouvel épisode.
- **[proposé]** L'épisode porte le **cours de l'élève** cette session-là (ex. 102). C'est ce qui permet le « 24 mentions en 102 » du bilan collectif. Champ neuf, facultatif, sur l'épisode.
- **[décidé]** Le cours se choisit dans une courte liste que le service définit (ex. 101, 102, 103), pas en texte libre. **Un cours par épisode** : un élève qui fréquente deux services (ex. centre d'aide en français et accompagnement en littérature) le fait chez deux utilisateur·rices, sur deux appareils ; rien n'est partagé entre services.
- Stock : précédent du lot 4, qui a ajouté des champs facultatifs sans changer de version. À confirmer à l'écriture du lot (version 2 ou 3).

### Lot D : La liste des besoins

- **[proposé]** Les besoins du centre d'aide **sont** ses processus : l'accompagnatrice en pose cinq (comprendre et lire activement ; organiser les idées et construire un plan ; analyser les citations et les procédés ; vocabulaire et langue ; rédiger clairement). On y inscrit des observations sur l'échelle, comme l'ortho.
- **[proposé]** L'intervention se rattache à un ou plusieurs de ces besoins (identités de processus), et garde son texte libre pour nuancer. Aujourd'hui, le besoin d'une intervention est seulement du texte libre (600 caractères) : on ne peut pas le compter.
- **[décidé]** Ce rattachement vaut pour les deux types (centre d'aide et services adaptés). Une intervention ancienne, sans besoin rattaché, garde son texte libre et se lit telle quelle.

### Lot E : L'échelle commune

- Rien à coder d'abord : l'échelle du service existe et part à 5 niveaux. **[question]** L'accompagnatrice voudra-t-elle d'autres noms de niveaux au départ ? On le saura à son premier essai.

### Lot F : Le bilan individuel

- L'ortho n'a pas encore de bilan à imprimer ou à exporter (fait établi : rien de tel dans `vue-orthopedagogie.js`) ; « Relire le dossier » le tient à l'écran.
- **[proposé]** Un bilan d'épisode, imprimable : les séances, les interventions, le dernier niveau par besoin, les remarques. Utile aussi à l'ortho : à bâtir pour les deux.

### Lot G : Le bilan collectif du trimestre

- **[proposé]** Un écran « Bilan du trimestre » au centre d'aide, fait de chiffres seulement : élèves différents ; séances ; élèves par nombre de séances (1 à 6 et plus) ; répartition par cours de l'élève ; besoins par fréquence ; interventions par fréquence (`usagesBanque` existe déjà).
- Aucun nom n'y paraît : il est anonyme par construction. La lecture (constats, pistes) reste à l'intervenante, dans son propre document.
- **[question]** La forme de sortie : copier en texte, imprimer, ou exporter un tableur ? Elle a produit un diaporama ; ce qui l'aide le plus est sans doute un tableau qu'elle colle.

### Lot H : Les mots, l'aide et la démo

- Textes d'écran numérotés dans un fichier `TEXTES-…` à valider, comme pour l'ortho.
- Une démo de centre d'aide (élèves fictifs, cinq besoins, quelques séances) pour l'essai ; carte d'aide et parcours plus tard.

## 5. Ordre proposé

A, puis D et C (le cœur du modèle), puis G (ce qui justifie l'allocation), puis F, B, E et H. B peut se faire avec A si la PR n° 103 est fusionnée.

## 6. Ce qui n'est pas dans ce plan

- La section « Interventions » de l'enseignant : par trimestre, besoins = cibles (notation alternative) ou critères (cumulative, hybride), échelle de sa pratique (#551), porte d'entrée vers « Par standards ». Plan suivant.
- Le support de la rencontre. Les tuteurs pairs (non discutés). Un moteur unique sous le capot pour l'ortho et le centre d'aide : question de code, à régler à l'écriture.
