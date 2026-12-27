# Rapport : repères et dépistage (1.300, lot B ; #1201, #1322)

24 décembre 2026 (Fable), fil « Rendre justes les repères et le dépistage ». Consigne : `CONSIGNE-2026-12-24-evaluer-et-suivre.md` (fil de planification, feu vert du 24 déc., 7 h 56 ; SB2 confirmée à 8 h 48).

- Branche : `lot/1.300-b-reperes-et-depistage-2026-12-24`.
- Base : `essai/reunion-provisoire-1.290-1.293-2026-12-24` (`1a88c8677`), pas `main`. Si la vérification Safari de la 1.290 fait bouger la base, ses commits sont à joindre.
- PR en brouillon. Ni fusion, ni release, ni ligne des Nouvelles, ni jeton `?v=` (la release les refait).

## Ce qui est fait

### #1201 : la garde des repères lit la copie, pas la famille de la pratique

`_echelleDeLaPerformance` (`js/contexte-qualification.js`) choisit l'échelle d'où viennent les deux repères de la performance (seuil minimal de réussite, seuil de maîtrise). Elle écartait une copie sans échelle désignée seulement en sommative et en spécifications. Elle demande maintenant à chaque copie si elle est en points (`_copieSansEchelle`) :

1. sa grille est entièrement en points (`grilleEntierementEnPoints`) : la copie n'apporte aucune échelle, même si elle en porte une ;
2. sa grille est introuvable : la copie le dit elle-même (`evaluationEnPoints`, tous ses critères portent des points) ;
3. elle n'a ni grille ni critère (tableau de notation) et ne désigne aucune échelle : elle n'apporte rien ;
4. sinon, elle apporte son échelle ; sans échelle désignée, la seule échelle de la bibliothèque, comme avant en standards.

Banc : `tests/unit/reperes-copie-en-points-1201.test.js`, 10 essais sur des données fictives, 6 rouges avant le correctif. Les quatre cas de la consigne, avec ce que l'écran montre (échelle I 0-64, D 65-74, M 75-84, E 85-100 ; repères D et M) :

| Cas | Avant | Après |
|---|---|---|
| A. Sommative, anciennes copies en points qui portent l'échelle d'office | repères 65 et 75 ; filtre « P < 65 % » ; 62 % en zone basse, 70 % signalé, 80 % acquis | aucun repère ; filtre « P < 60 % » (note de passage) ; rien n'est coloré au-dessus de 60 % |
| B. Standards, copie en points sans échelle, une seule échelle à la bibliothèque | comme A avant | comme A après |
| C. Sommative en points, sans échelle (ordinaire) | aucun repère | inchangé |
| D. Standards à niveaux, avec son échelle (ordinaire) | repères 65 et 75 | inchangé |

### #1322 : deux noms de critère ne se répondent plus qu'à l'égalité

Un seul lieu, `_nomsDeCritereSeRepondent` (`js/profil-etudiant-calculs.js`). Le rapprochement « l'un commence par l'autre » est éteint pour ses deux lecteurs : l'appariement du dépistage (`trouverCritereDepistage`, donc les moyennes par critère) et le suivi des fondations (`calculerIPB`, donc le diagnostic du suivi et la cible d'intervention). Majuscules, accents et espaces restent ignorés. « Forces et défis » ne passait déjà plus par là depuis la 1.278.

Banc : `tests/unit/noms-de-critere-egalite-seule-1322.test.js`, 6 essais, 4 rouges avant le changement. Exemple du banc : une grille de dépistage qui nomme « Structure du texte » et des copies qui notent « Structure » en D trois fois de suite. Avant : IPB 3, « Structure du texte » nommé. Après : IPB 0, le critère n'a plus de lecture.

