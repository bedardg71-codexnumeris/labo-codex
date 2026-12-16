# Mandat : verdict WebKit de la 1.277.0

Écrit le 16 déc. 2026 vers 4 h 20 (Toronto) par le fil « Assembler la version 1.277.0 » (Opus). Réunion, release et Vitest faits dans le nuage ; le Mac joue le balayage et le verdict sous WebKit.

Nouvelles 1.277 (titre et trois lignes) : VALIDÉES telles que proposées (Grégoire, 16 déc. 5 h 18, par la carte « Oui, en ligne si vert », dont la raison disait que ce oui valide aussi les Nouvelles).
Feu vert de mise en ligne : **OUI, en ligne si vert** (Grégoire, 16 déc. 5 h 18 Toronto, carte de décision du fil).

**Le verdict se joue AU PREMIER PLAN de la session, un demi-morceau à la fois, jamais en tâche de fond.** Leçon de la 1.276 : un verdict complet ne tient plus d'un seul redémarrage ; si la garde de mémoire refuse un morceau, pousse le rapport et arrête-toi en le disant (reprise après redémarrage, sommet inchangé).

```
Mandat : verdict WebKit de la 1.277.0. Session de Claude Code dans le dossier du dépôt, sur secteur, Chrome, Teams et Drift fermés, Mac redémarré. Règles 17 (balayage large) et 18 (délégation) de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan (aucune commande en arrière-plan) : un demi-morceau, puis le suivant.

Contenu, réuni dans le nuage sur `assemblage/1.277.0-2026-12-16` (sommet : le commit qui ajoute ce mandat, ou la section « Lancement », sha au lancement), parti de `origin/main` = `54bf106` (1.276.0 et son relais) : demande n° 147 (traces d'apprentissage, lot B : « Observer » par critère hors de « Par standards »). Fichiers neufs `js/observation-criteres.js` (porte, `window.ObserverCriteres`) et `js/pratiques/criteres-du-cours.js` ; touchés `observation-cibles.js`, `traces-apprentissage.js`, `tableau-notation.js`, `liste-evaluations.js`, `pratiques/inscriptions-cibles.js`, `trimestres.js`, `pack-demo-10.js` (trois observations fictives), `index.html`, glossaire ; export recherche 1.6 (`hors_copie.par_critere`). Même clé `inscriptionsCibles`, pseudo-ensemble `criteres:<groupe-cours>`. Fusion SANS conflit. Release faite : 1.277.0 (`release.mjs minor`, build 1216-0407) ; le rouge attendu sentinelle-825 (pack-demo-10.js touché sans release) est levé. Vitest 14 546 / 14 546 dans le nuage. Chromium (indice) PAS joué : le nuage ne peut plus le télécharger. Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` attendu `54bf106`, sommet de `origin/assemblage/1.277.0-2026-12-16` = le sha du lancement ; un écart : arrêt, rapport. `git merge-base --is-ancestor origin/main origin/assemblage/1.277.0-2026-12-16` doit réussir. Note mémoire libre, secteur, heure. Retire d'abord les arbres `../labo-codex-1.276.0` et `../labo-codex-1.275.0` s'ils sont propres (`git worktree remove`, jamais `--force`). Arbre à part : `git worktree add ../labo-codex-1.277.0 origin/assemblage/1.277.0-2026-12-16`, branche locale du même nom ; `npm ci` dans `tests/`.

2. Vitest entier (depuis `tests/`), vert ; les deux bancs d'équivalence au chiffre près.

3. Balayage large (règle 17), avant le verdict. Sous WebKit, un à un, sous `caffeinate -i`, avec les gardes de charge et de mémoire, les bancs de `tests/integration` dont le NOM contient : `observ`, `trace`, `profil`, `tampon`, `standards`, `cible`, `critere`, `evalu`, `liste`, `tableau`, `demo`, `export`, `glossaire`, `aide`, `planif`, `chaine` (les deux derniers : leçon de la 1.276, manqués par le balayage par noms) ; plus les fichiers ajoutés ou modifiés par la branche (`git diff --name-only origin/main...HEAD -- tests/integration`, aucun attendu). Compte au rapport. POINTS D'ATTENTION : (a) le bouton « Observer » s'ajoute à l'en-tête de la Liste et au bandeau du Tableau de notation : un banc qui compte les boutons de ces deux endroits, ou mesure leur largeur, relève de la règle 18 seulement si le seul écart est ce bouton ; sinon arrêt et rapport. (b) Démo : trois inscriptions de plus dans `pack-demo-10.js` ; un banc qui compte les inscriptions ou les traces de la démo, même règle. (c) `nous-faisons-recevoir` et `nous-faisons-evaluer` : connus intermittents ou lourds, `nous-faisons-evaluer` en DERNIER. Un rouge se rejoue UNE fois sur `main` avant de conclure (rouge aussi sur main = base ou intermittent, règle 18 ; vert sur main = arrêt, rapport). Mémoire libre sous la garde : pousse le rapport et arrête-toi en le disant.

4. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN. Rouges connus : la base (dont #1354, #1355, #1356, et `tampons-masques-bibliotheque-1216` inscrit aux intermittentes à la 1.276). Délégation : règle 18.

5. Rapport `plans de travail/RAPPORT-2026-12-16-assemblage-1.277.0.md` (ouverture, balayage, verdict, chaque cas de délégation), poussé sur la branche d'assemblage.

6. MISE EN LIGNE, seulement si la section « Lancement » dit OUI et que le verdict est vert (aucun rouge hors base ni hors délégation) : `main` avance EN RAPIDE sur le sommet de la branche d'assemblage (`git push origin assemblage/1.277.0-2026-12-16:main`, jamais de force) ; vérifie que Netlify publie le déploiement de production de ce sha et que `version.json` servi dit 1.277.0 ; écris le RELAIS (`RELAIS.md`) et le rapport final sur `main`. Puis la demande n° 147 : si GitHub ne la marque pas fusionnée, commentaire « réunie dans la 1.277.0 », puis la fermer. Un rouge hors délégation : RIEN ne part, rapport poussé, arrêt.
```

## Lancement

16 déc. 2026, 5 h 18 (Toronto) : Grégoire choisit « Oui, en ligne si vert ». La section 6 s'applique. Sommet de lancement : le commit qui ajoute cette section.
