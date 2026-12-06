# Rapport — assemblage de la 1.266.1 (5 déc. 2026) : la cumulative dans le calcul à deux blocs

**La 1.266.1 est sur `main` et en ligne.** `main` avancé en avance rapide de `dd70da648` à `33ac0aa0e`, poussé le 5 déc. à 23 h 58. Verdict WebKit complet du Mac vert sur ce commit : 2 103 essais, 19 rouges tous connus, aucun neuf. **Aucun arrêt, aucun cas de délégation (règle 18).** Aucune note ne change : les deux bancs d'équivalence sont verts au chiffre près après la réunion (cumulative 96 cas, hybride 213 cas).

- **Branche** : `assemblage/1.266.1-2026-12-05`, partie de `origin/main` (`dd70da648`), dans `../labo-codex-assemblage-1.266.1`.
- **Contenu, seul** : `lot/cumulative-calcul-unique-2026-12-04` (`25bf4b16f`, demande n° 84). Hors version, non touchés : n° 81, 82, 85, 87, 88.
- **Reste, hors de portée de cette session** : Safari réel et l'iPad ; le verdict de GitHub (WebKit Linux) de ce push, en file à la clôture ; `app.codexnumeris.org` lui-même (derrière Cloudflare Access, non contourné).

## 1. Ouverture (5 déc., 20 h 38)

| Mesure | Valeur |
|---|---|
| `origin/main` | `dd70da648` (le commit de documentation du protocole, règles 17 et 18), `version.json` 1.266.0, build `1205-1226` |
| Lot | `25bf4b16f`, parti de `d6bdb485d`, 3 commits d'avance, 13 fichiers |
| Démarrage du Mac | 20 h 37 min 36 s |
| Secteur | oui (batterie 85 %) |
| Mémoire libre | 86 % |
| Teams, Chrome, Drift | fermés |

**Un écart** : l'application Claude tournait (relancée à l'ouverture de session du Mac). Elle était fermée à la mesure suivante, avant tout passage Playwright ; je ne l'ai pas fermée moi-même. Les règles 17 et 18 de `PROTOCOLE.md` ont été lues avant de commencer.

## 2. Réunion (`76a33988a`)

Un seul conflit : `index.html`, sur les jetons `?v=`, en deux blocs. Aucun conflit de contenu ; `main` n'avait touché aucun des trois fichiers du lot depuis `d6bdb485d`. Les fichiers de `js/pratiques/` et les deux bancs sont ceux du lot à l'octet près. Zones protégées (`js/config.js`, `js/navigation.js`, `noms_stables.json`) : diff vide.