**L'outil de mesure reste, retourné.** `RapprochementCriteres.verifier()` comparait la règle en vigueur à la règle stricte. La règle stricte étant devenue la règle, il compare maintenant l'ancienne règle (rappelée le temps d'une mesure, `mesurerAvecRapprochementParLeDebut`) à la règle en vigueur : il dit ce que ce lot a déplacé dans un trimestre. Toujours en lecture seule, toujours refusé sur A2025 et H2026. À retirer, avec ce rappel, quand la fiche se ferme.

**Aide (T2 de la consigne) : aucun texte à changer.** L'entrée « Configurer la grille de critères pour le dépistage » dit déjà « porte le même nom […], sans tenir compte des accents, de la casse ni des espaces », et la sentinelle du 28 oct. refuse déjà « qui commence de même ». Seule son assertion sur le code a suivi.

## La liste de ce qui change dans la démo

Mesuré sous Chromium sur le pack de démo ouvert par `activerModeDemo()` : 1 groupe, 10 élèves, 101 évaluations, grille de dépistage « Grille-5 FR-HOLIS-20 H26 » (Structure, Rigueur, Plausibilité, Nuance, Français écrit).

- **#1322 : rien ne change.** Les copies portent exactement les cinq noms de la grille ; aucun nom n'y était rapproché par le début, pour aucune des grilles de la démo. L'outil rend 0 rapprochement et 0 élève sur 10.
- **#1201 : rien ne change.** Aucune des 101 copies n'est en points (ni par sa grille, ni par ses critères) ; toutes désignent une échelle. Repères lus avant et après : 65, 75, 85, sur la même échelle.
- Comparaison avant et après, élève par élève (défis, défi principal, défi spécifique, IPB et critères non maîtrisés, diagnostic du suivi, cible d'intervention, moyennes par critère) : identique pour les 10 élèves.

Aucune note, aucun niveau, aucun défi de la démo ne bouge. Cette mesure ne dit rien de données réelles : aucune n'a été lue.

## Écarts avec la consigne

1. **#1201 ne touche pas que des couleurs.** La consigne suppose que « seules des couleurs et des repères bougent ». Lu aux appelants : les repères nourrissent aussi le dépistage. `bornesDepistage` (niveau RàI, `determinerNiveauRaiPedagogique` ; pattern, `identifierPatternActuel` ; palier des cibles d'une intervention) et `seuilDeDefi` (`interpretation-config.js`) en dépendent. Dans les cas A et B, le seuil du dépistage passe donc de 65 % à 60 % et le test « sous la maîtrise » disparaît. Aucune note du cours ni aucun niveau d'une copie ne dépend de cette fonction.
2. **Deux cas que la fiche ne nomme pas**, tranchés par le critère direct et figés au banc : une copie à niveaux restée sans échelle désignée lit maintenant la seule échelle de la bibliothèque en sommative aussi (avant : écartée par la famille) ; une copie du tableau de notation sans échelle n'apporte rien en standards non plus (avant : la seule échelle de la bibliothèque lui était prêtée).
3. **L'outil de mesure est modifié**, alors que la consigne disait seulement qu'il « reste en place ». Laissé tel quel, il n'aurait plus rien mesuré.

## Source et stock

- #1201 : règle de lecture ; rien n'est écrit. Une ancienne copie en points garde l'échelle qu'elle porte ; elle n'est simplement plus lue pour les repères.
- #1322 : règle de lecture ; rien n'est écrit. Les critères cochés d'une intervention déjà enregistrée restent ce qu'ils sont. Chez un·e enseignant·e dont un critère de copie ne répondait à la grille de dépistage que par le début de son nom, ce critère sort du dépistage sans avis à l'écran : l'outil de console est le seul moyen de le voir. Issue proposée : inscrire et continuer (point 6 plus bas).

## Essais

- Vitest, depuis `tests/` : 15 869 essais, 15 867 verts. Les 2 rouges sont ceux de la base, attendus jusqu'à la release (`sentinelle-anticache-fichiers-modifies`, `sentinelle-825-ouverture-immuable`).
- Harnais : `tests/unit/_helpers/charger-script.js` fournit les vrais `grilleEntierementEnPoints` et `evaluationEnPoints` aux bancs qui chargent `contexte-qualification.js` sans `gabarits-utils.js` (25 fichiers de banc en dépendaient).
- Chromium, neuf fichiers choisis (outil de mesure, profil, Suivi, dépistage, parcours « Lire ta classe », vue simple) : 43 verts, 11 sautés, 2 rouges. Les deux rouges (`vue-simple-modeles-actuels-epingles`, écran « resultats » de « Cumulative par niveaux » et de « Par spécifications ») rougissent de même sur la base seule, dans ce nuage.
- Chromium, passage plus large sur les écrans du suivi et du profil : arrêté par la limite de temps après une centaine d'essais sur environ deux cents, donc incomplet. Ses 11 rouges sont dans six fichiers ; sept (`accueil-epure`, `bulles-au-doigt-540` ×3, `lot-a-anonymisation-enregistre`, `ortho-lot-3-navigation-et-menu` ×2) rejoués sur la base seule, rouges aussi ; les quatre autres (`aide-lot-2c-bis`, `en-tete-epure` ×3) sont des rouges connus de la base (notes de réunion, rapport du 23 déc. du lot D de la 1.288), non rejoués ici.
- Non joués : WebKit, Safari, iPad.

## Ce qui se croise avec les autres lots

- `js/profil-etudiant-calculs.js` : aussi touché par les PR 244 et 254 (réunies dans la base) ; le lot D de la 1.300 peut y passer (#1083, #1084). Mes deux zones : `_nomsDeCritereSeRepondent` et son rappel de mesure (vers 850-880), l'en-tête de l'IPB (une ligne de commentaire).
- `js/contexte-qualification.js` : `_echelleDeLaPerformance` seulement. Le lot D (6.37, règle « En attente ») peut toucher ce fichier ailleurs.
- `tests/unit/_helpers/charger-script.js` : un bloc ajouté dans `poserObjetSuiviParDefaut`. Fichier souvent retouché par les lots ; garder les deux ajouts en cas de conflit.
- `BACKLOG.md` : les deux lignes des fiches #1201 et #1322 seulement.
- `index.html` : non touché. Le commentaire de la balise `rapprochement-criteres-mesure.js` décrit encore l'ancien sens de l'outil ; à reprendre à la release, qui refait la ligne.

## Validé par Grégoire

**Les sept points sont validés (24 déc. 2026, 15 h 04, « validé »).** Le point 6 est inscrit : fiche #1391 au BACKLOG. Ils étaient :

1. **SB1** : le banc de dix cas fictifs remplace la mesure sur les données du pilote demandée le 30 oct. (#1201).
2. **#1201, effet sur le dépistage** : dans un groupe dont des copies en points apportaient des repères à tort, le seuil du dépistage redevient la note de passage (60 %) et le seuil de maîtrise n'est plus lu. Des niveaux RàI et des patterns peuvent donc changer dans un tel groupe. Rien dans la démo.
3. **#1201, copie à niveaux sans échelle désignée en sommative** : elle lit la seule échelle de la bibliothèque, comme en standards.
4. **#1201, copie du tableau de notation sans échelle** : elle n'apporte aucun repère, dans toutes les pratiques.
5. **#1322, liste de la démo** : rien ne change (0 nom rapproché par le début, 0 élève sur 10).
6. **#1322, critère qui sort du dépistage sans avis** : faut-il un avis à l'écran (Suivi › Dépistage) quand un critère d'une copie ressemble à un critère de la grille sans lui être égal ? Proposé : fiche à inscrire, hors de ce lot.
7. **#1322, outil de console** : gardé et retourné jusqu'à la fermeture de la fiche ; à retirer ensuite.
