# Rapport : la page Suivi › Dépistage (dépistage, lot 7, points 1 à 4 et 6)

30 déc. 2026. Consigne : `CONSIGNE-2026-12-30-lot-7-page-depistage.md`. Branche `lot/page-depistage`, partie de `lot/moyenne-du-groupe`
(PR 388, #1423). Version visée : 1.315. Fusion et mise en ligne non approuvées. Fiche #1424. **Le point 5 (vue concise) attend la 1.314.**

## Ce qui change

- Quatre cartes au lieu de SOLO, ACP et RàI : « Les constats », « Les forces et les défis », « L'intervention », « L'affichage ». SOLO, ACP et
  RàI gardent leur nom et leur guide. Aucun réglage perdu, aucun identifiant ni aucune valeur changés, sauf la case retirée ci-dessous.
- Les nombres des constats se règlent dans des phrases. Ils vivent dans `seuilsInterpretation.constats`, où seul un écart au départ
  s'écrit ; clé absente = départ, donc aucune migration. `Constats.nombresRegles()` est leur seul lecteur.
- Une seule fenêtre : les constats et la difficulté persistante de la RàI (« Par standards ») lisent
  `obtenirNombreProductionsPourPatterns`, comme la RàI des critères et le profil.
- « Graphiques d'évolution ACP » retirée (case, défaut, lecteurs, bulle). La valeur déjà enregistrée n'est pas effacée ; rien ne la lit.
- Point 6, décidé le 30 déc. à 11 h 02 : « (assiduité) », « (complétion) » et « (performance) » retirés des en-têtes de Suivi › Étudiant·es ; les
  mots restent dans le nom accessible et dans l'aide. Largeur minimale du tableau, cinq symboles par ligne, à 1180 px : 1018 px devenus 986
  avec un groupe (1028 disponibles) ; avec deux groupes, le débord passe de 73 à 42 px. L'en-tête perd 23 px de haut.
- « Activer la collecte des données… » devient « Montrer l'onglet Engagement ACP », même clé.

## Décisions prises au codage, à confirmer

1. La difficulté persistante de la RàI demande toujours DEUX niveaux sous le seuil, quel que soit le nombre concerné des constats ; seule la
   fenêtre change. Avec une fenêtre de 12, deux niveaux suffisent donc encore.
2. Hors bornes, le nombre prend la borne la plus proche, montrée au champ ; vide, il reprend le départ. Les bornes sont dites au lecteur
   d'écran, pas à l'écran, pour garder les phrases de la consigne.
3. En « Par standards », la phrase de l'écart devient « Dernier niveau plus bas que chacun des deux précédents, cible par cible ».
4. Une remise pour la carte des constats (phrases, fenêtre, trois seuils A et C), une autre pour les flèches.
5. Réglés à un, les constats s'accordent : « Dernier résultat sous le seuil… », « Absence à 1 des 5… », « depuis 1 séance ».
6. L'infobulle de l'onglet, validée le 23 déc., nommait SOLO et RàI ; elle nomme les quatre cartes.
7. « Fenêtre d'analyse » n'est plus écrit à l'écran ; les aides disent « derniers résultats regardés ».
8. Une fenêtre hors bornes déjà enregistrée est lue telle quelle par tous, jusqu'au prochain changement de la carte.

## Source et stock

Rien n'est réécrit chez personne. Qui avait caché les graphiques ACP les revoit, repliés (S4).

## Preuves

- Vitest : banc neuf `page-depistage-2026-12-30` (19 essais). Vingt défauts introduits exprès, vingt rouges. Suite complète : un seul rouge
  attendu, l'anti-cache, jusqu'au changement de version. Un essai d'icônes a dépassé son délai pendant deux suites simultanées ; seul, vert.
- Témoin dans la démo (hybride, « Par standards », cumulative fictive), valeurs de départ : notes, indices, niveaux et cibles de RàI identiques
  octet pour octet ; moyennes et corrélations de la liste aussi. Les constats aux nombres de départ sont tenus par le banc du lot 4.
- Navigateur : banc neuf de cinq essais, Chromium et WebKit Linux, à 1180 et 820 px, clair et sombre, clavier compris ; chaque lien vers un
  réglage le met sous les yeux ; rechargement. Il a trouvé un défaut que Vitest cachait (une fonction de la liste non exposée), corrigé.
- Essais voisins, Chromium et WebKit Linux : verts, sauf `vue-simple-modeles-actuels-epingles` (plus bas), joué sous Chromium seulement.
- Bancs existants accordés aux décisions de Grégoire, marqués « ↻ #1424 ».

## Trouvé en chemin

- **Inscrit ici, non corrigé.** `vue-simple-modeles-actuels-epingles` (« Cumulative par niveaux », « Par spécifications ») est rouge sous
  Chromium, aussi sur la branche du lot 5, sans ce lot.
- WebKit Linux plante au chargement sur certaines machines du nuage (rendu graphique, avec ou sans ce lot). `GALLIUM_OVERRIDE_CPU_CAPS=avx` le
  fait tourner.

Non essayé : iPad, Safari sur le Mac, données réelles.
