# Mandat : verdict WebKit et mise en ligne du correctif 1.271.1

Écrit le 10 déc. 2026 vers 6 h 35 (Toronto) par le fil « Coder le passage à app.luciole.org ». Décision de Grégoire (10 déc., 6 h 26, carte « Masquer par un correctif 1.271.1 ») : luciole.org n'est pas libre (Cloudflare Registrar, « Indisponible ») ; le bandeau de la 1.271.0 renvoie vers le site de quelqu'un d'autre. Il est éteint jusqu'au choix d'une autre adresse.

```
Mandat : verdict WebKit et mise en ligne de la 1.271.1. Session de Claude Code dans le dossier du dépôt, sur secteur, Chrome, Teams et Drift fermés. Règles 17 (balayage large) et 18 (délégation) de `PROTOCOLE.md`. Aucun nom d'élève réel. Mémoire du Mac : 16 Go ; la garde de mémoire n'est jamais forcée. FEU VERT : dernière ligne.

Contenu, sur `correctif/1.271.1-bandeau-masque` (sommet : le commit qui ajoute ce mandat, sha au lancement), parti de `origin/main` = `21369a0d2` (1.271.0) : les Nouvelles de la 1.271 sans la ligne du déménagement, titre « L’anonymisation suit l’accueil, et tes dépôts se comptent » (Grégoire, 6 h 31) ; la nouvelle adresse devient `app.luciole.education` (constante `ADRESSES` de `js/adresse-luciole.js`, bandeau d'`index.html` : seule l'adresse change dans les mots validés ; luciole.education acheté par Grégoire le 10 déc. à 6 h 38) ; `migrationEnCours: false` éteint le bandeau de l'ancienne adresse et l'accueil d'arrivée de la nouvelle, partout, forçage `?adresse=` compris ; le banc Vitest `adresse-luciole-2026-12-10` éprouve le passage allumé (interrupteur remis à true dans le banc) et l'état livré, éteint (break-test fait). Release faite : 1.271.1, build `1210-0627` (le script a re-jetonné les fichiers changés depuis la release précédente). Vitest 14 053 / 14 053 dans le nuage, après le passage à luciole.education. Ne refais pas la release.

1. Ouverture : `git fetch` ; `origin/main` attendu `21369a0d2` ; `git merge-base --is-ancestor origin/main origin/correctif/1.271.1-bandeau-masque` doit réussir ; un écart : arrêt, rapport. Note mémoire libre, secteur, heure. Arbre à part : `git worktree add ../labo-codex-1.271.1 origin/correctif/1.271.1-bandeau-masque`, puis une branche locale du même nom.

2. Vitest entier (depuis `tests/`), vert.

3. Balayage (règle 17) sous WebKit, un à un, sous `caffeinate -i`, avec les gardes : les bancs de `tests/integration` dont le NOM contient `accueil`, `en-tete`, `entete`, `codex`, `nouvelles`, `aujourd`. Intermittents : compare-les à `main` (règle 18, point 1). Un rouge hors base : arrêt.

4. Verdict complet sous WebKit (`pas.sh`), comme pour la 1.271.0, sous `caffeinate -i`, une seule suite à la fois. Rouges connus : la base. Délégation : règle 18. Garde de mémoire : pousse le rapport et arrête-toi.

5. Vert : avance rapide de `main` sur le sommet JUGÉ et push ; `version.json` = 1.271.1 (build `1210-0627`) ; Netlify sert la 1.271.1 ; à app.codexnumeris.org, AUCUN bandeau du déménagement (il se rallumera par une version à part, quand app.luciole.education répondra) ; aucune redirection. `RELAIS.md`. Rapport : `plans de travail/RAPPORT-2026-12-10-correctif-1.271.1.md`, sur la branche, et sur `main` si la version part.

FEU VERT : vert = en ligne sans attendre Grégoire ; au moindre rouge hors de la délégation, rien ne part.
```
