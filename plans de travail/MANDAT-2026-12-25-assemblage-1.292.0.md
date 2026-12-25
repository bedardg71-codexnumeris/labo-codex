# Mandat : verdict WebKit de la 1.292.0

Écrit le 24 déc. 2026 au soir (Toronto) par le fil « Assembler la version 1.292.0 » (Opus). Réunion, release et Vitest faits dans le nuage. Le balayage WebKit Linux de GitHub se joue en même temps ; le fil arrête le verdict si ce balayage trouve un défaut propre à la version.

```
Mandat : verdict WebKit de la 1.292.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.292.0-2026-12-25` (sommet : le sha donné au lancement), parti de `origin/main` = `7a89a2cf3` (1.291.0 et son relais) : les demandes 232, 239 et 243, « rouvrir Luciole sans réseau ». Un service worker (`sw.js`, écrit à la publication) garde les fichiers de l'application ; js/reserve-hors-ligne.js l'inscrit à app.luciole.education et sur `localhost` seulement ; le bandeau de version attend la réserve complète ; bandeau de session expirée. Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` attendu `7a89a2cf3` ; sommet de `origin/assemblage/1.292.0-2026-12-25` = le sha du lancement ; `git merge-base --is-ancestor origin/main` ce sommet ; un écart : arrêt, rapport. Aucune autre vérification en cours (processus playwright, vitest) : s'il y en a une, n'arrête rien, dis-le et arrête-toi. Dis si des arbres `../labo-codex-1.291.0*` existent encore ; ne les retire pas. Note mémoire libre, secteur, heure du dernier redémarrage. Mémoire libre sous 70 % : attends dix minutes sans rien lancer, remesure, et arrête-toi en le disant si elle n'est pas remontée. Attends que la charge retombe sous 8. Arbre à part : `git worktree add ../labo-codex-1.292.0 origin/assemblage/1.292.0-2026-12-25`, branche locale du même nom ; `npm ci` dans `tests/`. Mets de côté l'état du verdict de la 1.291 (`pw-morceaux` devient `pw-morceaux-1.291.0-d7c342494`), sans l'effacer.

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait : `reserve-hors-ligne-lot-a` et `reserve-hors-ligne-lot-b` (18 essais, un service worker réel sur http://localhost, serveur arrêté). Dans le nuage, WebKit de Linux les passe tous. Un rouge : rejoue-le une fois ; encore rouge, arrêt et rapport. Relève la durée d'installation de la réserve (« [mesure] »).

4. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, puis `juger`. Vérifie que les deux bancs de la réserve sont bien dans les morceaux. Aucun commit sur la branche avant le jeton. Mémoire libre sous la garde : attends dix minutes, remesure ; si elle ne remonte pas, pousse le rapport depuis un arbre à part et arrête-toi en le disant. Délégation : règle 18.
   POINTS D'ATTENTION :
   (a) Aucune note ne doit changer : aucun calcul n'est touché. Un rouge sur une note, un niveau ou un dépistage est un arrêt, jamais un cas 2.
   (b) Bancs du bandeau de version, du rechargement (#795, #849, #850), de « Effacer Luciole », de l'encadré « Espace de stockage » et de la publication : un rouge neuf y est un défaut du lot tant que `main` ne dit pas le contraire.
   (c) Bancs d'Aide (`aide-*`) : une carte de plus dans Aide › Codex et archives.
   (d) `parcours-fleches-2026-11-10:425` (#1386) : instable aussi sur main ; vert au second essai, il compte comme instable. `presences-lot-d-enregistrement:126` : ne le remesure pas s'il passe au second essai.
   (e) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json (identique à `main`). Un autre rouge se rejoue sur `main` avant de conclure, en comparant la LIGNE de l'échec et pas seulement le titre (rouge pareil sur main = règle 18 ; vert sur main = arrêt, rapport). Après un rouge neuf, dis-le tout de suite, puis joue le reste en reconnaissance.

5. Rapport `plans de travail/RAPPORT-2026-12-25-assemblage-1.292.0.md` (ouverture, Vitest, réserve, verdict, chaque cas de délégation), poussé sur la branche d'assemblage après le jeton. Seul ce rapport change : aucun fichier servi, aucun banc.

6. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. L'arbre `../labo-codex-1.292.0` se retire (`git worktree remove`, jamais `--force`) seulement après la mise en ligne.
```

## Lancement

Mise en ligne : OUI, si le verdict est vert ET si Grégoire a validé les lignes des Nouvelles. Grégoire, 24 déc. 2026, 6 h 56 (Toronto) : « J’approuve d’avance les mises en ligne jusqu’à 1.299 quand safari est vert » ; 21 h 55 : « Après la mise en ligne de la 1.291, on enchaîne avec la 1.292 ». Un rouge inexpliqué arrête tout. Textes T1 à T6 et suppositions S1 à S11 validés le 23 déc., 19 h 42.

## Trouvé et corrigé à l'assemblage

La réserve demandait sous leur chemin nu les 318 fichiers qu'`index.html` ne nomme pas (démo, HEIC, PDF, icônes). Ceux de `js/` sont servis « immuables un an » (#825), sans jeton : un cache placé devant Netlify (Cloudflare) pouvait rendre l'ancien fichier à une réserve neuve (lu dans les en-têtes ; le cache réel n'a pas été mesuré). Chacun est maintenant demandé avec l'empreinte de son contenu (`?r=`), et rangé sous son chemin nu. Essai 9 du lot B, avec un relais simulé ; break-test fait (rouge sans la correction).

Joué dans le nuage, Chromium et WebKit Linux : une 1.291.0 réelle ouverte, puis 1.292.0, puis deux versions suivantes simulées, chacune reçue par le bandeau « Recharger », données gardées ; réouverture serveur arrêté sur la dernière.

## Ce que ce verdict ne couvre pas

- La vraie session Cloudflare Access (expirée ou non) et le vrai cache de Cloudflare : imités par le serveur du banc.
- Safari lui-même : le verdict joue le WebKit de Playwright sur le Mac. L'iPad n'est pas joué.
- La durée d'installation sur un vrai réseau.
