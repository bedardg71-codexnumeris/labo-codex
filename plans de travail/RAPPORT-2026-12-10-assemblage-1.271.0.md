# Rapport — verdict WebKit de la 1.271.0 (10 décembre 2026)

**Issue : verdict SUSPENDU par la garde de mémoire après le demi-morceau 4a. Aucun rouge hors base jusque-là. Rien n'est parti** (consigne du fil d'assemblage reçue à 23 h 51 : même verte, la 1.271.0 ne part pas, les Nouvelles attendent la relecture de Grégoire). `main` reste à `89c7dc920` (1.270.0).

**Sommet jugé : `799780a43`** (`662036236` + une retouche de banc, règle 18 point 2, § 3). Ce rapport est poussé par un commit fait à côté (plomberie git) : l'arbre `../labo-codex-1.271.0` reste sur `799780a43`, pour que la reprise ne remette pas l'état du verdict à zéro.

**Dernier demi-morceau joué : 4a** (rapport reçu). **Reprise : au demi-morceau 4b**, après redémarrage du Mac, sur le même sommet `799780a43`, par `~/Library/Caches/labo-codex-verdict/assemblage-1.271.0/suivant.sh` (un demi-morceau par appel ; 5b, 8b, 9b et 17b refusés par ce script, à jouer par `node verdict-pas-a-pas.mjs <racine> jouer <k> 20 <a|b>`). Ne PAS lancer `pas.sh 1 a` (il remettrait l'état à zéro).

## 1. Ouverture (9 déc., 23 h 51)

| Mesure | Attendu | Mesuré |
|---|---|---|
| `origin/main` | `89c7dc920` | `89c7dc920` |
| `origin/assemblage/1.271.0-2026-12-10` | `662036236` | `662036236` |
| `main` ancêtre de la branche | oui | oui |
| `version.json` | 1.271.0, build `1209-2339` | 1.271.0, build `1209-2339` |
| Mac | — | démarré depuis 2 h 50 (non redémarré), secteur, 86 % libre |

Chrome, Teams et Drift fermés ; l'application Claude ouverte (session pilotée à distance). Arbre à part `../labo-codex-1.271.0`, branche locale du même nom, `tests/node_modules` lié à celui de l'arbre principal (verrou identique à `main`).

## 2. Vitest et équivalence

Vitest entier depuis `tests/` : **14 051 / 14 051**, 1 045 fichiers, 57 s (même compte que le nuage). Équivalence : **96 cas** (cumulative) et **213 cas** (hybride), verts.

## 3. Balayage large (règle 17) — 99 / 99

99 bancs : ceux dont le nom contient l'un des 18 mots du mandat, plus les six bancs modifiés par la branche (`anonymisation-accueil-ce-qui-ressort`, `anonymisation-vue-ortho-bascule`, `codex-1012-ancien-zip-par-la-case`, `en-tete-epure-2026-11-07`, `lot-g-codex-ipad-echec-se-dit`, `parcours-1-et-2-2026-11-08`), doublons retirés. Un à un sous WebKit, `caffeinate -i`, gardes de charge (6) et de mémoire (60 %) avant chacun, de 23 h 57 à 0 h 20. Mémoire 84 % → 77 %. **96 verts, 3 rouges.**

- **Deux rouges de la base** : `lot-a-anonymisation-enregistre` (R5, ligne 416) ; `profil-942-lecon-manquee` (ligne 122, Engagement en anonymisation).
- **Un rouge hors base, retouché (règle 18, point 2)** : `1007-codex-a-part-avant-suppression`, ligne 350 (« X1, feuille de partage (iPad) »), deux essais. Le correctif `641a48bcf` (phrase de l'espace libre de l'iPad, contenu validé de la 1.271) ajoute au message d'échec « Si la feuille de partage est restée vide, vérifie l'espace libre de ton iPad (Réglages › Général › Stockage). » ; le banc attendait l'ancien message. Précédent au dépôt : le même commit a retouché `lot-g-codex-ipad-echec-se-dit` de la même façon. Aucun fichier servi ne change. Preuve : rouge avant (l'ancienne attente contre le nouveau texte), 7 / 7 après. Commit `799780a43`, poussé sur la branche d'assemblage.
- **Intermittents (verts au second essai)** : `aide-exporter-archiver-893`, `exports-2026-12-01`, `grilles-sous-criteres-condense`, `ortho-menu-vue-orthopedagogie`. Comparés à `main` (`89c7dc920`, arbre `../labo-codex-1.270.0`), ×5 sans reprise : `ortho-menu…:181` 10 / 10 sur la branche et 10 / 10 sur `main` ; `grilles-sous-criteres-condense:52` **4 rouges sur 5 sur la branche ET 4 sur 5 sur `main`** (déjà aux intermittentes de la base). Les deux premiers sont des intermittents déjà vus aux rapports précédents.

