# Mandat : verdict WebKit et mise en ligne de la 1.270.0

Écrit le 9 déc. 2026 vers 7 h 15 par le fil « Assembler la version 1.270.0 », à la demande de Grégoire (6 h 53 : « On met en place ce qu'il faut pour la 1.270 ? » ; 6 h 58 : « Oui » à l'ordre proposé). Réunion, release et Vitest faits dans le nuage ; le Mac joue le balayage et le verdict sous WebKit, puis met en ligne si le feu vert le permet. Nouvelles validées par Grégoire à 7 h 10 (« Tel quel »).

```
Mandat : verdict WebKit et mise en ligne de la 1.270.0. Session de Claude Code dans le dossier du dépôt, Mac redémarré, sur secteur, Chrome, Teams et Drift fermés. FEU VERT : voir la dernière ligne. Lis d'abord dans `PROTOCOLE.md` les règles 17 (balayage large) et 18 (délégation) : elles s'appliquent. Aucun nom d'élève réel nulle part. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée.

Contenu, déjà réuni dans le nuage sur `assemblage/1.270.0-2026-12-09`, sommet attendu : le commit qui ajoute ce mandat, par-dessus `633eb21f8` (son sha est dans le message de lancement), parti de `origin/main` = `178165efd` (1.269.0) : la demande n° 89 (export pour la recherche, format 1.4, table de correspondance à part), n° 97 (fiches sans Grégoire : journal qui se ferme au doigt, contrôle anticache hors d'index.html, quatorze fonctions mortes d'`export-pdf.js`), n° 98 (fiches tranchées du 8 déc. : note au dixième partout #1076, « Note retenue », insectes et noms scouts en mode anonymisé, « Changer de cours », « Conversion », affichage de la note au PDF, refus de partage), n° 99 (note provisoire en « Par standards »), n° 100 (nom Luciole, « À propos » repliable, icône au point lumineux, logo du pied de page), et l'essai des lucioles en profondeur (`essai/lucioles-vivantes`, `aafabf3bf`). Conflits réglés dans le nuage : jetons `?v=` d'`index.html` ; banc `sentinelle-834` (compte final 19) ; BACKLOG (#1075 et #1076 cochés) ; `js/tableau-cibles.js` (la note provisoire s'arrondit au dixième comme la note). Release faite : 1.270.0, build `1209-0706`, Nouvelles validées. Vitest 14 013 / 14 013 dans le nuage. Ne refais ni la réunion ni la release.

1. Ouverture : `git fetch` ; note `origin/main` (attendu `178165efd`) et le sommet de `origin/assemblage/1.270.0-2026-12-09` (attendu : le sha donné au lancement) ; un écart sur l'un des deux : arrêt, rapport. Vérifie que `git merge-base --is-ancestor origin/main origin/assemblage/1.270.0-2026-12-09` réussit. Note mémoire libre, secteur, heure, applications ouvertes. Arbre à part : `git worktree add ../labo-codex-1.270.0 origin/assemblage/1.270.0-2026-12-09`, puis une branche locale du même nom.

2. Vitest entier (depuis `tests/`), vert ; les deux bancs d'équivalence au chiffre près (cumulative 96 cas, hybride 213 cas ; leurs constantes ont été régénérées au dixième par la demande n° 98, 1 566 valeurs).

3. Balayage large (règle 17), avant le verdict. Mécanismes communs touchés : l'arrondi de la note (au dixième partout : profil, liste, tableau de notation, tableau des cibles, captures, Comparateur, Suivi, export), la note retenue (profil, tableau, export, PDF), l'anonymisation à l'écran, les textes visibles (nom Luciole partout), l'accueil et son pied de page, l'en-tête (`js/main.js`, lucioles), `export-pdf.js` (fonctions retirées). Joue sous WebKit, un à un, sous `caffeinate -i`, avec les gardes de charge et de mémoire, tous les bancs de `tests/integration` dont le NOM contient l'un de ces mots : `note`, `arrondi`, `retenue`, `profil`, `tableau`, `cibles`, `standards`, `export`, `pdf`, `anonym`, `recherche`, `vue-simple`, `accueil`, `en-tete`, `pied`, `apropos`, `nouvelles`, `preferences`, `journal`, `cours`, `partage`, `demo`, `parcours`, `bulle`, `comparateur`, `suivi` ; plus les 31 bancs ajoutés ou modifiés par la branche (`git diff --name-only origin/main...HEAD -- tests/integration`). Donne le compte au rapport. Intermittents : compare-les à `main` (règle 18, point 1). Un rouge se traite avant le verdict : règle 18 s'il en relève, sinon arrêt.

4. Verdict complet sous WebKit (`pas.sh` ; le 8b par `node verdict-pas-a-pas.mjs <racine> jouer 8 20 b` ; un demi-morceau coupé par le chien de garde se rejoue par la même commande directe), sous `caffeinate -i`, une seule suite à la fois. Rouges connus : la base. Délégation : règle 18.

   Mémoire : si la garde refuse de lancer un morceau, NE LA FORCE PAS. Écris dans le rapport le dernier demi-morceau joué et son issue, pousse le rapport sur la branche d'assemblage, et arrête-toi en le disant : la reprise se fera après un redémarrage du Mac, au demi-morceau suivant, sommet inchangé.

5. Vert : avance rapide de `main` sur le sommet JUGÉ (le sha ; si le bout de la branche a bougé, arrêt et rapport) et push, `version.json` = 1.270.0 (build `1209-0706`), Netlify (le permalien du déploiement sert 1.270.0 ; l'onglet porte l'icône au point lumineux et le titre « Luciole »), `RELAIS.md` (ligne « complexité » : 429 fonctions au-dessus de 15, somme 10 789, 73 au-dessus de 30, 48 fichiers au-dessus de 1 000 lignes ; compare à la 1.269.0). GitHub marque alors les demandes n° 89, 97, 98, 99 et 100 comme fusionnées : vérifie-le. Rapport : `plans de travail/RAPPORT-2026-12-09-assemblage-1.270.0.md` (ouverture, balayage, verdict, issue, chaque cas de délégation), sur la branche d'assemblage, et sur `main` si la version part.

FEU VERT de Grégoire (9 déc., 7 h 11) : vert = en ligne sans l'attendre ; au moindre rouge hors de la délégation, rien ne part.
```

