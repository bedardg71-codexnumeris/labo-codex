# Rapport : verdict WebKit de la 1.278.0 — balayage SUSPENDU par la garde de mémoire à 129 / 203, rien n'est parti

Écrit le 16 déc. 2026, 14 h 30 (Toronto), par la session du Mac. Mandat : `plans de travail/MANDAT-2026-12-16-assemblage-1.278.0.md`.

**En une ligne** : Vitest vert ; balayage large joué à 129 bancs sur 203, puis refusé par la garde de mémoire (57 % pour un seuil de 60 %) ; un rouge hors base, `lot-g-codex-ipad-echec-se-dit`, non rejoué (la garde l'interdit), dont la cause probable est un masque d'icône de la PR 154 refusé en `file://` ; 74 bancs restent. Le verdict n'est pas commencé.

## 1. Ouverture (13 h 35)

- Node `v24.18.0`. `origin/main` = `ea5cae4`, sommet de `origin/assemblage/1.278.0-2026-12-16` = `e515714` : conformes au lancement. `origin/main` est ancêtre du sommet.
- Secteur, batterie à 80 % en charge, 89 % de mémoire libre, Mac redémarré depuis 1 min (charge à 151 : attente de 4 min sous 6 avant Vitest).
- Arbre `../labo-codex-1.277.0` retiré (propre, sans `--force`) ; les arbres 1.276.0 et 1.275.0 n'existaient plus. Arbre `../labo-codex-1.278.0`, branche locale du même nom, `npm ci` fait. `version.json` : `{"build":"1216-1320","beta":"1.278.0"}`.
- Chrome, Teams et Drift fermés (seul le pilote audio de Teams tourne).

## 2. Vitest

14 658 / 14 658, 1 091 fichiers, 51,8 s. Les bancs d'équivalence sont verts.

## 3. Balayage large (règle 17), sous WebKit, un banc à la fois, de 13 h 43 à 14 h 22

Liste : 193 bancs par les 31 noms du mandat, plus les fichiers de `tests/integration` touchés par la branche. **Écart au mandat** : la branche en touche **20**, pas 17 ; 15 sont déjà pris par les noms, 5 s'ajoutent (`je-regarde-lire-ta-classe`, `jeu-fourni-operations`, `parcours-5-nous-faisons`, `seuils-une-source`, `tableau-bord-906`). Avec les `nous-faisons-*` en fin de liste : **203 bancs**.

**Joués : 129 / 203**, 36 min de bancs : 591 essais verts, 11 verts au second essai, 7 rouges, 21 sautés. **Restent 74** : de `palette-redim-poignee-773` à la fin de la liste, soit la fin des `palette`, les `par-standards`, `planif`, `profil` (16), `standards`, `suivi`, `tampons` (5), `visionneuse`, `seuils-une-source`, `tableau-bord-906`, `parcours-5-nous-faisons` et les cinq `nous-faisons-*`.

### 3.1 Rouges (7 essais)

| Banc | Essai | Statut |
|---|---|---|
| `aide-lot-2c-bis-1152` | la recherche trouve le profil, le report… | connu de la base |
| `demo-deja-ouverte-troisieme-groupe` | 1180 × 900 | connu de la base |
| `je-regarde-lire-ta-classe` | B · 1180 × 820 et B · 820 × 1180 | connus de la base (voir § 3.3) |
| `lot-a-anonymisation-enregistre` | R5 présences par sous-groupe | connu de la base |
| `palette-evaluation-compacte` | la bulle : toucher un nom… | connu de la base |
| `lot-g-codex-ipad-echec-se-dit` | aperçu refusé, partage refusé, réessayer, télécharger à la place | **HORS BASE, voir § 4** |

### 3.2 Points d'attention du mandat (sur les 129 joués)

- (a) PR 154, emoji : aucun banc rouge n'attend un emoji. Le rouge du § 4 vient probablement des icônes de cette PR, par une autre voie.
- (b) PR 156, jeu fourni : `jeu-fourni-operations` 5 / 5 vert. Les bancs `tampon*` restent à jouer.
- (c) PR 152, bandeaux : `bandeaux-du-bas-minces` 2 / 2, `bulle-et-bandeau` 9 / 9, `bandeau-maj-chargement` 6 / 6.
- (d) PR 157, compteur : aucun banc ne voit une requête de plus. Lu dans `js/mesure-usage.js` : rien ne part si `location.hostname` n'est pas `app.luciole.education` ; en `file://` l'hôte est vide.
- (e) PR 151 : `nom-tampon-bas-ecran` **5 / 5 vert sous WebKit**.
- (f) PR 158 : `profil-745`, `seuils-une-source`, `tableau-bord-906` et les `depistage`/`profil`/`suivi` restants ne sont pas tous joués ; `depistage-542` (2 bancs) verts.
- (g) `nous-faisons-*` : pas encore joués.

### 3.3 Ce que le balayage ne peut pas dire

`je-regarde-lire-ta-classe`, partie B : la branche y change une attente (trois critères en défi au lieu de quatre, lot C), mais l'essai est rouge connu de la base sous WebKit et s'arrête AVANT cette ligne (le harnais `trois-modeles-de-banc.js:45` attend l'étape 5 du modèle de « Recevoir »). L'attente neuve n'est donc éprouvée que sous Chromium, dans le nuage.

### 3.4 Verts au second essai (11)

De la base : `demo-deja-ouverte` (820 × 1180), `grilles-sous-criteres-condense`.
Hors base, non rejoués sur `main`, tous déjà vus au second essai à la 1.277 : `entree-demo-2026-11-30` (4), `carte-aide-materiel-2026-11-13` (I4, 2), `critere-algorithmique-dit-vrai`, `aide-exporter-archiver-893`, `palette-evaluation-un-defilement-1214`.

### 3.5 Mémoire

89 % au départ, 84 % au 76ᵉ banc, **57 % au 129ᵉ**. Un seul banc a coûté 15 points : `je-regarde-lire-ta-classe` (76 → 61, 173 s, deux essais rouges rejoués) ; puis `demo-deja-ouverte` (84 → 77). Le compresseur ne rend pas. La garde (60 %) a refusé le 130ᵉ banc : `GARDE NON LEVÉE (libre=57 %)`. Garde non forcée.

## 4. Le rouge hors base : `lot-g-codex-ipad-echec-se-dit`

- **Fait** : 2 essais sur 2 rouges, même erreur. Ligne 326, `expect(erreurs).toEqual([])` reçoit `console.error: Origin null is not allowed by Access-Control-Allow-Origin. Status code: 0`. Les deux autres essais du banc sont verts. Ce banc était vert au balayage de la 1.275 (3 / 3) et le verdict de la 1.277 n'a aucun rouge hors base.
- **Fait** : la branche ajoute à `styles.css` des masques CSS d'icônes (`-webkit-mask: url('icons/luciole/avertissement.svg')`, `conseil.svg`, et treize `mask` ou `mask-image` en tout), contenu de la PR 154.
- **Fait** : ce message est connu au dépôt. `fiche-complete-2026-12-02.spec.js` (lignes 20 à 28) porte la mesure du 2 déc. : WebKit refuse le masque CSS d'une icône depuis `file://` et écrit cette ligne ; en ligne, page et icône ont la même origine. Sept bancs l'ont déjà dans leurs erreurs attendues (`fiche-composee`, `fiche-complete`, `denotation-sans-cible-1347`, `pratique-restee-en-denotation`, `reserve-reouverture-cartouches-637`, `import-cartouche-renommee-654`, `parcours-6`).
- **Inférence, non mesurée** : le banc affiche un avertissement dont l'icône passe maintenant par un masque ; l'erreur vient de là et non du compteur de pages (point (d)).
- **Ce qui manque** : la preuve. Sonder `requestfailed` sur ce banc pour nommer la ressource, puis le rejeu sur `main`. Les deux demandent WebKit, que la garde de mémoire refuse.
- **Disposition proposée** : si la sonde nomme une icône `icons/luciole/*.svg` et rien d'autre, c'est la règle 18, cas 2 (retouche de banc seule, précédent au dépôt : ajouter le motif aux erreurs attendues du banc). Si elle nomme `/lc/e`, `plausible.io` ou autre chose : rouge vrai, arrêt. À surveiller au verdict : d'autres bancs qui exigent une console vide peuvent rencontrer la même ligne.
- À savoir, sans rapport avec le banc : sous `file://`, ces icônes en masque ne s'affichent pas dans WebKit ; cela ne touche que quelqu'un qui ouvrirait l'application depuis un fichier, pas le site.

## 5. Délégation (règle 18)

Aucun cas appliqué à cette étape. Un cas 2 probable en attente de preuve (§ 4).

## 6. Mise en ligne

Rien n'est parti. `origin/main` reste à `ea5cae4` (1.277.0). `origin/assemblage/1.278.0-2026-12-16` reste à `e515714` : ce rapport est commité sur la branche locale et poussé sur `claude/project-thread-180pjx` seulement (la branche que cette session a le droit de pousser).

## 7. Reprise

1. Redémarrer le Mac (Chrome, Teams et Drift fermés) ; attendre la charge sous 6.
2. Sonder puis trancher `lot-g-codex-ipad-echec-se-dit` (§ 4).
3. Finir le balayage : `~/Library/Caches/labo-codex-verdict/assemblage-1.278.0/balayage.sh` reprend où il s'est arrêté (74 bancs, `nous-faisons-evaluer` en dernier). Ne rejouer ni Vitest ni les 129 faits.
4. Lire la mémoire à la fin : le verdict de la 1.277, parti à 88 %, n'est jamais descendu sous 80 %. Sous 75 % après le balayage, un second redémarrage avant le verdict ; sinon le verdict peut suivre.
5. Verdict : `LABO_RACINE=../labo-codex-1.278.0`, `pas.sh 1 a` d'abord, puis `ordre.txt` ; 2b, 6b, 8b et 11a par la commande directe.

Relevés hors dépôt : `~/Library/Caches/labo-codex-verdict/assemblage-1.278.0/` (`balayage.tsv`, `balayage.txt`, `journaux/`, `vitest.log`, `situer.mjs`).

---

# REPRISE, 16 déc., 14 h 41 à 15 h 50 : balayage du mandat fini (203 / 203), trois bancs retouchés ; balayage élargi suspendu par la mémoire à 48 / 78, un banc à sonder

**En une ligne** : les 203 bancs du mandat sont joués et aucun rouge ne reste hors base ni hors délégation ; un balayage élargi, ajouté parce que le même motif revenait, en a trouvé un de plus (`lot-j0-bis-partage-apres-preparation`) avant que la mémoire tombe à 48 %. Le verdict n'est pas commencé, rien n'est parti.

## R1. Reprise

Mac redémarré par Grégoire (« c'est redémarré », 14 h 40). Sommet local = `origin/assemblage/1.278.0-2026-12-16` = `5643d8b` ; `origin/main` = `ea5cae4`. 88 % de mémoire libre, secteur ; charge à 133, attente de 3 min sous 6. Vitest non rejoué.

## R2. Les 74 bancs restants du mandat : 203 / 203

Rouges de cette tranche : `profil-942-lecon-manquee` (connu de la base), `nous-faisons-recevoir` (2 essais, connus de la base), et deux bancs hors base traités au § R3. `nous-faisons-evaluer` en dernier : 5 / 5 en 2,2 min, puis `nous-faisons-evaluer-ce-qui-existe-1273` 1 / 1. Verts au second essai : `palette-retroaction-compacte` et `t3-retirer-les-copies-du-demo` (hors base, déjà vus à la 1.277), `tampons-masques-bibliotheque-1216` (intermittent de la base).

Points d'attention restants : (b) les cinq bancs `tampons-*` verts, hors `palette-tampons-categories` (§ R3) ; (f) `profil-745`, `seuils-une-source`, `tableau-bord-906` verts sous WebKit, aucun banc ne vise `#v2-seuil-defi` ni une valeur périmée de DEMO015 ; (g) `nous-faisons-recevoir` rouge connu, `nous-faisons-evaluer` vert sans gel.

## R3. Délégation (règle 18) : trois cas 2, aucun fichier servi ne change

| Banc | Cause mesurée | Retouche | Rejeu | Commit |
|---|---|---|---|---|
| `lot-g-codex-ipad-echec-se-dit` | Sonde `requestfailed` : une seule requête échoue, `icons/luciole/confidentialite.svg` (masque CSS, PR 154). Aucune requête vers `/lc/e` ni `plausible.io`. | « Origin null… » ajouté aux erreurs attendues (précédent : `fiche-complete-2026-12-02` et six autres) | 3 / 3 | `6e94ae731` |
| `palette-tampons-categories` | Point (b) du mandat : le banc visait la catégorie « Compréhension », retirée par la PR 156 | La catégorie voisine devient « action » ; l'essai « le ? du guide SOLO ne replie pas sa catégorie » est retiré, son bouton n'existant plus | 3 / 3, 1 sauté | `c55515a3d` |
| `profil-travaux-761-vignette-mene-a-la-visionneuse` | Sonde : une seule requête échoue, `icons/luciole/document.svg` (masque CSS, PR 154) | même motif ajouté | 1 / 1 | `8ea2807a5` |

Ces rouges n'ont pas été rejoués sur `main` : ils viennent de la version par construction (`main` n'a ni ces masques ni le retrait de « Compréhension »).

Trouvaille inscrite, non corrigée (issue 2, hors du mandat) : `styles.css` garde les règles de `.travaux-categorie-guide-btn` (lignes 21475, 25438, 25456) alors que plus aucun code de `js/` ne rend ce bouton depuis la PR 156.

## R4. Balayage élargi (règle 17) : les bancs à console vide

Motif : deux bancs sur les 22 du balayage qui exigent une console sans erreur et ne tolèrent pas « Origin null… » sont tombés sur un masque d'icône de la PR 154. Hors balayage, **78 autres bancs** sont dans ce cas (`grep` : écoute de `console.error`, pas le motif). Un seul rouge de ce genre au verdict coûte une retouche, donc un nouveau sommet et un verdict complet à refaire : je les joue avant.

Joués : **48 / 78**. 46 verts, `evaluer-868-avec-ou-sans-copie` vert au second essai (hors base, déjà vu à la 1.277), et :

- **`lot-j0-bis-partage-apres-preparation` : 2 essais rouges, HORS BASE**, même message « Origin null… ». Frère de `lot-g` (#988), donc probablement `confidentialite.svg`. **Non sondé** : ce banc a coûté 13 points de mémoire (61 → 48 %), sous la garde.

Restent **30** : de `lot-n4-spe-note-absente-cause` à `wizard-910-choix-echelle` (liste : `elargi.txt` moins `balayage.tsv`).

## R5. Mémoire

88 % à la reprise, 80 % après les `tampons-observation`, 62 % après `nous-faisons-recevoir` (18 points, rouge connu rejoué), 63 % à la fin du balayage du mandat, 48 % après `lot-j0-bis`. Constat sur trois cas : ce sont les bancs de parcours ou de partage ROUGES et rejoués qui mangent la mémoire, pas les verts.

## R6. État

Total : 251 bancs joués, 76 min : 1 091 essais verts, 15 au second essai, 15 rouges (9 connus de la base, 4 retouchés et reverdis, 2 en attente : `lot-j0-bis`), 24 sautés.
Sommet local : `8ea2807a5` plus ce rapport. `origin/main` = `ea5cae4`. Rien n'est en ligne.

## R7. Reprise suivante

1. Redémarrer le Mac (Chrome, Teams, Drift fermés) ; charge sous 6.
2. Sonder `lot-j0-bis` (même sonde `requestfailed`) ; icône seule : cas 2, retouche, rejeu, commit.
3. Les 30 bancs restants : `balayage.sh` reprend seul.
4. Mémoire au-dessus de 75 % : le verdict suit (`LABO_RACINE=../labo-codex-1.278.0`, `pas.sh 1 a` d'abord, puis `ordre.txt` ; 2b, 6b, 8b, 11a en direct). Sinon, un redémarrage de plus.
5. Aucun commit sur la branche pendant le verdict.

---

# SECONDE REPRISE, 16 déc., 15 h 37 : balayage élargi fini (78 / 78), deux bancs de plus retouchés ; le verdict commence

## S1. Reprise

Mac redémarré par Grégoire (« c'est redémarré », 15 h 37). Arbre avancé en rapide sur `origin/assemblage/1.278.0-2026-12-16` = `4cf2df599` (mes commits plus un commit du nuage : les trois règles orphelines de `.travaux-categorie-guide-btn` retirées de `styles.css`, jeton `?v=` de `styles.css` ; la trouvaille du § R3 est donc close). `origin/main` = `ea5cae4`. 90 % de mémoire libre, secteur ; charge à 200, attente de 5 min sous 6.

## S2. Balayage élargi : 78 / 78

Les 30 bancs restants : 29 verts d'emblée, un rouge hors base traité au § S3. Verts au second essai, hors base, déjà vus à la 1.277 : `presences-lot-d-enregistrement`, `temoin-enregistrement-lot-b`.

## S3. Délégation (règle 18) : deux cas 2 de plus, même cause, aucun fichier servi ne change

| Banc | Cause mesurée (sonde `requestfailed`) | Rejeu après retouche | Commit |
|---|---|---|---|
| `lot-j0-bis-partage-apres-preparation` | une seule ressource échoue, `icons/luciole/confidentialite.svg` ; aucune requête vers `/lc/e` ni `plausible.io` | 2 / 2 | `5d9d2537f` |
| `reunir-en-une-copie-1231` | une seule ressource échoue, `icons/luciole/document.svg` ; aucune requête vers `/lc/e` ni `plausible.io` | 4 / 4 | `d8e56fe30` |

Retouche : « Origin null is not allowed by Access-Control-Allow-Origin » ajouté aux erreurs attendues du banc, comme pour `lot-g` et `profil-travaux-761`.

## S4. Bilan du balayage (mandat + élargi)

**281 bancs joués un à un sous WebKit, 81 min.** Rouges hors base : cinq bancs, tous traités par la règle 18, cas 2, et reverdis : quatre pour un masque d'icône de la PR 154 refusé en `file://` (`lot-g`, `profil-travaux-761`, `lot-j0-bis`, `reunir-1231`), un pour la catégorie « Compréhension » retirée par la PR 156 (`palette-tampons-categories`). Aucun cas 1, aucun cas 3. Les autres rouges (9 essais) sont connus de la base.

Limite dite : les quatre bancs retouchés tolèrent maintenant ce message quelle qu'en soit la source. La sonde a nommé une seule ressource par banc le 16 déc. ; une autre ressource refusée plus tard, avec le même message, ne les ferait plus rougir.

## S5. Verdict

Mémoire à 86 % après le balayage : le verdict suit, sans redémarrage, sur le sommet qui porte ce rapport. Aucun commit sur la branche pendant le verdict. La suite s'écrit après le jugement.

---

# VERDICT, premier passage (16 h à 17 h 55) : interrompu à 18 / 40 sur le sommet `7676e6f11`, un banc en retard sur les textes de la PR 157 ; retouché, le verdict repart de zéro

## V1. Ce qui a été joué

18 demi-morceaux sur 40, tous par la commande directe (deux coupures « TUÉ-À-8-MIN » de `pas.sh` sur 1a et 2a, verts ensuite en 284 s et 262 s). Mémoire entre 83 et 85 % tout du long. Rouges connus de la base : `groupe-nomme-son-cours-872b` (3a), `je-regarde-commentaires` (3b, 2), `parcours-8-commentaires` (6a), `nous-faisons-recevoir` (14a, 2), `perspective-coins` (14a). Verts au second essai, hors base : `copie-demo-bibliotheque-31-oct`, `parcours-8-commentaires` (sans fichier).

**14a : 1 993 s et trois rouges hors base.**

| Essai | Fait | Disposition |
|---|---|---|
| `vue-simple` › le titre et la note sont à l'accueil | Le banc attend « Tes autres données ne passent par aucun serveur » ; la 1.278 sert la colonne « Un accès sécuritaire », texte final validé mot pour mot par Grégoire le 16 déc. à 6 h 44 (cadrage § 7) : « Tes données Luciole ne transitent par aucun serveur ». Rouge 2 / 2 seul. | Cas 2 : banc en retard, attente mise à la phrase validée |
| `vue-simple` › novice : aucun écran ne porte un mot de la liste | Le banc lit « elève » à l'accueil : son motif `/[ée]l[èe]ves?\b/i` n'a pas de borne à gauche et prend « relève » (« un compteur de pages […] relève les pages ouvertes », même texte validé). Rouge 2 / 2 seul. | Cas 2 : imprécision de mesure, le motif exige le mot entier ; la règle « étudiant·e » ne change pas |
| `nous-faisons-recevoir` › voie sans fichier (1180 × 820) | Délai de 300 s dépassé. Le même essai était vert au balayage (15 h 15) sur le même code servi. | Pas de retouche. Le verdict repris le rejoue ; s'il rougit encore, mesure sur `main` (règle 18, cas 1 ou 3) |

Retouche de `vue-simple` : commit du banc seul, rejoué en entier sous WebKit, **61 / 61**.

## V2. Bancs voisins joués avant de repartir

Pour ne pas refaire un verdict par rouge : les 16 bancs qui lisent un texte touché par la PR 157 (« élève », À propos, « aucun serveur », confidentialité, compteur) et n'avaient été joués nulle part. 15 verts ; `accueil-epure-2026-11-07` (pied de page) rouge connu de la base ; `comptes-erreurs-stock-1142` vert au second essai.

## V3. Délégation (règle 18), bilan à ce point : six bancs retouchés, tous cas 2

`lot-g`, `profil-travaux-761`, `lot-j0-bis`, `reunir-1231` (masque d'icône, PR 154) ; `palette-tampons-categories` (PR 156) ; `vue-simple` (textes de la PR 157). Aucun fichier servi n'a changé de mon fait.

## V4. Suite

Le sommet change (retouche + ce rapport) : le verdict repart de zéro, 40 demi-morceaux par la commande directe. Autorisation de Grégoire (fil, 15 h 38) : pousser sur la branche d'assemblage et « mettre main à jour si le verdict est vert ».

---

# VERDICT, deuxième passage (18 h 12 à 20 h 54) : 40 / 40 joués sur `996ca4c66`, jugé ROUGE pour trois bancs en retard ; retouchés, un troisième passage part

## W1. Jugement

`juger 20` : **code 1** — 2 233 essais, 2 176 verts, 30 verts au second essai, 27 rouges dont 21 connus de la base, 67 sautés, 0 non joué. Les 6 rouges hors base tiennent à trois bancs, deux essais chacun. Mémoire entre 81 et 83 % d'un bout à l'autre, sans redémarrage. Tous les demi-morceaux par la commande directe ; 3b (435 s) et 14a (1 030 s) ont fini hors de leur appel de dix minutes, attendus sans rien lancer d'autre.

`vue-simple` est vert (61 / 61), et `nous-faisons-recevoir` « voie sans fichier » est vert au second essai : ce n'était pas un rouge de la version.

J'ai laissé le passage aller au bout plutôt que de l'arrêter au premier rouge : il a rendu les trois bancs d'un coup.

## W2. Les trois bancs (règle 18, cas 2 ; aucun fichier servi ne change)

| Banc | Fait mesuré | Retouche | Rejeu |
|---|---|---|---|
| `ortho-lot-3-navigation-et-menu` (2 essais) | Sonde : une seule ressource échoue, `icons/luciole/confidentialite.svg` (masque CSS, PR 154) ; rien vers `/lc/e` ni `plausible.io` | « Origin null… » aux erreurs attendues | 2 / 2 |
| `ortho-menu-vue-orthopedagogie`, « retouches D » (2 essais) | Même ressource, même sonde. Rouge 8 fois sur 8 sur la branche, vert 6 fois sur 6 sur `main` (arbre témoin `ea5cae4`) | même motif | 4 / 4 |
| `vue-simple-modeles-actuels-epingles` (2 essais) | Le HTML épinglé de l'écran « accueil » ne porte pas la colonne « Un accès sécuritaire » validée le 16 déc. | Référence reprise par `EPINGLER=1` sous WebKit, la procédure écrite dans le banc (précédents : 4, 8 et 14 déc.). Diff lu : un seul écart, deux fois, ce paragraphe et son bouton « En savoir plus » ; les quatre autres écrans identiques | 2 / 2 |

Ces deux bancs d'orthopédagogie avaient échappé au balayage élargi : ils écoutent la console par `m.type() === 'error'`, et ma recherche visait `msg.type() === 'error'`.

Commit des trois retouches : `4bbc7213f`. Vitest rejoué : 14 658 / 14 658.

## W3. Une intermittente vue, non traitée

`ortho-menu-vue-orthopedagogie`, essai « espace vide, vue étendue » (ligne 112), et parfois « retouches D » : après « Créer mon service », `body` n'a pas la classe `vue-ortho` dans les 5 s. Mesuré sans reprise : 1 fois sur 12 sur `main`, 2 fois sur 28 sur la branche. Taux comparable, aucun fichier des lots en cause. Vert au second essai jusqu'ici : rien à inscrire tant qu'il ne rougit pas deux fois de suite ; s'il le fait au troisième passage, c'est la règle 18, cas 1.

## W4. Délégation, bilan : neuf bancs retouchés, tous cas 2

Masque d'icône refusé en `file://` (PR 154) : `lot-g`, `profil-travaux-761`, `lot-j0-bis`, `reunir-1231`, `ortho-lot-3`, `ortho-menu-vue`. Catégorie « Compréhension » retirée (PR 156) : `palette-tampons-categories`. Textes validés de la PR 157 : `vue-simple`, `vue-simple-modeles-actuels-epingles`. Aucun cas 1, aucun cas 3.

À dire à Grégoire, hors du mandat : six bancs sur neuf tiennent à la même cause. Sous `file://`, WebKit n'affiche pas les treize icônes en masque de la PR 154 ; le site, lui, les affiche. Qui ouvre l'application depuis un fichier dans Safari ne les voit pas.

## W5. Suite

Troisième passage du verdict sur le sommet qui porte ce rapport. Vert : section 6 du mandat, par moi (autorisation de Grégoire, fil, 15 h 38).

---

# FINAL (16 déc. 2026, 23 h 55) : verdict VERT au troisième passage, 1.278.0 sur `main` et en ligne

## F1. Troisième passage, sur `a123d01c5`

Joué de 21 h 02 à 23 h 50, en deux temps. Après 1a, 1b, 2a, 3a et 3b, la mémoire est tombée de 77 à 51 % pendant 3b, puis s'est posée à 59 % : garde non forcée, arrêt, rapport. Grégoire a redémarré à 21 h 39 ; les cinq demi-morceaux reçus ont été gardés (sommet inchangé), et les 35 autres ont tenu de 88 à 83 %.

`juger 20` : **code 0**, jeton écrit pour `a123d01c`. 2 233 essais, 2 189 verts, 23 verts au second essai, **21 rouges, tous connus de la base**, 0 neuf, 67 sautés, 0 non joué.

Les 21 rouges connus : `accueil-epure` (pied de page), `aide-lot-2c-bis-1152`, `demo-deja-ouverte-troisieme-groupe` (1180 × 900), `groupe-nomme-son-cours-872b`, `je-regarde-commentaires` B ×2, `je-regarde-lire-ta-classe` B ×2, `je-regarde-recevoir` B ×2, `lot-a-anonymisation-enregistre` R5, `nous-faisons-recevoir` voie des fichiers ×2, `palette-evaluation-compacte` (bulle), `parcours-8-commentaires` 820 px, `perspective-coins` A2, `pied-de-page-et-assistance` ×4, `profil-942-lecon-manquee`.

Verts au second essai et hors base, vus en chemin, non rejoués sur `main` : `fermer-la-notation-annuler-vue-etendue`, `copie-demo-bibliotheque-31-oct`, `evaluer-868-avec-ou-sans-copie`, `carte-aide-materiel` I4, `palette-evaluation-un-defilement-1214`.

## F2. Mise en ligne (accord de Grégoire, fil, 15 h 38 : « mettre main à jour si le verdict est vert »)

- `assemblage/1.278.0-2026-12-16` : `7676e6f11` → `a123d01c5`, en avance rapide.
- `main` : `ea5cae42f` → `a123d01c5`, en avance rapide, sans force.
- Netlify, projet `codexnumeris-051225` : déploiement `6b236a8599f38715e055eaa7`, contexte production, `commit_ref` `a123d01c53f9…`, publié à 23 h 52.
- Par le permalien du déploiement : `version.json` sert `{"build":"1216-1320","beta":"1.278.0"}` ; `index.html`, `styles.css`, `js/main.js`, `js/mesure-usage.js`, `js/changelog-data.js`, `icons/luciole/confidentialite.svg` et `version.json` identiques au commit (`cmp`).
- `/lc/e` : un POST à corps vide (`{}`) reçoit 400 et le message de validation de Plausible (« domain can't be blank… ») : la réécriture atteint Plausible, et rien n'est enregistré. Je n'ai pas envoyé de vraie page vue. L'adresse publique, derrière Cloudflare Access, n'a pas été interrogée.
- Demandes 149 à 158 : GitHub les marque toutes fusionnées. Aucun commentaire, aucune fermeture.

## F3. Limites

- Le compteur de pages n'est éprouvé que par la réécriture : qu'une page ouverte sur l'adresse de l'application arrive bien au tableau de Plausible reste à voir par Grégoire.
- La partie B de `je-regarde-lire-ta-classe` (attente du lot C) n'est pas éprouvée sous WebKit.
- Aucun banc ne voit ce que rend Safari depuis un fichier : les icônes en masque de la PR 154 n'y paraissent pas.

## F4. Ménage

Arbre témoin de `main` (`../labo-codex-main-temoin`) retiré. L'arbre `../labo-codex-1.278.0` reste, comme ceux des versions d'avant.
