# Rapport : assemblage de la 1.284.0 — ouverture, Vitest, balayage WebKit ARRÊTÉ au premier banc

Écrit le 22 déc. 2026 à 8 h 15 (Toronto) par la session du Mac. Mandat : `plans de travail/MANDAT-2026-12-22-assemblage-1.284.0.md`, étapes 1 à 3. **Balayage incomplet (4 bancs sur 151), verdict non joué, rien en ligne.**

## En une ligne

`base-lisible-avant-les-modules` (PR 198) est rouge sous WebKit : arrêt demandé par le mandat, point (c). **Il est rouge aussi sur `main` (1.283.0), 3 fois sur 3 de chaque côté : ce n'est pas une régression de la 1.284.0.** L'invariant qu'il tient, vrai sous Chromium, ne l'est pas sous WebKit.

## 1. Ouverture

- `node -v` : v24.18.0 ; `origin/main` = `7781fa755`, sommet = `5672a5027` : conformes ; `main` est un ancêtre de la branche ;
- secteur ; Mac redémarré à 7 h 59 ; charge à 73 à 8 h 01, retombée à 5 à 8 h 05 ; mémoire libre 88 % ;
- arbre `../labo-codex-1.284.0`, branche locale du même nom, `npm ci` fait.

## 2. Vitest

1 115 fichiers, **15 129 / 15 129**, 52 s.

## 3. Balayage (règle 17) : 4 bancs joués sur 151

151 bancs retenus : 60 touchés par l'assemblage et 119 par leur nom, doublons retirés ; les cinq bancs neufs d'abord.

| Banc | Résultat |
|---|---|
| `base-lisible-avant-les-modules-2026-12-22` | **rouge, à l'essai et à la reprise** |
| `bibliotheque-ia-2026-12-22` | 12 verts, 1 sauté |
| `cartouche-import-texte-1059` | 2 verts |
| `cartouche-import-texte-bibliotheque` | 4 verts |

`effacer-luciole-de-cet-appareil` **n'a pas été joué** (il était le suivant). Mémoire libre : 84 %.

### Le rouge : cas 3 de la règle 18 (arrêt)

Ligne 58, espace vide : 346 appels à `db` avant `db-ready`, là où le banc n'attend que son témoin. L'essai du rechargement n'est pas atteint. Banc joué trois fois de chaque côté, sans reprise (copié dans un arbre témoin de `main`, où il n'existe pas) :

| Arbre | Rouges | Lignes reçues en trop |
|---|---|---|
| assemblage (`5672a5027`) | 3 sur 3 | 346 |
| `origin/main` (`7781fa755`) | 3 sur 3 | 319 |

Les appels de `js/skills/bibliotheque-ia.js` (PR 196) sont de ceux que l'assemblage ajoute : 27 lectures, aucune écriture.

Mesure directe sous le WebKit de Playwright (`base-webkit.cjs`), deux passages par adresse :

| Situation | DOMContentLoaded | `db-ready` | Appels avant (assemblage / main) | Écritures avant |
|---|---|---|---|---|
| Espace vide, `file://` et `http://localhost` | 282 à 315 ms | 382 à 427 ms | 346 / 319 | 32 |
| Rechargé | 171 à 214 ms | 201 à 257 ms | 293 (53 une fois) / 266 à 268 | 2 (aucune une fois) |

**Faits.** Sous WebKit, les scripts finissent de se charger avant que la base réponde, sur `main` comme sur l'assemblage. Le commentaire du banc (« AUCUN appel ne part avant `db-ready` ») a été mesuré sous Chromium seulement ; le rapport de la PR 198 disait WebKit non joué. Au rechargement, les deux écritures précoces sont `modifier(grillesTemplates)` et `modifier(echellesTemplates)`, dans un espace vide de grilles.

**Inférence.** La PR 198 a montré, avec `defer`, qu'une lecture trop précoce pouvait faire remplacer une bibliothèque de grilles par ses gabarits, et que `dupliquer-copie-profonde-1298-cache` en rougissait par intermittence. Ce même banc est aux intermittentes WebKit depuis le 14 déc. (#1355, « cause non cherchée »). Les deux pourraient avoir la même cause.

