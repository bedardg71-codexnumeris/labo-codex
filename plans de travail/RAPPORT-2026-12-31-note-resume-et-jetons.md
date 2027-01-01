# RAPPORT — 31 décembre 2026 — « Construire une note » : le résumé collé et les jetons (brouillon)

Codage en brouillon approuvé par Grégoire le 31 déc., 12 h 15, d'après la maquette ; ni fusion, ni version, ni mise en ligne.
Branche `lot/note-resume-et-jetons`, posée sur `lot/demarche-echelle` (PR 416) : elle en contient le code.

## Ce qui est fait

- À l'étape de la pratique, « Coller mon résumé » lit le résumé rendu par le skill de la pratique et montre ce que Luciole a
  compris : la famille, l'échelle, les cibles et leurs critères. Tout se corrige à l'écran ; rien ne s'écrit avant « Créer ma pratique ».
- Ce que le résumé demande de régler ou de décider s'affiche en rappel (« Dans ton résumé »), jamais interprété.
- L'échelle du résumé est comparée aux tiennes. Inconnue : renvoi vers « Construire une échelle ».
- Le bloc « La reprise » devient « Jetons » : délais (nombre et durée) et reprises (nombre, ou vide pour ne pas compter). Des
  reprises dans une cumulative la rendent hybride, et l'écran le dit. En Par standards, les délais seulement.
- Module neuf : `js/pratique-resume.js`. Aucune clé de données neuve : les jetons s'écrivent là où la fiche les écrit.

## Suppositions, à confirmer

1. En cumulative et en hybride, les cibles du résumé ne se créent pas : elles serviront à la grille.
2. Un critère s'écrit « Nom : description » ; un critère formatif garde la mention « (formatif) ».
3. Les descriptions par niveau du résumé ne sont pas reprises, et l'écran le dit.
4. Un énoncé de cible de plus de 80 caractères est coupé pour le nom ; l'énoncé complet est gardé.
5. L'échelle est reconnue par ses codes et ses seuils, pas par ses pourcentages.
6. Par standards, ton échelle est employée si un de ses niveaux vaut 0 % ; sinon, celle de départ de Luciole, et c'est dit.
7. Dénotation, ou deux familles nommées : la famille reste à choisir.
8. Le rappel « Dans ton résumé » disparaît au rechargement de la page : le texte collé n'est jamais enregistré.
9. Jetons : de 0 à 20, un délai de 1 à 60 jours, comme dans la fiche.
10. « Prévois ces occasions dans ton trimestre » remplace « à ton calendrier » : un essai écarte ce mot des écrans simples.

## Vérifié, et pas vérifié

- Vitest complet (17 702 verts) ; bancs Chromium de la note, des trois familles, des points, de la vue simple, des démarches voisines.
- Rouges déjà là sans ce lot, dus à Chromium : largeurs au 64e de pixel (`vue-simple-modeles-actuels-epingles`, écran « résultats ») et
  une cible de 43,9999 px (`bibliotheque-ia`). La référence des écrans épinglés a été reprise à la main pour l'écran « choix » et le bloc « Jetons ».
- PAS éprouvés : Safari, l'iPad, un vrai résumé rendu par une IA (seulement le gabarit du skill).
