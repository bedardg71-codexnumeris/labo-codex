# Rapport : verdict WebKit et mise en ligne de la 1.274.0 (14 déc. 2026)

Mandat : `plans de travail/MANDAT-2026-12-14-assemblage-1.274.0.md`. Reprise par une session Opus, la session précédente (Fable) ayant atteint sa limite au lancement du verdict ; elle n'avait laissé ni arbre ni balayage entamé.

## 1. Ouverture (6 h 28)

- `node -v` : v24.18.0.
- `origin/main` = `5e9b7cdb6` (1.273.7), comme attendu ; sommet de `origin/assemblage/1.274.0-2026-12-14` = `65e33c8d5`, le sha du lancement ; `merge-base --is-ancestor` réussit.
- Secteur. Mémoire libre 58 %, Mac allumé depuis 2 j 16 h, compresseur à 574 k pages : sous la garde de 60 %.
- Arbre `../labo-codex-1.274.0` (branche locale du même nom), `npm ci` dans `tests/`.

## 2. Vitest (6 h 28)

1078 fichiers, **14 448 / 14 448 verts** en 50 s, témoin A1 compris. Journal : `~/Library/Caches/labo-codex-verdict/assemblage-1.274.0/vitest.log`.

Arrêt ensuite pour la mémoire : redémarrage demandé à Grégoire, fait vers 6 h 53 (88 % libres).

## 3. Balayage large, règle 17 (6 h 59 à 7 h 55) : 176 / 176

Liste : 176 bancs par le nom (les 32 motifs du mandat) ; les trois bancs du diff de la branche (`1140-trimestre-clos-au-clavier`, `centre-d-aide-complet`, `centre-d-aide-lots-a-c-d`) y sont déjà. Joués un à un sous WebKit et `caffeinate -i`, gardes de charge (≤ 6) et de mémoire (≥ 60 %) avant chacun. Mémoire libre : 88 % → 62 %. Relevé : `~/Library/Caches/labo-codex-verdict/assemblage-1.274.0/balayage.tsv`.

**Rouges de la base (cinq), inchangés :** `groupe-nomme-son-cours-872b`, `lot-a-anonymisation-enregistre` (R5), `parcours-8-commentaires` (820 px), `pratique-restee-en-denotation`, `profil-942-lecon-manquee`.

**Seconds essais (quatre) :** `aide-exporter-archiver-893`, `evaluer-868-avec-ou-sans-copie`, `parcours-5-nous-faisons` (mémoire 75 → 66 % sur ce banc, le gel connu), `parcours-fleches`.

**Retouches de bancs, règle 18.2 (quatre bancs, aucun fichier servi ne change), commit `e29686c53` :**

1. `audit-pratiques-notation-parcours-2026-09-16` (flux E · SOM) et `audit-parcours-sommatif-2026-09-24` : l'assistant s'arrêtait à la nouvelle étape « Un travail non remis » d'une cumulative (#738, demande n° 133), à laquelle le banc ne répondait pas (« Remplis : sortNonRemisOK »). Ajout de `sortNonRemis: 'zero'` aux réponses, sur le patron de `sortCopieNonRecevable` (#1176) ; « zero » est ce que la pratique faisait sans règle écrite, et les données de ces bancs n'ont aucun non-remis : les résultats attendus ne bougent pas. 5/5 et 1/1 verts sans reprise.
2. `ortho-lot-2-episodes-interventions` (quatre cas) : le banc voulait un épisode fermé « sans aucun geste » ; le lot F du centre d'aide (demande n° 132) y place à dessein « Copier le bilan » de l'épisode. Le banc attend maintenant ce seul bouton (patron : la retouche du 10 déc. du même banc pour « Relever une copie »). 5/5 verts sans reprise.
3. `vue-simple` (bloc « l'accueil : le titre et “À propos” ») : les deux intertitres viennent de `main` (1.273.3, 13 déc., l'aide d'« À propos » en deux colonnes), pas des lots ; le banc était vert au balayage de la 1.273.0, avant ce changement (non rejoué sur `main`). Le banc attend les six intertitres au lieu de quatre et lit la phrase « Tes autres données ne passent par aucun serveur » dans la dernière section hors de la rangée de l'aide. 3/3 verts sans reprise.

Aucun banc n'a rougi sur un geste dans un trimestre clos (point d'attention de la demande n° 134) : `1140-trimestre-clos-au-clavier`, `bascule-trimestre-466`, les bancs d'archivage, de corbeille et de copies sont verts.

## 3 bis. Balayage complémentaire : ce que `main` a changé depuis la 1.273.0 (8 h 50 à 9 h 05)

Le premier verdict, lancé sur `e29686c53` après le second redémarrage (8 h 05, 88 %), a rougi au 5b sur `jeu-fourni-operations` (404 sur trois ressources). Cause : les logos de Luciole vivent dans `Logo/` depuis le 12 déc. (`a32107d9b`), et le serveur du banc ne sert pas ce dossier. Les sept patchs 1.273.1 à 1.273.7 sont partis sur `main` sans verdict WebKit du Mac ; j'ai donc balayé, hors de la liste du mandat, les 17 bancs de l'en-tête, de l'accueil, du pied de page, des logos et des icônes. Relevé : `balayage2.tsv`.

