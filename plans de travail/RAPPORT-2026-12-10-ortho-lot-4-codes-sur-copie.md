# Orthopédagogie, lot 4 : les codes d'une copie et le diagnostic erreurs-mots, sans note (rapport, 10 déc. 2026)

Session 7 de la nuit du 9 au 10 déc. (mise en pause à 21 h 03 à la demande de Grégoire, reprise le 10 à 7 h 38).
Fiche : BACKLOG #1342, point 4. Plan : `PLAN-2026-12-10-ortho-lot-4-codes-sur-une-copie.md`. Textes :
`TEXTES-2026-12-10-ortho-lot-4-codes-sur-copie.md`. Schéma : `docs/orthopedagogie/SCHEMA-dossiers-service.md`, § 2 ter.
Branche `lot/ortho-4-codes-sur-copie-2026-12-10`, partie de `3e79f2d5` (sommet de la 1.270). **Rien de fusionné, rien
au changelog.**

## Ce qui est fait

- **Réglages du service › Codes** : la grille de codes du service (un code de 4 caractères au plus, un nom, une famille
  facultative) et le seuil du diagnostic, « 1 erreur aux 30 mots » d'office.
- **Dans le dossier** : « Relever une copie » (une séance facultative ou la date, le nombre de mots, le compte de chaque
  code, une remarque) ; la section « Copies relevées », du plus récent au plus ancien : le rapport au total, le seuil à
  côté, et, dans un repli, le détail par code puis par famille. Un relevé s'annule (il reste, barré).
- **Aucune note, aucun niveau, aucun pourcentage.** Le seuil est montré à côté, jamais comparé.

## Ce que j'ai supposé (à corriger en dix secondes)

1. **Le lot en deux moitiés** : cette nuit, le compte des codes ; la pose sur l'image de la copie (4b) ensuite. Motif
   mesuré : la copie de l'enseignement est liée à une production et à un trimestre (`fichier.productionId`, clés
   préfixées), le dossier vit hors trimestre et sans production. Le relevé est la forme où 4b versera ses comptes.
2. **Le nombre de mots est obligatoire** (un relevé sans lui est refusé, texte 208).
3. **Arrondi à l'unité** du « 1 erreur aux N mots » (les données gardent la valeur exacte).
4. **La version du stock reste 2** : trois champs neufs, que le code de la 1.270 garde tels quels (banc C7).
5. **Un code compté ne se retire pas et ne change pas de lettres**, comme un niveau inscrit de l'échelle.

## Preuves

- Vitest : 22 tests neufs (`tests/unit/ortho-lot-4-codes-sur-copie-2026-12-10.test.js`) ; suite complète :
  1 043 fichiers, 14 036 tests, tous verts après un correctif de mon lot (le cliquet de complexité avait vu
  `motifsRefusReleve` à 20 : coupée en trois fonctions sous 16).
- Chromium (`playwright.chromium.config.js`) : le banc neuf `ortho-lot-4-codes-sur-copie.spec.js` (1180 et 820 px,
  clair et sombre) et les cinq bancs d'orthopédagogie existants : 23 verts. Diagnostic vérifié à la main sur deux copies
  (450 mots, 10 erreurs → 45 ; 180 mots, 9 erreurs → 20).
- **Break-test** : (1) le rapport arrondi vers le bas dans le magasin → C5 rougit ; (2) la garde du code compté
  désactivée → les deux tests de C3 rougissent. Code remis, vert.
- Tests anciens retouchés, chaque ligne marquée « ↻ 10 déc. 2026, ortho lot 4 » : la rangée des gestes du dossier gagne
  « Relever une copie », la seconde rangée gagne « Codes ».
- **Non vu** : WebKit, Safari, l'iPad, Edge sous Windows (le poste des orthopédagogues).

## Trouvailles

- Dans l'épisode en cours, « Rien d'inscrit dans cet épisode pour l'instant » reste écrit après un relevé : le relevé
  vit dans sa propre section du dossier, pas dans l'épisode. **Inscrire et continuer** (à décider avec les mots : ranger
  les relevés dans l'épisode, ou changer la phrase).

## Ce qui attend Grégoire (une question par ligne)

- Les textes 201 à 249 te conviennent-ils (page TEXTES) ?
- L'arrondi à l'unité du « 1 erreur aux N mots » te va-t-il ?
- Veux-tu un mot à côté du seuil (« atteint », « pas encore »), ou les deux nombres seuls comme maintenant ?
- Un relevé sans nombre de mots doit-il rester refusé ?
- Quel ordre pour la suite : la pose sur l'image (4b), ou le tableau de suivi d'une copie à l'autre ?