## 4. Verdict sous WebKit (1a à 4a, de 0 h 24 à 0 h 55)

| Demi-morceau | Durée | Mémoire libre | Compresseur |
|---|---|---|---|
| 1a | 269 s | 77 → 76 % | 1 986 → 2 334 Mo |
| 1b | 285 s | 76 → 72 % | 2 334 → 3 046 Mo |
| 2a | 188 s | 72 → 70 % | 3 044 → 3 354 Mo |
| 2b | 189 s | 70 → 66 % | 3 304 → 3 831 Mo |
| 3a | 396 s | 66 → 65 % | 3 825 → 4 024 Mo |
| 3b | 129 s | 65 → 65 % | 4 020 → 3 992 Mo |
| 4a | 365 s | **65 → 51 %** | 3 991 → 6 070 Mo |

La garde de `pas.sh` arrête la suite sous 60 % ; je ne l'ai pas forcée. 4a (`je-regarde-lire-ta-classe`) coûte encore 14 points à lui seul, comme au relais de la 1.269.0. Le verdict a commencé sans redémarrage, après le balayage (77 %) : le relais disait déjà qu'il ne tient d'un bout à l'autre que juste après un redémarrage.

**Rouges de 1a à 4a : tous connus de la base** (`parcours-8-commentaires` 820 px, `palette-evaluation-compacte` la bulle, `je-regarde-commentaires` B ×2). **Verts au second essai, hors base** (tolérés) : `planif-menu-vue` (couleur de fond), `parcours-7-lire-ta-classe` (étape 4 → 6, 1180 sombre), `presences-lot-d-enregistrement` (b)(a), `tampons-masques-bibliotheque-1216`, `parcours-8-commentaires` (étape 8 sautée), `parcours-fleches` (zoom au pincement), `exports-2026-12-01` (A), `palette-evaluation-un-defilement-1214` ; `grilles-sous-criteres-condense` (intermittent de la base). Plusieurs déjà vus aux verdicts de la 1.270.0.

## 5. Délégation (règle 18)

Un cas, point 2 : la retouche du banc `1007-codex-a-part-avant-suppression` (§ 3).

## 6. Pour la reprise

1. Redémarrer le Mac, laisser la charge retomber sous 6, Chrome fermé.
2. Reprendre au **4b** sur `799780a43` (arbre `../labo-codex-1.271.0`, inchangé) par `suivant.sh`, puis `juger 20`. Le balayage et Vitest sont faits sur ce sommet : ne pas les rejouer.
3. Mise en ligne : NON, même au jeton vert, tant que Grégoire n'a pas relu les Nouvelles de la 1.271 (consigne du 9 déc., 23 h 51). Au jeton vert, `main` pourra avancer sur ce commit de rapport (il n'ajoute que ce fichier de `plans de travail/`), ou sur `799780a43`.

Outils et journaux : `~/Library/Caches/labo-codex-verdict/assemblage-1.271.0/` (balayage.tsv, journaux/, rouges.mjs, suivant.sh, copie de passages-verdict.tsv).

---

## Reprise (10 déc. 2026, 3 h 23 à 5 h 50) — VERDICT VERT, la 1.271.0 en ligne

**Issue : jeton `799780a4`, code 0. La 1.271.0 est en ligne.** Feu vert de l'étape 5 rétabli : Grégoire a validé les Nouvelles de la 1.271 (10 déc., 3 h 23, « oui »).

### R1. Ouverture

Mac redémarré par Grégoire (démarré depuis 23 min à 3 h 23), secteur, 86 % libre. Arbre `../labo-codex-1.271.0` sur `799780a43`, inchangé ; état du verdict gardé (7 passages, 1a à 4a). Ni balayage ni Vitest rejoués.

### R2. Verdict, 4b à 20b

