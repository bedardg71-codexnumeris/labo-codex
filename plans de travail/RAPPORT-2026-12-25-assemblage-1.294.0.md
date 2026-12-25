# Rapport : verdict WebKit de la 1.294.0 (versions 1.293 et 1.294 ensemble)

Écrit le 25 déc. 2026 à 14 h (Toronto) par la session de Claude Code du Mac, d'après `plans de travail/MANDAT-2026-12-25-assemblage-1.294.0.md`.

**Jeton vert (code 0) sur `e226e0b7df3f110f13a11f44b8588ca888e73adb`.** 2504 essais en 20 morceaux : 2456 verts, 27 au second essai, 21 rouges (21 connus de la base), 80 sautés. Aucun rouge neuf, aucune spec non jouée. Aucun cas de délégation (règle 18) : ni base ni banc modifié. Seul ce rapport change.

## 1. Ouverture (10 h 38 à 10 h 42)

- Node v24.18.0. `origin/main` = `73627a95df6e7eb014e70f8a379342e78490b265`, ancêtre du sommet `e226e0b7d` de `origin/assemblage/1.293.0-1.294.0-2026-12-25`. Aucun écart avec le lancement.
- Aucun processus playwright ni vitest. Aucun arbre `../labo-codex-1.292.0*`.
- Secteur. Redémarrage du Mac à 10 h 37 par Grégoire, donc après le verdict de la 1.292 (fini à 8 h 54). Mémoire libre 89 %. Charge à 163 au sortir du redémarrage, sous 8 après 3 min 15.
- Arbre `../labo-codex-1.294.0`, branche locale du même nom, `npm ci` fait (Playwright 1.60.0, Vitest 5.1.2). État de la 1.292 gardé : `~/Library/Caches/labo-codex-verdict/pw-morceaux-1.292.0-f1dc72775`.

## 2. Vitest

1154 fichiers, 15 884 tests, tous verts, 55 s.

## 3. Bancs d'avant le verdict (10 h 44 à 10 h 49)

Sous WebKit, 36 essais, tous verts au premier essai, aucun rejeu.

| Banc | Essais |
|---|---|
| `chargeur-apres-la-base-1-294` | 8 sur 8 |
| `demarrage-attend-la-base-1363` | 2 sur 2 |
| `base-lisible-avant-les-modules-2026-12-22` | 1 sur 1 |
| `cloture-trimestre-1293` | 4 sur 4 |
| `presences-note-au-rechargement-2026-12-24` | 3 sur 3 |
| `reserve-hors-ligne-lot-a` | 9 sur 9 |
| `reserve-hors-ligne-lot-b` | 9 sur 9 |

`cloture-trimestre-1293:97` (« garder le fichier, effacer, clore ») est vert du premier coup, ici et dans le verdict (13b) : la lenteur vue sous WebKit de Linux ne se retrouve pas sur le Mac. Réserve de 635 fichiers installée en 269 ms.

Les sept bancs sont au plan du verdict : 2b, 5a, 10b, 13b, 14a (deux) et 15a.

## 4. Verdict complet (10 h 50 à 13 h 55)

Joué d'un seul tenant sur le même sommet, au premier plan, un demi-morceau à la fois, sous `caffeinate -i`. 9895 s de jeu en 40 demi-morceaux.

- Mémoire libre : 84 % au départ, glissement lent jusqu'à 66 % à 12 h 21, remontée à 80 % d'elle-même à 12 h 25, puis 78 % à 81 % jusqu'à la fin. La garde (60 %) n'a jamais été atteinte ni forcée.
- `11a` : coupé par le chien de garde à 8 min sans rapport (passage figé), rejoué par la commande directe en 230 s.
- `14a` : coupé par le chien de garde à 8 min sans rapport ; rejoué par la commande directe en 435 s (demi-morceau long, sans gel).
- `19b`, `20a` (412 s) et `20b` joués d'emblée par la commande directe.

| Demi-morceau | Durée | Code |
|---|---|---|
| 1a | 274 s | 0 |
| 1b | 151 s | 1 |
| 2a | 230 s | 0 |
| 2b | 185 s | 1 |
| 3a | 146 s | 0 |
| 3b | 124 s | 0 |
| 4a | 188 s | 0 |
| 4b | 363 s | 0 |
| 5a | 280 s | 0 |
| 5b | 307 s | 0 |
| 6a | 359 s | 1 |
| 6b | 171 s | 0 |
| 7a | 342 s | 0 |
| 7b | 193 s | 0 |
| 8a | 451 s | 0 |
| 8b | 270 s | 1 |
| 9a | 202 s | 0 |
| 9b | 226 s | 0 |
| 10a | 294 s | 0 |
| 10b | 131 s | 0 |
| 11a | 230 s | 1 |
| 11b | 154 s | 0 |
| 12a | 419 s | 0 |
| 12b | 317 s | 1 |
| 13a | 230 s | 1 |
| 13b | 321 s | 1 |
| 14a | 435 s | 1 |
| 14b | 83 s | 1 |
| 15a | 174 s | 0 |
| 15b | 121 s | 0 |
| 16a | 287 s | 1 |
| 16b | 298 s | 0 |
| 17a | 165 s | 0 |
| 17b | 369 s | 0 |
| 18a | 157 s | 0 |
| 18b | 193 s | 0 |
| 19a | 234 s | 0 |
| 19b | 165 s | 0 |
| 20a | 412 s | 1 |
| 20b | 244 s | 0 |

