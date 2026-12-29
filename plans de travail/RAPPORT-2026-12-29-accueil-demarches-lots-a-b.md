# Rapport : « Tes démarches » à l'accueil, lots A et B

29 décembre 2026. Branche `lot/accueil-demarches-a-b`, base `main` b3074b9 (1.311.0). Cadrage : `CADRAGE-2026-12-29-accueil-unique.md`.
En brouillon : ni version, ni Nouvelles, ni mise en ligne.

## Ce qui est fait

- **Lot A.** Les écrans allégés servent sous la barre complète : chaîne des étapes en haut, « Voir tous les réglages » en bas, « Revenir à l'essentiel » en haut et en bas de l'écran complet. « Accueil » reste marqué. Créer sa liste depuis la démarche ne choisit plus la vue simple pour l'appareil. L'écran affiché suit le groupe et le mode anonymisé de l'en-tête. Les phrases qui nommaient une vue disent « l'écran complet ».
- **Lot B.** `js/accueil-demarches.js` : registre, section « Tes démarches (étape par étape) », repli, ligne des dates, puce dans la banque de « Tes outils ». Donnée neuve : `demarchesAccueil` (globale, un seul écrivain).
- Rien ne change pour qui n'ajoute pas la démarche. La vue simple garde ses écrans, ses mots et sa barre.

## Choix pris en codant

1. Sans dates de trimestre, la démarche remplace l'agenda ET les trois cartes de la semaine ; « En attente » n'est donc pas visible à ce moment-là.
2. Dates posées, mais liste ou pratique manquante : la démarche ouverte est au-dessus de l'agenda.
3. « Voir tous les réglages », à l'étape Pratique, ouvre directement la fiche de la pratique du groupe.
4. « Poser les dates » ouvre Cadre › Trimestre, accordéon du trimestre déplié.
5. Le choix fait à l'accueil voyage avec le codex ; à la fusion de deux codex, celui de l'appareil reste (comme « Tes outils »).
6. Un écran allégé ouvert par la démarche se compte à la même adresse que dans la vue simple.

## Mots neufs, à valider

« Poser les dates » ; dans la banque, « Ajouter » et « Retirer » ; dans les phrases, « l'écran complet » et « dans cet écran ».

## Trouvé en chemin et corrigé dans le lot

- Anonymiser depuis l'en-tête laissait les vrais noms dans l'écran allégé affiché, jusqu'à ce qu'on le quitte. Le lot ouvrait ce trou (la vue simple n'a pas ce bouton) ; l'écran se redessine maintenant.

## Preuves

- Vitest et essais au navigateur : voir la description de la PR.
- Contre-épreuves au navigateur : huit retouches du code, huit rouges pour la bonne raison (deux rouges d'abord trompeurs, des images manquantes dans la copie d'essai ; un essai ajouté pour chacun, puis rejoués).
- Bancs touchés (38 fichiers, Chromium) : dix rouges, les mêmes que sur `main` b3074b9 dans le même conteneur (⌘ contre Ctrl, largeurs de police).

## Non éprouvé

Safari et iPad ; un vrai codex ; la fusion de deux codex dans la page (l'inscription de la clé est vérifiée, pas le geste) ; un lecteur d'écran.