**Ce que je ne sais pas.** Si une donnée réelle a déjà été touchée ainsi dans Safari ; ce que font le Safari du Mac et celui de l'iPad en HTTPS ; ce que deviennent ces deux écritures quand l'espace contient des grilles.

### Recommandation

1. Pour la 1.284.0 : ne pas la retenir pour ce rouge, puisque `main` se comporte de même. Faire du banc un essai Chromium (sauté sous WebKit, motif écrit), ou l'inscrire à `echecsConnus` avec une fiche. Aucun fichier servi ne change. Je ne l'ai pas fait : le mandat demande l'arrêt.
2. À part : une fiche « sous Safari, des modules lisent et écrivent avant que la base soit lisible », à commencer par une mesure du rechargement avec des grilles et #1355.

## État laissé

- Branche d'assemblage : `5672a5027` + ce rapport. Aucun code ni banc modifié.
- Relevés : `~/Library/Caches/labo-codex-verdict/assemblage-1.284.0/` (`balayage.txt`, `balayage.tsv`, `journaux/`, `base-webkit.cjs`, `base-webkit.txt`). Le balayage reprend où il s'est arrêté avec `balayage.sh`.
- Arbre témoin `../labo-codex-1.284.0-temoin-main` (détaché sur `7781fa755`, `node_modules` en lien, copie non suivie du banc), à retirer après l'assemblage.
- Suite : décision sur le banc, puis 147 bancs restants, puis redémarrage, puis verdict.

## 4. Reprise : `base-lisible` inscrit à la base, puis second arrêt sur `effacer-luciole-de-cet-appareil`

Consigne du fil d'assemblage (8 h 12) : inscrire `base-lisible-avant-les-modules` à `echecsConnus` sans le sauter, puis reprendre. Fait, commit `60b90966d` (cas 1 de la règle 18, fiche #1363 écrite par le fil d'assemblage).

**`effacer-luciole-de-cet-appareil` : 18 verts, 1 rouge à l'essai et à la reprise.** Le mandat, point (b), en fait un arrêt et jamais un cas 2. Balayage : 5 bancs joués ; `dupliquer-copie-profonde-1298-cache` (#1355) et les autres ne le sont pas.

