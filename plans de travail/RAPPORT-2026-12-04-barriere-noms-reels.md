# Rapport — la barrière du dépôt contre les fuites d'identités réelles (4 décembre 2026)

**Branche** : `lot/barriere-noms-reels-2026-12-04`, partie de `origin/main` (`d6bdb485d`). Pas de fusion vers `main`, ni bump ni changelog. Demande de fusion en brouillon.
**Fait** : le script de la barrière, son branchement dans les deux crochets, le dossier privé, la règle dans `CLAUDE.md` et `PROTOCOLE.md`, la doc, 35 essais et 27 break-tests, les trois mesures.
**Reste, sur le Mac** : brancher la vraie liste (§ 7), mesurer l'arbre et l'historique avec elle, et les décisions de Grégoire du § 5.
**Rien ne change dans l'application** : aucun fichier de `js/`, de `css/` ni `index.html` n'est touché. Rien ne va en ligne.
**Aucun nom réel dans ce rapport.** Les noms des essais sont inventés.

## 1. Ce que fait le crochet

Un seul script, `scripts/barriere-identites.mjs`, appelé deux fois. Il ne lit que **ce qui est ajouté**.

**Au commit** (`scripts/hooks/pre-commit`, juste après l'anti-cache et avant la sortie anticipée de la Défense J, pour qu'un commit d'images ou de markdown seuls soit jugé). Il refuse :

1. un fichier visuel ajouté hors des dossiers du § 2 ;
2. un rapport brut de l'application : tout fichier dont le nom commence par `BUG_` ou `FEEDBACK_` ;
3. un fichier ajouté dans le dossier privé (même forcé par `git add -f`), sauf sa note ;
4. une ligne ajoutée, ou le nom d'un fichier ajouté, qui porte une identité de la liste privée (§ 3).

**Au push** (`scripts/hooks/pre-push`, en tout premier : avant la sortie « `node_modules` absent » et avant Vitest). Les mêmes quatre refus, plus les messages de commit, sur **chaque commit** qui part et n'est encore sur aucune branche du serveur. Un nom ajouté dans un commit puis retiré dans le suivant est refusé : il partirait dans l'historique public. Ce que le serveur a déjà n'est pas rejugé.

**Liste absente** : la comparaison des noms est sautée, une ligne le dit (« liste privée absente […] comparaison des noms SAUTÉE »), les trois autres refus tournent.

**La sortie n'écrit jamais un nom ni la ligne fautive** : fichier, numéro de ligne, et numéro de ligne dans la liste privée. Motif : elle finit dans des terminaux et des transcriptions de sessions.

**Si le script ne peut pas juger** (git en erreur) : il le dit et laisse passer, comme le fait déjà le pre-push pour WebKit. Sans `node`, le crochet passe aussi.

## 2. Les dossiers où un fichier visuel a sa place

Mesurés sur l'arbre de `d6bdb485d` : 1 356 fichiers visuels suivis, dont 1 348 dans ces dossiers.

| Dossier | Fichiers visuels suivis |
|---|---|
| `Logo/` | 46 |
| `autocollants/` | 30 |
| `icons/` | 6 |
| `img/` | 5 |
| `plans de travail/captures/` | 29 |
| `plans de travail/captures-<…>/` (81 dossiers datés) | 1 228 |
| `Rapports/captures/` | 2 |
| `tests/fixtures/` | 2 |

Extensions jugées par l'emplacement : `png jpg jpeg gif webp heic heif tif tiff bmp avif pdf mov mp4 m4v`. Un SVG est du texte : il passe par la comparaison des lignes.

## 3. La liste privée et la règle de comparaison

**Où** : la variable `LABO_CODEX_IDENTITES`, sinon `~/.config/labo-codex/identites-reelles.txt`. Jamais dans le dépôt, ni en clair ni en empreintes.

**Format**, une entrée par ligne : `Prénom Nom` ; `Prénom composé ; Nom` quand le découpage au premier mot est faux ; `Prénom Nom !` pour un nom de famille rare ; `= chaîne` pour un matricule ou un courriel ; `# commentaire`.

**Règle proposée, et appliquée.** Casse, accents et séparateurs ne comptent pas.

- **Nom complet** : prénom et nom de famille côte à côte, dans un ordre ou l'autre, ou collés en un mot (courriel, nom de fichier). Pour un nom de famille composé, le prénom avec une seule de ses parties suffit.
- **Nom rare** : le nom de famille seul, seulement si la liste le marque d'un `!`. Le marquage est manuel et revient à Grégoire ; l'étape 5 du § 7 l'aide : un nom de famille que la mesure de l'arbre ne trouve nulle part seul peut être marqué sans faux positif immédiat.
- **Chaîne exacte** : une entrée `= …`, entière.
- **Un prénom seul ne refuse jamais.** Un nom de famille seul non marqué non plus.

## 4. La sortie pour un faux positif

Dans la **liste privée**, pas dans le dépôt :

```
permis: BACKLOG.md | Prénom Nom
```

L'identité nommée est admise dans ce fichier (ou dans tout un dossier, écrit `dossier/`), refusée partout ailleurs.

Écart assumé avec le modèle du 24 octobre : la sentinelle écrit ses citations permises dans le dépôt. Je ne l'ai pas repris, parce qu'une marque « permis » sur une ligne publique annonce qu'un·e élève porte ce nom. Ici rien ne s'écrit dans le dépôt, ni le nom ni le fait qu'il existe.

Pour une image, la sortie est de la déplacer, ou d'ajouter son dossier à `DOSSIERS_VISUELS` dans le même commit (le geste se voit dans le diff). Pour un rapport brut, il n'y en a pas : il va dans le dossier privé.

## 5. Les trois mesures, sans correction

Sur l'arbre de `d6bdb485d`. Rien n'est corrigé, l'historique n'est pas réécrit. Chaque constat porte sa disposition : **toutes reviennent à Grégoire**.

**Mesure 1 — fichiers visuels hors de leurs dossiers : 8** (3 images, 5 PDF).

| Chemin | Ce que c'est |
|---|---|
| `DE_Calendrier scolaire_26-27.pdf` | calendrier officiel, versionné exprès (`.gitignore`, 5 août) |
| `Rapports/Labo-Codex-fiche-projet.pdf` | document de présentation |
| `Rapports/Labo-Codex-one-pager.pdf` | document de présentation |
| `références tableur/Guide de monitorage vA2025-1-06-08-25.pdf` | guide |
| `plans de travail/CAPTURE-2026-10-18-dissection-820.png` | capture posée à la racine des plans, non ouverte |
| `plans de travail/materiel-2026-11-17-copies-deux-rives/Doux_9900005_…jpg` | copie annotée ; ouverte : un rendu de synthèse d'un texte « inventé à la manière de », avec un dossier `fabrique/` à côté. **Inférence** : matériel fabriqué, pas une copie réelle |
| `…/Enjouee_9900002_…jpg` | même série, non ouverte |
| `…/Vaillante_9900006_…pdf` | même série, non ouverte |

La barrière ne les retire pas et ne les rejuge pas : elle ne lit que les ajouts. À décider : les laisser, ou ajouter `plans de travail/materiel-<…>/` aux dossiers permis.

**Mesure 2 — fichiers `BUG_…` ou `FEEDBACK_…` suivis : 0.** Les dossiers des testeurs sont déjà ignorés ; `.gitignore` ignore maintenant ces deux préfixes partout.

**Mesure 3 — ce que le dépôt sait déjà des noms réels** (sentinelle du 24 octobre, relancée : verte).

- Nom 1 : **0 fichier** de l'arbre.
- Nom 2 : **4 fichiers**, une occurrence chacun, les quatre citations permises de l'autrice homonyme (`BACKLOG.md`, `OU-EN-EST-ON.md`, `index.html`, `js/pratiques/construction-attributs.js`).
- **Trouvaille, inscrite ici et non corrigée** : `tests/unit/sentinelle-noms-reels-retires-2026-10-24.test.js` publie l'empreinte sha256, sans sel, de ces deux noms de famille, avec leur longueur (9 et 8 lettres). Selon le principe du mandat, une telle empreinte se retrouve par dictionnaire de noms de famille. La retirer de l'arbre ne la retire pas de l'historique. Décision de Grégoire : garder la sentinelle telle quelle, ou la remplacer par la liste privée du Mac une fois branchée.
- **Historique : non mesuré.** Le clone de cette session est tronqué (141 commits). Dans ces 141 commits : aucun ajout du nom 1, et le nom 2 seulement dans les quatre fichiers de citation. Les commits d'avant le 24 octobre, où les deux noms vivaient dans huit fichiers de tests et une ligne du relais, sont toujours sur GitHub ; leur compte se prend sur le Mac (§ 7, étape 6).
- **Tout autre nom réel : inconnu d'ici.** La sentinelle n'en connaît que deux. Le vrai nombre sort de `--arbre` avec la liste, sur le Mac.

## 6. Essais et durée

- `tests/unit/sentinelle-barriere-identites-2026-12-04.test.js` : **35 essais**, dont 15 de bout en bout dans un dépôt jetable et 2 qui lancent les vrais crochets. Les cinq demandés y sont : image hors dossier refusée, image de capture acceptée, `BUG_…` refusé, nom d'une liste de test refusé, liste absente qui ne bloque rien.
- **Break-tests : 27 mutations, 27 rouges** (journal en fin du fichier d'essais).
- **Vitest entier : 1 015 fichiers, 13 657 essais, tous verts** (122 s). Le nouveau banc y pèse 1,1 s.
- Playwright : non lancé. Le lot ne touche aucun fichier observable au navigateur.
- **Durée de la barrière au commit** (moyenne de 10 passages, commit de ce lot, 962 lignes ajoutées) : **41 ms sans liste, 52 ms avec une liste de 200 identités**. Le crochet entier passe de 3,25 s à 3,34 s ; ces trois secondes sont l'existant. Au push : 43 ms quand rien n'est neuf.
- Rien n'est ajouté au passage complet des essais au-delà de la seconde du banc.

## 7. Brancher la liste sur le Mac (pour la session du Mac)

Le détail est dans `docs/securite/BARRIERE-IDENTITES.md`. En bref :

1. `mkdir -p ~/.config/labo-codex && chmod 700 ~/.config/labo-codex`
2. Y écrire `identites-reelles.txt` au format du § 3, à partir de la liste de Grégoire, sans la faire passer par le dépôt ni par une session du nuage. `chmod 600`.
3. `bash scripts/install-hooks.sh` doit répondre « Liste privée : branchée ».
4. `node scripts/barriere-identites.mjs --arbre` : la mesure de l'arbre. La sortie reste sur le Mac.
5. Avec Grégoire : les `!` des noms rares, les `permis:` des citations légitimes.
6. `node scripts/barriere-identites.mjs --commits --all` : la mesure de l'historique.
7. Vérifier que la barrière mord sur une branche jetable, puis `git reset --hard`.
8. Ranger dans `_prive-hors-depot/` les captures et rapports réels qui traînent hors du dépôt ou dans des dossiers ignorés.

## 8. Ce que j'ai supposé

- **Le PDF et la vidéo comptent comme des images.** Le mandat dit « image » ; une copie numérisée est un PDF. Une ligne à retirer dans `EXTENSIONS_VISUELLES` si c'est trop.
- **`FEEDBACK_…` est refusé comme `BUG_…`** : c'est le second préfixe du même téléchargement (`js/rapport-bug.js`).
- **`tests/fixtures/` et `Rapports/captures/` sont des dossiers permis** ; `plans de travail/materiel-<…>/` ne l'est pas.
- **Le dossier privé s'appelle `_prive-hors-depot/`** et sa note `LISEZ-MOI.md` est le seul fichier suivi dedans, pour que le dossier existe sur chaque poste.
- **Le nom par défaut de la liste** : `~/.config/labo-codex/identites-reelles.txt`.
- **Le format de la liste de Grégoire m'est inconnu** : la session du Mac la convertit.
- **Le push juge commit par commit**, plus strict que « la même vérification » : sinon un nom retiré avant le push partait dans l'historique.
- **`.gitignore` ignore `BUG_*` et `FEEDBACK_*` partout.** Aucun fichier suivi ne porte ces préfixes.
- **Branche** : la session du nuage était configurée pour une branche `claude/…` ; j'ai suivi le mandat.

## 9. Ce que la barrière ne voit pas

- **Un nom dans les pixels d'une capture ou dans un PDF**, même rangé dans un dossier permis. C'est le trou le plus large : 1 228 captures de lots sont déjà suivies, et aucune machine ne les a relues. Seule la discipline du dossier privé le couvre.
- **Une session du nuage.** Elle n'a pas la liste, et elle pousse sur GitHub sans passer par le Mac. Quand le Mac fusionne ensuite sa branche, ces commits sont déjà sur le serveur et ne sont pas rejugés. Chez elle, seuls l'image hors dossier et le rapport brut sont refusés. La parade est en amont : ne confier aucune identité réelle à une session du nuage (écrit à la règle 16 de `PROTOCOLE.md`). Une mesure après coup reste possible sur le Mac : `--commits origin/<branche> --not origin/main`.
- Le contenu des archives et binaires (`.zip`, `.bundle`) : 5 zips et 1 bundle sont suivis.
- Un poste sans crochets installés, un `--no-verify`, une modification faite dans l'interface de GitHub.
- Un prénom seul, un surnom, des initiales, une faute de frappe, un nom coupé par un retour de ligne, un nom absent de la liste (la prochaine cohorte tant que la liste n'est pas mise à jour).
- Les noms des testeurs et des collègues, sauf si Grégoire les met dans la liste.
- Le stock : l'arbre et l'historique d'avant. `--arbre` et `--commits` les mesurent, rien ne les corrige.

## 10. Fichiers du lot

`scripts/barriere-identites.mjs` (neuf) · `scripts/hooks/pre-commit` · `scripts/hooks/pre-push` · `scripts/install-hooks.sh` · `.gitignore` · `_prive-hors-depot/LISEZ-MOI.md` (neuf) · `docs/securite/BARRIERE-IDENTITES.md` (neuf) · `docs/securite/HOOKS-PRE-COMMIT.md` · `CLAUDE.md` (règle 6, 243 lignes, inchangé) · `PROTOCOLE.md` (règle 16, 575 lignes, au plafond) · `tests/unit/sentinelle-barriere-identites-2026-12-04.test.js` (neuf) · ce rapport.