| Fichier | Jeton à la réunion | Motif |
|---|---|---|
| `pratique-configurable.js` | `20261204a` (celui du lot) | jamais servi sur `main` avec un autre contenu |
| `pratique-sommative.js` | `20261204a` (celui du lot) | idem |
| `pratique-registre.js` | `20261205a` (neuf) | la garde anti-cache du crochet (#826) a refusé `20261204b`, déjà posé par `3a644044` pour un autre contenu |
| `pratique-pan-specifications.js` | `20261204b` (celui de `main`) | le lot ne l'a pas touché |

## 3. Release (`33ac0aa0e`)

`node scripts/release.mjs patch` : 1.266.0 → 1.266.1, build `1205-2040`. Le script a posé lui-même des jetons du jour sur sept fichiers (dont les trois du lot : `configurable` et `sommative` à `20261205a`, `registre` à `20261205b`). Aucune ligne de Nouvelles : `js/changelog-data.js` inchangé (diff vide avec `origin/main`).

- **Vitest entier**, sur l'arbre de la release : 1 017 fichiers, 13 765 tests, tous verts (57 s).
- **Bancs d'équivalence**, rejoués seuls : cumulative 96 cas sur 96, hybride 213 cas sur 213, « au chiffre près » ; avec leurs contrôles de matrice et de constantes, 330 tests verts.

## 4. Balayage large (règle 17), 20 h 44 à 21 h 25

**Périmètre retenu, et ce que j'ai supposé.** Les onze mots du mandat, cherchés dans le *contenu* des bancs, en rendent 265 sur 457 (« pratique » seul : 180), soit plus de la moitié du verdict. J'ai retenu : les bancs dont le *nom* porte l'un des onze mots (44), plus ceux dont le *contenu* cite `sommative`, `cumulative`, `calculerNote`, `calculerDetailsNoteFinale` ou `note-finale`. Total : **109 bancs**, joués un à un sous WebKit, sous `caffeinate -i`, avec garde de charge et de mémoire avant chacun. Les 156 autres n'ont été jugés que par le verdict complet.

**Résultat : aucun rouge neuf.** 105 bancs verts ; 4 bancs avec un essai rouge, les quatre inscrits aux `echecsConnus` de la base :

| Banc | Essai rouge | Lien avec le calcul |
|---|---|---|
| `palette-evaluation-compacte` | « la bulle : toucher un nom ouvre sa description… » (un second essai du même banc a passé à la reprise) | aucun (infobulle) |
| `parcours-8-commentaires-2026-11-09` | « 820 px : aucun avis ne couvre la bulle… » | aucun |
| `profil-942-lecon-manquee` | « Engagement, en anonymisation… » | aucun (présences) |
| `pratiques-898-echelle-a-l-adoption` | « les deux gestes d'adoption demandent l'échelle, et les trois écrans disent la même note » | voir ci-dessous |

**Une limite à connaître** : le banc #898 tombe à sa ligne 100 (la liste des échelles proposées porte une troisième entrée, « Échelle de départ – Par standards »), donc *avant* sa comparaison des trois notes. Ce rouge connu masque cette comparaison-là : elle n'est jugée ni ici ni au verdict. Antérieur au lot ; non corrigé (hors du mandat).

Mémoire libre : 88 % au début, 83 % à la fin.

## 5. Verdict complet sous WebKit, 21 h 25 à 23 h 57

Sur `33ac0aa0e`, 20 morceaux joués par demies, un passage par appel, `LABO_RACINE` sur l'arbre d'assemblage, sous `caffeinate`, une seule suite à la fois.

**Code 0. 2 103 essais : 2 061 verts, 23 au second essai, 19 rouges (19 connus), 67 sautés. Nouveaux : aucun. Non joués : aucun.** Jeton écrit sur `33ac0aa0`. Pour mémoire, la 1.266.0 : 2 062 verts, 22 au second essai, 19 connus.

- **8b** : joué par `node verdict-pas-a-pas.mjs <racine> jouer 8 20 b`, comme prescrit ; vert en 181 s.
- **18a** : coupé une fois par le chien de garde de `pas.sh` à 8 min (484 s, sans rapport). Ce demi-morceau dure d'ordinaire de 324 à 444 s (bancs `nous-faisons-recevoir`, rouges connus rejoués). Rejoué par la commande directe, gardes vérifiées à la main (charge 2,0 ; mémoire 84 % ; aucun reste) : rapport reçu en 636 s, ses rouges sont ceux de la base. Ce n'est pas un cas de délégation (aucun rouge hors base, aucun banc retouché, aucune garde forcée) ; je le signale parce que la durée a dépassé l'habitude et que je n'en ai pas cherché la cause.
- **Mémoire libre** après chaque passage : de 77 à 84 % ; aucun départ refusé par la garde de mémoire. Un seul refus, de charge, au tout premier passage du balayage (charge 6,57, sept minutes après le démarrage).
- **Au second essai** : 23 essais, dont deux qui lisent un calcul d'erreurs de langue (`comptes-erreurs-stock-1142`, `critere-algorithmique-dit-vrai`) et non la note ; verts à la reprise, le crochet du push les liste sans bloquer.

## 6. Issue

- **Push** : `git push origin HEAD:main` depuis l'arbre d'assemblage, `dd70da648..33ac0aa0e`. Aucun `--no-verify` ; port 22 sans expiration.
- **Netlify** : déploiement `6b14eb84da73002b5a4bf984`, `commit_ref` `33ac0aa0e`, contexte production, publié le 5 déc. à 23 h 59. Son permalien sert `version.json` 1.266.1, build `1205-2040`, et huit fichiers comparés octet pour octet (`version.js`, `index.html`, `js/init-inline.js`, `js/main.js`, `js/changelog-data.js`, et les trois de `js/pratiques/`).
- **Source ou stock** : le lot change le chemin du calcul, pas ce qui est enregistré ; rien n'est réécrit chez les utilisateurs (rapport du lot). Aucun stock à réparer.

## 7. Cas de délégation (règle 18)

**Aucun.** Aucun rouge hors base, ni au balayage ni au verdict ; la base (`scripts/playwright-baseline.json`) n'a pas été touchée ; aucun banc retouché.

## 8. Trouvailles en chemin, et leur issue

| Trouvaille | Issue |
|---|---|
| Le verdict de GitHub (WebKit Linux) du push de la 1.266.0 (`317bdfd1d`, run 47592850387) est **rouge** au job « Playwright — verdict » ; celui de la 1.265.0 l'était aussi. Antérieur à cette version. | Dite au relais, non inscrite au BACKLOG (pas un symptôme vécu), non corrigée |
| Le banc #898 masque sa comparaison des trois notes (§ 4) | Dite ici et au relais ; non corrigée |
| Liste privée de la barrière des noms toujours absente : le crochet dit « comparaison des noms SAUTÉE » | Déjà au relais de la 1.266.0 ; à brancher par Grégoire |
| La demande n° 84 s'affiche fusionnée sur GitHub depuis le push | Rien à faire |
