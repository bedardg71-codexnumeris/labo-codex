# Rapport : les dix autres points de la revue des calculs (24 déc. 2026)

Branche `lot/revue-calculs-dix-points-2026-12-24`, empilée sur `lot/niveau-au-dixieme-2026-12-24` (PR 253) : le point 9
touche la même fonction. PR en brouillon. Ni fusion, ni release, ni Nouvelles.

Décision : Grégoire, 23 déc. 2026, 20 h 29, « ok pour les recommandations », sur les dix points du message de 20 h 28
du fil « Vérifier la conformité des calculs ».

## Fait, comme recommandé

| N° | Point | Ce qui est fait |
|---|---|---|
| 1 | « Difficulté résolue » ne peut jamais s'afficher | Retirée du code (`diagnostiquerSuiviApprentissage`), du compte du Suivi, de la matrice de l'aide (index.html), du skill `depistage-rai` et de docs/modules/depistage-et-suivi.md. Sept diagnostics. |
| 2 | L'assiduité s'arrondit autrement que la complétion | `calculerTousLesIndices` (js/indices.js) : même arrondi, 23 sur 40 donne 58. Banc neuf, parité sur toutes les fractions de 40, 45 et 60 périodes. |
| 3 | La définition de P | Documents corrigés : ADR-006 (note de mise à jour en tête, la décision d'origine est gardée), glossaire, principes, README de l'audit de mai. |
| 4 | L'échelle par défaut | ADR-005 et README de l'audit de mai : note de mise à jour (« D » commence à 60, décision du 29 nov.). |
| 5 | Documents périmés | Glossaire : l'entrée « Mobilisation (M) » est retirée. Doc de l'assiduité : l'indice E n'est plus cité comme vivant. Matrices : « En consolidation » au lieu de « Progression lente ». |
| 8 | Un formatif à pondération 0 compte dans la complétion | Gardé ; écrit dans la fiche (skill `pratiques-notation`, § 8). |
| 9 | Une production à 0 % affiche le niveau « 0 » | `niveauDuPourcentage` écarte le niveau « 0 » sur ses trois chemins ; une production à 0 % affiche le niveau le plus bas. L'option `sansNiveauZero`, que tous les appelants passaient dès lors, est retirée. |

## Vérifié, et rien à changer

**7. Dénotation sans cible.** L'écran ne permet pas de la créer. L'assistant refuse une liste de cibles vide (#717,
`wizard-pratique-v2.js`, règle d'`EditeurCibles.motifRefus`) et la fiche de gestion aussi (« zéro cible ne s'enregistre
pas », `pratiques-gestion.js`). Deux sentinelles le tiennent (`sentinelle-717-…`, `sentinelle-lot-n6-…`). Lu dans le
code et dans ses bancs, pas rejoué à l'écran. Non couvert : une pratique importée d'un fichier écrit à la main.

## Recommandation NON appliquée : le point 10

**10. Présence facultative convertie comme une régulière.** La condition posée était « après un banc qui prouve
l'écart ». Il n'y a pas d'écart à prouver : le code porte une mesure du 11 oct. 2026 (#728) qui dit que le champ
`heures` d'une présence facultative contient DÉJÀ des périodes (le formulaire de l'intervention l'appelait « Durée
(périodes) »). Les convertir les compterait deux fois trop bas ou trop haut selon la durée d'une période. Depuis le
17 déc. 2026 (#978), une compensation écrit `periodesPresentes`, que personne ne convertit. La revue avait lu le code
sans cette mesure. Rien n'est changé ; c'est écrit dans docs/modules/indice-assiduite.md.

## Question ouverte : le point 6

Sélection sans les deux blocs, méthode « toutes », « Notes finales » cochée : une production manquante est ignorée
(2 productions sur 6, sans terminale : 39), pas comptée 0 (ce serait 26). Le code est gardé tel quel et le
comportement est écrit dans la fiche (skill `pratiques-notation`, § 8), marqué « non tranché ».

## Suppositions prises

1. Point 9 : la règle vaut aussi quand l'enseignant·e a mis « 0 » à tous les critères à la main. La production vaut
   0 % et son niveau global se lit au niveau le plus bas, plus « 0 ». Le niveau « 0 » de chaque critère reste affiché.
2. Point 9 : sur une échelle dont le plus bas niveau est codé « 0 » et porte une vraie plage (0 à 19), une note de
   10 % se lit au niveau suivant. C'était déjà le cas pour un critère calculé ou en points.
3. Points 3 et 4 : les ADR gardent leur texte d'origine, avec une note datée en tête. Ils ne sont pas réécrits.
4. Point 1 : la ligne retirée de l'aide est un texte que l'enseignant·e lit.

## Vérifié

- Vitest entier : 15 400 essais verts sur 15 402. Les deux rouges sont les sentinelles de release (`#825`, anti-cache) :
  elles demandent un nouveau build pour tout fichier changé depuis la dernière release, ce que fait l'assemblage.
  Elles sont rouges de la même façon sur la PR 253.
- Chromium, trois fichiers retouchés (comptes-erreurs-stock-1142, echelle-de-depart-aucun, echelle-de-depart-reussite-60) :
  13 essais verts.
- Non joué : Safari du Mac, iPad, la suite Playwright entière.
