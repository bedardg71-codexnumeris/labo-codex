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