De 3 h 24 à 5 h 43, un demi-morceau à la fois, `caffeinate -i`, gardes jamais forcées ; mémoire libre stable entre 82 et 85 %, compresseur sous 830 Mo du début à la fin. Joués par la commande directe : 5b (163 s), 8b (63 s), 9b (216 s), 17b (269 s) ; 11b (899 s) et 18a (280 s) après une coupure du chien de garde à 8 min, sans rapport. Les durées de 5b, 8b et 9b ont fondu par rapport à la 1.270.0 (plan des morceaux décalé par les specs ajoutées ou retirées, inférence).

Jeton `799780a4`, **code 0** : 2 136 essais, 2 088 verts, 30 au second essai, **18 rouges, tous connus**, 67 sautés. Deux réparés (`carte-aide-materiel` I1 à 1180, `nous-faisons-evaluer` 1180). Jugement complet : `~/Library/Caches/labo-codex-verdict/assemblage-1.271.0/jugement.txt`.

Verts au second essai hors base, de 4b à 20b (tolérés) : `registre-longitudinal-915` (R5, 768 px), `palette-retroaction-compacte`, `temoin-enregistrement-lot-b` (360 et 768 px), `critere-algorithmique-dit-vrai`, `texte-troue-reperes-enonces`, `lot-i-bis-la-case-ouvre-un-codex` (4), `nous-faisons-recevoir` (voie sans fichier), `en-tete-epure-2026-11-07` (rangée d'onglets qui défile ; banc modifié par la branche, vert au balayage), `comptes-erreurs-stock-1142` (deux essais), `entree-demo-2026-11-30` (trois formats), `evaluation-lot-2026-11-27` (Export Léa), `carte-aide-materiel` (I4, deux formats), `standards-sans-portfolio-lot-5`, `evaluer-868-avec-ou-sans-copie`, `etats-vides-preparer-copies`. Plusieurs déjà vus aux verdicts précédents.

### R3. Délégation

Aucun cas de plus (le seul est celui du § 3).

### R4. Mise en ligne

- `main` avancé en avance rapide de `89c7dc920` à **`799780a43`** (le sommet jugé ; le bout de la branche n'avait bougé que du commit de ce rapport), poussé à 5 h 45 depuis `../labo-codex-1.271.0`, sans `--no-verify`.
- Netlify : déploiement `6b1a82ade16b8dec67224976`, `commit_ref` `799780a43`, publié à 5 h 45. Son permalien sert `version.json` 1.271.0, build `1209-2339` ; `index.html`, `version.json`, `js/adresse-luciole.js`, `css/adresse-luciole.css`, `js/changelog-data.js`, `js/codex.js`, `styles.css`, `js/main.js` identiques octet pour octet à l'arbre.
- Le bandeau du déménagement : `app.codexnumeris.org` est derrière Cloudflare Access (non contourné). Sur le permalien, sous WebKit, avec le forçage `?adresse=ancienne` (le même chemin que l'hôte `app.codexnumeris.org` dans `quelleAdresse`), le bandeau paraît avec les mots validés : « Luciole déménage à app.luciole.org. Tes données ne suivent pas toutes seules : mets à jour ton codex ici, puis ouvre-le là-bas. », boutons « Mettre à jour le codex » et « Aller à app.luciole.org ». Aucune redirection posée : `_redirects`, `_headers` et `netlify.toml` inchangés depuis la 1.270.0.
- Complexité, 1.270.0 → 1.271.0 (`node tests/unit/_helpers/complexite.js`) : au-dessus de 15, 429 → 428 ; somme 10 789 → 10 767 (−22) ; au-dessus de 30, 73 → 73 ; lignes de code 186 278 → 185 873 (−405) ; fichiers au-dessus de 1 000 lignes, 48 → 48.
- Demandes : **n° 101 reste ouverte pour GitHub**, alors que sa tête `9d42be521` est ancêtre de `main` : sa base est `assemblage/1.270.0-2026-12-09`, pas `main`, et cette branche ne la contient pas ; GitHub ne la marquera pas fusionnée d'elle-même. À fermer à la main (son contenu est en ligne), ou à rebaser sur `main` : je n'ai rien changé. **N° 89 reste ouverte** : sa tête `7dd07c750` n'est pas dans `main` : sa branche porte la fusion de la 1.269.0 (`678141f1c`) sous ses deux commits de rapport, qui sont entrés dans la 1.271.0 par copie (`4f00d94a7`, `9b9f4bc9b`) ; GitHub ne la marque donc pas fusionnée. Son code est dans `main` depuis la 1.270.0. Je n'y ai pas touché.
