# Cadrage : borner le suivi d'un élève d'un trimestre à l'autre, puis l'anonymiser

**25 décembre 2026. Ébauche à valider par Grégoire. Rien n'est codé.** Suite du cadrage du 24 décembre (`CADRAGE-2026-12-24-cloture-definitive-et-archive-anonymisee.md`, question 2).

## 1. Ce que Grégoire a déjà décidé (24 déc., 8 h 32 à 8 h 35)

- Le suivi longitudinal est une **exception** au principe « plus rien de nominatif après la clôture définitive », bornée par un besoin.
- L'enseignant·e dit **dans quels cours** l'élève est suivi (son exemple : ses élèves de 101, suivis en 102 et en 103, pas au-delà).
- Le dossier d'un élève suivi **survit, sous son nom**, à la clôture définitive de son trimestre, jusqu'à ce que les données des cours visés soient là.
- Ensuite le suivi est **anonymisé** et va dans un fichier à part, où un même individu peut couvrir plusieurs trimestres sous un seul code.
- Les résultats viennent de la direction des études, qui dit pour chaque élève s'il a un résultat ou non. **Sans résultat** (abandon, départ, aucune donnée), le parcours s'arrête là et le suivi se ferme. Un retour aux études des années plus tard n'est pas suivi.
- À chaque clôture définitive, Luciole rappelle les suivis encore nominatifs (supposition du 24 déc., non contestée).
- « Toutes les données des élèves finissent par être anonymisées. »

## 2. Ce que le code fait aujourd'hui (lu le 25 déc., `js/registre-longitudinal.js`)

Faits, lus au code, sans rien jouer :

- Une seule clé globale, `registreLongitudinal`, par élève : DA, nom, prénom, date d'inscription, une **copie datée** de son dossier par trimestre-cours (évaluations, présences, interventions, instantanés, indices tels que rangés, sélection de portfolio, sans les fichiers remis) et ses **résultats ultérieurs** (cours et trimestre en texte libre, note), saisis à la main.
- Écran : Labo › Suivi longitudinal. Gestes : inscrire, ajouter ou retirer un résultat, retirer l'élève du registre (efface sa copie et ses résultats).
- **Aucune borne** : rien ne dit dans quels cours l'élève est suivi, ni quand le suivi est complet. Un élève inscrit reste au registre tant qu'on ne le retire pas à la main.
- **Aucune notion de « sans résultat »** : on ne peut pas noter que la direction des études n'a rien pour cet élève dans ce cours.
- **Aucune sortie anonymisée** du registre. La clé voyage dans le codex et dans l'export complet, pas dans la Réserve.
- La copie du dossier se fait à l'inscription et peut se refaire tant que le trimestre existe. Après la clôture définitive, le trimestre est détruit : la copie ne peut plus être refaite ni complétée.
- La fenêtre « Clore définitivement » dit déjà que les élèves inscrits au suivi ne sont pas touchés.

## 3. Ce qui est proposé

### 3.1 La borne

À l'inscription, l'enseignant·e nomme les **cours visés** (une courte liste de codes de cours, texte libre comme les résultats ultérieurs). Un suivi est **complet** quand chaque cours visé porte soit une note, soit la mention « sans résultat ».

### 3.2 « Sans résultat »

Dans la saisie des résultats ultérieurs, un choix de plus par cours visé : « Sans résultat ». Il ferme ce cours-là pour cet élève. Dès qu'un cours est « sans résultat », les cours visés qui le suivent le sont aussi (le parcours s'arrête là) : à confirmer, question 3.

### 3.3 La fermeture

Quand un suivi est complet, Luciole le **propose** à la fermeture ; elle ne ferme rien seule. Le geste « Fermer les suivis complets » :

1. offre d'enregistrer un **fichier anonymisé des suivis** (même moteur que la clôture : identifiant au hasard, surnom, textes nettoyés, relecture des passages douteux) ;
2. retire ces élèves du registre, copie et résultats compris ;
3. laisse une trace sans nom (combien de suivis fermés, quand, nom du fichier).

### 3.4 Le fichier anonymisé des suivis

Par suivi : un identifiant au hasard, le dossier d'origine (évaluations, niveaux par critère, notes, présences, interventions, indices), puis pour chaque cours visé la note ou « sans résultat ». Sans nom, prénom ni DA. Les modèles (grilles, échelles) y sont joints une fois.

Conséquence du principe du 24 déc. (8 h 18) : l'identifiant d'un suivi **n'est pas** celui que le même élève porte dans le fichier anonymisé de son trimestre. Rien ne relie les deux fichiers. Le fichier des suivis se suffit, parce qu'il porte la copie du dossier d'origine.

