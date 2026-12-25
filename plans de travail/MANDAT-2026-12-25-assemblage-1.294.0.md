# Mandat : verdict WebKit de la 1.294.0 (versions 1.293 et 1.294 ensemble)

Écrit le 25 déc. 2026 (Toronto) par le fil « Assembler les versions 1.293 et 1.294 » (Opus). Réunion, release et Vitest faits dans le nuage. Grégoire a choisi le regroupement le 25 déc. à 0 h 10 (carte : « Essayer le groupe 1 d'abord »). Un seul numéro sort, 1.294.0 : il n'y a pas de 1.293.0.

```
Mandat : verdict WebKit de la 1.294.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.293.0-1.294.0-2026-12-25` (sommet : le sha donné au lancement), parti de `origin/main` = `73627a95d` (1.292.0 et son relais). Demandes 234, 241, 244, 247, 253, 254, 256, 258, 261, 263 (clore un trimestre, fichier anonymisé, bilans d'une page, niveau au dixième, résultats justes, détruire un dossier d'aide) et 227, 231, 277, 278, 279 (page 404, évaluation verrouillée figée dès l'ouverture, chargeur : les modules attendent la base, onglets du Suivi dessinés à leur ouverture, note de présence au rechargement). Ne refais ni la réunion ni la release.

1. Ouverture : `node -v` (≥ 22.12, sinon arrêt et rapport). `git fetch` ; `origin/main` attendu `73627a95d` ; sommet de la branche = le sha du lancement ; `git merge-base --is-ancestor origin/main` ce sommet ; un écart : arrêt, rapport. Aucune autre vérification en cours (processus playwright, vitest) : s'il y en a une, n'arrête rien, dis-le et arrête-toi. Dis si des arbres `../labo-codex-1.292.0*` existent encore ; ne les retire pas. Note mémoire libre, secteur, heure du dernier redémarrage (il doit suivre le verdict de la 1.292, sinon arrête-toi en le disant). Mémoire libre sous 70 % : attends dix minutes sans rien lancer, remesure, et arrête-toi en le disant si elle n'est pas remontée. Attends que la charge retombe sous 8. Arbre à part : `git worktree add ../labo-codex-1.294.0 origin/assemblage/1.293.0-1.294.0-2026-12-25`, branche locale du même nom ; `npm ci` dans `tests/`. Mets de côté l'état du verdict de la 1.292 (`pw-morceaux` devient `pw-morceaux-1.292.0-f1dc72775`), sans l'effacer.

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait : `chargeur-apres-la-base-1-294`, `demarrage-attend-la-base-1363`, `base-lisible-avant-les-modules-2026-12-22`, `reserve-hors-ligne-lot-a`, `reserve-hors-ligne-lot-b`, `cloture-trimestre-1293`, `presences-note-au-rechargement-2026-12-24`. Un rouge : rejoue-le une fois ; encore rouge, arrêt et rapport.

4. Verdict complet sous WebKit (`pas.sh` ; un demi-morceau coupé par le chien de garde se rejoue par la commande directe `node verdict-pas-a-pas.mjs <racine> jouer <morceau> 20 <a|b>`), sous `caffeinate -i`, une seule suite à la fois, AU PREMIER PLAN, puis `juger`. Vérifie que les bancs neufs du point 3 sont bien dans les morceaux. Aucun commit sur la branche avant le jeton. Mémoire libre sous la garde : attends dix minutes, remesure ; si elle ne remonte pas, pousse le rapport depuis un arbre à part et arrête-toi en le disant. Délégation : règle 18.
   POINTS D'ATTENTION :
   (a) Les calculs sont touchés (demandes 244, 253, 254). Effets voulus : une production évaluée puis « Non reçu » suit la règle du non-remis ; le niveau se cherche au dixième ; l'assiduité s'arrondit comme la complétion ; une production à 0 % affiche le niveau le plus bas. Dans la démo, aucune note ne change et un seul niveau change (74,7 %, M devient D). Tout AUTRE rouge sur une note, un niveau ou un dépistage est un arrêt, jamais un cas 2.
   (b) Chargeur : les scripts d'index.html sont inertes (`type="text/luciole"`) jusqu'à ce que la base réponde. Un banc rouge au démarrage (délai, fonction absente, `DOMContentLoaded`, `load`) est un défaut du lot tant que `main` ne dit pas le contraire.
   (c) `base-lisible-avant-les-modules-2026-12-22` est à la base des rouges connus et devrait maintenant être VERT : dis-le. Ne touche pas à la base.
   (d) `je-regarde-recevoir-2026-11-17` : course ancienne du banc, rendue plus fréquente par le chargeur ; connue de la base.
   (e) `presences-lot-d-enregistrement` : `:164` devrait être vert (demande 279) ; `:126` est instable aussi sur `main`.
   (f) Rouges connus : `echecsConnus` et `echecsIntermittents` de scripts/playwright-baseline.json (identique à `main`). Un autre rouge se rejoue sur `main` avant de conclure, en comparant la LIGNE de l'échec et pas seulement le titre (rouge pareil sur main = règle 18 ; vert sur main = arrêt, rapport). Après un rouge neuf, dis-le tout de suite, puis joue le reste en reconnaissance.

5. Rapport `plans de travail/RAPPORT-2026-12-25-assemblage-1.294.0.md` (ouverture, Vitest, bancs du point 3, verdict, chaque cas de délégation), poussé sur la branche d'assemblage après le jeton. Seul ce rapport change : aucun fichier servi, aucun banc.

6. ARRÊT. La mise en ligne se fait depuis le nuage, par le fil d'assemblage. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion. L'arbre `../labo-codex-1.294.0` se retire (`git worktree remove`, jamais `--force`) seulement après la mise en ligne.
```

## Conditions de la mise en ligne

Toutes requises : verdict vert ; audit de l'intégrité des données (FAIT le 25 déc. sur `539e49d43` : rien de nouveau, publication non retenue) ; Nouvelles, trois phrases de « Clore » et quatre ajouts au fichier anonymisé (VALIDÉS par Grégoire le 25 déc., 9 h 29 : « Ok, c’est validé. »). Il reste donc le verdict. Accord : Grégoire, 24 déc. 2026, 6 h 56 (Toronto) : « J’approuve d’avance les mises en ligne jusqu’à 1.299 quand safari est vert ». Un rouge inexpliqué arrête tout.

## Fait dans le nuage

- Réunion : le jalon d'essai `bb557789a` contient les quinze demandes à leur dernier sommet ; joint à `main` sans conflit. Ni la 262 ni la 169.
- Vitest entier vert. Bancs neufs ou changés et réserve, sous Chromium : 67 sur 67.
- `notes-demo-inchangees-1.286-lot-b` : référence relevée de nouveau ; deux écarts seuls, un champ ajouté (`avecArtefacts`) et le niveau de la production à 74,7 %. Aucune note.
- `release.mjs` tourne sur les balises inertes (295, toutes en forme après la release).
- Mise à jour réelle, Chromium et WebKit de Linux : la 1.292.0 de `main` ouverte avec la démo, la 1.294.0 publiée par-dessus, reçue par « Recharger », données identiques, puis rouverte serveur arrêté.
- Balayage WebKit de Linux sur GitHub (passage 51798396460, sur `539e49d43`) : 2 499 essais, 49 rouges. Cinq n'étaient pas dans le balayage de la 1.292 ; tous rejoués. `parcours-je-regarde-2026-11-16:448`, `planif-modele-ia-963:85` et `tampons-observation-lot-1-regler:242` rougissent aussi sur `main` ; `photographier-une-copie:235`, vert deux fois sur la branche, est instable sur `main`.
- Le cinquième, `cloture-trimestre-1293:97` (« garder le fichier, effacer, clore »), n'a pas d'équivalent sur `main`. Cause mesurée : la lecture d'un groupe attend au moins deux images de l'écran (`_yield`, js/reserve.js) ; sous WebKit de Linux, une image prend environ 1 s à 820 × 1180 (60 ms sous Chromium), donc la liste des notes vient en 4 à 4,5 s, tout près du délai de 5 s. La base, elle, répond en quelques millisecondes. Avec des délais de 60 s, l'essai est vert deux fois sur deux. **Sur le Mac il doit être VERT du premier coup** : un rouge y serait un vrai défaut, arrêt et rapport.

## Ce que ce verdict ne couvre pas

Safari lui-même et l'iPad ; l'enregistrement du fichier anonymisé sur l'iPad ; la vraie session Cloudflare Access ; le retour arrière Netlify vers une version d'avant la 1.292, interdit.
