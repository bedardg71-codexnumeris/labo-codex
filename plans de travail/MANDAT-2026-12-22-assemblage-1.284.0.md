# Mandat : verdict WebKit de la 1.284.0

Écrit le 22 déc. 2026 (Toronto) par le fil « Assembler la version 1.284.0 » (Opus). Réunion, release, Vitest et Chromium faits dans le nuage ; le Mac joue le balayage et le verdict sous WebKit.

Feu vert de mise en ligne : **DONNÉ, si le verdict est vert** (voir « Lancement »).

**Le verdict se joue AU PREMIER PLAN de la session, un demi-morceau à la fois, jamais en tâche de fond.** Deux redémarrages du Mac, faits par Grégoire : avant le balayage, puis avant le verdict.

```
Mandat : verdict WebKit de la 1.284.0. Session de Claude Code dans le dossier du dépôt, sur secteur, Chrome, Teams et Drift fermés, Mac redémarré. Règles 17 (balayage large) et 18 (délégation) de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan (aucune commande en arrière-plan) : un demi-morceau, puis le suivant.

Contenu, réuni dans le nuage sur `assemblage/1.284.0-2026-12-22` (sommet : le sha donné au lancement), parti de `origin/main` = `7781fa755` (1.283.0 et son relais), dans cet ordre :
- PR 194 (a153e10) : « copie » devient « production » dans les textes de toute l'application (« copie » reste pour un duplicata) ;
- PR 195 (d2f9642) : #1059, l'import d'une cartouche en texte enregistre et demande avant de remplacer ; #1108, la « Grille de base » porte `ponderation` ;
- PR 199 (141adfd) : l'export entre collègues porte l'extension .luciole, Blob en application/octet-stream ; les .lcz s'importent toujours ;
- PR 200 (6328e1b) : l'avis de doublon signale l'original et sa copie gardés tous deux en bibliothèque ;
- PR 197 (334fdb1) : « Effacer Luciole de cet appareil » : js/effacer-appareil.js, effacer.html et js/effacer-appareil-page.js (neufs), ajoutés à la liste blanche de publication ;
- PR 198 (b0bb4e2) : calme au repos, replis devant color-mix(), saisie du champ Étudiant·e gardée dans « Préparer », ligne de l'À propos sur l'IA ; `defer` n'y est PAS ;
- PR 196 (65fef5f) : onglet Conception › « Skills IA » et bibliothèque IA ; js/skills/skill-pratique-notation.js et ses deux bancs retirés, repris par bibliotheque-ia-2026-12-22 ;
- PR 194, retouches du matin (37a3f46) : « Production de ces fichiers » au pluriel, « 1 production sur 4 manque » ;
- PR 201 (e079ae6) : le ciel de l'en-tête se fige après une minute sans geste et repart au premier geste (js/main.js) ;
- banc 976-corriger-le-da : « 1 copie » → « 1 production », oublié par la PR 194.
Conflits, tous réglés : jetons et commentaires des balises d'index.html (les deux commentaires gardés), note du menu Fichiers des cartouches (« Fichiers .json, .md, .txt et .luciole », banc bibliotheque-deux-colonnes-1155 aligné), liste blanche de la sentinelle « copie devient production ». Release : 1.284.0 (`release.mjs minor`), build au `version.json`. Vitest vert dans le nuage (au push). Chromium : voir « Chromium dans le nuage » au bas de ce fichier. Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` attendu `7781fa755` ; sommet de `origin/assemblage/1.284.0-2026-12-22` = le sha du lancement ; un écart : arrêt, rapport. `git merge-base --is-ancestor origin/main origin/assemblage/1.284.0-2026-12-22` doit réussir. Note mémoire libre, secteur, heure. Arbre à part : `git worktree add ../labo-codex-1.284.0 origin/assemblage/1.284.0-2026-12-22`, branche locale du même nom ; `npm ci` dans `tests/`.

2. Vitest entier (depuis `tests/`), vert.