### 3.5 Le rappel

À l'accueil et dans la fenêtre « Clore définitivement » : le nombre de suivis encore sous un nom, et parmi eux ceux qui sont complets et attendent d'être fermés. Aucune date imposée.

### 3.6 Le stock

Les élèves déjà inscrits n'ont pas de cours visés. Luciole ne les ferme pas et ne devine rien : l'écran demande de nommer leurs cours visés, élève par élève ou pour tous les inscrits d'un même trimestre d'un coup.

## 4. Ce qui reste incertain

- **Inférence, à faire valider par un·e responsable de la protection des renseignements personnels** : un fichier qui suit une personne sur trois cours est plus facile à rapprocher d'elle qu'un fichier d'un seul trimestre, surtout si peu d'élèves sont suivis. Fermer les suivis par lot (toute une cohorte ensemble) réduit ce risque sans l'annuler. Même réserve que pour le fichier d'un dossier d'aide.
- Tant que le suivi est ouvert, le registre garde un dossier nominatif d'un trimestre déjà détruit. C'est l'exception voulue ; le texte de l'Aide la nomme déjà.
- Un vieux codex rouvert ramènerait un suivi fermé (même défaut que pour un trimestre clos définitivement, déjà inscrit).

## 5. Questions à Grégoire

1. **La fermeture** : Luciole propose et tu confirmes (proposé), ou elle ferme d'elle-même dès que le dernier résultat est saisi ? **Répondu (Grégoire, 25 déc., 13 h 50) : « Oui », lu comme l'accord à ce qui était recommandé : Luciole propose, il confirme.**
2. **Le lot** : un fichier par geste de fermeture, qui réunit tous les suivis complets à ce moment (proposé), ou un fichier par élève ? **Répondu (Grégoire, 25 déc., 13 h 51) : « Je suis la recommandation » : un fichier par geste, qui réunit les suivis complets.**
3. **« Sans résultat »** : un cours sans résultat ferme-t-il aussi les cours visés qui suivent (proposé), ou chaque cours se décide à part ? **Répondu (Grégoire, 25 déc., 13 h 52) : « Le cas que tu nommes est habituel » (l'élève qui échoue ou saute 102, le reprend, puis fait 103 plus tard). La proposition tombe : chaque cours se décide à part, et une absence de résultat à un trimestre ne ferme rien d'office. Tension avec « sans résultat, le parcours s'arrête là » (24 déc.) : reste à dire ce qui fait cesser l'attente (question 3 bis).**
   **3 bis. Répondu (Grégoire, 25 déc., 13 h 52) : « B ».** Une durée d'attente est fixée à l'inscription (en trimestres) ; passé ce délai, Luciole propose de fermer le suivi avec ce qu'il contient, et l'enseignant·e confirme. Un suivi est donc « à fermer » quand tous ses cours visés ont une note, ou quand le délai est passé. Les § 3.1 et 3.2 se lisent avec cette correction : « sans résultat » n'est plus une saisie qui ferme, c'est l'état d'un cours visé resté vide à l'échéance.
4. **Les cours visés** : nommés à l'inscription, élève par élève, ou une fois pour tous les élèves d'un même cours d'origine (ex. « mes élèves de 101 : suivis en 102 et 103 ») ? **Répondu (Grégoire, 25 déc., 13 h 53) : « Ok pour le critère », lu comme l'accord à la règle par cours d'origine (cours visés et durée d'attente dits une fois, hérités par chaque élève inscrit de ce cours, modifiables pour un élève).**
5. **Le stock** : pour tes élèves déjà inscrits, Luciole te demande leurs cours visés (proposé), ou elle leur applique d'office une règle que tu donnes une fois ? **Répondu (Grégoire, 25 déc., 13 h 54) : « Oui ».** Rien n'est fermé d'office ; à la première ouverture du suivi, Luciole demande la règle du cours d'origine des élèves déjà inscrits ; la durée se compte depuis leur date d'inscription, donc certains peuvent paraître « à fermer » tout de suite.

**Les cinq questions sont répondues (25 déc. 2026, 13 h 54). Feu vert de codage : pas encore donné.**

## 6. Lots de codage envisagés (après réponses)

- **A.** Cours visés à l'inscription, « sans résultat », état « complet » (aucune destruction).
- **B.** Fichier anonymisé des suivis (moteur existant) et geste « Fermer les suivis complets ».
- **C.** Rappels (accueil, fenêtre de clôture définitive), Aide (retrait du « à venir »), fusion de codex.
