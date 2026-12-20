# Mandat : verdict WebKit de la 1.281.0

Écrit le 20 déc. 2026 vers 10 h 40 (Toronto) par le fil « Assembler la version 1.281.0 » (Opus). Réunion, release et Vitest faits dans le nuage ; le Mac joue le balayage et le verdict sous WebKit.

Nouvelles : titre et huit lignes VALIDÉS par Grégoire le 20 déc. (10 h 36-10 h 38, Toronto).
Feu vert de mise en ligne : DONNÉ (voir « Lancement »).

**Le verdict se joue AU PREMIER PLAN de la session, un demi-morceau à la fois, jamais en tâche de fond.** Deux redémarrages du Mac : avant le balayage, puis avant le verdict.

```
Mandat : verdict WebKit de la 1.281.0. Session de Claude Code dans le dossier du dépôt, sur secteur, Chrome, Teams et Drift fermés, Mac redémarré. Règles 17 (balayage large) et 18 (délégation) de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan (aucune commande en arrière-plan) : un demi-morceau, puis le suivant.

Contenu, réuni dans le nuage sur `assemblage/1.281.0-2026-12-20` (sommet : le sha donné au lancement), parti de `origin/main` = `a5f8f8c` (1.280.1 et son relais), dans cet ordre :
- branche `correctif/ferme-cet-onglet-toucher-a-cote` (830f8e4, sans PR) : sur iPad, « Ferme cet onglet » ne se ferme plus au toucher à côté (`informer({ boutonSeul })`, js/ui-dialogues.js, js/codex.js) ;
- PR 172 (925e962) : légende des tampons du PDF de rétroaction, dessin peint à 256 px de grand côté (js/synthese-retroaction-data.js) ; pari sur un défaut vu seulement sur iPad ;
- PR 173 (3315d81) : bibliothèque de tampons, « Retirer de ma palette » pour un tampon à soi ;
- PR 177 (ea97a90) : noms scouts plus variés en mode anonymisé (format `scout2`, mapping refait une fois) ;
- PR 176 (0e87c80) : tableau de notation, bascule « Afficher : Niveau | Note chiffrée », en vue étendue le cadre du tableau défile lui-même avec l'en-tête collé ;
- PR 180 (b6e88d3) : orthopédagogie, deux types de codes (erreur, processus), rapport erreurs-mots sur les erreurs seules ;
- PR 181 (3ca97fc) : Chrome en ligne, aperçu PDF de « Consignes » (`accorderSelecteurCran`) et départ de flèche reculé (`parUnDepartRecule`, js/parcours-moteur.js) ;
- PR 178 (aa62a9e) : #1183, la palette des tampons d'un bloc à la fusion (js/codex.js) ;
- PR 179 (7f9b784) : lot A, démo et ouverture d'un codex (#1312 quitter la démo à l'ouverture et à la fusion, #1313 purge d'office après « Remplacer » complet, #1314 fenêtre « Ce fichier ne parle pas des mêmes cours », #1308 « · Par standards » en démo).
Conflits : seulement le jeton de `js/codex.js` dans index.html (lots A, B, « Ferme cet onglet »), résolu à la main. Release faite : 1.281.0 (`release.mjs minor`, build 1220-1036 après un --build-only, 18 jetons rebumpés dont tableau-notation.js et .css). Vitest 14 822 / 14 822 dans le nuage. Chromium PAS joué sur l'assemblage (chaque PR l'a joué sur ses bancs). Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` attendu `a5f8f8c` ; sommet de `origin/assemblage/1.281.0-2026-12-20` = le sha du lancement ; un écart : arrêt, rapport. `git merge-base --is-ancestor origin/main origin/assemblage/1.281.0-2026-12-20` doit réussir. Note mémoire libre, secteur, heure. Arbre à part : `git worktree add ../labo-codex-1.281.0 origin/assemblage/1.281.0-2026-12-20`, branche locale du même nom ; `npm ci` dans `tests/`.

2. Vitest entier (depuis `tests/`), vert.