Tous les rouges ci-dessous sont **aussi rouges sur `main`** (`5e9b7cdb6`, arbre témoin `../labo-codex-temoin-main-1273.7`, sans reprise, 1 fois sur 1) ; aucun fichier des lots n'y touche.

**Retouches de bancs, règle 18.2 :**

1. `jeu-fourni-operations` : `Logo/` ajouté aux dossiers servis du banc. 5/5.
2. `accueil-epure` (deux essais d'« À propos ») : six intertitres ; replié, les deux rangées `.apropos-colonnes` sont cachées. 10/11, le onzième relève du point suivant.
3. `pages-sans-emboitement` (« les 19 pages ») : depuis la 1.273.3, « Besoin d’un coup de main ? » est un intertitre ; l'amorce en gras du paragraphe de l'aide, que le banc vérifie, est maintenant « parcours assistés ». 2/2.

**Entrés à la base, règle 18.1 (fiche #1354, `_note20261214`) :** les quatre essais de `pied-de-page-et-assistance-2026-11-10` et l'essai « pied de page : deux moitiés symétriques » d'`accueil-epure`. Le pied de page a été redessiné le 13 déc. ; `.accueil-pied-application` n'existe plus. Les réécrire, c'est dire la mise en page voulue : à faire avec Grégoire, pas en délégation. En passant : les règles `.accueil-pied-application` d'`index.html` ne visent plus rien (noté dans la fiche).

Commit `1fe01496f`. Le verdict est reparti de zéro.

## 3 ter. Verdict de reconnaissance sur `1fe01496f` (9 h 08 à 12 h 13), 40 / 40

Jugé : 2174 essais, 24 rouges dont 23 connus, 30 au second essai. **Un seul rouge neuf** : « “Utiliser dans ce trimestre” une grille, puis changer sa copie » de `dupliquer-copie-profonde-1298-cache` (portrait), rouge à l'essai et à la reprise au 9a (texte du niveau D lu « undefined »). Seul : 18/18 des deux côtés. Les douze bancs du 9a rejoués : rouge au premier essai 2 fois sur 3 sur `main`, 1 fois sur 3 sur l'assemblage (repris au second chaque fois). **Règle 18.1** : aux intermittentes de la base, fiche #1355. Commit `ebf5637d0`, verdict final reparti de zéro sans redémarrage (79 % libres ; la mémoire est restée entre 66 et 81 % pendant tout le tour).

Demi-morceaux longs à ce plan : 7a (1079 s, coupé à 8 min par `pas.sh`, joué par la commande directe), 1b (442 s), 5a (431 s), 12b (434 s).

## 4. Verdict complet sous WebKit : VERT sur `57bb322ae` (15 h 35 à 18 h 13)

**Sur `ebf5637d0`** (12 h 15 à 15 h 27) : suspendu par la garde de mémoire après 15b (59 % libres), troisième redémarrage du Mac (14 h 33), puis 16a à 20b. Jugé : 2174 essais, 23 rouges dont 22 connus. **Un seul rouge neuf** : « la bulle d’aide générale du nom » de `palette-evaluation-compacte` (20a : « le survol d’une autre aide ne la remplace pas », la bulle montre l'aide du critère algorithmique, puis délai de 30 s ; au second essai au 20a du verdict de reconnaissance). Banc seul, deux fois de chaque côté : rouge au premier essai 2 fois sur 2 sur `main` (`5e9b7cdb6`), 1 fois sur 2 sur l'assemblage, repris au second chaque fois. Aucun fichier des lots n'y touche. **Règle 18.1** : aux intermittentes de la base, fiche #1356. Commit `57bb322ae`.

**Sur `57bb322ae`**, de zéro, sans redémarrage (mémoire entre 79 et 86 % libres tout le tour) : 40 / 40 demi-morceaux, 7a (795 s) et 18b (372 s) par la commande directe. **Jugé : code 0 — 2174 essais, 2119 verts, 32 au second essai, 23 rouges (23 connus), 67 sautés.** Jeton `scripts/.verdict-playwright.json` au sha `57bb322ae`.

Aucun banc n'a rougi sur un geste dans un trimestre clos (#1140 / #1075, point d'attention de la PR 134).

## 5. Mise en ligne

- `git push origin assemblage/1.274.0-2026-12-14:main` en avance rapide : `5e9b7cdb6..57bb322ae` (18 h 14).
- Netlify, production : déploiement `6b20786b5d4aed7bc492a2d2`, `commit_ref` `57bb322ae`, publié à 18 h 15. Permalien `version.json` : `{"build":"1214-0614","beta":"1.274.0"}` ; `index.html`, `js/changelog-data.js`, `js/pratiques/modalites-evaluation.js` identiques à l'arbre (`cmp`).
- PR 130, 132, 133, 134 : MERGED (GitHub les a closes au push).

## 6. Ce qui reste

- **#1354** : réécrire avec Grégoire les cinq essais du pied de page entrés à la base (mise en page qu'il veut).
- **#1355, #1356** : deux intermittentes, rouges aussi sur `main`, non vécues ; à mesurer à la main avant tout correctif.
- **Leçon** : les patchs 1.273.1 à 1.273.7, sortis sans verdict WebKit du Mac, ont laissé sept bancs périmés et cinq essais du pied de page rouges sur `main` ; la 1.274.0 les a payés (deux verdicts repartis de zéro, trois redémarrages).
