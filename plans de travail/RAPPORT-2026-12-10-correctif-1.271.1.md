# Rapport : verdict WebKit du correctif 1.271.1

Mandat : `plans de travail/MANDAT-2026-12-10-correctif-1.271.1.md`. Session de Claude Code sur le Mac, 10 déc. 2026.

**Issue : VERT, 1.271.1 sur `main` et en ligne** (§ 7). Le verdict a d'abord été suspendu par la garde de mémoire après 10b (§ 4), puis repris après redémarrage du Mac.

## 1. Ouverture

- `origin/main` = `21369a0d2`, comme attendu ; `origin/main` ancêtre du sommet `306a2ae0e` : vérifié.
- Arbre à part : `../labo-codex-1.271.1`, branche locale `correctif/1.271.1-bandeau-masque` ; `tests/node_modules` en lien vers l'arbre principal, comme pour la 1.271.0.
- À 6 h 43 : Mac sur **batterie**, Chrome ouvert (Grégoire travaillait dans Cloudflare). Vitest lancé quand même (léger) ; balayage et verdict attendus jusqu'à 7 h 04 (secteur, Chrome fermé, seul Claude ouvert).
- L'état du verdict de la 1.271.0 (`pw-morceaux`, sommet `799780a43`) aurait été effacé au premier demi-morceau : déplacé dans `~/Library/Caches/labo-codex-verdict/assemblage-1.271.0/pw-morceaux-799780a43`.

## 2. Vitest

14 053 / 14 053, 1 045 fichiers, depuis `tests/` (6 h 44).

## 3. Balayage (règle 17)

27 bancs : tous ceux de `tests/integration` dont le nom contient `accueil`, `en-tete`, `entete` ou `codex` ; **aucun banc** ne contient `nouvelles` ni `aujourd`. Un à un sous WebKit, `caffeinate -i`, gardes de charge (6) et de mémoire (60 %). De 7 h 04 à 7 h 13. **27 / 27 verts**, aucun intermittent. Mémoire 75 % → 73 %. Journaux : `~/Library/Caches/labo-codex-verdict/correctif-1.271.1/balayage.tsv` et `journaux/`.

## 4. Verdict complet (pas.sh, 20 morceaux en demi-morceaux)

- De 7 h 13 à 8 h 09 : 1a à 7b (14 demi-morceaux). La boucle s'est arrêtée à 8 h 09 avec mon processus (aucune garde en cause).
- Reprise à 9 h 02 sur le même sommet, sans rien rejouer : 8a, 8b (direct, 62 s), 9a, 9b (direct, 241 s), 10a, 10b.
- **10b : mémoire sous 60 %, arrêt par la garde de `pas.sh`.** Non forcée. À 9 h 22, Mac au repos (aucun banc, aucun Chrome) : mémoire libre 49 %, **compresseur 6,2 Go et en hausse** (1,5 Go à 8 h 09, 4,2 Go à 9 h 17). Le plus gros processus restant est Claude (≈ 1 Go) : la mémoire n'est retenue par aucune application visible. Il faut redémarrer le Mac.
- Demi-morceaux sortis en code 1 (des rouges ou des seconds essais, à juger contre la base à la fin) : 1b, 2b, 3a, 4a, 4b, 8a, 9a, 10b. Aux verdicts précédents, ces morceaux portaient déjà les rouges connus de la base (`parcours-8-commentaires`, `palette-evaluation-compacte`, `je-regarde-commentaires`).

## 5. Reprise

Après redémarrage du Mac, sur secteur, seul Claude ouvert, dans le même arbre. ⚠ L'outil lie l'état au sha de HEAD : ce rapport ajoute un commit au-dessus du sommet jugé, donc l'arbre est remis en **HEAD détachée sur `306a2ae0e`** (`git checkout --detach 306a2ae0e`) ; sur un autre sha, le premier `jouer` effacerait les 20 demi-morceaux déjà reçus. Vérifier par `node ~/Library/Caches/labo-codex-verdict/verdict-pas-a-pas.mjs <arbre> etat 20` (« sha 306a2ae0e », sans « ≠ HEAD ») avant de relancer :