3. Balayage (règle 17), avant le verdict. Sous WebKit, un à un, sous `caffeinate -i`, avec les gardes de charge et de mémoire, les bancs de `tests/integration` dont le NOM contient : `codex`, `ouvr`, `import`, `charg`, `fusion`, `archive`, `reserve`, `demo`, `parcours`, `bulle`, `ipad`, `tampon`, `biblioth`, `palette`, `tableau`, `notation`, `ortho`, `anonym`, `scout`, `retroaction`, `pdf`, `autoevaluation`, `consignes`. Compte au rapport.
   POINTS D'ATTENTION :
   (a) PR 179 : ouvrir ou fusionner un codex pendant la démo QUITTE la démo d'office (voulu). Un banc qui attendait la démo intacte après une ouverture ou une fusion : cas 2 (règle 18) seulement si c'est la seule cause.
   (b) PR 181 : une flèche de parcours peut désormais partir d'un point reculé le long de la bulle là où aucune flèche n'était tracée ; une géométrie de flèche qui change dans ce seul cas : cas 2. `bulle-fixe`:28 et `bulle-et-bandeau`:193 étaient rouges sous Chromium par artefact des barres cachées ; sous WebKit ils doivent rester comme sur main.
   (c) PR 176 : en vue étendue, le cadre du tableau de notation défile lui-même (hauteur bornée à l'écran) ; un banc qui faisait défiler la fenêtre pour atteindre une ligne basse du tableau : cas 2 seulement si c'est la seule cause.
   (d) PR 177 : un banc qui attend un nom scout précis voit un autre nom (format `scout2`) : cas 2.
   (e) Rouges connus : base de la 1.280.1 (22 rouges), `ortho-parcours-ouvrir-ton-service` à 1180 × 690 (#1357, intermittent de la base), `demo-deja-ouverte-troisieme-groupe` (rouge base au balayage de la 1.280.1). Un rouge se rejoue UNE fois sur `main` avant de conclure (rouge aussi sur main = base ou intermittent ; vert sur main = arrêt, rapport). Mémoire libre sous la garde : pousse le rapport et arrête-toi en le disant.
   Fin du balayage : pousse le rapport du balayage sur la branche d'assemblage et ARRÊTE-TOI en le disant : Grégoire redémarre le Mac avant le verdict.

4. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, sur le sommet laissé par le balayage. Délégation : règle 18.

5. Rapport `plans de travail/RAPPORT-2026-12-20-assemblage-1.281.0.md` (ouverture, balayage, verdict, chaque cas de délégation), poussé sur la branche d'assemblage.

6. MISE EN LIGNE, seulement si la section « Lancement » dit OUI et que le verdict est vert (aucun rouge hors base ni hors délégation) : `main` avance EN RAPIDE sur le sommet de la branche d'assemblage (`git push origin assemblage/1.281.0-2026-12-20:main`, jamais de force) ; vérifie que Netlify publie le déploiement de production de ce sha et que `version.json` servi dit 1.281.0 ; coche au BACKLOG #1312, #1313, #1314 et #1308 (livrés par la PR 179 ; #1183 est déjà coché) ; écris le RELAIS (`RELAIS.md`) et le rapport final sur `main`. Puis les demandes n° 172, 173, 176, 177, 178, 179, 180 et 181 : si GitHub ne les marque pas fusionnées, commentaire « réunie dans la 1.281.0 », puis les fermer. Retire l'arbre `../labo-codex-1.281.0` s'il est propre (`git worktree remove`, jamais `--force`). Un rouge hors délégation : RIEN ne part, rapport poussé, arrêt.
```

## Lancement

20 déc. 2026, 10 h 38 (Toronto) : Grégoire écrit « Oui, et feu vert pour la mise en ligne » (chat du projet), après avoir validé une à une les lignes des Nouvelles (ligne 6 « on la garde »). La section 6 s'applique. Build 1220-1036, Vitest 14 822 / 14 822. Chromium joué dans le nuage sur l'assemblage pour les bancs neufs (lot A, #1183, ortho deux types, tableau note chiffrée, bibliothèque 1158, autoévaluation-consignes) : 32 verts, 1 sauté, 0 rouge. Sommet de lancement : le commit qui ajoute cette section. Deux redémarrages du Mac : avant le balayage, puis avant le verdict (pousse le rapport du balayage et arrête-toi en le disant ; la reprise joue le verdict seul, sommet inchangé sauf bancs retouchés par la règle 18).