## Reprise après l'arrêt de 8 h 04 (bulles au dixième, garde de mémoire)

Le premier passage s'est arrêté au balayage (rapport `4553de5ea`, 77 bancs sur 129) : les bulles 10 et 11 de « Je regarde… les cibles » citaient 69 % et un arrondi du tableau ; quatre bancs attendaient encore la note entière ; la garde de mémoire a refusé la suite après le gel de `parcours-4`. Corrigé dans le nuage : les quatre bancs au dixième (`c057b0e32`, verts sous Chromium) ; les trois textes revus par Grégoire (9 déc., 8 h 26, « C'est bon ») : bulles 10 et 11, et la phrase de l'Aide sur l'export pour Léa (avec la consigne du parcours 9 et le fichier TEXTES de l'Aide, que lisent leurs sentinelles) ; release refaite en `--build-only` : 1.270.0, build `1209-0830`. Vitest 14 014 / 14 014 dans le nuage. Aucun autre texte servi ne cite une note entière ou un arrondi à l'entier (recherche dans `js/` et `index.html`).

```
Mandat : reprise du verdict WebKit et de la mise en ligne de la 1.270.0. Mac REDÉMARRÉ juste avant, sur secteur, Chrome, Teams et Drift fermés. Feu vert de Grégoire (9 déc., 7 h 11) : vert = en ligne sans l'attendre ; au moindre rouge hors de la délégation, rien ne part. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel nulle part. La garde de mémoire n'est jamais forcée.

Sommet attendu : le commit qui ajoute cette section, par-dessus `release : 1.270.0, nouveau build` (son sha est dans le message de lancement) ; `origin/main` attendu `178165efd`. Ne refais pas la release.

1. Ouverture : `git fetch` ; vérifie les deux sommets et que `main` est ancêtre de la branche (un écart : arrêt, rapport). Note mémoire libre, secteur, heure, applications ouvertes. Arbre `../labo-codex-1.270.0` en avance rapide, propre.

2. Sous WebKit, un à un : `je-regarde-cibles-2026-11-23`, `demo-par-standards-2026-11-22`, `par-standards-niveau-retenu`, `par-standards-lots-3-4` (les quatre bancs retouchés), puis `parcours-4-recevoir-et-rendre-2026-11-09` seul. Un rouge hors base : arrêt, rapport. Puis Vitest entier et les deux bancs d'équivalence.

3. Balayage large : reprends les 52 bancs non joués (à partir de `parcours-5…`, liste au rapport), plus les 69 verts du premier passage dont un fichier servi a changé depuis `7f3bd5032` s'il y en a (`git diff --name-only 7f3bd5032 HEAD`). Gardes de charge et de mémoire avant chacun ; si la mémoire libre descend sous la garde, pousse le rapport et arrête-toi en le disant (reprise après redémarrage). Intermittents : compare-les à `main` (règle 18, point 1).

4. Verdict complet sous WebKit, de préférence après un redémarrage si la mémoire libre est sous 70 % à la fin du balayage : dans ce cas, pousse le rapport, arrête-toi et dis-le ; le verdict reprendra sur le même sommet. (`pas.sh` ; le 8b par `node verdict-pas-a-pas.mjs <racine> jouer 8 20 b` ; un demi-morceau coupé par le chien de garde se rejoue par la même commande directe.) Rouges connus : la base. Délégation : règle 18.

5. Vert : comme l'étape 5 du premier mandat (avance rapide de `main` sur le sommet JUGÉ, push, `version.json` = 1.270.0 build `1209-0830`, Netlify, `RELAIS.md`, demandes n° 89, 97 à 100 fusionnées). Rapport : section « Reprise » au même fichier `plans de travail/RAPPORT-2026-12-09-assemblage-1.270.0.md`.
```

## Seconde reprise, après l'arrêt de 9 h 16 (« À propos » en vue simple, bancs au dixième)

La reprise a joué les 129 bancs (rapport `68b52daf7`) et s'est arrêtée avant le verdict : en vue simple, les cibles de « À propos » et du pied faisaient moins de 46 px, et « saisir les présences » s'y lisait ; cinq bancs attendaient la note entière ; mémoire à 39 %. Corrigé dans le nuage : cibles à 46 px (`styles.css`, `css/accueil-aujourdhui.css`) ; « saisir les présences » tu en vue simple seulement (décision de Grégoire, 9 déc., 9 h 25 ; `js/accueil.js`, `js/vue-simple.js`) ; trouvé en chemin et corrigé : l'écran « Note finale » de la vue simple écrivait « 77.5 » (point) au lieu de « 77,5 » ; bancs au dixième (`vue-simple`, `vue-simple-points`, `profil-921`, `profil-922`, `tableau-de-notation-1`), « codex » toléré dans `.vs-apropos` (même texte dans les trois vues, Grégoire, 8 déc., 19 h 02), référence épinglée de la vue simple retouchée à la main (seuls les mots « saisir les présences, » retirés : ne la régénère pas hors du Mac). Sous Chromium : ces bancs verts. Release refaite en `--build-only` : 1.270.0, build `1209-0944`. Vitest 14 014 / 14 014.

```
Mandat : seconde reprise du verdict WebKit et de la mise en ligne de la 1.270.0. Mac REDÉMARRÉ juste avant, sur secteur, Chrome, Teams et Drift fermés. Feu vert de Grégoire (9 déc., 7 h 11) : vert = en ligne sans l'attendre ; au moindre rouge hors de la délégation, rien ne part. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. La garde de mémoire n'est jamais forcée.

Sommet attendu : le commit qui ajoute cette section (sha au lancement) ; `origin/main` attendu `178165efd`. Ne refais pas la release. Fichiers servis changés depuis ton rapport `68b52daf7` : `styles.css`, `css/accueil-aujourdhui.css`, `js/accueil.js`, `js/vue-simple.js`, et les quatre points de version.

1. Ouverture : `git fetch` ; deux sommets, `main` ancêtre (un écart : arrêt, rapport). Mémoire libre, secteur, heure. Arbre `../labo-codex-1.270.0` en avance rapide, propre.

2. Sous WebKit, un à un : `vue-simple`, `vue-simple-points`, `vue-simple-modeles-actuels-epingles`, `profil-921-note-de-session-sommative`, `profil-922-completion-sommative`, `tableau-de-notation-1`, puis les bancs dont le nom contient `accueil`, `pied`, `apropos` ou `en-tete` (le changement de `styles.css` touche « À propos » de la vue étendue aussi). Un rouge hors base : arrêt, rapport. Puis Vitest entier et les deux bancs d'équivalence.

3. Mémoire libre sous 70 % après l'étape 2 : pousse le rapport, arrête-toi et dis-le (redémarrage, puis verdict sur le même sommet). Sinon, enchaîne.

4. Verdict complet sous WebKit (`pas.sh` ; le 8b par `node verdict-pas-a-pas.mjs <racine> jouer 8 20 b` ; un demi-morceau coupé par le chien de garde se rejoue par la même commande directe), sous `caffeinate -i`, une seule suite à la fois. Rouges connus : la base. Délégation : règle 18. Si la garde de mémoire refuse un morceau : pousse le rapport avec le dernier demi-morceau joué et arrête-toi (reprise après redémarrage au demi-morceau suivant).

5. Vert : comme l'étape 5 du premier mandat, build `1209-0944`. Rapport : section « Seconde reprise » au même fichier.
```

## Troisième reprise, après le verdict rouge de 14 h 06 (pulsation de « Description », P au dixième, six bancs)

Le verdict complet (rapport `fb66d6660`) a rendu 13 rouges hors base dans 8 bancs. Corrigé dans le nuage :
- **Parcours « Évaluer »** : depuis « Conversion » (#1277), l'étiquette « Description » n'était plus dans la partie visible de la liste quand le parcours la faisait pulser. Le parcours amène maintenant l'étiquette visée dans la liste avant de la faire pulser (`js/parcours-evaluer.js`, `js/materiel-dissection.js`, export `amenerEtiquette`), commit `92964544c`.
- **`seuils-une-source`** : mesuré, c'est la note au dixième (#1076, voulue) : la fiche de Jovial Castor a P à 64,9 %, qui s'affichait 65 % et passait le repère à l'unité ; elle passe maintenant sous « < 65 ». Le banc attend cette seule pastille, « P 64,9 % R ».
- **Six bancs restés à l'ancien état** : `golden-master-procedural-L2-0` (P STD 81,5, P SOM 77,9), `pratiques-898-echelle-a-l-adoption` (export au dixième), `niveau-sans-seuils` (87,5), `materiel-dissection-1` et `materiel-dissection-sous-total-2026-11-13` (18 étiquettes), `chaines-etapes-1149-lot-3b` (trois libellés du menu « Calcul de la note » : « Tous les résultats comptent, chacun à son poids », « Une sélection de résultats compte, avec les obligatoires », « Le nombre de tâches acceptables fixe la note »).

Sous Chromium : ces huit bancs verts. Release refaite en `--build-only` : 1.270.0, build `1209-1421`. Vitest 14 014 / 14 014.

```
Mandat : troisième reprise du verdict WebKit et de la mise en ligne de la 1.270.0. Mac REDÉMARRÉ juste avant, sur secteur, Chrome, Teams et Drift fermés. Feu vert de Grégoire (9 déc., 7 h 11) : vert = en ligne sans l'attendre ; au moindre rouge hors de la délégation, rien ne part. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. La garde de mémoire n'est jamais forcée.

Sommet attendu : le commit qui ajoute cette section (sha au lancement) ; `origin/main` attendu `178165efd`. Ne refais pas la release. Fichiers servis changés depuis ton rapport `fb66d6660` : `js/parcours-evaluer.js`, `js/materiel-dissection.js`, et les quatre points de version (`index.html` re-jetonné).

1. Ouverture : `git fetch` ; deux sommets, `main` ancêtre (un écart : arrêt, rapport). Mémoire libre, secteur, heure. Arbre `../labo-codex-1.270.0` en avance rapide, propre.

2. Sous WebKit, un à un : `je-regarde-evaluer-2026-11-18`, `seuils-une-source`, `golden-master-procedural-L2-0`, `pratiques-898-echelle-a-l-adoption`, `niveau-sans-seuils`, `materiel-dissection-1`, `materiel-dissection-sous-total-2026-11-13`, `chaines-etapes-1149-lot-3b`, puis les bancs dont le nom contient `dissection` ou `parcours-evaluer`. Un rouge hors base : arrêt, rapport. Puis Vitest entier et les deux bancs d'équivalence.

3. Mémoire libre sous 70 % après l'étape 2 : pousse le rapport, arrête-toi et dis-le (redémarrage, puis verdict sur le même sommet). Sinon, enchaîne.

4. Verdict complet sous WebKit (`pas.sh` ; le 8b par `node verdict-pas-a-pas.mjs <racine> jouer 8 20 b` ; un demi-morceau coupé par le chien de garde se rejoue par la même commande directe), sous `caffeinate -i`, une seule suite à la fois. Rouges connus : la base. Délégation : règle 18. Si la garde de mémoire refuse un morceau : pousse le rapport avec le dernier demi-morceau joué et arrête-toi (reprise après redémarrage au demi-morceau suivant).

5. Vert : comme l'étape 5 du premier mandat, build `1209-1421`. Rapport : section « Troisième reprise » au même fichier.
```
