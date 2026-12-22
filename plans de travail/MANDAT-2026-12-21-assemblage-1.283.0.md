# Mandat : verdict WebKit de la 1.283.0

Écrit le 21 déc. 2026 vers 18 h 20 (Toronto) par le fil « Assembler la version 1.283.0 » (Opus). Réunion, release, Vitest et Chromium des bancs du lot faits dans le nuage ; le Mac joue le balayage et le verdict sous WebKit.

Validé par Grégoire le 21 déc. : textes HL1 à HL6 et suppositions S1 à S13 du hors ligne (PR 188 ; S12 : « depuis ton dernier fichier » en vue simple) ; « critère » permis dans la zone du guide de pratique en vue simple (18 h 16) ; titre et quatre lignes des Nouvelles (18 h 17).
Feu vert de mise en ligne : DONNÉ (voir « Lancement »).

**Le verdict se joue AU PREMIER PLAN de la session, un demi-morceau à la fois, jamais en tâche de fond.** Deux redémarrages du Mac : avant le balayage, puis avant le verdict.

```
Mandat : verdict WebKit de la 1.283.0. Session de Claude Code dans le dossier du dépôt, sur secteur, Chrome, Teams et Drift fermés, Mac redémarré. Règles 17 (balayage large) et 18 (délégation) de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan (aucune commande en arrière-plan) : un demi-morceau, puis le suivant.

Contenu, réuni dans le nuage sur `assemblage/1.283.0-2026-12-21` (sommet : le sha donné au lancement), parti de `origin/main` = `a54904a` (1.282.0 et son relais), puis réuni avec `origin/main` = `c2a8ac4` (1.282.1, PR 189, fusionnée le 21 déc. à 19 h 15), dans cet ordre :
- PR 186 (906fdd9) : « Préparer ta pratique avec une IA » : zone de l'accueil de Conception › Pratiques ET de l'écran « Pratique de notation » de la vue simple (sous les trois familles) ; module js/skills/skill-pratique-notation.js (neuf) ; .zip du skill pour Claude, texte copié pour une autre IA ; aucune lecture du stockage ;
- PR 187 (c8e39c7) : « Captation » : carte de « Tes outils » de l'accueil à la place de « Listes » (« Listes » reste tant qu'aucun groupe n'existe), écran « Captation » (groupe, « Photographier une production », « Observer »), retour « Revenir à la captation » après l'importation ; js/vue-captation.js et css/vue-captation.css (neufs) ; aucune ligne neuve au menu de l'en-tête ;
- PR 188 (46f32f8 + c2e61f4) : hors ligne, lot 1 : fenêtre « Ce codex vient d'une version plus récente » à l'ouverture et à la fusion (pas à « Comparer ») ; ligne « Stockage protégé » de l'encadré « Espace de stockage » (lit `persisted()`, ne demande jamais `persist()`) ; mention « N copies évaluées depuis ton dernier codex » (« fichier » en vue simple) dans le menu du codex quand il n'est pas à jour ;
- PR 190 (082abb5) : bancs #1358 (etats-vides-preparer-copies) et #1359 (comptes-erreurs-stock-1142) qui ne dépendent plus des courses mesurées ; aucun fichier de l'app ;
- 1.282.1 (PR 189, c11aca7 et a883635, via c2a8ac4) : grilles importées, la bibliothèque et le menu se redessinent, « Dupliquer vers ce trimestre » (js/partage-section.js, js/partage-import.js, banc partage-import-rendu) ; déjà en ligne, réunie ici parce qu'elle a avancé main pendant l'assemblage ;
- 962dad2 : banc vue-simple.spec.js, « critère » toléré dans `.accueil-skill-ia--vue-simple` (décision de Grégoire).
Conflits : le jeton de `js/travaux-ui.js` dans index.html ; à la réunion de la 1.282.1, les quatre points de version et les jetons (pris de l'assemblage, puis `release.mjs --build-only`), et le paragraphe « Recevoir. » de la 1.282.1 repris à la main. Release faite : 1.283.0 (`release.mjs minor`, build 1221-1740), puis `--build-only` après la réunion de la 1.282.1 : build 1221-1930. Vitest 14 940 / 14 940 dans le nuage (aussi après la 1.282.1). Chromium dans le nuage, après la 1.282.1 : partage-import-rendu, hors-ligne-lot-1, skill, captation : 23 verts. Avant : hors-ligne-lot-1 (2 bancs), skill-pratique-notation, vue-de-captation, comptes-erreurs-stock-1142, etats-vides-preparer-copies, menu-demo, vue-simple : 87 verts après 962dad2. Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` attendu `c2a8ac4` ; sommet de `origin/assemblage/1.283.0-2026-12-21` = le sha du lancement ; un écart : arrêt, rapport. `git merge-base --is-ancestor origin/main origin/assemblage/1.283.0-2026-12-21` doit réussir. Note mémoire libre, secteur, heure. Arbre à part : `git worktree add ../labo-codex-1.283.0 origin/assemblage/1.283.0-2026-12-21`, branche locale du même nom ; `npm ci` dans `tests/`.

2. Vitest entier (depuis `tests/`), vert.

