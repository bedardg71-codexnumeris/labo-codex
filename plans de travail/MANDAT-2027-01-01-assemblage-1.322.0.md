# Mandat : verdict WebKit de la 1.322.0

Écrit le 1er janv. 2027 (Toronto) par le fil « Corriger les pertes de données » (Fable). Réunion, release et Vitest faits dans le nuage.

FUSION ET MISE EN LIGNE : « Oui j'approuve » de Grégoire le 1er janv. 2027, 15 h 43 (Toronto), en réponse aux deux questions du coordinateur (Nouvelles ; mise en ligne si Safari est vert), lu ainsi par le coordinateur et dit à Grégoire. Appliqué SI SAFARI EST VERT et APRÈS la 1.321.0 ; un échec inexpliqué arrête tout. Elles se font par le fil d'assemblage, depuis le nuage, jamais par ta session. Textes et suppositions de la PR 449 validés (15 h 09) ; avis de la PR 448 : « feu vert » (13 h 51).

```
Mandat : verdict WebKit de la 1.322.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. La garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.322.0-2027-01-01` (sommet : le sha donné au lancement), qui part de la 1.321.0 : cinq corrections de l'audit d'intégrité des données (449) ; fichier anonymisé, jugement « acceptable » d'un résultat sans grille, et son avis à l'écran de comparaison (448). Ne refais ni la réunion ni la release.

1. Ouverture : comme au point 1 du mandat de la 1.320.0 (`plans de travail/MANDAT-2027-01-01-assemblage-1.320.0.md`), avec les sha de ce lancement, l'arbre `../labo-codex-1.322.0` et un redémarrage du Mac fait depuis le verdict de la 1.321.0. La 1.321.0 doit être dans `origin/main` et le sommet en descendre ; sinon, arrête-toi et dis-le.
   TROUSSEAU : même règle. N'y réponds jamais toi-même.

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait, cette liste COURTE de bancs jamais vus sur le Mac, ou accordés dans le nuage : `un-seul-onglet-2027-01-01`, `renvoi-garde-le-tableau-blanc-2027-01-01`, `codex-garde-les-images-des-modeles-2027-01-01`, `comparaison-fichier-sans-jugements-2027-01-01`, `effacer-luciole-de-cet-appareil`, `reserve-hors-ligne-lot-a`, `reserve-hors-ligne-lot-b`, `codex-ouverture-interrompue-2026-12-30`, `codex-1012-fichier-d-origine`, `cloture-trimestre-1293`, `portrait-trimestre-2026-12-24`, `bandeau-maj-chargement`, `e1-archiver-trimestre`, `e3-renvoyer-trimestre`, `1028-archiver-copies`. RIEN D'AUTRE avant le verdict. Un rouge : rejoue-le une fois ; s'il reste rouge, compare l'instruction qui échoue à la 1.321.0 avant de conclure.

3 bis. BANC ACCORDÉ EN ROUTE : comme au point 3 bis du mandat de la 1.320.0, ajout compris.

4. Verdict complet sous WebKit : même commande et mêmes règles qu'au point 4 du mandat de la 1.320.0. Rouges connus : `scripts/playwright-baseline.json`, et les instructions relevées par le rapport de la 1.321.0.
   POINTS D'ATTENTION :
   (a) AUCUNE NOTE NE CHANGE, ni aucun niveau inscrit, dans une classe existante. Un écart de note est un arrêt.
   (b) UN SEUL ONGLET À LA FOIS (en tête de `js/db.js`). DEUX PAGES DU MÊME CONTEXTE Playwright sont deux onglets : la seconde montre `#ongletDejaOuvert` et n'ouvre pas la base tant qu'on n'a pas touché « Continuer ici ». Un banc qui ouvre une seconde page dans le même contexte et attend l'application est à accorder (fermer la première, ou toucher « Continuer ici ») : ce n'est pas un défaut. Un banc à UNE page qui montre cet écran, lui, est un ARRÊT.
   (c) JAMAIS VU SOUS WEBKIT : le verrou du navigateur (`navigator.locks`), la demande `ifAvailable`, la reprise de force (`steal`) après 2 secondes sans réponse, le rechargement d'une page qui retrouve son verrou sans montrer l'écran. Si `un-seul-onglet` rougit sous WebKit, note l'état rendu par `window.ongletUnique.etat()` dans chaque page et arrête-toi : c'est le cœur du lot.
   (d) DÉMARRAGE : la base ne s'ouvre qu'une fois la main obtenue. Un démarrage plus lent, ou l'écran « base muette » à l'ouverture d'une seule page, est un arrêt.
   (e) CHANGEMENT VOULU : « Clore » n'efface plus `sa` ni `caf` ; l'étape « … sont effacés » n'est plus dans la fenêtre ; la notification dit seulement « Trimestre « X » clos. ».
   (f) CHANGEMENT VOULU : l'archive d'un trimestre porte les fichiers de `fichiersModelisation` et `imagesTableauBlanc` ; les fenêtres disent « N productions, M fichiers du tableau blanc ».
   (g) CHANGEMENT VOULU : après une ouverture de codex arrêtée en route, la marque `_codex_ouvertureEnCours` RESTE après « Fermer » ; « Mettre à jour le codex » ouvre d'abord la fenêtre « Ouverture du codex interrompue ».
   (h) PR 448 : les règles d'anonymisation passent à 1.3 ; l'avis paraît sous « Note non constructible » pour un fichier fait avant.
   (i) Compare toujours l'INSTRUCTION qui échoue, contre la version EN LIGNE.

