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

## Retouches après le premier essai de Grégoire (29 déc. 2026, 18 h 09 et 18 h 12)

Constats : rien ne demandait les dates tant qu'on ne revenait pas à l'accueil ; plusieurs boutons à l'étape 1, sans dire
lequel fait avancer ; la chaîne ne se devine pas cliquable.

- **Les dates sur la page de la liste** (sa demande : « l'équivalent du cadre, mais en version allégée ») : début du
  trimestre, fin des cours réguliers, fin du trimestre. À la création de la classe, « Créer ma classe » les enregistre et
  le trimestre qui naît est celui de la date de début. Ensuite, chaque date s'enregistre au changement. Même écriture que
  la carte du Cadre (`_ecrireLeCadreV2`, trimestre-v2-init.js) ; les autres dates du cadre restent. Dans le désordre, rien
  ne s'écrit. Les dates restent facultatives.
- **« Étape suivante : … »**, sous la chaîne, toujours à la même place. Elle remplace « Choisir ma pratique » et « Ouvrir
  le tableau », et s'efface tant qu'un formulaire a son propre bouton plein. « Régler » passe au contour.
- **« Poser les dates »** (accueil) mène à cette page, plus au Cadre, et paraît dès que la liste est faite.
- La vue simple ne change pas (essai dédié).

Vérifié : essais neufs sous Chromium, trois contre-épreuves rouges ; bancs voisins : deux rouges, les mêmes au commit
précédent (⌘ et Ctrl, largeurs de police du conteneur). Pas éprouvé : Safari, iPad.

**Second essai (18 h 33, iPad) : « ça fonctionne bien », en cumulative habituelle.** Sa capture montrait un défaut : quatre
résultats inscrits, l'étape « Résultats » encore à faire et « Étape suivante » au contour, parce que le tableau se redessine
seul. Corrigé : la chaîne et le bouton suivent chaque résultat inscrit ou retiré (`_suivreLesResultats`), avec un essai qui
échoue sans le correctif. À revoir plus tard avec lui : « Voir tous les réglages ».
