# Rapport — aucun emoji dans les textes affichés (16 déc. 2026)

Branche `lot/aucun-emoji-affiche-2026-12-16`, partie de `main` (54bf106, 1.276.0). Visée : 1.278.
Demande de Grégoire, devant le « 📝 » en tête d'Évaluation › Préparer : « Il ne devrait y avoir
d'emoji nulle part dans l'application. Nous utilisons nos propres icônes svg. »

## Ce qui a été mesuré

Le relevé lit ce que l'écran lira : les chaînes et les gabarits des scripts (échappements
`\uXXXX` et entités `&#x…;` décodés), le texte de `index.html`, `departs.html`, `styles.css`,
`css/` hors commentaires. Il ignore les commentaires et les messages de `console.*`.

- **107 emoji** dans 100 lignes de 45 fichiers. Tous traités ; il en reste **zéro** à l'écran.
- Une exception, qui n'affiche rien : `js/rapport-bug.js` reconnaît le préfixe en emoji des
  messages de console du codex (`premier.indexOf(…)`).

## Ce que chaque emoji est devenu

| Emoji | Où | Devenu |
|---|---|---|
| 📝 | tête d'Évaluation › Préparer (le cas signalé) | retiré ; le titre et le texte restent |
| 📄 🖼 | fichiers sans miniature (file d'import, préparation, profil, bilan réflexif) | dessins `document.svg` et `image.svg` (**neufs**) |
| ▶️ ⏸️ | bouton du chronomètre d'Annoter | dessins `lecture.svg` et `pause.svg` (**neufs**) |
| 🎯 | badge d'objectif d'une leçon (carte) | dessin `cible.svg` (**neuf**) ; en couleur de leçon, gris sans objectif |
| 🧬 | clones de la carte | dessin `cloner.svg` |
| 💡 ℹ️ ⚠️ ✅ | encadrés, bandeau des doublons, alertes de l'aide, captures | `conseil`, `information`, `avertissement`, `succes` |
| 📋 | compteur d'interventions (Suivi › Liste) | `interventions.svg` |
| 🔒 | note Loi 25 du rapport de bogue | `confidentialite.svg` |
| ✏️ 🔄 ⏩ | les trois choix du conflit de nom | `stylo`, `retablir`, `suivant` |
| 🗑️ | supprimer une question (boîte à outils) | `supprimer.svg`, comme ses voisins |
| 🔴 🟠 🔵 | familles de doublons de la bibliothèque | pastilles de couleur (CSS) |
| ⭐ | jetons (badge d'Évaluer, profil, bulles des graphiques) | l'étoile de texte « ★ » |
| ❌ ✅ ⚠️ | boîtes `alert` et `confirm` (grilles, cartouches, pratiques, captures, codex) | retirés, le texte reste |
| 📁 📦 📝 📋 ✏️ 🗑️ 💾 🔄 📄 ➕ 💬 | devant un titre ou un mot de bouton | retirés (➕ devient « + », 💬 devient « commentaire ») |

## Suppositions confirmées par Grégoire

**Validé le 16 déc. 2026 à 9 h 57 (Toronto)** : les cinq dessins neufs, « le badge cible » et l'étoile « ★ » des jetons.
Symboles à présentation texte (8 h 26) : seuls ceux qu'il voit en emoji sur l'iPad seront remplacés, un à un.

1. **Cinq dessins neufs** dans `icons/luciole/` : document, image, cible, lecture, pause. Tracés aux
   normes de la maison (grille de 24, trait de 2), mais pas arrêtés avec toi.
2. **Mots changés**, parce qu'ils nommaient un emoji :
   - parcours « Monter ton cours » (deux bulles) et page 5 du guide de la carte : « Touche le badge 🎯 »
     devient « Touche le badge cible » ;
   - quatre lignes des Nouvelles déjà parues : « le badge 🎯 » devient « le badge cible » ;
   - aide au survol : « Clique sur ✏️ » devient « Clique sur le crayon » ; « clique sur 👤 » devient
     « clique sur « Voir le profil » » ; « un 🧬 apparaît » devient « l'icône de clone apparaît » ;
     « ⚠️ Écrase… » devient « Attention : écrase… » ;
   - deux messages de la carte : « (indicateur 🧬) » devient « (il porte l'icône de clone) » ;
     « un bloc marqué 🧬 » devient « un bloc qui porte l'icône de clone ».
3. **« ★ » pour les jetons.** Une bulle de graphique est du texte pur : un dessin n'y entre pas.
   L'étoile de texte n'est pas un emoji et ne peut pas en devenir un.
4. **Le dossier du portfolio est retiré** sans être remplacé (`prefixeAffichage`, que le code disait
   « à trancher avec Grégoire »).

## Ce que le lot ne touche pas

- **Les symboles à présentation texte** : ⚠ (34), ▶ (23), ↔ (22), ↕ (19), ↗ (17), ↘ (13), ◼, ◀, ⌨,
  ✔, ▪, ✏, ✍ — 131 lignes, surtout `index.html` (40) et les Nouvelles (19). Ce ne sont pas des emoji,
  mais Safari de l'iPad peut en dessiner certains avec la police emoji, même suivis de U+FE0E (leçon
  de la 1.276, « Double »). ↗ et ↘ sont aussi des VALEURS de calcul (`direction === '↗'`) : les
  changer touche le moteur du profil. Inscrit, pas corrigé : à décider.
- **L'emoji qu'on choisit soi-même pour un tampon** (personnalisation des observations) : une donnée
  de l'enseignant·e, pas un texte de l'application.
- `design-system.html` et les documents du dépôt.
- `js/pratiques/pratique-interface.js` ne s'analyse pas (un `export` dans une fonction) et rien ne
  le charge : trouvaille inscrite ici, non corrigée.

## Stock

Rien n'est écrit chez l'utilisateur : le lot ne touche que des textes et des dessins. Un emoji déjà
enregistré dans une donnée (nom de grille, tampon) reste tel quel.

## Preuves

- `tests/unit/sentinelle-aucun-emoji-affiche.test.js` (8 essais) : zéro emoji affiché ; elle voit les
  écritures échappées et ignore commentaires et console. Contre-épreuve : `js/travaux-ui.js` remis
  à son état de `main`, elle rougit sur les lignes 97 et 1058.
- Vitest : 14 515 essais, 14 rouges après le lot (tous des essais qui attendaient un ancien emoji),
  réécrits un à un ; les fichiers touchés rejoués verts.
- Chromium (aperçu d'une page d'essai avec `styles.css`) : les masques se dessinent. **Non vérifié :**
  WebKit et l'iPad ; la suite Playwright n'a pas été jouée (pas de WebKit dans le nuage).