3. Balayage (règle 17), avant le verdict. Sous WebKit, un à un, sous `caffeinate -i`, avec les gardes de charge et de mémoire, les bancs de `tests/integration` dont le NOM contient : `hors-ligne`, `codex`, `fusion`, `ouvrir`, `stockage`, `espace`, `captation`, `photo`, `prepar`, `observ`, `accueil`, `outils`, `listes`, `menu`, `vue-simple`, `skill`, `pratique`, `partage`, `parcours-1`, `parcours-6`, `etats-vides`, `comptes-erreurs`. Compte au rapport.
   POINTS D'ATTENTION :
   (a) PR 187 : la carte « Listes » de « Tes outils » laisse sa place à « Captation » dès qu'un groupe existe. Un banc qui comptait les cartes de « Tes outils » ou cherchait « Listes » à l'accueil avec un groupe : cas 2 (règle 18) seulement si c'est la seule cause.
   (b) PR 188 : un banc qui ouvre ou fusionne un codex au `appVersion` PLUS RÉCENT que 1.283.0 voit maintenant la fenêtre de version : cas 2 si c'est la seule cause. Les nouveaux bancs `hors-ligne-lot-1-*` n'ont jamais tourné sous WebKit ; la réponse réelle de `persisted()` sous WebKit est à NOTER au rapport (c'est la mesure que Q8 sert à prendre).
   (c) PR 186 : l'essai du presse-papier est sauté sous WebKit (voulu). Un banc de la vue simple qui lisait l'écran « Pratique de notation » mot pour mot, ou en comptait les boutons : cas 2 si la zone du guide est la seule cause.
   (d) PR 190 : rejoue `etats-vides-preparer-copies` et `comptes-erreurs-stock-1142` SEULS, SANS reprise (`--retries=0`), trois fois chacun ; compte au rapport. Ne les retire PAS de `echecsIntermittents` : le rapport dit les chiffres, Grégoire décide.
   (e) Rouges connus : base de la 1.282.0 (22 à `echecsConnus` de scripts/playwright-baseline.json, intermittents dont #1357 à #1360). Un rouge se rejoue UNE fois sur `main` avant de conclure (rouge aussi sur main = base ou intermittent ; vert sur main = arrêt, rapport). Mémoire libre sous la garde : pousse le rapport et arrête-toi en le disant.
   Fin du balayage : pousse le rapport du balayage sur la branche d'assemblage et ARRÊTE-TOI en le disant : Grégoire redémarre le Mac avant le verdict.

4. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, sur le sommet laissé par le balayage. Délégation : règle 18.

5. Rapport `plans de travail/RAPPORT-2026-12-21-assemblage-1.283.0.md` (ouverture, balayage, verdict, chaque cas de délégation, mesure (d)), poussé sur la branche d'assemblage.

6. MISE EN LIGNE, seulement si la section « Lancement » dit OUI et que le verdict est vert (aucun rouge hors base ni hors délégation) : `main` avance EN RAPIDE sur le sommet de la branche d'assemblage (`git push origin assemblage/1.283.0-2026-12-21:main`, jamais de force) ; vérifie que Netlify publie le déploiement de production de ce sha et que `version.json` servi dit 1.283.0 ; écris le RELAIS (`RELAIS.md`) et le rapport final sur `main`. Puis les demandes n° 186, 187, 188 et 190 : si GitHub ne les marque pas fusionnées, commentaire « réunie dans la 1.283.0 », puis les fermer. Retire l'arbre `../labo-codex-1.283.0` s'il est propre (`git worktree remove`, jamais `--force`). Un rouge hors délégation : RIEN ne part, rapport poussé, arrêt.
```

## Lancement

21 déc. 2026, 18 h 17 (Toronto) : Grégoire choisit « Oui, feu vert » à la question « Donnes-tu le feu vert pour mettre la 1.283.0 en ligne si le verdict WebKit est vert ? » (fil « Assembler la version 1.283.0 »), après avoir validé les textes et suppositions de la PR 188, la tolérance « critère » du guide en vue simple et les Nouvelles. 19 h 29 : Mac redémarré, « feu vert » redit. La section 6 s'applique.

Premier lancement (sommet 2014698, 19 h 29) arrêté à l'ouverture par le Mac, comme voulu : main avait avancé à c2a8ac4 (1.282.1). Réunion faite dans le nuage, build 1221-1930. Sommet de lancement : le commit qui ajoute ce paragraphe. Le Mac a été redémarré à 19 h 29 et n'a rien joué depuis : pas de nouveau redémarrage avant le balayage si la mémoire libre est au-dessus de la garde ; un redémarrage avant le verdict (pousse le rapport du balayage et arrête-toi en le disant ; la reprise joue le verdict seul, sommet inchangé sauf bancs retouchés par la règle 18).

Après le balayage (rapport 4ac8cb5) : le rouge cas 3 de `vue-de-captation` (menu « Groupe » à 25 px sous WebKit) est réglé dans le nuage, commit qui suit ce rapport (css/vue-captation.css : apparence retirée, hauteur 56 px, chevron ; build 1221-1955). Le Mac rejoue `vue-de-captation` sous WebKit, sans reprise, sur le nouveau sommet ; s'il est vert, Grégoire redémarre le Mac et le verdict (étape 4) se joue sur ce sommet. Sommet de reprise : le commit qui ajoute ce paragraphe.