### Jugement

`juger 20` : code 0, `nouveaux` vide, `nonJouees` vide. Jeton écrit dans `scripts/.verdict-playwright.json` (non versionné) sur `e226e0b7d`.

### Les 21 rouges, tous à la base (`scripts/playwright-baseline.json`, identique à `main`)

- `accueil-epure-2026-11-07` (pied de page) : 1
- `aide-lot-2c-bis-1152` : 1
- `groupe-nomme-son-cours-872b` : 1
- `je-regarde-commentaires-2026-11-22` : 2
- `je-regarde-lire-ta-classe-2026-11-22` : 2
- `je-regarde-recevoir-2026-11-17` : 2 (point d'attention d)
- `lot-a-anonymisation-enregistre` (R5) : 1
- `nous-faisons-recevoir-2026-11-19` : 2
- `palette-evaluation-compacte` (la bulle) : 1
- `parcours-8-commentaires-2026-11-09` : 1
- `perspective-coins-2026-11-17` (A2) : 1
- `pied-de-page-et-assistance-2026-11-10` : 4
- `pratique-restee-en-denotation-2026-12-04` : 1 (intermittent de la base)
- `profil-942-lecon-manquee` : 1

### Les 27 essais verts au second passage

Un essai vert au second passage ne rougit pas le jugement, qu'il soit ou non à la base.

`carte-aide-materiel-2026-11-13` (I4), `copie-demo-bibliotheque-31-oct`, `critere-algorithmique-palette` (iPad paysage), `entree-demo-2026-11-30` (3), `evaluation-lot-2026-11-27`, `evaluer-868-avec-ou-sans-copie`, `grilles-sous-criteres-condense`, `import-productions-d-un-tenant-2026-11-10`, `je-regarde-donnees-2026-11-22`, `palette-evaluation-compacte` (bulle d'aide générale), `palette-retroaction-compacte`, `parcours-fleches-2026-11-10`, `planif-drag-pointer-148` (cas B), `planif-glisser-relachement-1295`, `ponderation-requise-540`, `pratique-std-voyage`, `presences-lot-d-enregistrement` (`:126`), `registre-longitudinal-915` (R5), `renommer-pratique-bibliotheque` (règle d), `seuils-une-source`, `tableau-notation-note-chiffree-2026-12-20`, `tampons-observation-lot-1-regler`, `tampons-observation-lot-2-observer`, `texte-troue-reperes-enonces`, `un-mot-pour-ton-etudiant`.

Trois de ces 27 sont aux intermittents de la base (`grilles-sous-criteres-condense`, `palette-evaluation-compacte`, `registre-longitudinal-915`) ; les 24 autres n'y sont pas. Le verdict de la 1.292 en comptait 29.

### Cinq essais de la base maintenant verts

`base-lisible-avant-les-modules-2026-12-22` ; `carte-aide-materiel-2026-11-13` (I1) ; `demo-deja-ouverte-troisieme-groupe-2026-11-23` (les deux formats) ; `nous-faisons-evaluer-2026-11-20` (1180 × 820). La base n'a pas été touchée.

## 5. Points d'attention du mandat

- (a) Calculs : aucun rouge sur une note, un niveau ou un dépistage. `notes-demo-inchangees-1.286-lot-b` (7a) vert.
- (b) Chargeur : aucun rouge au démarrage. `chargeur-apres-la-base-1-294` (10b) et `demarrage-attend-la-base-1363` (5a) verts.
- (c) `base-lisible-avant-les-modules-2026-12-22` : **VERT**, au point 3 et dans le verdict (2b).
- (d) `je-regarde-recevoir-2026-11-17` : rouge dans ses deux formats, connu de la base.
- (e) `presences-lot-d-enregistrement` : `:164` vert ; `:126` vert au second passage.
- (f) Aucun rouge hors base : rien à rejouer sur `main`.

## 6. Ce que ce verdict ne couvre pas

Safari lui-même et l'iPad ; l'enregistrement du fichier anonymisé sur l'iPad ; la vraie session Cloudflare Access ; le retour arrière Netlify vers une version d'avant la 1.292.

## 7. État laissé

Rien de poussé sur `main`, rien de fusionné, rien de mis en ligne. L'arbre `../labo-codex-1.294.0` reste en place jusqu'à la mise en ligne. Relevés et scripts de session : `~/Library/Caches/labo-codex-verdict/assemblage-1.294.0/`.
