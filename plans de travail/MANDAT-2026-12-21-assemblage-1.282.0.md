# Mandat : verdict WebKit de la 1.282.0

Écrit le 20 déc. 2026 vers 21 h 35 (Toronto) par le fil « Assembler la version 1.282.0 » (Opus). Réunion, release, Vitest et Chromium des bancs du lot faits dans le nuage ; le Mac joue le balayage et le verdict sous WebKit.

Nouvelles : titre et trois lignes VALIDÉS par Grégoire le 20 déc. (21 h 26-21 h 28, Toronto).
Feu vert de mise en ligne : DONNÉ (voir « Lancement »).

**Le verdict se joue AU PREMIER PLAN de la session, un demi-morceau à la fois, jamais en tâche de fond.** Deux redémarrages du Mac : avant le balayage, puis avant le verdict.

```
Mandat : verdict WebKit de la 1.282.0. Session de Claude Code dans le dossier du dépôt, sur secteur, Chrome, Teams et Drift fermés, Mac redémarré. Règles 17 (balayage large) et 18 (délégation) de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan (aucune commande en arrière-plan) : un demi-morceau, puis le suivant.

Contenu, réuni dans le nuage sur `assemblage/1.282.0-2026-12-21` (sommet : le sha donné au lancement), parti de `origin/main` = `67cbc6f` (1.281.0 et son relais), dans cet ordre :
- PR 182 (262fc90, puis son correctif de352f3) : « Photographier une production » : action « Photographier » au menu Actions de la liste des évaluations et bouton sous la zone de dépôt de « Préparer » (js/photo-copie.js, neuf) ; « Préparer » lit un ZIP (`lireZipDeCopies`, js/travaux-import.js) ; « Envoyer » dans « Exporter des travaux » (`preparerEnvoiCopies`, js/travaux-archivage.js ; feuille de partage, repli « Télécharger ») ; textes « copie » → « production » validés par Grégoire ; correctif de352f3 : quand toute la file de « Préparer » vient d'une même production photographiée, elle devient la production du lot (le menu « Production » de l'Inspecteur la montre ; défaut vu par Grégoire sur iPad le 20 déc. 21 h 37) ;
- PR 183 (6f1e80f) : un tampon posé sans définition se lit dans ce qu'il reste de lui (`_resteDUnTampon`, js/travaux-outils.js), peint à l'écran et au PDF, rangé sous sa catégorie d'origine ; lecture seule, rien n'est écrit dans les données.
Conflits : le seul jeton de `js/travaux-archivage.js` dans index.html à la réunion du correctif (pris de l'assemblage). Release faite : 1.282.0 (`release.mjs minor`, build 1220-2129), puis `--build-only` après le correctif : build 1220-2141. Vitest 14 857 / 14 857 dans le nuage. Chromium dans le nuage : `photographier-une-copie` (6 verts aussi après le correctif), `tampons-jamais-effaces-figes-1-279`, `bibliotheque-deux-colonnes-1158` : 25 verts, 1 sauté, 0 rouge. Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` attendu `67cbc6f` ; sommet de `origin/assemblage/1.282.0-2026-12-21` = le sha du lancement ; un écart : arrêt, rapport. `git merge-base --is-ancestor origin/main origin/assemblage/1.282.0-2026-12-21` doit réussir. Note mémoire libre, secteur, heure. Arbre à part : `git worktree add ../labo-codex-1.282.0 origin/assemblage/1.282.0-2026-12-21`, branche locale du même nom ; `npm ci` dans `tests/`.

2. Vitest entier (depuis `tests/`), vert.

