# Mandat : verdict WebKit de la 1.280.1

Écrit le 18 déc. 2026 vers 11 h 50 (Toronto) par le fil « Assembler la version avec la PR 170 » (Opus). Réunion, release et Vitest faits dans le nuage ; le Mac joue le balayage et le verdict sous WebKit.

Nouvelles : à trancher par Grégoire (voir le fil) ; correctif sans entrée propre, la règle est « une entrée par version mineure ».
Feu vert de mise en ligne : PAS ENCORE DONNÉ. La section « Lancement » est ajoutée seulement après un « oui » écrit de Grégoire.

**Le verdict se joue AU PREMIER PLAN de la session, un demi-morceau à la fois, jamais en tâche de fond.** Deux redémarrages du Mac : avant le balayage, puis avant le verdict.

```
Mandat : verdict WebKit de la 1.280.1. Session de Claude Code dans le dossier du dépôt, sur secteur, Chrome, Teams et Drift fermés, Mac redémarré. Règles 17 (balayage large) et 18 (délégation) de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan (aucune commande en arrière-plan) : un demi-morceau, puis le suivant.

Contenu, réuni dans le nuage sur `assemblage/1.280.1-2026-12-18` (sommet : le sha donné au lancement), parti de `origin/main` = `8a3a152` (1.280.0 et son relais) : demande n° 170 SEULE (sommet f5a60f6 : sur iPad et iPhone, une ouverture COMPLÈTE d'un codex montre la fenêtre « Ferme cet onglet », un seul bouton « Recharger sans fermer » qui recharge comme avant ; ouverture incomplète et Mac inchangés ; `js/codex.js`, `construireInviteFermerOnglet`, `_proposerLaSuiteDeLOuverture`, `_selecteurLaisseUneCopie` ; sentinelle Vitest `sentinelle-ipad-fermer-onglet-2026-12-18.test.js`, rougie au break-test). La demande n° 169 (fermée) n'entre PAS. Aucun conflit. Release faite : 1.280.1 (`release.mjs patch`, build 1218-1145). Vitest 14 773 / 14 773 dans le nuage. Chromium PAS joué. Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` attendu `8a3a152` ; sommet de `origin/assemblage/1.280.1-2026-12-18` = le sha du lancement ; un écart : arrêt, rapport. `git merge-base --is-ancestor origin/main origin/assemblage/1.280.1-2026-12-18` doit réussir. Note mémoire libre, secteur, heure. Arbre à part : `git worktree add ../labo-codex-1.280.1 origin/assemblage/1.280.1-2026-12-18`, branche locale du même nom ; `npm ci` dans `tests/`.

2. Vitest entier (depuis `tests/`), vert.

3. Balayage (règle 17), avant le verdict. Sous WebKit, un à un, sous `caffeinate -i`, avec les gardes de charge et de mémoire, les bancs de `tests/integration` dont le NOM contient : `codex`, `ouvr`, `import`, `charg`, `recharg`, `fusion`, `archive`, `reserve`, `demo`, `parcours-6`, `ipad`. Compte au rapport.
   POINTS D'ATTENTION : (a) la fenêtre neuve ne s'affiche que si `Appareil.ici().appareil` vaut `iPad` ou `iPhone` (agent iPad, ou Macintosh avec points tactiles > 1). Un banc qui simule un iPad et attend « Recharger la page » / « Recharger » après une ouverture complète voit désormais « Ferme cet onglet » / « Recharger sans fermer » : cas 2 (règle 18) seulement si c'est la seule cause, et le bouton recharge toujours. (b) Ouverture incomplète : inchangée partout ; un écart là n'est pas de la règle 18. (c) Rouges connus : base de la 1.280.0 (22 rouges) et `ortho-parcours-ouvrir-ton-service` à 1180 × 690 (#1357, intermittent de la base). Un rouge se rejoue UNE fois sur `main` avant de conclure (rouge aussi sur main = base ou intermittent ; vert sur main = arrêt, rapport). Mémoire libre sous la garde : pousse le rapport et arrête-toi en le disant.
   Fin du balayage : pousse le rapport du balayage sur la branche d'assemblage et ARRÊTE-TOI en le disant : Grégoire redémarre le Mac avant le verdict.

4. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, sur le sommet laissé par le balayage. Délégation : règle 18.

5. Rapport `plans de travail/RAPPORT-2026-12-18-assemblage-1.280.1.md` (ouverture, balayage, verdict, chaque cas de délégation), poussé sur la branche d'assemblage.

6. MISE EN LIGNE, seulement si la section « Lancement » dit OUI et que le verdict est vert (aucun rouge hors base ni hors délégation) : `main` avance EN RAPIDE sur le sommet de la branche d'assemblage (`git push origin assemblage/1.280.1-2026-12-18:main`, jamais de force) ; vérifie que Netlify publie le déploiement de production de ce sha et que `version.json` servi dit 1.280.1 ; écris le RELAIS (`RELAIS.md`) et le rapport final sur `main`. Puis la demande n° 170 : si GitHub ne la marque pas fusionnée, commentaire « réunie dans la 1.280.1 », puis la fermer. Retire l'arbre `../labo-codex-1.280.1` s'il est propre (`git worktree remove`, jamais `--force`). Un rouge hors délégation : RIEN ne part, rapport poussé, arrêt.
```

## Lancement

18 déc. 2026, 11 h 59 (Toronto) : Grégoire écrit « feu vert. » (chat du projet), en réponse à la demande d'un « oui » écrit pour mettre la 1.280.1 en ligne. La section 6 s'applique. Nouvelles : aucune ligne (Grégoire, 11 h 58). Build 1218-1145, Vitest 14 773 / 14 773. Sommet de lancement : le commit qui ajoute cette section. Deux redémarrages du Mac : avant le balayage, puis avant le verdict (pousse le rapport du balayage et arrête-toi en le disant ; la reprise joue le verdict seul, sommet inchangé sauf bancs retouchés par la règle 18).
