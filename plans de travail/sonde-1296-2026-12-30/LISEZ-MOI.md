# #1296 : lecture du code et sonde, 30 décembre 2026

**La sonde n'a jamais été jouée.** Seule sa syntaxe est vérifiée. Code lu sur `origin/main` à `af0331e28` (1.313.0).

## Établi par la lecture

- `js/planification-carte.js` : un `click` de `detail` 1 sur un bouton de la palette « Nœuds » appelle `creerNoeud`. Sans bloc, le bouton n'a pas reçu ce clic, ou une erreur a coupé la création.
- L'essai (`toucher`) lit la place du bouton, puis clique à ces coordonnées dans un second temps.
- Mesure du 29 déc. : « capture 25 » touche dès que la bulle a le focus, 7 rouges sur 10 ; « les sept étapes » attend d'abord `contourSur`, 1 rouge sur 10. Dans les huit cas, 0 bloc avant et après, et la bulle ne couvre pas le bouton au moment du relevé, 5 s plus tard.

## Inféré, à éprouver

- Quelque chose bouge juste après l'ouverture de la bulle, et le toucher tombe à côté. Quoi : inconnu.
- Piste faible : la bande du haut, resserrée ou rouverte avec un délai de 150 ms (`js/entete-compacte.js`, #1239). Elle date du 14 déc. et la fiche du 19 nov. : elle ne peut pas être la cause d'origine.

## La sonde

Elle note les événements du pointeur (cible, place, `detail`), le défilement, les transitions, et la place du bouton, de la palette, de l'en-tête et de la bulle à chaque image. Trois variantes :

- A : toucher tout de suite, comme l'essai ;
- B : toucher quand le bouton est immobile depuis six images ;
- C : une seconde plus tard, appui de 100 ms, comme une personne.

A seule rouge : l'essai va trop vite. C rouge aussi : Luciole perd de vrais touchers.

Pour la jouer, copier le fichier dans `tests/integration/` d'un arbre jetable, puis depuis `tests/` :

```bash
SONDE_SORTIE=/chemin/vers/sonde.jsonl caffeinate -i npx playwright test integration/zz-sonde-1296.spec.js --project=webkit --retries=0 --workers=1 --trace off --repeat-each=10 --reporter=list
```

Durée estimée : une vingtaine de minutes. Ne jamais fusionner ce fichier dans `tests/`.