3. Balayage (règle 17), avant le verdict. Sous WebKit, un à un, sous `caffeinate -i`, avec les gardes de charge et de mémoire, les bancs de `tests/integration` dont le NOM contient : `photo`, `import`, `prepar`, `travaux`, `zip`, `export`, `envoi`, `liste`, `actions`, `depot`, `tampon`, `biblioth`, `palette`, `pdf`, `retroaction`, `synthese`, `anonym`, `recevoir`, `annot`, `codex`. Compte au rapport.
   POINTS D'ATTENTION :
   (a) PR 182 : le menu « Actions » d'une rangée offre « Photographier » (même avec une production déjà importée, sauf remplacée ou non recevable) ; la zone de dépôt annonce « PDF, JPEG, PNG, HEIC, ZIP » ; un bouton « Photographier une production » sous la zone ; « Envoyer » dans la carte d'export. Un banc qui comptait les options du menu, lisait le texte exact de la zone de dépôt ou comptait les boutons de la carte d'export : cas 2 (règle 18) seulement si c'est la seule cause.
   (b) PR 182 sous WebKit : `photographier-une-copie.spec.js` n'a jamais tourné sous WebKit. Le lot 3 témoigne `navigator.share`/`canShare` ; s'il rougit sur la seule mise en place du témoin (pas sur un geste de l'app), cas 2 ; tout autre rouge : arrêt, rapport.
   (c) PR 183 : un tampon sans définition est maintenant peint et rangé sous sa catégorie d'origine, plus sous « Autres tampons ». Un banc qui attendait « Autres tampons » pour un tampon dont la catégorie est au registre `tamponsRetires` : cas 2.
   (d) Rouges connus : base de la 1.281.0 (23 rouges : 22 à `echecsConnus`, `pratique-restee-en-denotation-2026-12-04` aux intermittents), `ortho-parcours-ouvrir-ton-service` (#1357, intermittent), `demo-deja-ouverte-troisieme-groupe`. Un rouge se rejoue UNE fois sur `main` avant de conclure (rouge aussi sur main = base ou intermittent ; vert sur main = arrêt, rapport). Mémoire libre sous la garde : pousse le rapport et arrête-toi en le disant.
   Fin du balayage : pousse le rapport du balayage sur la branche d'assemblage et ARRÊTE-TOI en le disant : Grégoire redémarre le Mac avant le verdict.

4. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, sur le sommet laissé par le balayage. Délégation : règle 18.

5. Rapport `plans de travail/RAPPORT-2026-12-21-assemblage-1.282.0.md` (ouverture, balayage, verdict, chaque cas de délégation), poussé sur la branche d'assemblage.

6. MISE EN LIGNE, seulement si la section « Lancement » dit OUI et que le verdict est vert (aucun rouge hors base ni hors délégation) : `main` avance EN RAPIDE sur le sommet de la branche d'assemblage (`git push origin assemblage/1.282.0-2026-12-21:main`, jamais de force) ; vérifie que Netlify publie le déploiement de production de ce sha et que `version.json` servi dit 1.282.0 ; écris le RELAIS (`RELAIS.md`) et le rapport final sur `main`. Puis les demandes n° 182 et 183 : si GitHub ne les marque pas fusionnées, commentaire « réunie dans la 1.282.0 », puis les fermer. Retire l'arbre `../labo-codex-1.282.0` s'il est propre (`git worktree remove`, jamais `--force`). Un rouge hors délégation : RIEN ne part, rapport poussé, arrêt.
```

## Lancement

20 déc. 2026, 21 h 29 (Toronto) : Grégoire choisit « Oui, feu vert » à la question « Donnes-tu le feu vert pour mettre la 1.282.0 en ligne si le verdict WebKit est vert ? » (fil « Assembler la version 1.282.0 »), après avoir validé une à une les lignes des Nouvelles, les suppositions des PR 182 et 183 et les textes « production ». La section 6 s'applique. Build 1220-2141, Vitest 14 857 / 14 857. Sommet de lancement : le commit qui ajoute ce mandat. Deux redémarrages du Mac : avant le balayage, puis avant le verdict (pousse le rapport du balayage et arrête-toi en le disant ; la reprise joue le verdict seul, sommet inchangé sauf bancs retouchés par la règle 18).

Essai iPad de Grégoire (20 déc. 21 h 37, aperçu de la PR 182 sur un petit codex) : plusieurs pages et netteté à 1 400 px CONFIRMÉES ; le défaut de production du lot qu'il a vu est corrigé par de352f3, pas rejoué sur l'iPad.