5. Rapport `plans de travail/RAPPORT-<date>-assemblage-1.322.0.md`, poussé après le jeton, comme au point 5 du mandat de la 1.320.0.

6. ARRÊT. Ta session ne met rien en ligne et ne fusionne rien. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion.
```

## Fait dans le nuage avant ce mandat

- Réunion : PR 449 (`1999ff564`) puis PR 448 (`daeec8ddf`) par-dessus `c2bdf2dc5`, sans conflit. Jetons anticache des quatre fichiers `js` de la PR 448 posés à l'assemblage. Release `minor` : 1.322.0.
- Vitest entier sur la réunion : 18 179 verts (1 279 fichiers).
- Chromium, PR 449 seule : les 124 bancs touchés (771 essais). Rouges restants, rouges aussi sur la base (930709ebf) dans ce conteneur : `1028-archiver-copies:245`, `e1-archiver-trimestre:141`, `e3-renvoyer-trimestre:251` (les tailles s'y disent en base 1024), `bareme-3-evaluer:160` ×2, `codex-1011` ×4, `codex-1012-fichier-d-origine` (5), `codex-1182`, `codex-1186` ×2, `codex-relier-les-cours` ×2, `dossiers-d-aide-1-290-reunir`, `lot-i-bis` ×2, `reserve-1025:159`, `tampons-observation-lot-1-regler:504`. Attendus verts sur le Mac, pas vérifié.
- Chromium, sur la réunion : 104 essais (les quatre bancs neufs, la comparaison des trimestres, clôture, portrait, effacement, réserve hors ligne, ouverture interrompue, bandeau, bibliothèque des tableaux, fichiers restés) : 103 verts ; `codex-1012-fichier-d-origine` (5) rouge, comme sur la base.
- WebKit de Linux : PAS joué.
- Safari, iPad, Mac : PAS joués. À essayer à la main sur iPad après le verdict : deux onglets de Safari, l'un endormi en arrière-plan, puis « Continuer ici » dans l'autre (reprise de force après 2 secondes).

## Source et stock

La source est tarie, le stock n'est pas réparé : un trimestre clos de la 1.293 à la 1.321 a déjà perdu `sa` et `caf` ; un fichier déjà disparu ne revient pas ; une archive de trimestre d'avant la 1.322 ne porte pas le tableau blanc (renvoi refusé, archiver de nouveau) ; un fichier anonymisé d'avant est à refaire.

## Sommet remplacé après le lancement (point 3 bis)

- DÉFAUT TROUVÉ PAR LA LISTE COURTE sur le Mac (`reserve-hors-ligne-lot-b`, essai 5, sur `86ad70e4a`) : servie par la réserve hors ligne, la page rechargée perdait ses écritures sous WebKit, sans écran ni message (8 fois sur 8 ; 0 sur 8 sans réserve). Cause : au rechargement, WebKit rejette la demande de verrou de l'ancienne page après le départ de la nouvelle ; dans ce vieux code, `window.db` désignait déjà la base de la nouvelle page, que la garde « un seul onglet » fermait.
- CORRECTIF (`js/db.js`, fichier servi, build neuf) : la garde retient le document et la base de SA page (`lierLaBase`), et une page partie (vrai `pagehide`) n'agit plus. Essai neuf : `reserve-hors-ligne-lot-b`, « 1 bis » (quatre rechargements, écrire et relire). Reproduit sous WebKit de Linux dans le nuage : rouge sans le correctif, vert avec.
- `codex-garde-les-images-des-modeles` : banc accordé (magasin de fichiers en mémoire, le WebKit d'essai refuse un Blob dans IndexedDB). Rouge sans le correctif du constat B, vérifié sous Chromium.
- Dans le nuage, sur le correctif : Vitest entier vert ; WebKit de Linux, 51 essais verts (`reserve-hors-ligne-lot-a` et `-lot-b`, `un-seul-onglet`, `effacer-luciole-de-cet-appareil`, `codex-garde-les-images-des-modeles`, `bandeau-maj-chargement`, `codex-ouverture-interrompue`).
- À REFAIRE SUR LE MAC, de zéro : Vitest (point 2), la liste courte entière (point 3), puis le verdict (point 4). Pas vérifié dans le vrai Safari ni sur iPad.

## Ajouts après le tour de reconnaissance (point 3 ter)

- `chargeur-apres-la-base-1-294`, essai « base qui répond après load » : banc accordé (326e4282b). Il guettait un `load` déjà passé, la base n'étant demandée qu'une fois le verrou obtenu. Aucun fichier servi changé.
- DEMANDE 450 JOINTE (choix de Grégoire sur une carte, 1er janv. 19 h 15) : deux onglets de Labo › Bilan changent de nom (« Réponses reçues », « Rapport du questionnaire ») et deux phrases de l'Aide. Sans ligne aux Nouvelles. Bancs à rejouer d'abord : `appreciation-enseignement-2026-12-24`, `appreciation-comparaison-2027-01-01`, `bilan-reflexif-import-csv-1054`.
- Build neuf ; Vitest entier vert dans le nuage. Le verdict repart de zéro sur le sommet que le fil d'assemblage nommera.