Le rouge : « 5 · second onglet ouvert avec une écriture en attente : rien ne revient », en `file://` seulement (ligne 327 : le second onglet ne quitte jamais l'application). Le banc n'existe pas sur `main`, la fonction non plus.

| Mesure sous le WebKit de Playwright | `http://localhost` | `file://` |
|---|---|---|
| Essai 5 | vert (balayage, puis 3 sur 3 sans reprise) | rouge 2 sur 2 |
| Un message `BroadcastChannel` arrive à l'autre onglet (`canal.cjs`) | 3 sur 3 | 0 sur 3 |
| Le premier onglet affiche | effacé | **effacé** |
| Ce qui reste environ 3 s plus tard (2 passages) | rien | la base `MonitoragePedagogique` et 2 clés, réécrites par le second onglet |

**Faits.** Sous WebKit, deux onglets ouverts en `file://` ne se parlent pas par `BroadcastChannel`. Le second onglet n'est donc pas prévenu, continue d'écrire, et des données reviennent après que le premier a dit que tout était effacé. Les clés revenues sont celles que le banc écrit toutes les 150 ms. Les huit autres essais en `file://` sont verts, tous ceux en `http` aussi.

**Inférence.** Le site en ligne, en HTTPS, devrait se comporter comme `http`. Le risque touche une Luciole ouverte comme fichier dans Safari, avec deux onglets. Le rapport de la PR 197 connaissait ce comportement (« Sans `BroadcastChannel` »), mais pour de très vieux navigateurs seulement.

**Ce que je ne sais pas.** Ce que fait le vrai Safari (Mac et iPad), en fichier comme en HTTPS ; si quelqu'un ouvre encore Luciole comme fichier.

### Deux voies

1. **Corriger avant la 1.284.0** (fichier servi, dans le nuage). Recommandé : le geste promet que tout est effacé. L'événement `storage` ne suffit pas comme relais, il n'arrive pas non plus en `file://` (`canal.cjs`). Piste non essayée : une clé `localStorage` que chaque onglet relit avant d'écrire, puisque la clé, elle, est vue par l'autre onglet ; ou, en `file://`, une phrase à l'étape 2 qui demande de fermer les autres onglets (texte à valider par Grégoire).
2. **Accepter la limite** en `file://` : essai 5 inscrit à la base, fiche au BACKLOG, 1.284.0 inchangée.

État : `60b90966d` + ce complément. Aucun fichier servi modifié. Mémoire libre 86 %.

## 5. Reprise sur `2b7c0ea9d` : les deux correctifs verts, puis troisième arrêt (démarrage, #1363)

Arbre avancé en rapide sur `2b7c0ea9d` (build 1222-0828) ; `origin/main` inchangé (`7781fa755`). Balayage recommencé de zéro sur ce sommet, liste portée à 153 bancs.

**Les bancs à jouer d'abord :**

| Banc | Résultat |
|---|---|
| `effacer-luciole-de-cet-appareil` | 19 verts sur 19 |
| `demarrage-attend-la-base-1363` | 2 verts sur 2 |
| `dupliquer-copie-profonde-1298-cache` (#1355) | 18 verts ; puis quatre passages sans reprise : 72 essais, **0 rouge** |
| `base-lisible-avant-les-modules` | rouge, attendu |

**Balayage : 27 bancs joués sur 153.** Un seul autre écart : `clore-et-alleger-un-trimestre`, vert au second essai.

### Cas 3 : « cartouches restées sous la clé nue : "Clore" refuse, le dit, et n'écrit rien »

Ligne 339 : entre les deux relevés de clés, `a2032_cartouches_GRILLE_GENERIQUE` est apparue. L'essai seul, dix fois, sans reprise :

| Arbre | Rouges |
|---|---|
| `origin/main` (`7781fa755`) | 0 sur 10 |
| assemblage d'avant les correctifs (`2879505d1`) | 0 sur 10 |
| **assemblage avec les correctifs (`2b7c0ea9d`)** | **7 sur 10** |

**Fait.** L'écart vient du commit `2b7c0ea9d`. La consigne en fait un cas 3 (rouge neuf qui touche le démarrage) : arrêt, banc non ajusté. Il est absent de la base ; avec une reprise, il rougirait environ une fois sur deux au verdict (calcul, 0,7 × 0,7).

**Inférence.** `CART_GENERIQUE` est la cartouche de départ, semée par `assurerCartoucheDeDepart` (`js/cartouches.js`). Depuis que `demarrerLApplication` attend `db-ready`, cette semence peut finir APRÈS le drapeau `migration_pratiqueId_to_configurable_id_done`, que `tests/integration/harness/attendre-application.js` prend pour la fin du démarrage. Elle tombe alors dans le trimestre que le banc vient de poser. L'écriture vue ajoute la cartouche de départ là où elle manque ; aucune donnée remplacée n'a été vue.

**Ce que je ne sais pas.** Si une personne qui change de trimestre ou ouvre un codex dès l'ouverture pourrait recevoir cette semence dans le mauvais trimestre ; combien d'autres bancs, qui passent par la même attente, deviennent instables.

**À regarder dans le nuage.** L'ordre entre `demarrerLApplication` et le gestionnaire `auDbReady` de `js/main.js` quand la base répond après la page : les semences devraient être finies avant le dernier drapeau. Le correctif changera `js/main.js`, donc le balayage sera à recommencer.

État : aucun fichier servi ni banc modifié sur le Mac. L'arbre témoin est maintenant détaché sur `2879505d1`.

## 6. Balayage complet sur `a4006e002` : 153 bancs, aucun rouge neuf ; trois bancs déstabilisés par #1363 (cas 3)

Arbre avancé en rapide sur `a4006e002` (build 1222-0900) ; `origin/main` inchangé (`7781fa755`). Inclusion de #1363 acceptée par Grégoire (mandat, « Lancement »).

- **Essai « clé nue » de `clore-et-alleger-un-trimestre` : 10 verts sur 10, sans reprise** (7 rouges sur 10 au § 5).
- **Balayage recommencé de zéro, 153 bancs sur 153, un à un, au premier plan : 754 verts, 2 rouges, 19 verts au second essai, 35 sautés.** Mémoire libre entre 67 et 84 %, garde jamais atteinte.
- `effacer-luciole-de-cet-appareil` : 19 sur 19. `demarrage-attend-la-base-1363` : 2 sur 2. `dupliquer-copie-profonde-1298-cache` : 18 sur 18. Aucune perte de données vue. Aucun dépassement dans `attendreApplication`.
- Les 2 rouges sont à `echecsConnus` : `base-lisible-avant-les-modules` (#1363) et le pied de page d'`accueil-epure` (#1354).
- Point (e) du mandat : `critere-algorithmique-calculs-4c` vert, sans reprise. Point (d) : `vue-simple-modeles-actuels-epingles` vert, référence non reprise.

### Les 19 essais verts au second essai, mesurés sans reprise des deux côtés

| Banc | Assemblage | `main` | Lecture |
|---|---|---|---|
| `pratique-std-voyage` (8 au balayage) | **24 rouges sur 30** | 0 sur 30 | **cas 3, #1363** |
| `critere-algorithmique-presentation`, 2 essais | **8 rouges sur 10** | 0 sur 10 | **cas 3, #1363** |
| `audit-pratiques-notation-parcours`, SOM (1) | **1 rouge sur 6** | 0 sur 6 | cas 3 probable, écart faible |
| `entree-demo-2026-11-30` (4) | 8 rouges sur 16 | 8 sur 16 | déjà sur `main` |
| `codex-1281-lot-a` par le menu (1) | 1 rouge sur 5 | 2 sur 5 | déjà sur `main` |
| `hors-ligne-lot-1-codex-plus-recent` (2) | 0 rouge sur 12 | 2 sur 12 | déjà sur `main` |
| `ortho-parcours-ouvrir-ton-service` (1) | non mesuré | non mesuré | à `echecsIntermittents` |

L'essai SOM a été joué sur l'assemblage avec un délai de 15 s au lieu de 120 s, pour abréger.

### La cause des trois premiers : le banc agit avant la fin du démarrage

`pratique-std-voyage` et `critere-algorithmique-presentation` attendent `dbReady`, l'audit n'attend pas la base ; aucun des trois n'attend `demarrageTermine`. Sur l'assemblage, le démarrage continue après `db-ready` : `pratique-std-voyage` trouve en trop l'« Échelle de départ (IDME) ».

**Preuve pour les deux premiers.** Copies temporaires des bancs, une seule différence (`&& window.demarrageTermine === true` ajouté à leur attente), sans reprise : `pratique-std-voyage` **30 verts sur 30**, `critere-algorithmique-presentation` **10 sur 10**. Copies retirées. L'audit n'a pas été mesuré ainsi.

**Durée de la fenêtre**, WebKit de Playwright, `file://`, quatre passages : `demarrageTermine` arrive 64 à 66 ms après `db-ready` dans un espace vide, 35 à 43 ms après un rechargement. **Inférence :** un geste humain n'y tombe pas ; je lis ces rouges comme une course des bancs, pas comme un défaut visible. Non mesuré dans le vrai Safari, ni avec un gros espace.

### Ce qui reste à décider avant le verdict

Les trois bancs ne sont PAS retouchés : la consigne classe en cas 3 tout rouge lié au démarrage. Avec une seule reprise, `pratique-std-voyage` a passé au balayage, mais rien ne garantit le verdict.

**191 bancs sur 518 ouvrent l'application sans passer par `attendre-application.js` ; 37 sont dans ce balayage, 154 n'ont pas été joués** (`hors-harnais.txt`). D'autres peuvent avoir la même course. Recommandation, de banc seul : faire attendre `demarrageTermine` aux trois bancs mesurés, et chercher la même attente dans les autres, dans le nuage ; puis rejouer ces trois-là ici sans reprise avant le redémarrage.

### État laissé

- Branche d'assemblage : `a4006e002` + ce rapport. Aucun fichier servi ni banc modifié sur le Mac.
- Relevés dans `~/Library/Caches/labo-codex-verdict/assemblage-1.284.0/` : `balayage.tsv`, `journaux/`, `fin-demarrage.txt`, `hors-harnais.txt`.
- Arbre témoin `../labo-codex-1.284.0-temoin-main`, de nouveau sur `7781fa755`, à retirer après l'assemblage.
- Verdict non joué. Second redémarrage à faire seulement quand le sommet à juger est arrêté.

## 7. Bancs retouchés, rejoués sur `f354c6471` (10 h 22 à 10 h 26)

Le nuage a fait attendre `window.demarrageTermine` aux bancs qui couraient avant la fin du démarrage ; seuls des fichiers sous `tests/` ont changé. Sous WebKit, sans reprise : `pratique-std-voyage` 50 verts sur 50 (5 sautés), les deux essais de `critere-algorithmique-presentation` 10 sur 10, l'essai SOM d'`audit-pratiques-notation-parcours` 6 sur 6. Douze autres bancs touchés, une fois chacun : 33 verts, 0 rouge.

## 8. Verdict complet sous WebKit (22 déc., 11 h 23 à 14 h 01) : VERT

Mac redémarré par Grégoire à 11 h 17. Ouverture : `node` v24.18.0, `origin/main` = `7781fa755` (ancêtre), sommet `f354c6471`, secteur, mémoire libre 88 %. Charge à 167 au sortir du redémarrage : attente jusqu'à 5,7 avant le premier passage.

**Jeton vert sur `f354c6471` : 2 347 essais en 20 morceaux joués par demies (40 passages par `pas.sh`, un à la fois, au premier plan, sous `caffeinate -i`) : 2 295 verts, 30 au second essai, 22 rouges, tous à la base, aucun neuf ; 68 sautés ; aucun banc non joué. 155 minutes de bancs.** Aucun passage coupé par le chien de garde. Mémoire libre entre 78 et 88 %. Jugement : `jugement.txt`, jeton `jeton-f354c6471.json`, dans le dossier des relevés.

**Aucun cas de délégation (règle 18) pendant le verdict.**

### Les bancs à surveiller

- `effacer-luciole-de-cet-appareil` : 19 sur 19 ; `demarrage-attend-la-base-1363` : 2 sur 2, du premier coup.
- `etats-vides-preparer-copies` (#1358) : 2 sur 2, et `comptes-erreurs-stock-1142` (#1359) : 5 sur 5, **du premier coup**. À retirer de `echecsIntermittents` après la mise en ligne, selon le mandat.
- Aucun blocage sur `demarrageTermine`.

### Les 22 rouges

21 à `echecsConnus` : `pied-de-page-et-assistance` (4), `je-regarde-commentaires` (2), `je-regarde-lire-ta-classe` (2), `je-regarde-recevoir` (2), `nous-faisons-recevoir` (2), et un chacun : `accueil-epure`, `aide-lot-2c-bis-1152`, `base-lisible-avant-les-modules` (#1363), `groupe-nomme-son-cours-872b`, `lot-a-anonymisation-enregistre`, `palette-evaluation-compacte`, `parcours-8-commentaires`, `perspective-coins`, `profil-942-lecon-manquee`.

1 à `echecsIntermittents`, rouge à l'essai et à la reprise : `pratique-restee-en-denotation` (`#mat-avertissement-methode-restee` absent). Mesuré seul ensuite, sans reprise : 1 rouge sur 5 sur l'assemblage, 0 sur 5 sur `main`. **Trop peu de passages pour dire si le taux a monté** ; il était vert au balayage du matin.

Quatre essais de la base sont verts cette fois (« réparés » selon le juge, non retirés) : `carte-aide-materiel` I1, `demo-deja-ouverte-troisieme-groupe` (2), `nous-faisons-evaluer`.

### Les 30 verts au second essai

Ils ne bloquent pas (#534) ; liste complète dans `jugement.txt`. `entree-demo-2026-11-30` (4) et `codex-1281-lot-a` sont instables sur `main` aussi (§ 6 ; pour `codex-1281`, un autre essai du même banc). `temoin-enregistrement-lot-b` y est encore, à une troisième taille (768 px, clair).

### État

Verdict vert, **mise en ligne non faite** au moment d'écrire. `main` est à `7781fa755`.

## 9. Mise en ligne (14 h 06, Toronto)

`main` avancé en rapide de `7781fa755` à `ef65cd7b0`, depuis le nuage, sur les deux réponses de Grégoire dans le fil d'assemblage (cartes de 7 h 58 et 8 h 55). Netlify : déploiement de production `6b2aca1924408538096c5177`, `commit_ref` `ef65cd7b0`, prêt ; `index.html` et `effacer.html` parmi les pages publiées. #1358 et #1359 retirés des intermittents et cochés.
