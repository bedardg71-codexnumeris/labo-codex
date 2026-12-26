# Mesure à jouer dans Safari (Mac) avant l'assemblage de la 1.295 : le codex lu par tranches

Écrit le 23 déc. 2026 (Fable, fil du nuage). Lot A de la 1.295 (#992, #1236), branche `lot/1.295-a-codex-par-tranches`.
**Condition de sortie de la consigne : sans cette mesure, le lot A ne part pas.** Le nuage n'a que Chromium : ce qui suit n'a PAS été joué.

Une session sur le Mac peut tout faire seule (lecture du disque, aucun geste sur les données de Grégoire). **Codex fictifs seulement.**

## Pourquoi

Le 18 déc. 2026, une tranche du fichier choisi rangée telle quelle en IndexedDB a fait écrire à WebKit le fichier ENTIER pour chaque production : 290 fois 896 Mo, 242 Go. Le lot A recopie chaque production en mémoire avant de la ranger (`new Blob([tampon])`, `_entreeParTranches`, js/codex.js). Cette correction n'a été vérifiée dans WebKit que sur 8 tranches de 2 Mo. Il faut la voir sur un codex entier, dans le vrai Safari.

## Préparer

```
git fetch origin && git checkout lot/1.295-a-codex-par-tranches
cd tests && npm ci && cd ..
node tests/outils/fabriquer-codex-fictif.mjs 50  /tmp/codex-fictifs/codex-50-Mo.zip
node tests/outils/fabriquer-codex-fictif.mjs 900 /tmp/codex-fictifs/codex-900-Mo.zip
python3 -m http.server 8295        # depuis la racine du dépôt ; laisser tourner
df -h /                            # noter l'espace libre : il doit rester plus de 20 Go
```

Adresse à ouvrir dans Safari : `http://localhost:8295/index.html` (une adresse à part : rien ne touche app.luciole.education).
Dossier à peser : `~/Library/Containers/com.apple.Safari/Data/Library/WebKit/WebsiteData/Default/` (le sous-dossier de `localhost` apparaît à la première écriture ; sa partie `IndexedDB` porte les fichiers `N.blob`).

Relevé, à prendre avant et après chaque ouverture :

```
D=~/Library/Containers/com.apple.Safari/Data/Library/WebKit/WebsiteData/Default
du -sk "$D"                                              # total
find "$D" -name '*.blob' -newer /tmp/codex-fictifs/codex-50-Mo.zip | wc -l     # nombre de productions rangées
find "$D" -name '*.blob' -size +4M | head                # ⛔ doit rester VIDE
```

## Étape 1 : 50 Mo (s'arrêter au moindre dépassement)

1. Relevé « avant ».
2. Safari, `http://localhost:8295/index.html` → menu du codex → « Ouvrir un codex » → `codex-50-Mo.zip`.
3. Relevé « après ».

| Attendu | Valeur |
|---|---|
| Total ajouté | environ 50 Mo (1 fois le codex ; jusqu'à 1,3 fois toléré pour les journaux) |
| Fichiers `.blob` neufs | 16, d'environ 3 Mo chacun |
| `.blob` de plus de 4 Mo | aucun |

⛔ **Si un seul `.blob` pèse plus de 4 Mo, ou si le total dépasse 100 Mo : arrêter, ne pas passer à l'étape 2**, supprimer les données de `localhost` (Safari › Réglages › Confidentialité › Gérer les données), et rapporter les chiffres.

## Étape 2 : 0,9 Go

Même geste avec `codex-900-Mo.zip`, par-dessus (l'ouverture remplace). Garder `df -h /` à l'œil pendant l'ouverture : s'il fond de plus de 2 Go, fermer l'onglet.

| Attendu | Valeur |
|---|---|
| Total du dossier après | environ 0,9 Go (1 fois le codex) |
| Fichiers `.blob` | 300, d'environ 3 Mo chacun ; aucun de plus de 4 Mo |
| Bilan à l'écran | ouverture complète, 300 fichiers |

## Étape 3 : le pic de mémoire, avant et après

Pendant l'ouverture du codex de 0,9 Go, échantillonner la mémoire des processus de contenu de Safari :

```
while true; do ps -axo rss=,comm= | grep -i 'WebKit.WebContent' | awk '{s+=$1} END {print s/1024 " Mo"}'; sleep 0.5; done
```

Noter le plus haut chiffre moins celui du repos. Puis la même mesure avec le code d'avant (`git checkout main`, recharger la page, rouvrir le même fichier).
Repère (Chromium, nuage, 23 déc.) : +1 397 Mo avant, +286 Mo après, pour le même codex de 0,9 Go.

## Facultatif : le WebKit de Playwright, comme indice

```
cd tests && npx playwright install webkit
node outils/mesurer-ouverture-codex.mjs /tmp/codex-fictifs/codex-900-Mo.zip webkit
```

Le script dit le poids du profil, la plus grosse entrée et le pic de mémoire. Ce n'est pas Safari : il ne remplace pas les étapes 1 à 3.

## À la fin

Supprimer les données de `localhost` dans Safari, arrêter le serveur, effacer `/tmp/codex-fictifs`. Rapporter : les relevés avant et après de chaque étape, le nombre et la taille des `.blob`, les deux pics de mémoire.

## Ce que cette mesure ne dit pas

L'espace que l'iPad ne rend pas après l'ouverture d'un codex (mesures des 18 et 19 déc. : cause non établie) est hors du lot. Sur l'iPad, un petit codex fictif (50 Mo) suffit pour voir que le chemin marche ; pas de gros codex sur un aperçu Netlify.