```
~/Library/Caches/labo-codex-verdict/correctif-1.271.1/boucle.sh >> ~/Library/Caches/labo-codex-verdict/correctif-1.271.1/boucle.log 2>&1
```

Elle reprend au **11a** (l'état vit dans `~/Library/Caches/labo-codex-verdict/pw-morceaux`, hors de `/tmp`) ; 17b par la commande directe, coupés à 8 min rejoués en direct, arrêt à la garde. Puis, toujours sur `306a2ae0e`, `node ~/Library/Caches/labo-codex-verdict/verdict-pas-a-pas.mjs <arbre> juger 20`, et l'étape 5 du mandat si vert : `main` avance sur le sommet jugé `306a2ae0e`, puis les commits de rapport de la branche s'y ajoutent.

## 6. Ce qui n'a pas été fait

Pas d'avance de `main`, pas de push sur `main`, pas de mise en ligne : la 1.271.0 reste servie : son `js/adresse-luciole.js` porte `migrationEnCours: true` (mesuré sur `21369a0d2`), donc le bandeau qui renvoie vers luciole.org, une adresse qui n'est pas à Grégoire, reste visible à app.codexnumeris.org tant que la 1.271.1 n'est pas en ligne.

Hors mandat, fait avec Grégoire pendant l'attente (Cloudflare et Netlify, par ses gestes) : `app.luciole.education` est dans l'application Access « Labo Codex », a son CNAME vers `codexnumeris-051225.netlify.app` (proxied), et est alias du site Netlify (« Pending DNS verification », comme `app.codexnumeris.org`). Mesuré à 7 h 00 : `https://app.luciole.education` répond 302 vers la connexion Access, comme `app.codexnumeris.org`.

## 7. Reprise et mise en ligne

- Mac redémarré à 9 h 30 (Grégoire, « reprends ») : secteur, 88 % libre, compresseur 221 Mo, seuls Claude et le Finder. Reprise au 11a après la retombée de la charge, HEAD détachée sur `306a2ae0e`.
- 11b et 17a coupés par le chien de garde de 8 min, rejoués en direct (11b : 596 s). La boucle s'est encore arrêtée avec mon processus à 10 h 26 ; relancée détachée (`nohup`) à 10 h 49. 20b reçu à 11 h 27. Mémoire stable entre 82 et 86 %, compresseur sous 700 Mo.
- **Jugement** (`juger 20`, jeton `306a2ae0`) : **code 0**, 2 136 essais, 2 093 verts, 25 au second essai, **18 rouges, tous connus**, 67 sautés, aucun nouveau. Réparés : `carte-aide-materiel` I1 (1180 × 820), `nous-faisons-evaluer` (1180 × 820). Mêmes chiffres de rouges que la 1.271.0. Jugement complet : `~/Library/Caches/labo-codex-verdict/correctif-1.271.1/jugement.txt`. Aucun cas de délégation.
- **Mise en ligne** : `origin/main` toujours `21369a0d2` ; `git push origin HEAD:main` depuis l'arbre, à 11 h 29 (`21369a0d2..306a2ae0e`), hooks passés. Netlify : déploiement `6b1ad370c5ba091e88f214da`, `commit_ref` `306a2ae0e`, publié à 11 h 30. Permalien : `version.json` = `{"build":"1210-0627","beta":"1.271.1"}` ; `js/adresse-luciole.js`, `index.html`, `js/changelog-data.js`, `version.json` identiques octet pour octet à l'arbre ; `migrationEnCours: false` servi.
- **Bandeau** : avec `migrationEnCours: false`, `quelleAdresse` rend « autre » quel que soit l'hôte (forçage `?adresse=` compris), et le bandeau reste `u-hide` dans `index.html` : il ne paraît plus à app.codexnumeris.org. Constat par le code servi, pas par une visite (l'adresse est derrière Access, non contourné).
- **Redirection** : aucune ; aucun fichier de redirection ni `netlify.toml` dans le diff `21369a0d2..306a2ae0e`.
- Ensuite, en avance rapide sur `main` : les commits de rapport de la branche et le relais (`plans de travail/` et `RELAIS.md`, hors du verdict).
