# Consigne de codage : le mode « Des trimestres » de l'écran « Comparaison » (premier lot)

28 déc. 2026. À relire par Grégoire. **Aucun feu vert de codage n'est donné.**
Codage avec Fable, dans le nuage, PR en brouillon, sans version. Base : le sommet de la PR n° 336 (moteur et
fichier), avec la PR n° 331 (renommage en « Comparaison »).

À lire d'abord : `CADRAGE-2026-12-28-comparaison-des-trimestres.md` (décisions D1 à D13, mesures réelles § 7 et 8),
les deux rapports du 28 déc. dans ce dossier, et la référence
`/mnt/project-files/references-notation/CONCEPTION-2026-11-20-pratique-par-standards.md` (§ 3 et § 6).

## 1. Ce que le lot livre

Dans Labo › Comparaison, un choix en haut entre deux modes : « Des pratiques » (l'écran actuel, inchangé au
caractère près) et « Des trimestres », marqué « en développement ».

En mode « Des trimestres » :

1. **Colonnes (D3, D4, D11).** Une à quatre colonnes. Chaque colonne se choisit dans un même menu : les trimestres
   présents dans Luciole et les fichiers anonymisés chargés. Dans le trimestre choisi : un groupe, ou plusieurs
   groupes réunis s'ils ont le même cours et la même pratique (sinon la réunion est refusée, avec la raison).
   Pour un trimestre présent, la forme anonymisée est fabriquée en mémoire (`CodexDataAnonyme.construire`), sans
   rien écrire, puis lue par `RelectureCohorte.simulerCohorteDepuisCodexData`. Un seul chemin. Aucun nom, aucun DA
   ne paraît nulle part dans ce mode. La colonne des libellés reste fixe ; les autres défilent de côté.
2. **Fiche des six paramètres (D1, D8, D12).** La fiche actuelle, remplie depuis la pratique réelle du groupe.
   Sur chaque ligne « Non couvert par l'application », l'enseignant peut écrire une courte note libre.
3. **Échelle et seuils (D6, D9).** Sous chaque colonne, un menu de l'échelle (`echellesDuFichier`). Déjà choisie
   s'il n'y en a qu'une ; sinon « sans repère » jusqu'au choix. Si l'échelle choisie n'a pas de seuils,
   l'enseignant pose les deux seuils pour cette colonne. L'écran signale un écart de seuils entre colonnes.
4. **Résumé de la cohorte, dans cet ordre (D5).** (a) Pour chaque objet suivi, la part de la cohorte en défi, en
   progression, en force et sans repère. (b) La part de la cohorte dans les trois zones des seuils. (c) Les notes :
   médiane et étendue, en dernier, marquées comme le moins comparable. Le nombre d'élèves est écrit dans chaque
   colonne ; les « non constructible » sont comptés à part, jamais comme 0.
5. **Alignement des objets (D7, D10).** Deux objets de même identifiant partagent une ligne. Pour deux objets de
   même nom et d'identifiants différents, l'écran propose l'alignement ; l'enseignant confirme paire par paire ;
   un signal dit si la description ou la pondération diffèrent. Les autres objets paraissent sans vis-à-vis.
6. **Ce que l'enseignant ajoute (D13).** Échelle choisie, seuils posés, notes libres, paires confirmées : gardés
   dans une clé du codex hors des trimestres, marqués « ajouté après coup » avec la date. Pour un fichier chargé,
   rattachement par son sceau (à vérifier ; dire au rapport si ce n'est pas possible).
7. **Phrase fixe en haut du mode.** Elle dit que l'écran montre un écart entre des trimestres, pas un effet sur
   l'apprentissage. Texte à proposer, à valider par Grégoire.

## 2. Bornes

- Aucune règle de calcul touchée. Aucun trimestre modifié, clos ou non : la seule écriture est la clé de D13.
- Le mode « Des pratiques » ne change pas : le prouver par un banc avant et après.
- Hors du lot : la table de correspondance critères et cibles (S1), la colonne réglée librement (S2), toute sortie
  CSV du nouveau mode, la saisie de notes pour un trimestre déjà clos.
- Aucun emoji ; icônes du projet seulement. Dire « production », jamais « copie ».
- La nouvelle clé entre dans la sauvegarde du codex, dans la réunion de deux codex et dans l'inventaire des données
  (`docs/`), ou le rapport dit pourquoi non.

## 3. Critères de réussite

1. Démo : les deux groupes en colonnes rendent, par élève, les mêmes notes et les mêmes états que l'application.
2. Aucun nom ni DA dans le DOM du mode « Des trimestres » (banc qui cherche les identités de la démo).
3. Une échelle sans seuils : zones absentes tant que rien n'est posé ; présentes après ; les seuils posés reviennent
   après rechargement, marqués « ajouté après coup ».
4. Deux groupes de pratiques différentes : la réunion est refusée avec sa raison.
5. Quatre colonnes à 820 px et à 1000 px : pas de débordement de la page, libellés fixes.
6. Un trimestre clos comme colonne : aucune écriture dans ses clés (banc qui compare avant et après).
7. Le mode « Des pratiques » : mêmes sorties avant et après le lot.

## 4. À rendre à la fin

Rapport dans ce dossier : ce qui est mesuré et ce qui ne l'est pas (Safari, iPad, données réelles), les suppositions
numérotées et tous les mots de l'écran numérotés, présentés d'un coup. Un essai sur les données réelles de Grégoire
se fera ensuite sur le Mac, avec son accord, comptes seulement.

## 5. Connu d'avance (mesures du 28 déc.)

- A2025 et H2026 : échelles sans seuils, groupes à plusieurs échelles. A2024 : deux critères analytiques, aucun
  vis-à-vis. A2026 : quatre critères à aligner par le nom.
- A2024 groupe 1 : aucune pratique désignée ; la colonne doit le dire au lieu d'échouer.
- H2026 : la complétion diffère de l'application pour six élèves, note identique ; cause inconnue, à signaler si
  elle se retrouve.