3. Balayage (règle 17), avant le verdict. Sous WebKit, un à un, sous `caffeinate -i`, avec les gardes de charge et de mémoire :
   - tous les bancs que l'assemblage touche : `git diff --name-only origin/main HEAD -- tests/integration` ;
   - puis ceux dont le NOM contient : `bibliotheque`, `cartouche`, `partage`, `doublon`, `pratique`, `skill`, `vue-simple`, `reserve`, `archiver`, `emprunter`, `renvoyer`, `codex`, `prepar`, `etats-vides`, `accueil`, `lucioles`, `suivi`, `demo`, `ortho`, `effacer`, `reinitialiser`, `sauvegarde`.
   Compte au rapport.
   POINTS D'ATTENTION :
   (a) PR 194 : un banc qui attend encore « copie » pour le travail d'un·e élève : cas 2 (règle 18) si c'est la seule cause. Un texte de l'application qui dirait encore « copie » dans ce sens : cas 3, à nommer.
   (b) PR 197 : `effacer-luciole-de-cet-appareil` n'a jamais tourné sous WebKit (`indexedDB.databases()`, `BroadcastChannel`, départ sans invite). Un rouge y est un arrêt, pas un cas 2 : le geste efface des données. ⛔ Aucun essai de ce geste sur l'adresse réelle, ni dans le Safari de Grégoire.
   (c) PR 198 : `base-lisible-avant-les-modules` tient l'invariant « aucun appel à la base avant db-ready ». Un rouge = arrêt, rapport.
   (d) PR 196 : l'écran « Pratique de notation » de la vue simple et la rangée d'onglets de Conception ont changé (vue-simple-modeles-actuels-epingles : la référence épinglée se reprend sous WebKit si la zone des skills est la seule cause, cas 2). L'essai du presse-papier est sauté sous WebKit (voulu).
   (e) PR 194 : `critere-algorithmique-calculs-4c` l. 159 (« le poser dans la phrase du décompte ») rougit par intermittence sous Chromium depuis la PR 194 (environ une fois sur deux ; 11 verts sur 11 sur main) : la phrase tapée revient par-dessus celle que l'essai écrit dans le champ caché pendant que la vue garde le focus. Le code de ces modules n'a changé que dans ses textes. Rouge sous WebKit : joue-le cinq fois de chaque côté, sans reprise, et note les comptes ; s'il est rouge seulement sur l'assemblage, arrêt et rapport.
   (f) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json. Un rouge se rejoue UNE fois sur `main` avant de conclure (rouge aussi sur main = base ou intermittent ; vert sur main = arrêt, rapport). Mémoire libre sous la garde : pousse le rapport et arrête-toi en le disant.
   Fin du balayage : pousse le rapport du balayage sur la branche d'assemblage et ARRÊTE-TOI en le disant : Grégoire redémarre le Mac avant le verdict.

4. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, sur le sommet laissé par le balayage. Délégation : règle 18.

5. Rapport `plans de travail/RAPPORT-2026-12-22-assemblage-1.284.0.md` (ouverture, balayage, verdict, chaque cas de délégation), poussé sur la branche d'assemblage.

