# Mandat : verdict WebKit de la 1.303.0 (clore définitivement, portrait du trimestre, suivi longitudinal)

Écrit le 26 déc. 2026 (Toronto) par le fil « Assembler la version 1.303.0 » (Opus). Réunion, release et Vitest faits dans le nuage.

⚠ À NE LANCER qu'une fois la 1.301.0 en ligne, `main` jointe à la branche, la release refaite et Vitest vert. Le fil d'assemblage donne alors les deux sha (sommet, `origin/main`).

Mise en ligne : acceptée d'avance par Grégoire si Safari est vert (carte, 26 déc. 2026, 20 h 14), pour cette version seulement. Elle se fait depuis le nuage, pas par la session du Mac.

```
Mandat : verdict WebKit de la 1.303.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.303.0-2026-12-26` (sommet : le sha donné au lancement), parti de `origin/main` (le sha donné au lancement : 1.301.0 en ligne). Demandes 265 (bilan), 262, 269, 274, 296, 297 (« Clore définitivement », appréciation de l'enseignement, portrait du trimestre, Aide sur les noms), 303, 304, 309, 310 (suivi longitudinal borné, fichier anonymisé, fermeture, fusion, rappel). Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` et le sommet de la branche = les sha du lancement ; `git merge-base --is-ancestor origin/main` ce sommet ; un écart : arrêt, rapport. Aucune autre vérification en cours : s'il y en a une, n'arrête rien, dis-le et arrête-toi. Note mémoire libre, secteur, heure du dernier redémarrage. Mémoire libre sous 70 % : attends dix minutes, remesure, et arrête-toi en le disant si elle n'est pas remontée. Attends que la charge retombe sous 8. Arbre à part : `git worktree add ../labo-codex-1.303.0 origin/assemblage/1.303.0-2026-12-26`, branche locale du même nom ; `npm ci` dans `tests/`. Mets de côté l'état du verdict précédent (`pw-morceaux` devient `pw-morceaux-1.301.0`).

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait. Bancs neufs ou étendus : `appreciation-enseignement-2026-12-24`, `clore-definitivement-2026-12-24`, `detruire-dossier-trimestre-clos-2026-12-25`, `portrait-trimestre-2026-12-24`, `portrait-trimestres-clos-2026-12-24`, `registre-longitudinal-915`, `suivi-longitudinal-lot-c-rappel-2026-12-26`. Voisins : `cloture-trimestre-1293`, `clore-et-alleger-un-trimestre`, `clore-un-trimestre-devenu-actif`, `trimestres-1018-clore-pas-sur-l-actif`, `codex-1182-fusion-copie-par-copie`, `codex-1186-fenetre-de-fusion`, `codex-fusion-eleves-par-da-1.299`, `bibliotheque-liste-1159`. Un rouge : rejoue-le une fois ; encore rouge, arrêt et rapport, sauf s'il est à la base des rouges connus.

4. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, puis `juger`. Vérifie que les bancs du point 3 sont bien dans les morceaux. Aucun commit sur la branche avant le jeton. Mémoire libre sous la garde : attends dix minutes, remesure ; si elle ne remonte pas, pousse le rapport depuis un arbre à part et arrête-toi en le disant. Délégation : règle 18.
   POINTS D'ATTENTION :
   (a) CETTE VERSION NE CHANGE AUCUNE NOTE NI AUCUN NIVEAU. Tout écart de note ou de niveau est un arrêt, jamais un cas 2.
   (b) « Clore définitivement » et « Fermer ces suivis » DÉTRUISENT, et c'est voulu. Tout le reste ne détruit rien : une donnée d'un AUTRE trimestre qui disparaît, un geste exécuté sans la confirmation tapée, un nom du trimestre détruit encore lisible dans la base (hors registre longitudinal, que la fenêtre annonce) : arrêt.
   (c) Trimestre actif clos : la garde du mode archive ne doit geler ni la fenêtre de clôture, ni les fenêtres de l'application, ni « Détruire ce dossier ». Un bouton de ces fenêtres qui ne reçoit pas le toucher : arrêt.
   (d) Compare toujours l'INSTRUCTION qui échoue, pas le titre de l'essai ni son numéro de ligne, et contre la version EN LIGNE.
   (e) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json. Un autre rouge se rejoue sur `main` avant de conclure (rouge pareil sur main = règle 18 ; vert sur main = arrêt, rapport). Après un rouge neuf, dis-le tout de suite, puis joue le reste en reconnaissance.

5. Rapport `plans de travail/RAPPORT-<date>-assemblage-1.303.0.md` (ouverture, Vitest, bancs du point 3, verdict, mémoire, chaque cas de délégation), poussé sur la branche d'assemblage après le jeton. Seul ce rapport change.

6. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage, si le verdict est vert. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. L'arbre `../labo-codex-1.303.0` se retire (`git worktree remove`, jamais `--force`) seulement après la mise en ligne.
```

## Conditions de la mise en ligne

1.301.0 en ligne. Verdict vert. Accord : Grégoire, 26 déc. 2026, 20 h 14 (carte, « Oui, si Safari est vert »), pour cette version seulement. Nouvelles (titre et sept lignes) : VALIDÉES par Grégoire (26 déc., 18 h 30). Un rouge inexpliqué arrête tout. Les demandes 303, 304, 309 et 310 sortent ensemble, jamais séparées : l'Aide décrit la fermeture des suivis.

## Fait dans le nuage

- Réunion sur la 1.301.0 (`af463d745`) : la pile de la demande 310, puis celle de la 309. Si la branche de la 1.301.0 bouge encore, la rejoindre.
- Conflits tranchés : `js/cloture-trimestre.js` (la version de la pile, avec la typographie de la 1.301 appliquée à ses messages) ; `js/codex-data-anonyme.js` et `js/codex.js` (les deux blocs gardés) ; `js/accueil.js` (rappel de clôture, puis rappel des suivis) ; `index.html` (scripts neufs au format de la 1.294).
- Ajouts de l'assemblage : tailles de texte des écrans neufs sur l'échelle de la 1.298 ; `INFO-ELEVES.md` porte la phrase sur le retrait des données ; un banc du suivi accepte les deux rappels.
- Vitest vert (rejoué à chaque poussée).
- Balayage WebKit de Linux sur GitHub (passage 52024122679, sur `ee6c53f33`) : 2 543 verts, 48 rouges, 22 verts à la reprise. Contre les balayages de la 1.301.0 et de la 1.300.0, une instruction d'échec neuve ne passe pas à la reprise : `annotation-formes-fermees-polygone` (« témoin : une ligne pointillée »), intermittente, vue aussi sur la 1.301.0 au rejeu.
- Suite Chromium entière sur le même commit : 2 560 verts, 60 rouges dans 582 fichiers. Rejoués sur la 1.303.0 et sur la 1.301.0 : même instruction d'échec des deux côtés, sauf des intermittents verts au rejeu et `tampons-observation-lot-1-regler` (ligne 212), qui dépasse ses 30 s ; ce banc le faisait déjà sur la 1.300.0 et la 1.301.0. Aucun défaut propre à la version.
- Essais sur la page réelle, données fictives, Chromium et WebKit de Linux : « Clore » puis « Clore définitivement » un trimestre de 24 élèves aux noms marqués, plus un nom ni un numéro dans la base, le stockage local, la mémoire ou les fichiers, et l'autre trimestre intact ; fermeture d'un suivi avec relecture des textes de sous-groupe, aucun nom connu dans le fichier ; fusion avec un codex d'avant la fermeture, la rangée « Suivi longitudinal » paraît et ses deux réponses tiennent après rechargement.
- Mise à jour réelle, reçue par « Recharger », de la 1.301.0 à la 1.303.0, sous Chromium et WebKit de Linux : aucune note ne change, aucune donnée ne disparaît ; rouverte serveur arrêté, sans erreur.
- Neuf anciens codex fictifs (1.154.1 à 1.287.0, plus un jeu réuni) ouverts par la 1.301.0 et par la 1.303.0 : mêmes données et mêmes fichiers.
- Après les suites : la fenêtre de clôture dit « Garde ce fichier pour toi », comme l'Aide (choix de Grégoire, 26 déc., 20 h 14). Une phrase seule ; les suites entières n'ont pas été rejouées, Vitest et `clore-definitivement-2026-12-24` et `cloture-trimestre-1293`, oui.
- Vu en route, déjà en ligne, non corrigé : le bilan de la fusion écrit « 1 différence gardée telles qu'ici » (accord, `js/codex.js`).