6. MISE EN LIGNE, seulement si la section « Lancement » dit OUI et que le verdict est vert (aucun rouge hors base ni hors délégation) : `main` avance EN RAPIDE sur le sommet de la branche d'assemblage (`git push origin assemblage/1.284.0-2026-12-22:main`, jamais de force) ; vérifie que Netlify publie le déploiement de production de ce sha, que `version.json` servi dit 1.284.0 et que `effacer.html` est servi ; écris le RELAIS (`RELAIS.md`) et le rapport final sur `main`. Puis les demandes n° 194 à 201 : si GitHub ne les marque pas fusionnées, commentaire « réunie dans la 1.284.0 », puis les fermer. Retire l'arbre `../labo-codex-1.284.0` s'il est propre (`git worktree remove`, jamais `--force`). Sans ce OUI, ou avec un rouge hors délégation : RIEN ne part, rapport poussé, arrêt.
```

## Chromium dans le nuage (22 déc., indice, pas un verdict)

Suite entière, 517 fichiers, sur 8d60d0d9e (avant les retouches du matin et la PR 201) : 2 276 verts, 71 rouges, 66 sautés. Les rouges absents de la liste du 19 déc. ont été rejoués sur main et sur le sommet final (a283260b9), trois fois chacun : aucun n'est rouge sur l'assemblage seul, sauf l'intermittent de `critere-algorithmique-calculs-4c` (point (e)). `copie-demo-bibliotheque-31-oct` et `critere-algorithmique-dit-vrai` rougissent des deux côtés, `je-regarde-commentaires` et `lot-i-bis` sur main aussi. Sur a283260b9, 18 bancs rejoués (effacer, Skills IA, archives, base lisible, 976, doublons) : 86 verts, 5 rouges tous connus. Le ciel en pause (PR 201) n'a pas de banc de navigateur, seulement une sentinelle Vitest et une mesure.

## Restent hors du verdict (gestes de Grégoire)

- Export d'un partage sur l'iPad (Safari) : le fichier doit finir par .luciole, sans « .zip » ajouté.
- Rangée d'onglets de Conception en portrait sur l'iPad (elle dépasse de 38 px à 820 px et défile).
- Import dans Claude du .zip d'une COPIE de skill.
- « Effacer Luciole de cet appareil » dans le vrai Safari du Mac : seulement sur un aperçu Netlify, avec des données fictives, jamais sur l'adresse réelle.

## Lancement

Mise en ligne : OUI, si le verdict est vert. 22 déc. 2026, 7 h 58 (Toronto) : Grégoire choisit « Oui, si le verdict est vert » à la question « Mettre la 1.284.0 en ligne si le verdict Safari du Mac est vert ? » (fil « Assembler la version 1.284.0 »). Les Nouvelles sont validées (6 h 56). La section 6 s'applique.

Deux correctifs ajoutés APRÈS ce feu vert (22 déc., 8 h 30, build 1222-0828), trouvés par le balayage du Mac :
- « Effacer Luciole », en `file://` avec deux onglets : le second est prévenu par une clé de `localStorage` (WebKit n'y porte pas `BroadcastChannel`). Essai 5 rouge avant, 19 verts après, WebKit et Chromium du nuage ;
- #1363, le démarrage (`js/main.js`) et les gabarits attendent `db-ready` : base en retard, des interventions et des grilles étaient remplacées. Défaut déjà en ligne. Banc neuf `demarrage-attend-la-base-1363.spec.js`, rouge sur main, vert ici. **Inclusion ACCEPTÉE par Grégoire (22 déc., 8 h 55, Toronto) : « Oui, dans la 1.284.0 ».** La carte disait : vérification Safari rejouée avec le correctif, puis mise en ligne si elle est verte. L'étape 6 s'applique donc au sommet qui porte ce correctif.

Le balayage reprend sur ce sommet, les deux bancs ci-dessus en premier. `base-lisible-avant-les-modules` reste rouge (lectures seulement, #1363).

Troisième arrêt (rapport, § 5) : `js/main.js` pose maintenant `window.demarrageTermine` quand toutes les étapes asynchrones du démarrage ont fini (cartouche de départ comprise), et `attendre-application.js` l'attend. L'ordre du démarrage ne change pas. Le rouge n'a pas été reproduit dans le nuage (0 sur 10 avant comme après) : c'est au Mac de juger.

APRÈS le verdict, à la demande de Grégoire (22 déc., 8 h 35), et pas pendant (le sommet changerait) : si `etats-vides-preparer-copies` et les quatre essais de `comptes-erreurs-stock-1142` sont verts DU PREMIER COUP, les retirer de `echecsIntermittents` (`scripts/playwright-baseline.json`), avec `_note20261221` et `_note20261221b`, et cocher #1358 et #1359 au BACKLOG. Rouges, ou verts à la reprise seulement : ne rien retirer. Le rapport final dit lequel des deux.
